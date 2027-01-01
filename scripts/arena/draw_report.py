"""Đối chiếu các ván cùng hạt của draw_options.py bằng thư viện chuẩn."""
import csv
import itertools
import json
import math
import statistics
from collections import Counter


def records(log, kind, ids):
    """Kiểm đúng bộ và loại phép đo trước khi ghép các điểm cùng hạt."""
    with log.open(encoding='utf8') as stream:
        for line in stream:
            if line.startswith('POOL '):
                digest, order = json.loads(line[5:])
                if order != ids:
                    raise ValueError(f'Sai danh sách hoặc thứ tự bộ trong {log}')
                yield digest
                break
        else:
            raise ValueError(f'Thiếu mã kho trong {log}')
        for line in stream:
            if line.startswith(kind + ' '):
                yield json.loads(line[len(kind) + 1:])


def write(rows, path):
    with path.open('x', newline='', encoding='utf-8-sig') as out:
        writer = csv.DictWriter(out, fieldnames=rows[0].keys())
        writer.writeheader()
        writer.writerows(rows)


def wilson(k, n):
    z = 1.96
    q = z * z / n
    p = k / n
    half = z * math.sqrt((p * (1 - p) + q / 4) / n)
    return [round(100 * (p + q / 2 + s * half) / (1 + q), 4) for s in (-1, 1)]


def openings(args, here, logs):
    direct = args.study == 'burn'
    victory = 'thắng Lp' if direct else 'thắng WinCard'
    action = 'gọi X1' if direct else 'để dành phép tìm'
    stats = {(name, i): Counter() for name in logs for i in range(4)}
    seeds = range(args.seed, args.seed + args.openings)
    for seed, *rows in zip(seeds, *logs.values(), strict=True):
        for name, (at, samples) in zip(logs, rows, strict=True):
            if at != seed or len(samples) != 4:
                raise ValueError(f'Sai hạt {seed} hoặc thiếu kịch bản của {name}')
            for i, r in enumerate(samples):
                reason, = r['ends']
                won = reason == victory
                if r['cases'] != 1 or reason not in (victory, 'khác Deck', 'dừng', 'khác WinCard', 'khác Lp'):
                    raise ValueError(f'Kết quả ngoài dự kiến ở hạt {seed}, {name}, {i}: {r}')
                old = victory in rows[0][1][i]['ends']
                passed = victory in samples[i - i % 2]['ends']
                stats[name, i].update(
                    wins=won, open_wins=r['open'], deckout=reason == 'khác Deck',
                    stopped=reason == 'dừng', other_loss=reason in ('khác WinCard', 'khác Lp'),
                    can_reply=r['answer'], activations=r['activations'],
                    prevented=passed and not won, helped=won and not passed,
                    lost_vs_base=old and not won, gained_vs_base=won and not old)
    out = []
    n = args.openings
    for (name, i), counts in stats.items():
        # Counter giữ nguyên bool ở lần cập nhật đầu, kể cả khi chỉ đo một hạt.
        s = {k: int(v) for k, v in counts.items()}
        low, high = wilson(s['wins'], n)
        out.append(dict(pool=name, alternative=i // 2, reply=i % 2, n=n, **s,
                        win_pct=round(100 * s['wins'] / n, 4), low95=low, high95=high))
        if i % 2:
            print(f"{name} {action}={i // 2}, có đáp, thắng {s['wins']}/{n}, cạn bộ {s['deckout']}")
    write(out, here / f'{args.study}.csv')


def report(args, here, paths, decks, codes):
    ids = [d['id'] for d in decks]
    kind = {'burn': 'BURN', 'search': 'SEEK', 'league': 'PAIR'}[args.study]
    logs = {name: records(path, kind, ids) for name, path in paths.items()}
    stamps = {name: next(lines) for name, lines in logs.items()}
    if len(set(stamps.values())) != len(paths):
        raise ValueError(f'Kho đo trùng nhau {stamps}')
    if args.study in ('burn', 'search'):
        openings(args, here, logs)
    else:
        league(args, here, logs, decks, codes)
    settings = {k: v for k, v in vars(args).items() if k != 'out'}
    with (here / 'settings.json').open('x', encoding='utf8') as out:
        json.dump(dict(options=settings, effects=stamps, codes=codes, deck_ids=ids), out,
                  ensure_ascii=False, indent=2)


def schedule(n, start, rounds):
    for _ in range(rounds):
        for i, j in itertools.combinations(range(n), 2):
            yield start, i, j
            start += 1


def match(expected, before, after):
    layout = [(swap, first) for swap in (False, True) for first in (0, 1)]
    for row in (before, after):
        if tuple(row[:3]) != expected or [(g['swap'], g['first']) for g in row[3]] != layout:
            raise ValueError(f'Lệch hạt, cặp, ghế hoặc thứ tự đi trước {expected}')
        if any(g['winner'] not in (-1, 0, 1) or g['reason'] not in ('lp', 'deck', 'win_card')
               for g in row[3]):
            raise ValueError(f'Ván chưa xong ở {expected}')
    return list(zip(before[3], after[3], strict=True))


def paired_se(strata):
    # Mỗi cặp là một tầng cố định. Lấy trung bình bốn ván cùng hạt rồi mới tính
    # phương sai giữa các hạt trong tầng. Mọi cặp phải có số hạt như nhau.
    n, = {len(x) for x in strata}
    if n < 2:
        return None
    return math.sqrt(sum(statistics.variance(x) / n for x in strata)) / len(strata)


def score(game, side):
    seat = game['first'] if side is None else int(game['swap']) ^ side
    return 0.5 if game['winner'] == -1 else int(game['winner'] == seat)


class Score:
    def __init__(self):
        self.count = Counter()
        self.strata = {}

    def add(self, pair, games, side=None):
        delta = 0
        for a, b in games:
            before, after = score(a, side), score(b, side)
            self.count.update(n=1, wins_base=before == 1, wins_both=after == 1,
                              draws_base=before == .5, draws_both=after == .5,
                              improved=after > before, worse=after < before,
                              different=a != b)
            delta += after - before
        self.strata.setdefault(pair, []).append(delta / len(games))

    def row(self, name):
        c = self.count
        a, b = [(c[f'wins_{k}'] + .5 * c[f'draws_{k}']) * 100 / c['n'] for k in ('base', 'both')]
        se = paired_se(list(self.strata.values()))
        return dict(name=name, **c, base_pct=round(a, 4), both_pct=round(b, 4),
                    delta_pp=round(b - a, 4), se_pp=round(100 * se, 5) if se is not None else None,
                    low95=round(b - a - 1.96 * se * 100, 4) if se else None,
                    high95=round(b - a + 1.96 * se * 100, 4) if se else None)


def check_control(level, key, games):
    # Cao thủ dựng bài giả của đối phương từ toàn kho. Hai bộ thật cùng tránh
    # 26 lá vẫn có thể dẫn tới hai dự báo khác nhau, nhưng không thể dùng lá đó.
    if any(any(g['activated']) for pair in games for g in pair):
        raise ValueError(f'Bộ đối chứng kích hoạt lá thử ở {key}')
    if level != 2 and any(a != b for a, b in games):
        raise ValueError(f'Hai bộ không mang lá thử đã khác kết quả ở {key}')


def league(args, here, logs, decks, codes):
    ids = [d['id'] for d in decks]
    copies = [Counter(c for c in d['main'] + d['extra'] if c in codes) for d in decks]
    by_deck = [Score() for _ in decks]
    pairs = {}
    groups = {k: Score() for k in ('first', 'neither', 'one', 'two')}
    total = {k: Counter(games=0, lp=0, deck=0, win_card=0) for k in logs}
    played = {k: Counter() for k in logs}
    slots = schedule(len(ids), args.seed, args.rounds)
    for key, base, both in zip(slots, logs['base'], logs['both'], strict=True):
        games = match(key, base, both)
        pair = key[1:]
        i, j = pair
        if not copies[i] and not copies[j]:
            check_control(args.level, key, games)
            groups['neither'].add(pair, games)
        elif copies[i] and copies[j]:
            groups['two'].add(pair, games)
        else:
            groups['one'].add(pair, games, int(not copies[i]))
        groups['first'].add(pair, games)
        pairs.setdefault(pair, Score()).add(pair, games, 0)
        for side, idx in enumerate(pair):
            by_deck[idx].add(pair, games, side)
        for name, row in (('base', base), ('both', both)):
            for g in row[3]:
                total[name][g['reason']] += 1
                total[name].update(games=1, turns=g['turn'], moves=len(g['moves']),
                                   first_turn=g['turn'] == 1)
                for seat, acts in enumerate(g['activated']):
                    idx = pair[seat ^ int(g['swap'])]
                    played[name].update((idx, card) for card in acts)

    results = [s.row(k) for k, s in zip(ids, by_deck)]
    write(results, here / 'decks.csv')
    write([s.row(f'{ids[i]} / {ids[j]}') for (i, j), s in pairs.items()], here / 'pairs.csv')
    write([s.row(k) for k, s in groups.items() if s.strata], here / 'groups.csv')
    write([dict(pool=k, **v) for k, v in total.items()], here / 'totals.csv')
    cards = {(i, c) for i, counts in enumerate(copies) for c in counts}
    cards.update(*played.values())
    write([dict(deck=ids[i], code=c, copies=copies[i][c],
                base=played['base'][i, c], both=played['both'][i, c]) for i, c in sorted(cards)],
          here / 'cards.csv')
    print(f"Mỗi kho có {total['base']['games']} ván, {len(pairs)} cặp bộ, bậc {args.level}.")
    control = groups['neither'].count
    if control['different']:
        print(f"Hai bộ không mang lá thử vẫn đổi nước ở {control['different']}/{control['n']} ván, "
              f"đổi kết quả ở {control['improved'] + control['worse']} ván. Xem cả ảnh hưởng của bộ giả.")
    for r in sorted(results, key=lambda x: -abs(x['delta_pp']))[:5]:
        print(f"{r['name']} {r['base_pct']:.2f}% → {r['both_pct']:.2f}% ({r['delta_pp']:+.2f} điểm)")
