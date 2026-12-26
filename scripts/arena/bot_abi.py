"""Kiểm lệnh bot qua DLL thật của Meme Duel. Không mở Unity. Xem docs/rust/BOT-C3.md."""
import argparse
import ctypes
import json
import math
from pathlib import Path
from time import perf_counter_ns, process_time_ns


ROOT = Path(__file__).resolve().parents[2]


def bind(path):
    dll = ctypes.CDLL(str(path.resolve(strict=True)))
    dll.md_request.argtypes = [ctypes.c_char_p]
    dll.md_request.restype = ctypes.c_void_p
    dll.md_release.argtypes = [ctypes.c_void_p]
    dll.md_release.restype = None

    def call(op, bad=False, **fields):
        data = json.dumps(dict(op=op, **fields), separators=(",", ":")).encode("utf-8")
        output = dll.md_request(data)
        assert output, op
        try:
            result = json.loads(ctypes.string_at(output))
        finally:
            dll.md_release(output)
        assert ("error" in result) == bad, (op, result.get("error"), bad)
        return result

    return call


def stats(values):
    values = sorted(values)
    result = {"calls": len(values), "over_frame": sum(t > 1_000_000_000 / 60 for t in values)}
    for q in (50, 95, 99, 100):
        result[f"p{q}_ms"] = values[math.ceil(len(values) * q / 100) - 1] / 1_000_000
    return result


def duel(call, home, away, seed, first, level, timings=None, reject=False):
    single, batches, sizes = timings or ([], [], [])
    p = call("start", home=home, away=away, seed=seed, first=first)
    assert p["rules"] == 3
    selected = False
    resumed = False
    while p["state"]["actor"] >= 0:
        rev = p["rev"]
        assert rev < 20000, (home, away, seed)
        if p["state"]["actor"] == 0:
            if reject and not selected:
                call("bot", bad=True, rev=rev, level=level)
                assert call("observe") == p
            hint = call("hint")["hint"]
            assert hint >= 0
            p = call("play", rev=rev, index=hint)
            assert p["rev"] == rev + 1
            continue
        if reject and not selected:
            call("bot", bad=True, rev=rev + 1, level=level)
            call("bot", bad=True, rev=rev, level=256)
            assert call("observe") == p
            selected = True
        if not resumed and rev >= 8:
            tape = call("save")
            assert len(tape["moves"]) == rev
            assert call("resume", tape=tape) == p
            resumed = True

        # Như AskTray.BotMove, tối đa một lần gọi đầu và 60 lần nối tiếp.
        seen = len(p["state"]["events"])
        batch_start = perf_counter_ns()
        for count in range(1, 62):
            start = perf_counter_ns()
            p = call("bot", rev=p["rev"], level=level)
            single.append(perf_counter_ns() - start)
            assert p["rev"] == rev + count
            if p["state"]["actor"] != 1 or len(p["state"]["events"]) > seen:
                break
        batches.append(perf_counter_ns() - batch_start)
        sizes.append(count)

    assert p["state"]["reason"] in ("lp", "deck", "win_card")
    assert call("resume", tape=call("save")) == p
    return dict(home=home, away=away, first=first, seed=seed, level=level, resumed=resumed,
                winner=p["state"]["winner"], reason=p["state"]["reason"], moves=p["rev"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dll", type=Path, help="meme_duel_core.dll vừa dựng")
    parser.add_argument("out", type=Path, help="Đường dẫn báo cáo JSON mới")
    args = parser.parse_args()
    if not __debug__:
        parser.error("Bỏ tùy chọn -O để chạy đủ các phép kiểm.")
    if args.out.exists():
        parser.error(f"Tệp đã có, chọn tên khác: {args.out}")
    call = bind(args.dll)
    ids = [d["id"] for d in json.loads((ROOT / "arena/data/decks.json").read_text(encoding="utf-8"))]
    path = ROOT / "unity/MemeDuel/Assets/Resources/Season.json"
    episodes = json.loads(path.read_text(encoding="utf-8-sig"))["episodes"]
    data = []
    for level in (0, 3, 1, 2):
        wall_start, cpu_start = perf_counter_ns(), process_time_ns()
        times = ([], [], [])
        games = []
        for i, home in enumerate(ids):
            away = ids[(i + 9) % len(ids)]
            games.append(duel(call, home, away, 161000 + 17*i, i % 2, level, times, i == 0))
        assert all(g["resumed"] for g in games), level
        single, batches, sizes = times
        data.append(dict(level=level, calls=stats(single), batches=stats(batches),
                         longest=max(sizes), games=games,
                         elapsed_s=(perf_counter_ns() - wall_start) / 1e9,
                         cpu_s=(process_time_ns() - cpu_start) / 1e9))
        print(f"Mức {level}, {len(games)} ván, p95 theo nhóm {data[-1]['batches']['p95_ms']:.2f} ms")
    story = [duel(call, "meo", ep["away"], ep["seed"], 0, int(i >= 2))
             for i, ep in enumerate(episodes)]
    click = duel(call, "meo", "ai-hoi", 105, 0, 3)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    with args.out.open("x", encoding="utf-8") as f:
        json.dump(dict(series=data, story=story, click=click), f, ensure_ascii=False)
    print(f"Đạt {len(data) * len(ids) + len(story) + 1} ván, báo cáo {args.out}")


if __name__ == "__main__":
    main()
