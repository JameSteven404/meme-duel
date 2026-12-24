"""The 15 small pictures of the choices in the decoration cabinet, put together the way the game does it.

python photos.py <renders> <Field>
  renders  <field>.png of the five fields, rendered with 'final'
  Field    unity/MemeDuel/Assets/StreamingAssets/Field: its .piece files are read, photo-*.jpg are written
Needs numpy, and ffmpeg on the path. How the fields themselves are rendered: docs/rust/BLENDER-SAN-DAU.md"""
import os, struct, subprocess, sys, zlib
import numpy as np
renders, field = sys.argv[1:3]
# In the game's order, with the tones of StonePicture.cs.
FIELDS = (('meme', (1.03, 1.005, 1.07)), ('sandstone', (1.04, .99, .9)), ('slate', (.6, .76, .92)), ('jade', (1.15, 1.16, 1.15)), ('cement', (1.16, 1.13, 1.09)))
PIT_SHADE = .87                                                        # the cat is rendered in the shade of the stone fields

def load(path):
    w, h = map(int, subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', path]).decode().strip().split(','))
    return np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', path, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']), np.uint8).reshape(h, w, 3).astype(np.float32)

def paste(im, name, tone):
    raw = open(os.path.join(field, name + '.piece'), 'rb').read()
    try: raw = zlib.decompress(raw, -15)
    except zlib.error: raw = zlib.decompress(raw)
    x, y, w, h, _, _, gx, gy = struct.unpack('<8i', raw[:32])
    p = np.frombuffer(raw, np.uint8, w * h * 4, 32 + gx * gy * 12).reshape(h, w, 4).astype(np.float32); a = p[..., 3:] / 255
    im[y:y + h, x:x + w] = np.minimum(255, p[..., :3] * tone) * a + im[y:y + h, x:x + w] * (1 - a)
    return x, y, w, h

def save(im, cx, cy, cw, name):
    H, W = im.shape[:2]; ch = int(cw * 256 / 624); x = int(min(max(0, cx - cw / 2), W - cw)); y = int(min(max(0, cy - ch / 2), H - ch))
    c = im[y:y + ch, x:x + int(cw)].clip(0, 255).astype(np.uint8)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{c.shape[1]}x{c.shape[0]}', '-i', '-', '-vf', 'scale=624:256:flags=lanczos', '-frames:v', '1', '-q:v', '3', os.path.join(field, name)], input=c.tobytes(), check=True)

for i, (name, tone) in enumerate(FIELDS):
    source = os.path.join(renders, name + '.png')
    if not os.path.exists(source): print('no', source); continue
    im = load(source); H, W = im.shape[:2]; tone = np.array(tone)
    for seat in ('far', 'near'): ring = paste(im, f'ring{i}-{seat}', tone / (PIT_SHADE if i == 0 else 1))
    for seat in ('far', 'near'): stand = paste(im, f'stand{i}-{seat}', tone)
    save(im, W / 2, H * .60, 1500 * W / 2534, f'photo-table{i}.jpg')
    for part, (x, y, w, h), k in (('stand', stand, .5), ('ring', ring, .45)): save(im, x + w * k, y + h * .5, w * 1.7, f'photo-{part}{i}.jpg')
    print(name, W, H)
