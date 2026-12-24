"""Kho ảnh meme: nhận một ảnh hoặc GIF, kiểm rồi cất vào kho riêng ở ổ E.

  python scripts/memes/store.py add <file> --id popcat --name Popcat --source <url> --page <url> [--author ..] [--person] [--sound <file>]
  python scripts/memes/store.py check
  python scripts/memes/store.py list

Kho nằm ở MEME_STORE (mặc định E:/MemeDuel/assets). Kho công khai chỉ giữ danh sách nguồn ở arena/data/memes.json.
"""
import argparse, hashlib, json, os, re, shutil, sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
LIST = ROOT / 'arena/data/memes.json'
KINDS = {'JPEG': '.jpg', 'PNG': '.png', 'WEBP': '.webp', 'GIF': '.gif'}
MIN_STILL, MIN_MOVING = 400, 200  # cạnh ngắn, px: dưới mức này lên mặt bài sẽ vỡ
Image.MAX_IMAGE_PIXELS = 60_000_000


def store():
    return Path(os.environ.get('MEME_STORE', 'E:/MemeDuel/assets'))


def read_list(path=LIST):
    return json.loads(path.read_text(encoding='utf8')) if path.exists() else {}


def write_list(seen, path=LIST):
    path.write_text(json.dumps(dict(sorted(seen.items())), ensure_ascii=False, indent=1) + '\n', encoding='utf8', newline='\n')


def look(path):
    """Giải mã thật cả tệp; ném ValueError nếu hỏng hoặc quá nhỏ."""
    try:
        with Image.open(path) as im:
            form, size, frames, ms = im.format, im.size, getattr(im, 'n_frames', 1), 0
            if form not in KINDS:
                raise ValueError(f'định dạng {form} chưa nhận')
            for i in range(frames):
                im.seek(i)
                im.load()
                ms += im.info.get('duration', 0) if frames > 1 else 0
                if i == frames // 2:
                    small = im.convert('L').resize((9, 8), Image.Resampling.LANCZOS)
    except (OSError, SyntaxError, Image.DecompressionBombError) as e:
        raise ValueError(f'không đọc được ảnh: {e}') from e
    need = MIN_MOVING if frames > 1 else MIN_STILL
    if min(size) < need:
        raise ValueError(f'ảnh {size[0]}x{size[1]} nhỏ hơn {need}px')
    p = small.tobytes()
    bits = ''.join('1' if p[r * 9 + c] > p[r * 9 + c + 1] else '0' for r in range(8) for c in range(8))
    return {'ext': KINDS[form], 'width': size[0], 'height': size[1], 'frames': frames, 'ms': ms,
            'look': f'{int(bits, 2):016x}', 'sha256': hashlib.sha256(Path(path).read_bytes()).hexdigest()}


def twin(seen, info, own):
    for key, row in seen.items():
        if key == own:
            continue
        if row['sha256'] == info['sha256']:
            return key
        # shortcut: hash 64 bit chỉ bắt ảnh gần y hệt, cùng meme khác khung vẫn lọt; người duyệt mắt.
        if bin(int(row['look'], 16) ^ int(info['look'], 16)).count('1') <= 4:
            return key
    return None


def add(a, seen):
    if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', a.id):
        raise ValueError('id chỉ gồm chữ thường không dấu, số và gạch nối')
    if a.source != 'tay' and not (re.match(r'https?://', a.source) and re.match(r'https?://', a.page)):
        raise ValueError('cần địa chỉ tệp và trang nguồn')
    fold = lambda s: ' '.join(s.casefold().split())
    clash = next((k for k, r in seen.items() if k != a.id and fold(r['name']) == fold(a.name)), None)
    if clash:
        raise ValueError(f'trùng tên với {clash}')
    info = look(a.file)
    same = twin(seen, info, a.id)
    if same:
        raise ValueError(f'trùng ảnh với {same}')
    if a.sound and not Path(a.sound).is_file():
        raise ValueError(f'không thấy tệp âm {a.sound}')
    folder = store() / 'memes' / a.id
    folder.mkdir(parents=True, exist_ok=True)
    files = {'art': (a.file, info.pop('ext'))}
    if a.sound:
        files['sound'] = (a.sound, Path(a.sound).suffix.lower())
    # Chép xong hết rồi mới thay, để lỗi giữa chừng không làm mất tệp cũ.
    for part, (src, ext) in files.items():
        shutil.copyfile(src, folder / f'moi-{part}{ext}')
    for part, (_, ext) in files.items():
        (folder / f'moi-{part}{ext}').replace(folder / f'{part}{ext}')
        for old in folder.glob(f'{part}.*'):
            if old.name != f'{part}{ext}':
                old.unlink()
    path = {part: f'memes/{a.id}/{part}{ext}' for part, (_, ext) in files.items()}
    row = {'name': a.name, 'file': path['art'], 'moving': info['frames'] > 1, **info,
           'source': a.source, 'page': a.page, 'author': a.author or 'chưa rõ', 'person': a.person}
    if a.sound:
        row['sound'] = path['sound']
    return row


def check(seen):
    bad = []
    for key, row in seen.items():
        f = store() / row['file']
        if not f.is_file():
            bad.append(f'{key}: thiếu tệp')
        elif hashlib.sha256(f.read_bytes()).hexdigest() != row['sha256']:
            bad.append(f'{key}: tệp đã đổi')
    return bad


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    sub = ap.add_subparsers(dest='do', required=True)
    p = sub.add_parser('add')
    p.add_argument('file')
    for k in ('id', 'name', 'source', 'page'):
        p.add_argument('--' + k, required=True)
    p.add_argument('--author', default='')
    p.add_argument('--sound')
    p.add_argument('--person', action='store_true', help='có người thật, chờ duyệt riêng')
    sub.add_parser('check')
    sub.add_parser('list')
    a = ap.parse_args()
    seen = read_list()
    if a.do == 'add':
        try:
            seen[a.id] = add(a, seen)
        except ValueError as e:
            sys.exit(f'TỪ CHỐI {a.id}: {e}')
        write_list(seen)
        print('ĐÃ CẤT', a.id, seen[a.id]['width'], 'x', seen[a.id]['height'], seen[a.id]['frames'], 'khung')
    elif a.do == 'check':
        bad = check(seen)
        print('\n'.join(bad) or f'Đủ {len(seen)} meme')
        sys.exit(bool(bad))
    else:
        for k, r in seen.items():
            print(k, '|', r['name'], '|', 'GIF' if r['moving'] else 'tĩnh', '|', r['page'])


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    sys.stderr.reconfigure(encoding='utf8')
    main()
