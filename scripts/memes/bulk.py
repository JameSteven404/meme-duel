"""Tải nhiều meme theo chủ đề vào kho dự trữ. Chỉ cất ảnh và nguồn, không thêm lá.

  python scripts/memes/bulk.py get arena/data/meme-lists/kho-du-tru.tsv --want 2000     tải tiếp tới khi đủ số
  python scripts/memes/bulk.py sheet                                                   dựng tấm xem, mỗi ảnh một số
  python scripts/memes/bulk.py reject <số> <số> ...                                    chuyển ảnh hỏng vào loai/

Kho nằm ở MEME_RESERVE (mặc định E:/MemeDuel/du-tru). Mỗi ảnh một dòng trong nguon.jsonl.
Script loại ảnh nhỏ, mờ, nhiễu và trùng. Watermark thì người xem tấm rồi loại bằng số.
"""
import argparse, itertools, json, os, sys, threading, urllib.error, uuid
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

import find, store

STILL, MOVING = 480, 240  # cạnh ngắn, px
BLUR, NOISE = 25, 14      # dưới BLUR là mờ, trên NOISE là nhiễu hạt
PER_QUERY = 14


def home():
    return Path(os.environ.get('MEME_RESERVE', 'E:/MemeDuel/du-tru'))


def grade(im):
    """(độ nét, độ nhiễu) của một khung, đo ở cạnh dài 480 để ảnh to nhỏ so được với nhau."""
    im = im.convert('L')
    im.thumbnail((480, 480))
    a = np.asarray(im, float)
    lap = a[:-2, 1:-1] + a[2:, 1:-1] + a[1:-1, :-2] + a[1:-1, 2:] - 4 * a[1:-1, 1:-1]
    # Nhiễu đo ở phần tư ảnh phẳng nhất: nét vẽ và chữ không bị tính là nhiễu.
    h, w = (lap.shape[0] // 8) * 8, (lap.shape[1] // 8) * 8
    blocks = lap[:h, :w].reshape(h // 8, 8, w // 8, 8).std(axis=(1, 3)).ravel()
    return float(lap.var()), float(np.percentile(blocks, 25))


def judge(path):
    info = store.look(path)
    short, need = min(info['width'], info['height']), MOVING if info['frames'] > 1 else STILL
    if short < need:
        raise ValueError('nhỏ')
    with Image.open(path) as im:
        im.seek(info['frames'] // 2)
        sharp, noise = grade(im)
    if sharp < BLUR:
        raise ValueError('mờ')
    if noise > NOISE:
        raise ValueError('nhiễu')
    return {**info, 'sharp': round(sharp), 'noise': round(noise, 1)}


def rows():
    p = home() / 'nguon.jsonl'
    return [json.loads(l) for l in p.read_text(encoding='utf8').splitlines()] if p.exists() else []


def topics(path):
    out = []
    for line in Path(path).read_text(encoding='utf8').splitlines():
        if line.strip() and not line.startswith('#'):
            name, words = line.split('\t')
            out.append([(name, w) for w in words.split('|')])
    # Xen kẽ các chủ đề để dừng giữa chừng vẫn đủ mặt.
    return [q for turn in itertools.zip_longest(*out) for q in turn if q]


def get(path, want):
    root = home()
    root.mkdir(parents=True, exist_ok=True)
    kept, lock, drops, log = rows(), threading.Lock(), {}, (root / 'nguon.jsonl').open('a', encoding='utf8')
    urls = {r['source'] for r in kept}
    looks = [int(r['look'], 16) for r in kept + list(store.read_list().values())]
    count = [len(kept)]
    next_id = [max((r['id'] for r in kept), default=0)]

    def note(why):
        with lock:
            drops[why] = drops.get(why, 0) + 1

    def one(job):
        topic, query = job
        if count[0] >= want:
            return
        for site, read, url, _ in find.pages(query, False):
            if site == 'commons':
                continue
            try:
                found = read(find.get(url).decode('utf8', 'replace'))
            except (OSError, ValueError, KeyError) as e:
                note(f'{site} {getattr(e, "code", type(e).__name__)}')
                continue
            good = 0
            for row in found:
                with lock:
                    if count[0] >= want:
                        return
                    if row['source'] in urls:
                        continue
                    urls.add(row['source'])
                if good >= PER_QUERY:
                    break
                raw = root / f'tam-{uuid.uuid4().hex}'
                try:
                    raw.write_bytes(find.get(row['source'], find.MAX_BYTES))
                    info = judge(raw)
                except (OSError, ValueError, EOFError) as e:
                    note(('nhỏ' if 'nhỏ hơn' in str(e) else str(e)[:24]) if type(e) is ValueError else type(e).__name__)
                    raw.unlink(missing_ok=True)
                    continue
                with lock:
                    if any((int(info['look'], 16) ^ s).bit_count() <= 4 for s in looks):
                        drops['trùng'] = drops.get('trùng', 0) + 1
                        raw.unlink()
                        continue
                    looks.append(int(info['look'], 16))
                    next_id[0] += 1
                    n = next_id[0]
                    file = f"{topic}/{n:05d}{info.pop('ext')}"
                    (root / topic).mkdir(exist_ok=True)
                    raw.replace(root / file)
                    log.write(json.dumps({'id': n, 'topic': topic, 'query': query, 'file': file, **row, **info}, ensure_ascii=False) + '\n')
                    log.flush()
                    count[0] += 1
                    good += 1

    with ThreadPoolExecutor(8) as pool:
        list(pool.map(one, topics(path)))
    log.close()
    by = {}
    for r in rows():
        by[r['topic']] = by.get(r['topic'], 0) + 1
    print(f'có {count[0]}/{want} ảnh ở {root}')
    print('theo chủ đề:', by)
    print('đã loại:', dict(sorted(drops.items(), key=lambda x: -x[1])))


def sheet(job, cols=10):
    path, part = job
    font = find.ImageFont.truetype('arialbd.ttf', 15) if os.name == 'nt' else find.ImageFont.load_default()
    im = Image.new('RGB', (cols * 190, -(-len(part) // cols) * 190), '#333')
    d = find.ImageDraw.Draw(im)
    for k, r in enumerate(part):
        x, y = k % cols * 190, k // cols * 190
        pic = find.frames({'file': str(home() / r['file'])}, 2)[-1]
        pic.thumbnail((186, 186))
        im.paste(pic, (x + 2, y + 2))
        d.rectangle((x + 2, y + 2, x + 50, y + 20), fill='#ffe14d')
        d.text((x + 4, y + 3), str(r['id']), 'black', font)
    im.save(path, quality=80)


def sheets(size=80):
    out = home() / 'tam-xem'
    out.mkdir(exist_ok=True)
    for old in out.glob('*.jpg'):
        old.unlink()
    live = [r for r in rows() if (home() / r['file']).exists()]
    jobs = [(out / f'{s // size + 1:03d}.jpg', live[s:s + size]) for s in range(0, len(live), size)]
    with ProcessPoolExecutor(8) as pool:
        list(pool.map(sheet, jobs))
    print(f'{len(live)} ảnh, tấm xem ở {out}')


def reject(ids):
    away = home() / 'loai'
    away.mkdir(exist_ok=True)
    n = 0
    for r in rows():
        f = home() / r['file']
        if r['id'] in ids and f.exists():
            f.replace(away / f.name)
            n += 1
    print(f'đã chuyển {n} ảnh vào {away}')


def main():
    sys.stdout.reconfigure(encoding='utf8')
    a = argparse.ArgumentParser()
    sub = a.add_subparsers(dest='do', required=True)
    p = sub.add_parser('get')
    p.add_argument('list')
    p.add_argument('--want', type=int, default=2000)
    sub.add_parser('sheet')
    sub.add_parser('reject').add_argument('ids', type=int, nargs='+')
    a = a.parse_args()
    get(a.list, a.want) if a.do == 'get' else sheets() if a.do == 'sheet' else reject(set(a.ids))


if __name__ == '__main__':
    main()
