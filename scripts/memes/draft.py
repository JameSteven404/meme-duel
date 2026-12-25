"""Kiểm và chạy thử bản nháp lá của một đợt meme, không thêm lá nào vào kho chơi.

  python scripts/memes/draft.py [check] [<bản nháp.jsonl>]      cú pháp, tên, "GIF là boss", trùng tên, trùng hiệu ứng
  python scripts/memes/draft.py play [<bản nháp.jsonl>] [--games 600]   ván ngẫu nhiên: hiệu ứng nào chưa từng lên chuỗi
  python scripts/memes/draft.py list                             viết lại bảng đọc được (.md) cạnh bản nháp
  python scripts/memes/draft.py test                             tự thử trình kiểm bằng vài dòng mẫu

Bản nháp mặc định là arena/data/meme-lists/dot-1.thiet-ke.jsonl. Chỉ bản mặc định bị đòi đủ mọi meme và bảng .md khớp.
Bảng từng lá của `play` nằm ở arena/out/draft-play.tsv.
"""
# shortcut: dựng trên bản sao lõi luật ở HEAD đặt ngoài cây làm việc, vì lõi đang được viết lại tại chỗ (bước 30).
# Xong bước 30 thì chuyển draft-rs/*.rs vào arena/core/examples/ và gọi thẳng `cargo run --example`.
import argparse, io, json, os, re, shutil, subprocess, sys, tarfile, tempfile, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
DRAFT = ROOT / 'arena/data/meme-lists/dot-1.thiet-ke.jsonl'
MEMES = ROOT / 'arena/data/memes.json'
POOL = 'arena/data/effects.jsonl'
WORK = Path(os.environ.get('MEME_DRAFT_WORK') or Path(tempfile.gettempdir()) / 'meme-duel-draft')
TIERS = ['siêu boss', 'boss', 'lớn', 'con', '-']


def git(*args):
    return subprocess.run(['git', *args], cwd=ROOT, check=True, capture_output=True).stdout


def build():
    """Chép lõi luật ở HEAD ra thư mục tạm, thêm hai trình kiểm, dựng debug. Trả về (thư mục nguồn, thư mục exe)."""
    WORK.mkdir(parents=True, exist_ok=True)
    lock, src = WORK / 'lock', WORK / 'src'
    for _ in range(900):  # agent khác đang dựng thì chờ
        try:
            lock.mkdir()
            break
        except FileExistsError:
            time.sleep(1)
    else:
        sys.exit(f'HỎNG: {lock} còn đó quá 15 phút. Không ai đang dựng thì xoá thư mục ấy.')
    try:
        mine = sorted((HERE / 'draft-rs').glob('*.rs'))
        # Bản nháp và danh sách meme đổi thì không cần dựng lại lõi.
        data = [l for l in git('ls-tree', 'HEAD', 'arena/data/').splitlines() if not l.endswith((b'meme-lists', b'memes.json'))]
        stamp = git('rev-parse', 'HEAD:Cargo.toml', 'HEAD:Cargo.lock', 'HEAD:arena/core') + b'\n'.join(data) + b''.join(p.read_bytes() for p in mine)
        if not (src / 'stamp').exists() or (src / 'stamp').read_bytes() != stamp:
            shutil.rmtree(src, ignore_errors=True)
            src.mkdir()
            with tarfile.open(fileobj=io.BytesIO(git('archive', 'HEAD', 'Cargo.toml', 'Cargo.lock', 'arena/core', 'arena/data'))) as tar:
                tar.extractall(src, filter='data')
            toml = src / 'Cargo.toml'
            text = re.sub(r'(?m)^default-members = .*\n', '', toml.read_text(encoding='utf8'))
            toml.write_text(re.sub(r'(?m)^members = .*$', 'members = ["arena/core"]', text), encoding='utf8')
            (src / 'arena/core/examples').mkdir(exist_ok=True)
            for p in mine:
                shutil.copy(p, src / 'arena/core/examples' / p.name)
            (src / 'stamp').write_bytes(stamp)
        cargo = ['cargo', 'build', '--quiet', '--manifest-path', str(src / 'Cargo.toml'), '-p', 'meme-duel-core', '--example', 'draft', '--example', 'live']
        run = subprocess.run(cargo, env={**os.environ, 'CARGO_TARGET_DIR': str(WORK / 'target')}, capture_output=True, text=True, encoding='utf8', errors='replace')
        if run.returncode:
            sys.exit('HỎNG: không dựng được trình kiểm\n' + run.stderr[-3000:])
        return src, WORK / 'target/debug/examples'
    finally:
        lock.rmdir()


def tool(name, *args):
    src, exe = build()
    args = [str(src / POOL) if a is POOL else str(a) for a in args]
    return subprocess.run([str(exe / name), *args], capture_output=True, text=True, encoding='utf8', errors='replace')


def render(table, source):
    """Bảng đọc được từ đầu ra của trình kiểm: mỗi dòng 15 cột cách nhau bằng tab."""
    rows = [l.split('\t') for l in table.splitlines() if l.strip()]
    cell = lambda s: s.replace('|', '\\|') or ' '
    new = sorted((r for r in rows if r[1] == 'mới'), key=lambda r: (r[9], TIERS.index(r[4]), r[2]))
    old = [r for r in rows if r[1] != 'mới']
    out = [f'# Bản nháp lá từ {source}', '',
           f'Tệp này do `python scripts/memes/draft.py list` viết. Đừng sửa tay: sửa `{source}` rồi chạy lại.',
           'Lời in do lõi luật sinh ra từ dữ liệu. Lá ở đây chưa có trong kho chơi.', '',
           f'## Lá mới ({len(new)})', '',
           '| Hệ | Lá | Bậc | Loại | Cấp | ATK/DEF | Ảnh | Lời in | Ý đùa |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- |']
    for r in new:
        stats = f'{r[7]}/{r[8]}' if int(r[6]) else ' '
        out.append('| ' + ' | '.join(cell(c) for c in [r[9], f'{r[3]} `{r[2]}`', r[4], r[5], r[6] if int(r[6]) else '', stats, ' '.join(r[10:12]).strip(), r[14], r[13]]) + ' |')
    out += ['', f'## Meme đã có lá trong kho ({len(old)})', '',
            'Ảnh của đợt này về tay lá ở cột "Lá đang có". Lá ở cột "Lá khác cùng meme" cần ảnh khác hoặc gộp lại.', '',
            '| Meme | Lá đang có | Bậc | Loại | Hệ | Ảnh | Lá khác cùng meme | Ghi chú |', '| --- | --- | --- | --- | --- | --- | --- | --- |']
    for r in old:
        out.append('| ' + ' | '.join(cell(c) for c in [r[0], f'{r[3]} `{r[2]}`', r[4], r[5], r[9], ' '.join(r[10:12]).strip(), r[12], r[13]]) + ' |')
    return '\n'.join(out) + '\n'


def check(draft):
    if not draft.exists():
        sys.exit(f'HỎNG: chưa có bản nháp {draft}')
    whole = draft.resolve() == DRAFT
    run = tool('draft', POOL, MEMES, draft, *(['--full'] if whole else []))
    bad = run.stderr.strip()
    page = draft.with_suffix('.md')
    if not run.returncode and whole and (not page.exists() or page.read_text(encoding='utf8') != render(run.stdout, draft.name)):
        run.returncode, bad = 1, f'HỎNG: {page.name} chưa khớp bản nháp, chạy `python scripts/memes/draft.py list`'
    print(bad)
    return run


def play(draft, games):
    if check(draft).returncode:
        return 1
    run = tool('live', POOL, draft, games)
    out = ROOT / 'arena/out'
    out.mkdir(exist_ok=True)
    (out / 'draft-play.tsv').write_text(run.stdout, encoding='utf8', newline='\n')
    print(run.stderr.strip())
    return run.returncode


def self_test():
    """Trình kiểm phải bắt đúng từng lỗi. Dùng hai meme có thật: popcat (GIF) và two-buttons (ảnh tĩnh)."""
    src, _ = build()
    memes = json.loads(MEMES.read_text(encoding='utf8'))
    wall = {'kind': 'static', 'do': [{'give': {'to': 'this', 'give': [{'no_destroy': 'battle'}]}}]}
    boss = {'code': 'T-1', 'name': memes['popcat']['name'], 'type': 'effect', 'theme': 'Trung lập', 'level': 7, 'atk': 2500, 'def': 2000, 'fx': [wall]}
    copy = next(json.loads(l) for l in (src / POOL).read_text(encoding='utf8').splitlines() if '"type":"effect"' in l and '"fx"' in l)
    cases = [
        ('lá boss có GIF qua được', {'meme': 'popcat', 'row': boss}, ''),
        ('GIF mà không phải boss', {'meme': 'popcat', 'row': {**boss, 'level': 4, 'atk': 1500}}, 'ảnh là GIF nên lá phải là boss'),
        ('tên khác memes.json', {'meme': 'popcat', 'row': {**boss, 'name': 'Tên Khác'}}, 'tên lá phải là'),
        ('tên của lá đang cất', {'meme': 'popcat', 'row': {**boss, 'name': 'Aura Farming'}}, 'với lá đang cất N7'),
        ('same_as trỏ mã lạ', {'meme': 'two-buttons', 'same_as': 'KHONG-CO'}, 'mã lạ KHONG-CO'),
        ('meme không có trong kho ảnh', {'meme': 'khong-co', 'same_as': copy['code']}, 'meme lạ'),
        ('chép hiệu ứng của lá cũ', {'meme': 'two-buttons', 'row': {**copy, 'code': 'T-2', 'name': memes['two-buttons']['name']}}, 'trùng hiệu ứng'),
    ]
    failed = 0
    with tempfile.TemporaryDirectory() as tmp:
        for name, line, want in cases:
            path = Path(tmp) / 'thu.jsonl'
            path.write_text(json.dumps(line, ensure_ascii=False) + '\n', encoding='utf8')
            run = tool('draft', POOL, MEMES, path)
            ok = (run.returncode == 0 and 'boss' in run.stdout) if not want else (run.returncode == 1 and want in run.stderr)
            if not ok:
                failed += 1
                print(f'HỎNG: {name}: mã thoát {run.returncode}, {run.stderr.strip()[:300]}')
    print(f'{len(cases) - failed}/{len(cases)} phép thử đạt')
    return 1 if failed else 0


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('do', nargs='?', default='check', choices=['check', 'play', 'list', 'test'])
    ap.add_argument('draft', nargs='?', type=Path, default=DRAFT)
    ap.add_argument('--games', type=int, default=600)
    a = ap.parse_args(argv)
    if a.do == 'test':
        return self_test()
    if a.do == 'play':
        return play(a.draft, a.games)
    if a.do == 'list':
        run = tool('draft', POOL, MEMES, a.draft, '--full')
        if run.returncode:
            print(run.stderr.strip())
            return 1
        a.draft.with_suffix('.md').write_text(render(run.stdout, a.draft.name), encoding='utf8', newline='\n')
    return check(a.draft).returncode


if __name__ == '__main__':
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding='utf8')
    sys.exit(main())
