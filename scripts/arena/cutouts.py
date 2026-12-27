"""Tách nhân vật khỏi nền trên từng khung hình của lá GIF, để cảnh triệu hồi cho nhân vật nhảy ra khỏi lá bài.
Lá ảnh tĩnh không có trong đây: ảnh tĩnh đứng yên hoàn toàn.

  E:/MemeDuel/tools/venv-cutout/Scripts/python.exe scripts/arena/cutouts.py [mã lá ...]   tách, lưu vào kho riêng
  ... scripts/arena/cutouts.py --sheet <ảnh.jpg>                                            xếp hình đã tách để soát mắt
  ... scripts/arena/cutouts.py --pack                                                       đóng gói cho game, bỏ lá ghi trong arena/data/cutouts.json

Không vẽ thêm, không sửa người trong ảnh: chỉ bỏ nền.
"""
import hashlib, io, json, os, sys
from pathlib import Path

os.environ.setdefault("U2NET_HOME", "E:/MemeDuel/tools/models")
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parents[2]
MOTION = ROOT / "unity/MemeDuel/Assets/StreamingAssets/Motion"
STORE = Path(os.environ.get("MEME_ASSETS", "E:/MemeDuel/assets")) / "cutouts-gif"
PLAN = json.loads((ROOT / "arena/data/cutouts.json").read_text("utf8"))
# Nền phẳng thì lấy theo màu, sạch và nhanh hơn mô hình.
WHITE, GREEN = {"MM-02", "MM-03", "MM-06", "HY2"}, {"AE-04"}


def frames(path):
    data, at, out = Path(path).read_bytes(), 0, []
    while (end := data.find(b"\xff\xd9", at)) >= 0:
        out.append(Image.open(io.BytesIO(data[at:end + 2])).convert("RGB"))
        at = end + 2
    return out


def keyed(code, art):
    rgb = np.asarray(art, float)
    if code in GREEN:
        spill = rgb[..., 1] - np.maximum(rgb[..., 0], rgb[..., 2])
        return np.clip((46 - spill) / 26, 0, 1)
    far = np.abs(rgb - 253).max(-1)
    # Chỉ phần trắng nối với mép ảnh mới là nền: ngực trắng của mèo phải ở lại.
    label, _ = nd.label(far < 26)
    rim = np.unique(np.concatenate([label[0], label[:, 0], label[:, -1]]))
    ground = np.isin(label, rim[rim > 0])
    soft = np.clip(far / 60, 0, 1)
    return np.where(nd.binary_dilation(ground, iterations=2), np.where(ground, 0, soft), 1.0)


def cut(code):
    to = STORE / code
    to.mkdir(parents=True, exist_ok=True)
    session, last, alpha, made = None, None, None, 0
    for n, art in enumerate(frames(MOTION / f"{code}.mjpg")):
        now = np.asarray(art.resize((120, 120)), float)
        # GIF giữ một hình trong nhiều nhịp: hình y nguyên thì dùng lại.
        if last is None or np.abs(now - last).mean() > 1.1:
            if code in WHITE | GREEN:
                alpha = keyed(code, art)
            else:
                from rembg import new_session, remove
                session = session or new_session("birefnet-general-lite", providers=["CPUExecutionProvider"])
                alpha = np.asarray(remove(art, session=session, only_mask=True).convert("L"), float) / 255
            last, made = now, made + 1
        Image.fromarray((alpha * 255).astype(np.uint8)).save(to / f"{n:03}.png")
    print(code, n + 1, "khung ·", made, "lần tách", flush=True)


PAD, CLIP = 30, 480  # Khớp với Prints.CutoutPad trong Breakout.cs
OUT = ROOT / "unity/MemeDuel/Assets/StreamingAssets/Cutout"


def figure(code):
    """Từng khung: màu và độ trong của nhân vật, đã bỏ mảnh vụn rời."""
    for n, art in enumerate(frames(MOTION / f"{code}.mjpg")):
        first, end = PLAN["keep"].get(code, (0, 999))
        if not first <= n < end:
            continue
        alpha = np.asarray(Image.open(STORE / code / f"{n:03}.png"), float) / 255
        alpha = np.clip((alpha - .08) / .84, 0, 1)
        label, count = nd.label(alpha > .5)
        if count:
            sizes = np.bincount(label.ravel(), minlength=count + 1)[1:]
            keep = np.isin(label, 1 + np.flatnonzero(sizes >= .03 * sizes.max()))
            alpha = alpha * nd.binary_dilation(keep, iterations=3)
        yield np.asarray(art, float) / 255, alpha


def sticker(code, art, alpha):
    """Nhân vật trên viền trắng, và đường bao gồm cả viền. Viền trắng nuốt màu nền cũ còn bám ở mép."""
    if code in GREEN:
        art = art.copy()
        art[..., 1] = np.minimum(art[..., 1], np.maximum(art[..., 0], art[..., 2]))
    art = np.pad(art, ((PAD, PAD), (PAD, PAD), (0, 0)), mode="edge")
    alpha = np.pad(alpha, PAD)
    far = nd.distance_transform_edt(alpha < .5)
    outline = np.clip(7.5 - far, 0, 1)
    inner = np.clip(alpha * 1.25 - .25, 0, 1)[..., None]
    return art * inner + (1 - inner), np.maximum(outline, alpha)


def jpeg(values):
    out = io.BytesIO()
    Image.fromarray((np.clip(values, 0, 1) * 255).astype(np.uint8)).convert("RGB").save(out, "JPEG", quality=88, subsampling=0)
    return out.getvalue()


def pack(code):
    shots, seen, edges, count = [], np.zeros((CLIP, CLIP)), np.zeros((3, CLIP)), 0
    for art, alpha in figure(code):
        solid = alpha > .5
        seen += solid
        edges += [solid[-3:].any(0), solid[:, :3].any(1), solid[:, -3:].any(1)]
        count += 1
        shots.append(b"".join(map(jpeg, sticker(code, art, alpha))))
    # Đoạn được giữ thì chạy tới rồi chạy lui, để chỗ nối không giật.
    if code in PLAN["keep"]:
        shots += shots[-2:0:-1]
    (OUT / f"{code}.mjpg").write_bytes(b"".join(shots))
    # Chỗ nhân vật có mặt ở ít nhất vài khung, tính theo ô đã nới viền.
    body = seen >= min(3, count)
    ys, xs = np.flatnonzero(body.any(1)), np.flatnonzero(body.any(0))
    at = lambda v: round((float(v) + PAD) / (CLIP + 2 * PAD), 4)
    foot, left, right = (bool(line.sum() / count > .06 * CLIP) for line in edges)
    return dict(code=code, x0=at(xs[0]), y0=at(ys[0]), x1=at(xs[-1] + 1), y1=at(ys[-1] + 1), foot=foot, left=left, right=right)


def ready():
    return [d.name for d in sorted(STORE.iterdir()) if d.name not in PLAN["skip"] and (MOTION / f"{d.name}.mjpg").exists()
            and len(list(d.glob("*.png"))) == len(frames(MOTION / f"{d.name}.mjpg"))]


def pack_all():
    from concurrent.futures import ThreadPoolExecutor
    OUT.mkdir(parents=True, exist_ok=True)
    codes = ready()
    with ThreadPoolExecutor(6) as pool:
        figures = list(pool.map(pack, codes))
    # Thư mục này chỉ chứa thứ script này làm ra.
    for old in [*OUT.glob("*.mjpg"), *OUT.glob("*.png")]:
        if old.suffix == ".png" or old.stem not in codes:
            old.unlink()
    (OUT / "index.json").write_text(json.dumps(dict(figures=figures), indent=1) + "\n", "utf8")
    digest = lambda f: hashlib.sha256(f.read_bytes()).hexdigest()
    (ROOT / "arena/assets/cutouts.json").write_text(json.dumps(dict(
        clips={c: digest(MOTION / f"{c}.mjpg") for c in codes},
        files={f.name: digest(f) for f in sorted([*OUT.glob("*.mjpg"), OUT / "index.json"])}), indent=1) + "\n", "utf8")
    print("Nhân vật GIF ·", len(codes), "lá ·", sum(f.stat().st_size for f in OUT.glob("*.mjpg")) >> 20, "MB · bỏ", " ".join(PLAN["skip"]))


def sheet(path):
    S, W = 150, 10
    codes = [d.name for d in sorted(STORE.iterdir())]
    page = Image.new("RGB", (W * S, len(codes) * S), (255, 0, 200))
    pen, face = ImageDraw.Draw(page), ImageFont.truetype(str(ROOT / "arena/assets/fonts/BeVietnamPro-ExtraBold.ttf"), 15)
    for y, code in enumerate(codes):
        shots = list(zip(range(10 ** 6), figure(code))) if len(list((STORE / code).glob("*.png"))) == len(frames(MOTION / f"{code}.mjpg")) else []
        for x in range(W if shots else 0):
            art, alpha = shots[x * (len(shots) - 1) // (W - 1)][1]
            rgb, a = sticker(code, art, alpha)
            tile = Image.fromarray((np.dstack([rgb, a]).clip(0, 1) * 255).astype(np.uint8)).resize((S, S))
            page.paste(tile, (x * S, y * S), tile)
        pen.text((4, y * S + 4), code + ("  BỎ" if code in PLAN["skip"] else "" if shots else "  chưa đủ khung"), font=face, fill=(255, 255, 255), stroke_width=2, stroke_fill=(0, 0, 0))
    page.save(path, quality=88)
    print(len(codes), "lá", page.size)


def main():
    if sys.argv[1:2] == ["--sheet"]:
        return sheet(sys.argv[2])
    if sys.argv[1:2] == ["--pack"]:
        return pack_all()
    for code in sys.argv[1:] or [f.stem for f in sorted(MOTION.glob("*.mjpg")) if f.stem not in PLAN["skip"]]:
        cut(code)


main()
