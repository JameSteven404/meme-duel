"""The coin that decides who chooses the first turn: a cat's face on one side, the same cat from behind on the other.

blender -b --python-exit-code 1 --python coin.py -- <work folder> <unity/MemeDuel/Assets/StreamingAssets/Toss> [draft]
Writes face0.png (the head), face1.png (the tail) and spin.png: one full turn in 32 steps, 8 in a row.
Step 0 shows the head and step 16 the tail, both upright. Needs ffmpeg on the path."""
import math, os, subprocess, sys
import bpy
import numpy as np
work, out = sys.argv[sys.argv.index('--') + 1:][:2]
work, out = os.path.abspath(work), os.path.abspath(out)      # Blender reads a bare path from the root of its drive
draft = sys.argv[-1] == 'draft'
STEPS, TILE, STILL = 32, 320, 640
THICK, LIP = .085, .045

# ---- the two reliefs, drawn as distances so that every edge can be rounded
def disk(x, y, cx, cy, r, sx=1., sy=1.): return (np.hypot((x - cx) / sx, (y - cy) / sy) - r) * min(sx, sy)
def line(x, y, ax, ay, bx, by, r):
    dx, dy = bx - ax, by - ay
    k = np.clip(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1)
    return np.hypot(x - ax - k * dx, y - ay - k * dy) - r
def path(x, y, pts, r): return np.minimum.reduce([line(x, y, *a, *b, r) for a, b in zip(pts, pts[1:])])
def tri(x, y, *p):
    d = np.full_like(x, -9.); (ax, ay), (bx, by), (cx, cy) = p
    if (bx - ax) * (cy - ay) < (by - ay) * (cx - ax): p = p[::-1]
    for (ax, ay), (bx, by) in zip(p, p[1:] + p[:1]):
        n = math.hypot(bx - ax, by - ay); d = np.maximum(d, ((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / n)
    return d
def rise(d, w): k = np.clip(-d / w, 0, 1); return np.sqrt(1 - (1 - k) ** 2)     # a rounded shoulder of width w
def cut(d, w): k = np.clip(.5 - d / w, 0, 1); return k * k * (3 - 2 * k)
def curve(f, a, b, n=26): return [f(a + (b - a) * i / n) for i in range(n + 1)]

def frame(x, y):
    r = np.hypot(x, y); a = np.arctan2(y, x)
    ring = LIP * cut(.93 - r, .03) * 1.15
    n = 60; k = (np.round(a / (2 * math.pi) * n)) * 2 * math.pi / n
    return np.maximum(ring, .02 * rise(np.hypot(x - .855 * np.cos(k), y - .855 * np.sin(k)) - .021, .021))
def ears(x, y, cy, s):
    both = [tri(x, y, (m * .10 * s, cy + .30 * s), (m * .47 * s, cy + .74 * s), (m * .50 * s, cy + .10 * s)) if m > 0 else
            tri(x, y, (m * .50 * s, cy + .10 * s), (m * .47 * s, cy + .74 * s), (m * .10 * s, cy + .30 * s)) for m in (1, -1)]
    return np.minimum(*both) - .025
def head(x, y):
    base = np.minimum(disk(x, y, 0, -.08, .5, 1.1, .92), ears(x, y, -.08, 1.))
    h = .085 * rise(base, .30) + .012 * cut(base, .02)
    inner = np.minimum(tri(x, y, (.21, .30), (.42, .52), (.43, .20)), tri(x, y, (-.43, .20), (-.42, .52), (-.21, .30)))
    h -= .022 * cut(inner, .04)
    for m in (1, -1):
        eye = disk(x, y, m * .225, .0, .118, 1., 1.12)
        h -= .040 * cut(eye, .03)
        h += .034 * rise(disk(x, y, m * .225 - .035, .045, .038), .03)              # the light in the eye
        h -= .016 * cut(path(x, y, [(m * .13, .30), (m * .10, .19)], .012), .02)
        smile = curve(lambda t: (m * .082 + .082 * math.cos(t), -.235 - .075 * math.sin(t)), 0, math.pi)
        h -= .034 * cut(path(x, y, smile, .013), .022)
        for dy, ly in ((.02, .06), (-.06, -.06), (-.14, -.17)):                     # whiskers run on over the field
            h += .026 * rise(line(x, y, m * .40, -.16 + dy, m * .74, -.16 + ly * 1.25, .014), .014)
    h -= .018 * cut(line(x, y, 0, .32, 0, .19, .012), .02)
    h += .030 * rise(disk(x, y, 0, -.185, .048, 1.25, .85), .04)
    return np.maximum(h, 0) + frame(x, y)
def tail(x, y):
    body = np.minimum(disk(x, y, -.06, -.30, .36, 1., 1.02), disk(x, y, -.06, -.02, .27, 1., 1.1))
    skull = np.minimum(disk(x, y, -.06, .30, .255, 1.1, .92), ears(x + .06, y, .30, .52))
    h = np.maximum(.080 * rise(body, .28), 0)
    # The head stands before the body with a groove between them.
    h = np.where(skull < .02, np.maximum(.090 * rise(skull, .2), 0), h * np.clip(skull / .035, 0, 1) ** .5)
    bend = lambda p: curve(lambda t: tuple((1 - t) ** 3 * a + 3 * t * (1 - t) ** 2 * b + 3 * t * t * (1 - t) * c + t ** 3 * d for a, b, c, d in zip(*p)), 0, 1.)
    tl = bend(((.08, -.56), (.60, -.68), (.68, .00), (.46, .10))) + bend(((.46, .10), (.33, .16), (.32, .40), (.52, .38)))[1:]
    d = path(x, y, tl, .058)
    h = np.where(d < .02, np.maximum(.088 * rise(d, .058), 0), h * np.clip(d / .03, 0, 1) ** .5)
    for k in (-1, 0, 1):                                                             # stripes on the back
        h -= .016 * cut(path(x, y, curve(lambda t: (-.06 + .17 * t, -.13 + k * .11 + .035 * t * t), -1, 1, 10), .013), .025) * cut(body + .06, .05) * (skull > .02) * (d > .02)
    for m in (1, -1):
        paw = disk(x, y, -.06 + m * .20, -.625, .085, 1.35, .75)
        h = np.where((paw < .015) & (d > .02), np.maximum(.066 * rise(paw, .07), 0), h)
    return np.maximum(h, 0) + frame(x, y)

# ---- the mesh: two polar disks joined by a milled edge
def side(relief, sign, name):
    rings, seg = (260, 720) if draft else (620, 1600)
    r = np.linspace(0, 1, rings) ** .8; a = np.linspace(0, 2 * math.pi, seg, endpoint=False)
    x, y = np.outer(r, np.cos(a)), np.outer(r, np.sin(a))
    # Turned over about the level axis, the far side stands upright.
    h = relief(x, y * sign); h[-1] = LIP
    v = np.stack([x, y, sign * (THICK - LIP + h)], -1).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(rings - 1), np.arange(seg), indexing='ij'); k = (j + 1) % seg
    q = np.stack([i * seg + j, (i + 1) * seg + j, (i + 1) * seg + k, i * seg + k], -1).reshape(-1, 4)
    return build(name, v, q[:, ::sign], h.reshape(-1))
def build(name, v, q, h):
    m = bpy.data.meshes.new(name); m.vertices.add(len(v)); m.vertices.foreach_set('co', v.astype(np.float32).ravel())
    m.loops.add(q.size); m.loops.foreach_set('vertex_index', q.astype(np.int32).ravel())
    m.polygons.add(len(q)); m.polygons.foreach_set('loop_start', np.arange(0, q.size, 4, dtype=np.int32))
    m.update(calc_edges=True); m.shade_smooth()
    m.attributes.new('high', 'FLOAT', 'POINT').data.foreach_set('value', h.astype(np.float32))
    o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o); return o
def edge():
    seg, z = 2880, np.array([-1, -.86, .86, 1]) * THICK
    a = np.linspace(0, 2 * math.pi, seg, endpoint=False); mill = 1 - .012 * (.5 + .5 * np.cos(a * 144))
    r = np.stack([np.ones(seg), mill + .004, mill + .004, np.ones(seg)])
    v = np.stack([r * np.cos(a), r * np.sin(a), np.repeat(z[:, None], seg, 1)], -1).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(3), np.arange(seg), indexing='ij'); k = (j + 1) % seg
    return build('edge', v, np.stack([i * seg + j, i * seg + k, (i + 1) * seg + k, (i + 1) * seg + j], -1).reshape(-1, 4), np.full(len(v), LIP))
def metal(name, low, high):
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']
    at = n.new('ShaderNodeAttribute'); at.attribute_name = 'high'
    ramp = n.new('ShaderNodeValToRGB'); e = ramp.color_ramp.elements
    e[0].position, e[0].color, e[1].position, e[1].color = 0, (*low, 1), .035, (*high, 1)
    l.new(at.outputs['Fac'], ramp.inputs[0]); l.new(ramp.outputs[0], b.inputs['Base Color'])
    b.inputs['Metallic'].default_value, b.inputs['Roughness'].default_value = 1, .30
    return m

bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
gold, silver = metal('gold', (.36, .17, .03), (1., .66, .19)), metal('silver', (.13, .17, .27), (.74, .82, .95))
coin = bpy.data.objects.new('coin', None); s.collection.objects.link(coin)
for o, m in ((side(head, 1, 'head'), gold), (side(tail, -1, 'tail'), silver), (edge(), gold)): o.data.materials.append(m); o.parent = coin
s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True
s.world.node_tree.nodes['Background'].inputs[0].default_value = (.16, .18, .26, 1)
def light(at, size, power, tone):
    d = bpy.data.lights.new('l', 'AREA'); d.size, d.energy, d.color = size, power, tone
    o = bpy.data.objects.new('l', d); o.location = at; s.collection.objects.link(o)
    c = o.constraints.new('TRACK_TO'); c.target, c.track_axis, c.up_axis = coin, 'TRACK_NEGATIVE_Z', 'UP_Y'
light((-3.2, 3.6, 4.4), 2.6, 520, (1, .97, .9)); light((4, .6, 3.4), 2.2, 170, (.75, .85, 1)); light((0, -4, 3), 3, 90, (1, .8, .7)); light((.4, 1.4, 7), 5, 210, (1, 1, 1))
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); cam.location = (0, 0, 9); s.collection.objects.link(cam); s.camera = cam
cam.data.angle = 2 * math.atan(1.10 / 9)
s.render.engine = 'CYCLES'; s.cycles.samples = 24 if draft else 160; s.cycles.use_denoising = True
try:
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    s.cycles.device = 'GPU'
except Exception as e: print('on the processor:', e)
s.render.film_transparent = True; s.view_settings.view_transform = 'Standard'
s.render.image_settings.file_format, s.render.image_settings.color_mode = 'PNG', 'RGBA'
def shoot(step, size, file):
    coin.rotation_euler = (-2 * math.pi * step / STEPS, 0, 0); s.render.resolution_x = s.render.resolution_y = size
    s.render.filepath = os.path.join(work, file); bpy.ops.render.render(write_still=True)
os.makedirs(work, exist_ok=True); os.makedirs(out, exist_ok=True)
for i in range(2): shoot(i * STEPS // 2, STILL, f'still{i}.png')
if not draft:
    for i in range(STEPS): shoot(i, TILE, f'spin{i:02}.png')
    run = lambda *a: subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True)
    for i in range(2): run('-i', os.path.join(work, f'still{i}.png'), '-frames:v', '1', '-update', '1', os.path.join(out, f'face{i}.png'))
    run('-i', os.path.join(work, 'spin%02d.png'), '-vf', 'tile=8x4', '-frames:v', '1', '-update', '1', os.path.join(out, 'spin.png'))
