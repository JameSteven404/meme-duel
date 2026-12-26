"""Tìm, tải và xếp ảnh meme lên tấm chọn. Người hoặc agent chỉ nhìn tấm và ghi số.

  python scripts/memes/find.py search dot-2.tsv        tải ứng viên, dựng tấm chọn
  python scripts/memes/find.py take dot-2.chon.txt     cất các số đã chọn vào kho
  python scripts/memes/find.py drop <thư mục>          cất ảnh lưu bằng tay; tên tệp là tên meme

Mỗi dòng danh sách, cách nhau bằng tab:  id  tên  từ khoá 1|từ khoá 2  cờ
Cờ (cách nhau bằng dấu cách): video = tìm cả clip YouTube, bia = lấy ảnh bìa YouTube trước (hợp meme Việt), still = chỉ ảnh tĩnh, person = có người thật.
Mỗi dòng tệp chọn:  id số [giây bắt đầu] [số giây]     hoặc  id -   (không có ảnh đạt)
Ứng viên nằm ở MEME_INBOX (mặc định E:/MemeDuel/inbox). Chạy lại thì bỏ qua meme đã tìm.
Trang nào chặn thì bỏ qua: script không đăng nhập, không lách.
"""
import argparse, html, json, os, re, shutil, subprocess, sys, tempfile, threading, time, unicodedata, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

import store

AGENT = {'User-Agent': 'meme-store/1.0 (generic client)'}
HOSTS = {'giphy.com', 'i.giphy.com', 'tenor.com', 'media.tenor.com', 'imgflip.com', 'i.imgflip.com', 'commons.wikimedia.org', 'upload.wikimedia.org', 'i.ytimg.com'}
MAX_BYTES, EACH, CLIP = 15 << 20, 7, 20
YTDLP = os.environ.get('YTDLP') or shutil.which('yt-dlp') or 'E:/MemeDuel/tools/bin/yt-dlp.exe'
gate = {h: threading.Semaphore(1 if 'wikimedia' in h else 3) for h in HOSTS}
tube = threading.Semaphore(2)


def inbox():
    return Path(os.environ.get('MEME_INBOX', 'E:/MemeDuel/inbox'))


def allowed(url):
    u = urllib.parse.urlsplit(url)
    return u.scheme == 'https' and u.hostname in HOSTS and u.port in (None, 443)


class Stay(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, url):
        if not allowed(url):
            raise urllib.error.URLError('chuyển hướng ra ngoài danh sách trang')
        return super().redirect_request(req, fp, code, msg, headers, url)


web = urllib.request.build_opener(Stay)


def get(url, limit=4 << 20):
    if not allowed(url):
        raise urllib.error.URLError('trang ngoài danh sách')
    ask = urllib.request.Request(url, headers=AGENT)
    with gate[urllib.parse.urlsplit(url).hostname]:
        if 'wikimedia' in url:
            time.sleep(1)
        for left in (2, 1, 0):  # rớt kết nối hoặc trang báo bận thì chờ rồi hỏi lại; trang từ chối thì thôi
            try:
                r = web.open(ask, timeout=30)
                break
            except OSError as e:
                code = getattr(e, 'code', None)
                wait = (getattr(e, 'headers', None) or {}).get('Retry-After') or '3'
                if not left or code not in (None, 429) or not wait.isdigit() or int(wait) > 60:
                    raise
                time.sleep(int(wait))
        with r:
            data = r.read(limit + 1)
    if len(data) > limit:
        raise urllib.error.URLError('tệp quá lớn')
    return data


def read_giphy(page):
    out = []
    for part in page.replace('\\"', '"').split('"type":"gif","id":"')[1:]:
        key = re.match(r'\w+', part)
        rating, title, user = (re.search(rf'"{k}":"([^"]*)"', part) for k in ('rating', 'title', 'username'))
        if key and rating and rating[1] in ('y', 'g', 'pg'):
            out.append({'source': f'https://i.giphy.com/media/{key[0]}/giphy.gif', 'page': f'https://giphy.com/gifs/{key[0]}',
                        'author': user[1] if user else '', 'title': title[1] if title else ''})
    return out


def read_tenor(page):
    out = []
    for link, key, name, alt in re.findall(r'<a href="(/view/[^"]+)".*?src="https://media\.tenor\.com/([\w-]{11})AAAAM/([^"/]+\.gif)"[^>]*?alt="([^"]*)"', page, re.S):
        out.append({'source': f'https://media.tenor.com/{key}AAAAC/{name}', 'page': 'https://tenor.com' + link, 'author': '', 'title': html.unescape(alt)})
    return out


def read_imgflip(page):
    out = []
    for box in page.split('class="mt-box"')[1:]:
        img, link = re.search(r'src="//i\.imgflip\.com/4/(\w+\.(?:jpg|png))"', box), re.search(r'<a title="([^"]*)" href="(/meme/[^"]+)"', box)
        if img and link:
            out.append({'source': 'https://i.imgflip.com/' + img[1], 'page': 'https://imgflip.com' + html.unescape(link[2]),
                        'author': '', 'title': html.unescape(link[1])})
    return out


def read_commons(text):
    out = []
    for p in json.loads(text).get('query', {}).get('pages', {}).values():
        i = p['imageinfo'][0]
        if i.get('mime') in ('image/jpeg', 'image/png', 'image/gif', 'image/webp') and i['size'] <= MAX_BYTES:
            who = re.sub(r'<[^>]+>', '', i.get('extmetadata', {}).get('Artist', {}).get('value', '')).strip()
            out.append({'source': i['url'].split('?')[0], 'page': i['descriptionurl'], 'author': who[:80], 'title': p['title']})
    return out


def pages(query, still):
    q = urllib.parse.quote(query)
    if not still:
        slug = urllib.parse.quote(query.replace(' ', '-'))
        yield 'tenor', read_tenor, f'https://tenor.com/search/{slug}-gifs', 3
        yield 'giphy', read_giphy, 'https://giphy.com/search/' + slug, 2
    yield 'imgflip', read_imgflip, 'https://imgflip.com/memesearch?q=' + q, 3
    yield 'commons', read_commons, ('https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6'
                                    f'&gsrlimit=4&prop=imageinfo&iiprop=url%7Csize%7Cmime%7Cextmetadata&gsrsearch={q}'), 2


def covers(query):
    """Ảnh bìa của các clip đầu bảng: nguồn ảnh tĩnh tốt nhất cho meme Việt."""
    with tube:
        run = subprocess.run([YTDLP, '--ignore-config', '--no-warnings', '--flat-playlist', '--print', '%(id)s\t%(channel)s\t%(title)s',
                              '--encoding', 'utf-8', f'ytsearch6:{query}'], capture_output=True, timeout=90)
    rows = [l.split('\t') for l in run.stdout.decode('utf8', 'replace').splitlines() if re.match(r'[\w-]{11}\t.*\t', l)]
    return [{'source': f'https://i.ytimg.com/vi/{i}/hq720.jpg', 'page': 'https://www.youtube.com/watch?v=' + i, 'author': who, 'title': title} for i, who, title in rows]


def videos(query, folder):
    """Hai đoạn YouTube ngắn, chỉ tải CLIP giây đầu."""
    with tube:
        run = subprocess.run([YTDLP, '--ignore-config', '--no-warnings', '--no-playlist', '--match-filters', 'duration<=180', '--max-downloads', '2',
                              '-f', 'bv*[height<=480][height>=240]/b[height<=480]', '--download-sections', f'*0-{CLIP}', '--max-filesize', '30M',
                              '--print', 'after_move:%(id)s\t%(channel)s\t%(title)s\t%(filepath)s', '-o', str(folder / 'yt-%(id)s.%(ext)s'),
                              '--encoding', 'utf-8', f'ytsearch5:{query}'], capture_output=True, timeout=240)
    out, err = (b.decode('utf8', 'replace') for b in (run.stdout, run.stderr))
    rows = [l.split('\t') for l in out.splitlines() if l.count('\t') == 3]
    return [{'source': 'https://www.youtube.com/watch?v=' + i, 'page': 'https://www.youtube.com/watch?v=' + i, 'author': who, 'title': title, 'file': f, 'video': True}
            for i, who, title, f in rows], '' if rows else (err.strip().splitlines() or ['không có clip hợp'])[-1][:120]


def frames(row, n=4):
    if row.get('video'):
        out = []
        with tempfile.TemporaryDirectory() as d:
            subprocess.run(['ffmpeg', '-v', 'error', '-i', row['file'], '-vf', f'fps={n}/{CLIP},scale=200:-2', '-frames:v', str(n), f'{d}/%d.png'], check=False)
            for p in sorted(Path(d).glob('*.png')):
                out.append(Image.open(p).convert('RGB'))
        return out
    with Image.open(row['file']) as im:
        total, out = getattr(im, 'n_frames', 1), []
        for k in range(min(n, total)):
            im.seek(k * total // min(n, total))
            out.append(im.convert('RGBA'))
        return [Image.alpha_composite(Image.new('RGBA', i.size, '#777'), i).convert('RGB') for i in out]


def search(item):
    folder = inbox() / item['id']
    done = folder / 'ung-vien.json'
    if done.exists():
        return json.loads(done.read_text(encoding='utf8'))
    folder.mkdir(parents=True, exist_ok=True)
    found, seen, notes = [], [], []
    for query in item['queries']:
        for site, read, url, most in [('bia', None, query, 4)] * ('bia' in item['flags']) + list(pages(query, 'still' in item['flags'])):
            try:
                rows = read(get(url).decode('utf8', 'replace')) if read else covers(url)
            except (OSError, ValueError, KeyError, subprocess.SubprocessError) as e:
                notes.append(f'{site}: {e}')
                continue
            kept = 0
            for row in rows[:most * 2]:
                if kept == most or len(found) >= EACH:
                    break
                if any(row['source'] == r['source'] for r in found):
                    continue
                raw = folder / f'{site}-{len(found) + 1}'
                try:
                    raw.write_bytes(get(row['source'], MAX_BYTES))
                    info = store.look(raw)
                except (OSError, ValueError):
                    raw.unlink(missing_ok=True)
                    continue
                if any(bin(int(info['look'], 16) ^ s).count('1') <= 4 for s in seen):
                    raw.unlink()
                    continue
                seen.append(int(info['look'], 16))
                file = raw.with_suffix(info['ext'])
                raw.replace(file)
                found.append({**row, 'file': file.as_posix(), 'size': f"{info['width']}x{info['height']}", 'secs': info['ms'] / 1000})
                kept += 1
    if 'video' in item['flags'] or not found:
        try:
            more, why = videos(item['queries'][0], folder)
            found = found[:EACH - len(more)] + more
            if why:
                notes.append('youtube: ' + why)
        except (OSError, subprocess.SubprocessError) as e:
            notes.append(f'youtube: {type(e).__name__}')
    out = {**item, 'found': found, 'notes': notes}
    done.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf8')
    return out


def safely(item):
    try:
        return search(item)
    except Exception as e:  # một meme hỏng không được kéo sập cả đợt; lần chạy sau sẽ thử lại
        return {**item, 'found': [], 'notes': [f'{type(e).__name__}: {e}'[:120]]}


def sheet(rows, path):
    big, small = (ImageFont.truetype('arialbd.ttf', 17), ImageFont.truetype('arial.ttf', 13)) if os.name == 'nt' else (ImageFont.load_default(),) * 2
    im = Image.new('RGB', (EACH * 200, len(rows) * 224), 'white')
    d = ImageDraw.Draw(im)
    for r, row in enumerate(rows):
        top = r * 224
        d.rectangle((0, top, im.width, top + 22), fill='#222')
        d.text((6, top + 2), f"{row['id']}   ({row['name']})", 'white', big)
        for c, cand in enumerate(row['found']):
            pics = frames(cand)
            w = 200 if len(pics) == 1 else 100
            for k, p in enumerate(pics):
                p.thumbnail((w - 2, w - 2))
                im.paste(p, (c * 200 + k % 2 * 100 + 1, top + 23 + k // 2 * 100))
            tag = f"{c + 1}  " + ('CLIP' if cand.get('video') else f"{cand['size']}" + (f" {cand['secs']:.1f}s" if cand['secs'] else ''))
            d.rectangle((c * 200, top + 23, c * 200 + 12 + d.textlength(tag, small), top + 40), fill='#ffe14d')
            d.text((c * 200 + 5, top + 24), tag, 'black', small)
    im.save(path, quality=82)


def read_items(path):
    items = []
    for n, line in enumerate(Path(path).read_text(encoding='utf-8-sig').splitlines(), 1):
        if not line.strip() or line.startswith('#'):
            continue
        cells = (line.split('\t') + ['', ''])[:4]
        if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', cells[0]) or not cells[1].strip() or not cells[2].strip():
            sys.exit(f'Dòng {n} sai: cần id, tên, từ khoá')
        items.append({'id': cells[0], 'name': cells[1].strip(), 'queries': [q.strip() for q in cells[2].split('|') if q.strip()], 'flags': cells[3].split()})
    return items


def cut(row, start, secs, out):
    run = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(start), '-t', str(secs), '-i', row['file'], '-an', '-vf',
                          "fps=20,scale='if(gt(iw,ih),-2,360)':'if(gt(iw,ih),360,-2)':flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4",
                          str(out)], capture_output=True, text=True)
    if run.returncode:
        raise ValueError('không cắt được clip: ' + run.stderr.strip()[:120])


def take(path):
    kept = store.read_list()
    ok, bad = 0, []
    for line in Path(path).read_text(encoding='utf-8-sig').splitlines():
        cells = line.split('#')[0].split()
        if len(cells) < 2 or cells[1] == '-':
            continue
        try:
            item = json.loads((inbox() / cells[0] / 'ung-vien.json').read_text(encoding='utf8'))
            if not 1 <= int(cells[1]) <= len(item['found']):
                raise ValueError('không có số này trên tấm chọn')
            row = item['found'][int(cells[1]) - 1]
            file = row['file']
            if row.get('video'):
                start, secs = float(cells[2]) if len(cells) > 2 else 0, float(cells[3]) if len(cells) > 3 else 4
                file = inbox() / cells[0] / 'cat.gif'
                cut(row, start, secs, file)
            kept[cells[0]] = store.add(argparse.Namespace(file=file, id=cells[0], name=item['name'], source=row['source'], page=row['page'],
                                                          author=row['author'], person='person' in item['flags'], sound=None), kept)
            ok += 1
        except (OSError, ValueError) as e:
            bad.append(f'{cells[0]}: {e}')
    store.write_list(kept)
    print(f'Đã cất {ok}.', *bad, sep='\n')


def slug(name):
    plain = unicodedata.normalize('NFD', name.casefold().replace('đ', 'd')).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', plain).strip('-')


def drop(folder):
    kept, ok, bad = store.read_list(), 0, []
    for file in sorted(p for p in Path(folder).iterdir() if p.is_file()):
        key = slug(file.stem)
        try:
            if key in kept:
                raise ValueError(f'đã có {key} trong kho')
            kept[key] = store.add(argparse.Namespace(file=file, id=key, name=file.stem, source='tay', page='tay', author='', person=False, sound=None), kept)
            ok += 1
        except (OSError, ValueError) as e:
            bad.append(f'{file.name}: {e}')
    store.write_list(kept)
    print(f'Đã cất {ok}.', *bad, sep='\n')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('do', choices=('search', 'take', 'drop'))
    ap.add_argument('file')
    a = ap.parse_args()
    if a.do == 'take':
        return take(a.file)
    if a.do == 'drop':
        return drop(a.file)
    kept = store.read_list()
    items = [i for i in read_items(a.file) if i['id'] not in kept]
    with ThreadPoolExecutor(8) as pool:
        rows = list(pool.map(safely, items))
    have = [r for r in rows if r['found']]
    for k in range(0, len(have), 6):
        path = inbox() / f'{Path(a.file).stem}-{k // 6 + 1}.jpg'
        sheet(have[k:k + 6], path)
        print(path.as_posix())
    print(f'{len(have)}/{len(rows)} meme có ứng viên. Thiếu:', ', '.join(r['id'] for r in rows if not r['found']) or 'không')
    trouble = {}
    for r in rows:
        for n in r['notes']:
            trouble[n] = trouble.get(n, 0) + 1
    for n, c in sorted(trouble.items(), key=lambda x: -x[1])[:5]:
        print(f'  {c}× {n}')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    sys.stderr.reconfigure(encoding='utf8')
    main()
