"""Đo vòng rút phép và ảnh hưởng tới các bộ mẫu. Chỉ dùng bản thử, không đổi dữ liệu lá thật."""
import argparse
import copy
import json
import os
import pathlib
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor

root = pathlib.Path(__file__).resolve().parents[2]
rows = [json.loads(l) for l in (root / 'arena/data/effects.jsonl').read_text('utf8').splitlines() if l.strip()]
by = {r['code']: r for r in rows}
free = ('AH-20 BD10 BR-16 CW25 CS15 CS20 GI19 AE-18 N21 MC10 N8 PT2 MX17 US19 NG21 PK2 RL16 RL18 RL19 '
        'CP45 CP33 DD28 TL-04 TL-05 TL-09 TN10').split()
capped = 'BD4 BD17 F1-12 F1-16 AE-19 TN11 MN15 NR21 NG9 SV-14 MM-16 TG-16 CP25'.split()
active = [c for c in capped if 'on' not in by[c]['fx'][0]]
pieces = 'X1 X2 X3 X4 X5'
neutral = 'Trung lập'


def variant(once, clan):
    out = copy.deepcopy(rows)
    for r in out:
        if r['code'] not in free:
            continue
        for e in (e for e in r['fx'] if e['kind'] == 'activate'):
            if once:
                e['limit'] = {'activate': 1}
            if clan:
                of = {'side': 'mine', 'class': 'monster', 'face': 'up'}
                if r['theme'] != neutral:
                    of['theme'] = r['theme']
                e['if'] = e.get('if', []) + [{'have': {'of': of}}]
    return '\n'.join(json.dumps(r, ensure_ascii=False) for r in out)


def search_deck():
    """Mẫu tìm và trộn không mang lá nào chịu thay đổi, giữ cả thứ tự trước khi chia."""
    monster = ['TL-03'] + ['CP38'] * 3 + ['RL26'] * 3
    spells = ['AH-16'] * 3 + ['PN3'] * 3
    shuffle = ['F1-8'] * 3 + ['MN9'] * 3 + ['NG10'] * 3 + ['CE1-SV1'] * 2
    return pieces.split() + monster + spells + active + shuffle


def decks():
    triples = 'BD10 BR-16 CW25 AE-18 N21 PT2 NG21 RL19 TN10 DD28 CS20'.split()
    yield f'ba-ban={pieces} RL16*2 ' + ' '.join(c + '*3' for c in triples)
    yield f'ten-khac={pieces} ' + ' '.join(free + capped[:9])
    # Giữ nguyên mẫu cũ và đo riêng khi thay hai phép đợi đối thủ tấn công.
    yield f'ten-chu-dong={pieces} ' + ' '.join(free + active[:9])
    yield 'tim-tron=' + ' '.join(search_deck())
    for t in sorted({by[c]['theme'] for c in free} - {neutral}):
        low = [r for r in rows if r['theme'] == t
               and r['type'] in ('effect', 'normal', 'tuner') and r.get('level', 9) <= 4]
        low.sort(key=lambda r: -(('"draw"' in json.dumps(r)) + ('to_hand' in json.dumps(r))))
        low = [r['code'] + '*3' for r in low]
        draw = [c + '*3' for c in free if by[c]['theme'] in (neutral, t)]
        yield f"{t}={pieces} " + ' '.join(draw + low[:4] + capped + low[4:])


plans = {'base': (0, 0), 'once': (1, 0), 'clan': (0, 1), 'both': (1, 1)}
labels = ('như hiện nay', 'mỗi tên một lần mỗi lượt', 'phải có quái cùng tộc', 'cả hai')


def test_exe(env):
    # Đọc đúng sản phẩm của lần dựng này, kể cả với CARGO_TARGET_DIR riêng trên Windows.
    args = ('cargo test --locked --release -p meme-duel-core --lib --no-run '
            '--message-format=json-render-diagnostics')
    p = subprocess.run(args.split(), cwd=root, env=env, check=True, encoding='utf8', stdout=subprocess.PIPE)
    exe, = (item['executable'] for item in map(json.loads, p.stdout.splitlines())
            if item.get('executable') and item['profile']['test']
            and item['target']['name'] == 'meme_duel_core')
    return exe


def options():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--study', choices=('sealed', 'burn', 'search', 'league'), default='sealed',
                        help='Phong Ấn, sát thương trực tiếp, tìm và trộn, hoặc bot đấu vòng tròn')
    parser.add_argument('--openings', type=int, default=os.getenv('MEME_AUDIT_OPENINGS', '1950'))
    parser.add_argument('--seed', type=int, default=0, help='hạt đầu của burn, search hoặc league')
    parser.add_argument('--rounds', type=int, default=1, help='số hạt cho mỗi cặp ở league')
    parser.add_argument('--level', type=int, choices=(1, 2, 3), default=1)
    parser.add_argument('--jobs', type=int, choices=(1, 2, 3, 4), default=2)
    parser.add_argument('--out', type=pathlib.Path, help='thư mục mới để giữ nhật ký và bảng kết quả')
    args = parser.parse_args()
    if min(args.openings, args.rounds) < 1 or args.seed < 0 or (args.study == 'sealed' and args.seed):
        parser.error('Số ván và vòng phải dương. Hạt không âm, riêng sealed bắt đầu từ 0.')
    return args


def run(args, here, tmp):
    # Loại kho thử của phiên cũ trước khi gọi Cargo. Mỗi tiến trình nạp kho đúng một lần.
    env = {k: v for k, v in os.environ.items() if k != 'MEME_POOL'}
    exe = test_exe(env)
    env.update(MEME_DRAW_START=str(args.seed), MEME_AUDIT_OPENINGS=str(args.openings),
               MEME_DRAW_LEVEL=str(args.level), MEME_DRAW_ROUNDS=str(args.rounds),
               MEME_DRAW_SEARCH=' '.join(search_deck()), MEME_DRAW_CODES=' '.join(free),
               MEME_RUSH='\n'.join(decks()))
    test = 'draw_loop_options' if args.study == 'sealed' else f'draw_{args.study}_options'
    names = ('base', 'both') if args.study == 'league' else tuple(plans)

    def invoke(name):
        log = here / f'{name}.log'
        pool = tmp / f'{name}.jsonl'
        pool.write_text(variant(*plans[name]), encoding='utf8')
        with log.open('xb') as stream:
            p = subprocess.run([exe, test, '--ignored', '--nocapture', '--test-threads=1'],
                               cwd=root, env=env | {'MEME_POOL': str(pool)},
                               stdout=stream, stderr=subprocess.STDOUT)
        if p.returncode:
            with log.open('rb') as stream:
                stream.seek(max(0, log.stat().st_size - 1600))
                raise RuntimeError(f'{name}\n{stream.read().decode("utf8", errors="replace")}')
        return log

    with ThreadPoolExecutor(args.jobs) as jobs:
        logs = dict(zip(names, jobs.map(invoke, names)))
    if args.study == 'sealed':
        for label, path in zip(labels, logs.values()):
            lines = [s.partition('KQ ')[2] for s in path.read_text('utf8').splitlines() if 'KQ ' in s]
            if len(lines) != len(list(decks())):
                raise ValueError(f'Thiếu dòng kết quả trong {path}')
            print(f'== {label}', *lines, sep='\n')
    else:
        import draw_report
        presets = json.loads((root / 'arena/data/decks.json').read_text('utf8'))
        draw_report.report(args, here, logs, presets, free)


def main():
    args = options()
    target = pathlib.Path(os.environ.get('CARGO_TARGET_DIR', 'target'))
    parent = root / target / 'draw-options'
    parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=parent) as td:
        tmp = pathlib.Path(td)
        here = tmp if args.out is None else args.out.resolve()
        if args.out is not None:
            here.mkdir(parents=True)
        run(args, here, tmp)
        if args.out is not None:
            print('Đã ghi kết quả tại', here)


if __name__ == '__main__':
    main()
