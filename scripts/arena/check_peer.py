"""Run a lan_peer endpoint, compare redacted reports, or test Windows hosting WSL2."""
import argparse
from contextlib import contextmanager
from concurrent.futures import ThreadPoolExecutor
import ipaddress
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time


class ProbeError(Exception):
    """Only fixed diagnostics may be shown. Never echo a peer's packets or errors."""


def check(ok, message):
    if not ok:
        raise ProbeError(message)


def address(value):
    try:
        ip = ipaddress.IPv4Address(value)
    except ValueError:
        raise ProbeError("Expected one private IPv4 address.") from None
    allowed = ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "127.0.0.1/32")
    check(any(ip in ipaddress.ip_network(n) for n in allowed), "Unsupported network.")
    return str(ip)


def validate(report, seat):
    check(type(report["seat"]) is int and report["seat"] == seat, "Wrong seat.")
    check(type(report["winner"]) is int and report["winner"] in (-1, 0, 1), "Invalid result.")
    count = report["reconnects"]
    check(type(count) is int and count >= 0, "Invalid reconnect count.")
    rows = report["steps"]
    check(isinstance(rows, list) and len(rows) > 1, "Missing positions.")
    for row in rows:
        check(isinstance(row, str) and re.fullmatch("[0-9A-F]{64} [01]", row), "Invalid public digest.")


def redact(output, seat):
    """Keep only the public fingerprint of each position, and whether the other seat must see it too."""
    steps = []
    reconnects = 0
    result = None
    for line in output.splitlines():
        row = json.loads(line)
        check(result is None, "Trailing events after completion.")
        if row["kind"] in ("hosting", "ping", "reconnecting"):
            continue
        check(type(row["seat"]) is int and row["seat"] == seat, "Unexpected seat.")
        if row["kind"] == "complete":
            check(row["reconnects"] == reconnects, "Inconsistent match counters.")
            result = dict(seat=seat, winner=row["winner"], steps=steps, reconnects=reconnects)
            continue
        check(row["kind"] == "step" and type(row["resumed"]) is bool and type(row["asked"]) is bool,
              "Unexpected event.")
        serial = row["serial"]
        check(type(serial) is int and serial >= 0, "Invalid serial.")
        step = f'{row["position"]} {int(row["asked"])}'
        if row["resumed"]:
            reconnects += 1
            if serial == len(steps) - 1:
                check(step == steps[-1], "Position changed during resume.")
                continue
        check(serial == len(steps), "Missing or repeated packet.")
        steps.append(step)
    check(result is not None, "Incomplete match.")
    validate(result, seat)
    return result


def meet(asked, seen):
    """Where one player is asked at rest, and at a natural end, the other one looks at the same table.

    Each seat only hears what changed for it, so the two lists differ in length. Every such
    position of one must appear in the other's list, in the same order."""
    count = at = 0
    for number, row in enumerate(asked):
        if row.endswith("1"):
            while at < len(seen) and seen[at][:64] != row[:64]:
                at += 1
            check(at < len(seen), f"Different public positions at packet {number}.")
            count += 1
    return count


def compare(host, guest, minimum):
    validate(host, 0)
    validate(guest, 1)
    shared = meet(host["steps"], guest["steps"]) + meet(guest["steps"], host["steps"])
    check(shared > 0, "No shared positions.")
    check(host["steps"][-1][:64] == guest["steps"][-1][:64] and host["winner"] == guest["winner"],
          "Different final results.")
    count = host["reconnects"]
    check(count == guest["reconnects"] and count >= minimum, "Reconnect count mismatch or too low.")
    print(f'PASS {shared} shared public positions, {count} reconnects, winner {host["winner"]}.')


@contextmanager
def launch(args):
    with subprocess.Popen(args, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                          creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0)) as p:
        try:
            yield p
        finally:
            if p.poll() is None:
                p.kill()


def finish(p, seat, data=None):
    try:
        output, err = p.communicate(data, timeout=700 if seat == 0 else 180)
    except subprocess.TimeoutExpired:
        raise ProbeError("Timed out waiting for peer.") from None
    if p.returncode:
        for code in ("bind", "connect", "version", "deck", "code", "timeout", "protocol", "ip"):
            if f'peer error "{code}"'.encode() in err:
                raise ProbeError(f"Peer failed at {code}. See QA-LAN-17.md.")
        raise ProbeError("Peer failed. Check the binary, deck, route and room lifetime.")
    return redact(output, seat)


def guest(command, deck, data, drop):
    check(len(data) < 256 and data.strip() and len(data.strip().splitlines()) == 1,
          "Provide a single invitation via stdin.")
    with launch([*command, "join", deck, *drop]) as process:
        return finish(process, 1, data.strip() + b"\n")


@contextmanager
def host(exe, ip, deck, drop):
    with tempfile.TemporaryDirectory(dir=Path.home(), prefix="duel-") as directory:
        note = Path(directory) / "room.once"
        with launch([exe, "host", address(ip), "0", deck, str(note), *drop]) as p:
            deadline = time.monotonic() + 15
            while not note.exists() or not note.read_bytes().endswith(b"\n"):
                if p.poll() is not None:
                    finish(p, 0)
                check(time.monotonic() < deadline, "Host could not open a room.")
                time.sleep(0.05)
            yield p, note


def windows_host(wsl, mode):
    if mode == "mirrored":
        return "127.0.0.1"
    if mode == "auto":
        info = subprocess.run([*wsl, "wslinfo", "--networking-mode"], capture_output=True, timeout=20)
        if info.returncode == 0 and info.stdout.strip().lower() == b"mirrored":
            return "127.0.0.1"
    routes = subprocess.run([*wsl, "ip", "-4", "route", "show", "default"],
                            capture_output=True, timeout=20, check=True)
    matches = re.findall(rb"^default via ([0-9.]+) ", routes.stdout, re.M)
    check(len(matches) == 1, "Expected one WSL2 NAT gateway.")
    return address(matches[0].decode("ascii"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="action", required=True)
    for action in ("host", "join", "reverse-wsl", "loopback"):
        cmd = sub.add_parser(action)
        cmd.add_argument("peer", type=Path)
        if action == "loopback":
            cmd.add_argument("--matches", type=int, default=1)
        if action in ("join", "host"):
            cmd.add_argument("out", type=Path)
            cmd.add_argument("--deck", default="meo" if action == "host" else "ai-hoi")
            cmd.add_argument("--drop", type=int, metavar="ANSWERS")
        if action == "host":
            cmd.add_argument("--ip", required=True)
        if action == "reverse-wsl":
            cmd.add_argument("linux_peer", help="absolute Linux path to trusted lan_peer")
            cmd.add_argument("--distro", default="Ubuntu")
            cmd.add_argument("--mode", choices=("auto", "nat", "mirrored"), default="auto")
    cmd = sub.add_parser("compare")
    cmd.add_argument("host", type=Path)
    cmd.add_argument("guest", type=Path)
    cmd.add_argument("--min-reconnects", type=int, default=1)
    args = parser.parse_args()
    if args.action == "compare":
        check(args.min_reconnects >= 0, "Invalid minimum.")
        compare(json.loads(args.host.read_bytes()), json.loads(args.guest.read_bytes()), args.min_reconnects)
        return

    exe = str(args.peer.resolve(strict=True))
    if args.action in ("reverse-wsl", "loopback"):
        ip, command = "127.0.0.1", [exe]
        if args.action == "reverse-wsl":
            check(sys.platform == "win32" and args.linux_peer.startswith("/"), "Run on Windows with a Linux path.")
            wsl = [str(Path(os.environ["SystemRoot"]) / "System32" / "wsl.exe"),
                   "-d", args.distro, "--exec"]
            ip = windows_host(wsl, args.mode)
            command = [*wsl, "timeout", "150", args.linux_peer]
        # One match covers the default pair. More of them go round every preset deck.
        decks = [d["id"] for d in json.loads(
            (Path(__file__).parents[2] / "arena/data/decks.json").read_bytes())]
        for n in range(getattr(args, "matches", 1)):
            pair = (decks[n % len(decks)], decks[n * 7 % len(decks)]) if n else ("meo", "ai-hoi")
            with host(exe, ip, pair[0], []) as (p, note):
                # Drain stdout concurrently. Windows pipes can fill after a few turns.
                with ThreadPoolExecutor(max_workers=1) as pool:
                    left = pool.submit(finish, p, 0)
                    try:
                        right = guest(command, pair[1], note.read_bytes(), ["1"])
                        compare(left.result(), right, 1)
                    finally:
                        if p.poll() is None:
                            p.kill()
        return

    check(not args.out.exists(), "Choose a new report filename.")
    check(args.drop is None or args.drop >= 0, "Invalid revision.")
    drop = [] if args.drop is None else [str(args.drop)]
    if args.action == "join":
        check(not sys.stdin.isatty(), "Pipe the invitation via stdin, never type it in a terminal.")
        report = guest([exe], args.deck, sys.stdin.buffer.readline(256), drop)
    else:
        with host(exe, args.ip, args.deck, drop) as (p, note):
            print(f"Private invitation under your home folder: {note.parent.name}/room.once", flush=True)
            report = finish(p, 0)
    with args.out.open("x", encoding="ascii") as file:
        json.dump(report, file)
    print(f'Endpoint finished. {len(report["steps"])} positions. Compare both reports.')


if __name__ == "__main__":
    try:
        main()
    except ProbeError as error:
        sys.exit(str(error))
    except (OSError, ValueError, TypeError, KeyError, subprocess.SubprocessError):
        sys.exit("Invalid report or failed process. Verify local paths, runtime and permissions.")
