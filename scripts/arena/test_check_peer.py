"""Offline tests. No sockets, Windows APIs, processes or room credentials required."""
import copy
import io
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from contextlib import contextmanager, redirect_stdout
from unittest.mock import Mock, patch

from check_peer import ProbeError, address, compare, main, redact, windows_host


def records(seat=0):
    first = dict(kind="step", seat=seat, serial=0, resumed=False, asked=seat == 0, position="A" * 64)
    second = dict(first, serial=1, asked=seat == 1, position="B" * 64)
    return [
        dict(kind="hosting", port=12233, invite="private"),
        dict(first, extra="private"),
        dict(kind="reconnecting"),
        dict(first, resumed=True),
        second,
        dict(kind="complete", seat=seat, winner=0, moves=1, reconnects=1),
    ]


def summary(rows, seat=0):
    return redact(b"\n".join(json.dumps(row).encode() for row in rows), seat)


class PeerTests(unittest.TestCase):
    def test_loopback_pipes_invite_and_removes_note_even_on_failure(self):
        secret = b"fake-room-secret\n"
        notes = []

        @contextmanager
        def fake_launch(command):
            self.assertNotIn(secret.decode().strip(), " ".join(command))
            seat = int(command[1] == "join")
            if seat == 0:
                notes.append(Path(command[-1]))
                notes[-1].write_bytes(secret)
            peer = Mock(returncode=1 if seat and fail else 0)
            output = b"\n".join(json.dumps(row).encode() for row in records(seat))
            peer.communicate.return_value = (output, secret)
            yield peer
            if seat:
                peer.communicate.assert_called_once_with(secret, timeout=180)

        with TemporaryDirectory() as home, patch.object(Path, "home", return_value=Path(home)), \
                patch("check_peer.launch", fake_launch), redirect_stdout(io.StringIO()) as out, \
                patch("sys.argv", ["check_peer.py", "loopback", __file__]):
            fail = False
            main()
            fail = True
            with self.assertRaises(ProbeError) as error:
                main()
            self.assertNotIn(secret.decode().strip(), str(error.exception) + out.getvalue())
            self.assertIn("PASS", out.getvalue())
            self.assertEqual(len(notes), 2)
            self.assertFalse(any(path.exists() for path in notes))

    def test_only_digests_and_counters_leave_the_endpoint(self):
        left = summary(records())
        self.assertEqual(len(left["steps"]), 2)
        self.assertNotIn("private", json.dumps(left))
        with redirect_stdout(io.StringIO()) as out:
            compare(left, summary(records(1), 1), 1)
        self.assertIn("PASS", out.getvalue())
        self.assertNotIn("private", out.getvalue())

    def test_resume_can_deliver_a_newly_accepted_move(self):
        rows = records()
        del rows[3]
        rows[3]["resumed"] = True
        self.assertEqual(summary(records()), summary(rows))

    def test_reject_partial_and_inconsistent_matches(self):
        for i, field, bad in [(1, "seat", 1), (1, "serial", 1), (3, "position", "C" * 64),
                              (3, "resumed", False), (4, "serial", 3), (4, "position", "b" * 24),
                              (4, "asked", 1), (5, "reconnects", 0), (5, "winner", -2)]:
            with self.subTest(i=i, field=field):
                rows = records()
                rows[i][field] = bad
                with self.assertRaises(ProbeError):
                    summary(rows)
        with self.assertRaises(ProbeError):
            summary(records()[:-1])

    def test_compare_rejects_one_sided_drift_and_missing_reconnects(self):
        left = summary(records())
        right = summary(records(1), 1)
        changed = copy.deepcopy(right)
        changed["steps"][1] = "F" * 64 + " 1"
        with self.assertRaisesRegex(ProbeError, "packet 1"):
            compare(left, changed, 1)
        for bad in (left, dict(right, winner=1), dict(right, reconnects=0)):
            with self.assertRaises(ProbeError):
                compare(left, bad, 0)
        with self.assertRaises(ProbeError):
            compare(left, right, 2)

    def test_a_seat_may_hear_more_than_the_other_but_never_in_another_order(self):
        left, right = summary(records()), summary(records(1), 1)
        halfway = copy.deepcopy(left)
        halfway["steps"].insert(1, "C" * 64 + " 0")
        with redirect_stdout(io.StringIO()) as out:
            compare(halfway, right, 1)
        self.assertIn("PASS 2 shared", out.getvalue())
        swapped = copy.deepcopy(left)
        swapped["steps"] = ["B" * 64 + " 1", "A" * 64 + " 1", "B" * 64 + " 0"]
        with self.assertRaisesRegex(ProbeError, "packet 1"):
            compare(swapped, right, 1)

    @patch("check_peer.subprocess.run")
    def test_mirrored_and_nat_choose_different_bind_addresses(self, run):
        run.return_value = Mock(returncode=0, stdout=b"mirrored\n")
        self.assertEqual(windows_host(["wsl.exe"], "auto"), "127.0.0.1")
        run.return_value = Mock(returncode=0, stdout=b"default via 172.20.16.1 dev eth0\n")
        self.assertEqual(windows_host(["wsl.exe"], "nat"), "172.20.16.1")
        run.return_value = Mock(returncode=0, stdout=b"default via 10.1.1.1 dev eth0\n" * 2)
        with self.assertRaises(ProbeError):
            windows_host(["wsl.exe"], "nat")

    def test_match_rust_ipv4_policy(self):
        for invalid in ("127.0.0.2", "0.0.0.0", "::1", "169.254.2.1", "172.32.0.1", "1.2.3.4"):
            with self.assertRaises(ProbeError):
                address(invalid)
        for valid in ("10.1.2.3", "172.31.7.1", "192.168.1.1", "127.0.0.1"):
            self.assertEqual(address(valid), valid)


if __name__ == "__main__":
    unittest.main()
