"""Đo bốn cách chặn vòng rút phép ở lượt đầu. Chỉ ghi bản thử vào target/, không đổi dữ liệu lá thật."""
import copy, glob, json, os, pathlib, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

root = pathlib.Path(__file__).resolve().parents[2]
rows = [json.loads(l) for l in (root / 'arena/data/effects.jsonl').read_text('utf8').splitlines() if l.strip()]
by = {r['code']: r for r in rows}
free = ('AH-20 BD10 BR-16 CW25 CS15 CS20 GI19 AE-18 N21 MC10 N8 PT2 MX17 US19 NG21 PK2 RL16 RL18 RL19 '
        'CP45 CP33 DD28 TL-04 TL-05 TL-09 TN10').split()
capped = 'BD4 BD17 F1-12 F1-16 AE-19 TN11 MN15 NR21 NG9 SV-14 MM-16 TG-16 CP25'.split()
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


def decks():
    yield f'ba-ban={pieces} RL16*2 ' + ' '.join(c + '*3' for c in 'BD10 BR-16 CW25 AE-18 N21 PT2 NG21 RL19 TN10 DD28 CS20'.split())
    yield f'ten-khac={pieces} ' + ' '.join(free + capped[:9])
    for t in sorted({by[c]['theme'] for c in free} - {neutral}):
        low = [r for r in rows if r['theme'] == t and r['type'] in ('effect', 'normal', 'tuner') and r.get('level', 9) <= 4]
        low.sort(key=lambda r: -(('"draw"' in json.dumps(r)) + ('to_hand' in json.dumps(r))))
        low = [r['code'] + '*3' for r in low]
        draw = [c + '*3' for c in free if by[c]['theme'] in (neutral, t)]
        yield f"{t}={pieces} " + ' '.join(draw + low[:4] + capped + low[4:])


def main():
    here = root / 'target/draw-options'
    here.mkdir(parents=True, exist_ok=True)
    subprocess.run('cargo test --locked --release -p meme-duel-core --lib --no-run'.split(), cwd=root, check=True)
    exe = max(glob.glob(str(root / 'target/release/build/meme-duel-core/*/out/meme_duel_core-*.exe')), key=os.path.getmtime)
    plans = {'như hiện nay': (0, 0), 'mỗi tên một lần mỗi lượt': (1, 0), 'phải có quái cùng tộc': (0, 1), 'cả hai': (1, 1)}

    def run(item):
        i, (name, how) = item
        pool = here / f'{i}.jsonl'
        pool.write_text(variant(*how), 'utf8')
        env = os.environ | {'MEME_POOL': str(pool), 'MEME_RUSH': '\n'.join(decks()), 'MEME_AUDIT_OPENINGS': os.getenv('MEME_AUDIT_OPENINGS', '1950')}
        p = subprocess.run([exe, 'draw_loop_options', '--ignored', '--nocapture'], env=env, capture_output=True, encoding='utf8')
        lines = [l[3:] for l in p.stdout.splitlines() if l.startswith('KQ ')]
        return name, p.returncode or len(lines) != len(list(decks())), lines, p.stderr
    bad = 0
    with ThreadPoolExecutor(4) as jobs:
        for name, failed, lines, err in jobs.map(run, enumerate(plans.items())):
            print(f'== {name}', *lines, sep='\n')
            if failed:
                bad = 1
                print('HỎNG', err[-800:])
    sys.exit(bad)


if __name__ == '__main__':
    main()
