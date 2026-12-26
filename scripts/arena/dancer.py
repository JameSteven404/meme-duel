"""Cắt vũ công trong GIF gốc khỏi nền đen và xếp 36 hình vào một tấm cho cảnh kết của bộ Vũ Công Người Brazil.

  E:/MemeDuel/tools/venv-cutout/Scripts/python.exe scripts/arena/dancer.py

Nguồn ở kho riêng (memes/ricardo-dance/art.gif). Không vẽ thêm, không sửa người trong hình: chỉ bỏ nền.
"""
import os, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageSequence
from scipy import ndimage as nd

ACROSS, DOWN, FRAMES = 8, 9, 36
BOX = (48, 0, 432, 270)  # phần khung hình vũ công có mặt


def cut(frame):
    rgb = np.array(frame.convert("RGB"))
    # Chỉ phần tối dính vào mép là nền. Tóc và bóng trên người ở bên trong nên còn nguyên.
    label, _ = nd.label(rgb.max(2) < 14)
    edge = np.unique(np.concatenate([label[0], label[:, 0], label[:, -1]]))
    solid = ~np.isin(label, edge[edge > 0])
    label, _ = nd.label(solid, np.ones((3, 3)))
    solid = label == 1 + np.argmax(np.bincount(label.ravel())[1:])
    solid = nd.binary_fill_holes(nd.binary_closing(np.pad(solid, 6, mode="edge"), np.ones((5, 5))))[6:-6, 6:-6]
    # Lùi vào một điểm để viền đen không theo ra.
    soft = np.clip(nd.gaussian_filter(np.pad(nd.binary_erosion(np.pad(solid, 6, mode="edge")).astype(float), 6, mode="edge"), .9)[12:-12, 12:-12] * 1.5 - .25, 0, 1)
    out = Image.fromarray(np.dstack([rgb, (soft * 255).astype(np.uint8)]), "RGBA").crop(BOX)
    return out.convert("RGB"), out.getchannel("A")


def main():
    store = Path(os.environ.get("MEME_ASSETS", "E:/MemeDuel/assets"))
    frames = [cut(f) for f in ImageSequence.Iterator(Image.open(store / "memes/ricardo-dance/art.gif"))]
    if len(frames) != FRAMES:
        sys.exit(f"GIF có {len(frames)} hình, cần {FRAMES}")
    w, h = frames[0][0].size
    # 36 ô màu rồi 36 ô cho biết chỗ nào có người: JPEG không giữ được độ trong. Shader Festival đọc đúng thứ tự này.
    sheet = Image.new("RGB", (w * ACROSS, h * DOWN))
    for i, (colour, mask) in enumerate(frames):
        for n, tile in ((i, colour), (i + FRAMES, Image.merge("RGB", [mask] * 3))):
            sheet.paste(tile, (n % ACROSS * w, n // ACROSS * h))
    out = Path(__file__).resolve().parents[2] / "unity/MemeDuel/Assets/StreamingAssets/Motion"
    out.mkdir(parents=True, exist_ok=True)
    sheet.save(out / "vu-cong.jpg", quality=88, subsampling=0)
    print("Vũ công ·", FRAMES, "hình ·", sheet.size, "·", (out / "vu-cong.jpg").stat().st_size // 1024, "KB")


main()
