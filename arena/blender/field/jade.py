"""Ngọc bích: a tea garden standing in a shallow clear stream. Pale jade slabs with thin gold lines on
raked dark gravel, a wall of river stones, and around it koi, a plank bridge, a stone basin, tea on a rock."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from paint import *
out, size, samples, final = options('jade')
s = reset(11); say('start')
dice = np.random.default_rng(5); u = random.uniform
WATER, BED = FLOOR - .05, -.48

# Shapes made straight from arrays: the bed alone has a million triangles. None of them is 'solid',
# because cards and companions never pass behind anything outside the wall.
def quick(name, v, f, mat, smooth=True, link=True):
    v, f = np.asarray(v, np.float32), np.asarray(f, np.int32); n, k = f.shape
    me = bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel())
    me.loops.add(n * k); me.loops.foreach_set('vertex_index', f.ravel())
    me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(0, n * k, k, dtype=np.int32)); me.update(calc_edges=True)
    if mat: me.materials.append(mat)
    if smooth: me.shade_smooth()
    if link: bpy.context.collection.objects.link(bpy.data.objects.new(name, me))
    return me

def ball(level):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=level, radius=1); bm.verts.ensure_lookup_table()
    r = np.array([v.co for v in bm.verts], np.float32), np.array([[v.index for v in f.verts] for f in bm.faces], np.int32); bm.free(); return r
BALL2, BALL3, BALL4, BALL5 = ball(2), ball(3), ball(4), ball(5)

def swell(p, scale, seed, waves=7):
    """Smooth noise of about -1..1 for points of any dimension."""
    r = np.random.default_rng(seed); p = np.asarray(p, np.float32); t = np.zeros(p.shape[:-1], np.float32)
    for _ in range(waves):
        d = r.normal(size=p.shape[-1]); d *= scale * r.uniform(.6, 1.5) / np.linalg.norm(d); t += np.sin(p @ d.astype(np.float32) + r.uniform(0, 6.3))
    return t / waves ** .5 / 1.2

def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def sweep(points, radii, n=8):
    """A tube along a line of points."""
    p = [Vector(q) for q in points]; v = []; m = len(p)
    for i, c in enumerate(p):
        d = (p[min(i + 1, m - 1)] - p[max(i - 1, 0)]).normalized(); a = d.cross(Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))).normalized(); b = d.cross(a)
        v += [c + (a * math.cos(q) + b * math.sin(q)) * radii[i] for q in (k * math.tau / n for k in range(n))]
    return v, [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(m - 1) for k in range(n)]

def lathe(profile, n=32): return [(r * math.cos(i * math.tau / n), r * math.sin(i * math.tau / n), z) for r, z in profile for i in range(n)], [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(profile) - 1) for i in range(n)]

def blob(parts, mat, name, fine=.03):
    m = bpy.data.metaballs.new(name); m.resolution = m.render_resolution = fine; m.threshold = .25
    for x, y, z, r, *q in parts:
        e = m.elements.new(); e.co = (x, y, z); e.radius = r
        if q: e.type = 'ELLIPSOID'; e.size_x, e.size_y, e.size_z = q
    o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    me.materials.clear(); me.materials.append(mat); me.shade_smooth(); return me

# Materials ---------------------------------------------------------------------------------
def level(g):
    n = g.node('ShaderNodeSeparateXYZ'); g.put(n.inputs[0], g.place); return n.outputs[2]
def one(g):
    """A number of its own for every object."""
    return g.node('ShaderNodeObjectInfo').outputs['Random']
def grey(g, v):
    k = g.node('ShaderNodeCombineColor'); [g.put(k.inputs[i], v) for i in range(3)]; return k.outputs[0]
def drown(g, c, deep=.76):
    """What the stream does to a colour: a wet dark rim at the water line, green with depth, dancing light on top."""
    z = level(g)
    c = g.mix(g.ramp(z, WATER + .07, WATER + .02, (0, .4)), c, rgb(0x59675c), 'MULTIPLY')
    c = g.mix(g.ramp(z, WATER, BED, (0, deep)), c, rgb(0x2c6468)); c = g.mix(g.ramp(z, WATER - .12, BED, (0, .55)), c, rgb(0x6f8a92), 'MULTIPLY')
    w = g.node('ShaderNodeTexNoise'); g.put(w.inputs['Vector'], g.place); w.inputs['Scale'].default_value = 1.5
    a = g.node('ShaderNodeVectorMath', operation='SCALE'); g.put(a.inputs[0], w.outputs['Color']); a.inputs['Scale'].default_value = .8
    b = g.node('ShaderNodeVectorMath', operation='ADD'); g.put(b.inputs[0], g.place); g.put(b.inputs[1], a.outputs[0])
    v = g.node('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE'); v.voronoi_dimensions = '2D'; g.put(v.inputs['Vector'], b.outputs[0]); v.inputs['Scale'].default_value = 1.9
    net = g.mul(g.ramp(v.outputs['Distance'], .22, .0), g.ramp(g.noise(.8, 2, seed=4), .35, .62))
    return g.mix(g.mul(net, g.ramp(z, WATER - .04, WATER - .16, (0, .2))), c, rgb(0xdcebdc))

def jade(name, base, milk, deep, veins=.4, gold=0.0, polish=.3, vein=None):
    def build(t, b):
        g = Graph(t); cloud = g.noise(1.25, 6, .56, .8)
        c = g.mix(g.ramp(cloud, .44, .68), rgb(base), rgb(milk))
        c = g.mix(g.ramp(cloud, .46, .28, (0, .55)), c, rgb(deep))
        thin = g.math('ABSOLUTE', g.math('SUBTRACT', g.noise(1.5, 4, .5, .9, seed=7), .5), 0)
        c = g.mix(g.mul(g.ramp(thin, .05, 0), veins), c, rgb(vein or deep))
        c = g.mix(g.mul(g.noise(22, 4), .16), c, rgb(milk))
        c = g.mix(g.mul(g.worn(.035), .55), c, rgb(milk))
        c = g.mix(g.ramp(g.corner(.15), .95, .4, (0, .5)), c, rgb(deep), 'MULTIPLY')
        c = g.mix(1.0, c, grey(g, g.ramp(one(g), 0, 1, (.9, 1.04))), 'MULTIPLY')
        if gold:
            line = g.mul(g.cracks(.62, .012, .35), gold); c = g.mix(line, c, rgb(0xd9a83c)); g.put(b.inputs['Metallic'], g.mul(line, .5))
        g.put(b.inputs['Base Color'], c)
        b.inputs['Subsurface Weight'].default_value = .3; b.inputs['Subsurface Radius'].default_value = (.5, 1, .6); b.inputs['Subsurface Scale'].default_value = .07
        g.bump(b, g.noise(7, 5), .1, .01)
    return material(name, build, rough=polish)
plate = jade('Jade plate', 0x6d9a7f, 0x8ab093, 0x44725e, .3, polish=.2)
slab = jade('Jade slab', 0x8fbb95, 0xb9d6b2, 0x6a9f80, .35, .9, .16)
rock = jade('Jade rock', 0x547f6a, 0x76a087, 0x365f4f, .4, .5, .3, 0x9cc2a2)
gold = plain('Gold', 0xd9a53a, .34, .5)
MOSS = (0x38502a, 0x60753a)
dark = plain('Dark', 0x05060c, 1)

def pebbled(name, colours, wet=False, rough=.6, moss=0.0, by=None, grain=11, quartz=0.0):
    """River stones: one colour for each, fine speckles, moss on the upper side."""
    def build(t, b):
        g = Graph(t); r = g.node('ShaderNodeValToRGB'); e = r.color_ramp.elements; r.color_ramp.interpolation = 'LINEAR'
        while len(e) < len(colours): e.new(.5)
        for i, h in enumerate(colours): e[i].position = i / (len(colours) - 1); e[i].color = rgb(h)
        g.put(r.inputs[0], one(g) if by == 'object' else g.each()); c = r.outputs[0]; fine = g.noise(grain, 7, .68)
        c = g.mix(g.ramp(fine, .5, .72, (0, .22)), c, rgb(0xc3cbbf)); c = g.mix(g.ramp(fine, .47, .3, (0, .5)), c, rgb(0x38443f))
        c = g.mix(g.ramp(g.corner(.2), .95, .4, (0, .6)), c, rgb(0x3a463e), 'MULTIPLY')
        if quartz: c = g.mix(g.mul(g.mul(g.ramp(g.math('ABSOLUTE', g.math('SUBTRACT', g.noise(1.4, 2, .4, .4, seed=15), .5), 0), .009, .002), g.ramp(one(g), .5, .55)), quartz), c, rgb(0xc6d6c4))
        if moss:
            n = g.node('ShaderNodeSeparateXYZ'); g.put(n.inputs[0], g.node('ShaderNodeNewGeometry').outputs['Normal'])
            where = g.mul(g.ramp(n.outputs[2], .35, .85), g.ramp(g.noise(1.5, 6, .7, seed=9), .66 - .26 * moss, .72 - .2 * moss))
            c = g.mix(g.mul(where, .92), c, g.mix(g.ramp(g.noise(9, 6, .7), .35, .65), rgb(MOSS[0]), rgb(MOSS[1])))
        g.put(b.inputs['Base Color'], drown(g, c) if wet else c); g.bump(b, fine, .5, .015)
    return material(name, build, rough=rough)
river = pebbled('River stone', (0x65726c, 0x7e887f, 0x586b65, 0x888c80, 0x707c73), rough=.6, moss=.4, quartz=.14)
boulder = pebbled('Boulder', (0x5a645f, 0x697066, 0x4f5c5d), True, .75, .85, 'object', 4)
flat = pebbled('Stepping stone', (0x68716a, 0x777c71, 0x5f6a65), True, .7, .5, 'object', 6)
bed = pebbled('Bed stone', (0x53645f, 0x76776c, 0x60706c, 0x828478, 0x566766, 0x706a5c, 0x667672, 0x79817a), True, .5)

def ground(t, b):
    g = Graph(t); z = level(g); n = g.noise(10, 7, .7)
    moss = g.mix(g.ramp(n, .36, .66), rgb(0x2b4124), rgb(0x506a34)); moss = g.mix(g.ramp(g.noise(1.7, 5), .46, .6, (0, .6)), moss, rgb(0x37543a))
    sand = g.mix(n, rgb(0x6c725f), rgb(0x9b9a82))
    c = g.mix(g.ramp(g.plus(z, g.mul(g.noise(3, 4), .07)), FLOOR - .015, FLOOR + .02), sand, moss)
    g.put(b.inputs['Base Color'], drown(g, c, .8)); g.bump(b, n, .9, .05)
def gravel(t, b):
    g = Graph(t); v = g.node('ShaderNodeTexVoronoi'); g.put(v.inputs['Vector'], g.place); v.inputs['Scale'].default_value = 40
    r = g.node('ShaderNodeSeparateColor'); g.put(r.inputs[0], v.outputs['Color'])
    c = g.mix(r.outputs[0], rgb(0x33484a), rgb(0x465d5d)); c = g.mix(g.ramp(r.outputs[1], .95, .98), c, rgb(0x546a67))
    c = g.mix(g.ramp(g.noise(.7, 3), .4, .65, (0, .35)), c, rgb(0x2e4544)); c = g.mix(g.ramp(g.corner(.1), .95, .3, (0, .7)), c, rgb(0x1b2a2b), 'MULTIPLY')
    g.put(b.inputs['Base Color'], c); g.bump(b, v.outputs['Distance'], -.4, .01); b.inputs['Specular IOR Level'].default_value = .15
def water(t, b):
    g = Graph(t); h = g.plus(g.noise(1.6, 2, .5, .9), g.mul(g.noise(5.5, 2, .5, .6, seed=3), .28))
    n = g.node('ShaderNodeBump'); n.inputs['Strength'].default_value = .5; n.inputs['Distance'].default_value = .06; g.put(n.inputs['Height'], h)
    f = g.node('ShaderNodeFresnel'); f.inputs['IOR'].default_value = 1.33; g.put(f.inputs['Normal'], n.outputs[0])
    clear = g.node('ShaderNodeBsdfTransparent'); clear.inputs[0].default_value = (.88, .97, .94, 1)
    shine = g.node('ShaderNodeBsdfGlossy'); shine.inputs['Roughness'].default_value = .07; g.put(shine.inputs['Normal'], n.outputs[0])
    m = g.node('ShaderNodeMixShader'); g.put(m.inputs[0], g.math('MINIMUM', g.mul(f.outputs[0], 2.6), 1)); g.put(m.inputs[1], clear.outputs[0]); g.put(m.inputs[2], shine.outputs[0])
    g.put(t.nodes['Material Output'].inputs['Surface'], m.outputs[0])

# Table -------------------------------------------------------------------------------------
def plaque(kind, x, y, w, d, r=.13):
    """Slabs with scooped corners, like a carved jade pendant; the two shared zones are full moons."""
    if kind == 'duo': return ring(x, y, w / 2, w / 2, 72)
    a, b, q = w / 2, d / 2, math.pi / 2
    return [(x + cx * a + r * math.cos(t0 - q * i / 7), y + cy * b + r * math.sin(t0 - q * i / 7)) for cx, cy, t0 in ((1, -1, 2 * q), (1, 1, 3 * q), (-1, 1, 0), (-1, -1, q)) for i in range(8)]

def band(outline, near, far, z):
    """A flat strip that runs around an outline at an even distance."""
    p = [Vector(q) for q in outline]; n = len(p); v = []
    for r in (near, far):
        for i, c in enumerate(p):
            a, b = [Vector((e.y, -e.x)).normalized() for e in (c - p[i - 1], p[(i + 1) % n] - c)]; m = (a + b) / max(.4, 1 + a.dot(b)); v.append((*(c + m * r), z))
    return v, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]

tiles(plate, slab, shape=plaque); wall(river); plinths(rock); seam(plate, .1)
lines = Heap()
for kind, x, y, pw, pd, sw, sd in zones():
    for k in (1, -1): lines.lay(*(band(plaque(kind, x * k, y * k, sw, sd), .045, .062, -.0525) if kind != 'field' else band(plaque(kind, x * k, y * k, sw - .14, sd - .14), -.0085, .0085, .001)))   # its plate has no room for a line
for x in (-COLUMN, COLUMN): lines.lay(*band(plaque('duo', x, 0, 1.24, 1.24), .045, .062, -.0525))
for at, turn in ((MAIN, -1), (EXTRA, 1), (-MAIN, -1), (-EXTRA, 1)):
    a = LEAN * -turn; k = 1 if at.y < 0 else -1; c, q = math.cos(a), math.sin(a)
    o = [(at.x + k * (x * c - y * q), at.y + k * (x * q + y * c)) for x, y in box(0, 0, 1.31, 1.95, 0, .1)]
    lines.lay(*band(o, -.15, -.128, PLINTH + .0015))
lines.done('Gold', gold)[0]['solid'] = 0

# The wall's blocks become roughly squared stones with flat tops, laid like a dry wall in the same places. One in
# four is two smaller ones, and chips lie low in the joints.
def hewn(at, u_, w_, half, seed, skin=BALL4):
    q = np.random.default_rng(seed); p = skin[0]; p = p / (np.abs(p) ** 4.5).sum(1, keepdims=True) ** (1 / 4.5)
    for k in range(6):                                            # broken corners and edges
        a = q.uniform(0, 6.3); d = np.array((math.cos(a), math.sin(a), q.uniform(0, .5))); d /= np.linalg.norm(d); p = p - (np.maximum(p @ d - q.uniform(.97, 1.1), 0) * .85)[:, None] * d
    z = p[:, 2] + .07 * p[:, 0] * q.uniform(-1, 1) + .07 * p[:, 1] * q.uniform(-1, 1); p = np.stack([p[:, 0], p[:, 1], z - np.maximum(z - .86, 0) * .8], 1) * (1 + .05 * swell(p, 2.4, seed) + .012 * swell(p, 9, seed + 1))[:, None]
    return np.stack([at[0] + p[:, 0] * u_[0] + p[:, 1] * w_[0], at[1] + p[:, 0] * u_[1] + p[:, 1] * w_[1], at[2] + p[:, 2] * half], 1)
for i, me in enumerate(sorted({o.data for o in bpy.data.objects if o.name.startswith('Wall')}, key=lambda m: m.name)):
    q = [m.co.copy() for m in me.vertices]; c = (q[0] + q[2]) / 2; a, b = (q[1] - q[0]) / 2, (q[3] - q[0]) / 2; top = q[4].z; parts = []
    ends = (-1, u(-.14, .14), 1) if i % 4 == 1 else (-1, 1)
    for lo, hi in zip(ends, ends[1:]):
        whole = hi - lo > 1.5; z = top + u(-.06, .03) - (0 if whole else .05); at_ = c + a * (lo + hi) / 2 + b * u(-.05, .05)
        parts.append(hewn((at_.x, at_.y, (z - .42) / 2), a * (hi - lo) / 2 * .98, b * u(.9, 1.0), (z + .42) / 2, i * 9 + int(hi * 50)))
    for e in ends:
        for k in (-1, 0, 1):
            if random.random() < .35: continue
            at_ = c + a * (e + u(-.05, .05)) + b * (k * u(.6, .8) + u(-.1, .1))
            parts.append(hewn((at_.x, at_.y, u(-.04, .04)), a.normalized() * u(.05, .085), b.normalized() * u(.06, .12), u(.07, .11), 500 + i * 31 + int(e * 9) + k, BALL2))
    n = np.cumsum([0] + [len(p) for p in parts]); f = np.concatenate([(BALL4 if len(p) == len(BALL4[0]) else BALL2)[1] + k for p, k in zip(parts, n)])
    me.clear_geometry(); me.from_pydata(np.concatenate(parts).tolist(), [], f.tolist()); me.shade_smooth()
for o in bpy.data.objects:
    if o.name.startswith('Wall'): o.modifiers.clear()
if not final: pits(rock, slab, dark); mate_base(rock, slab)

# Gravel raked along the table, with three furrows around every zone and pit. The field is one height map.
def around(x, y):
    d = np.full(x.shape, 9., np.float32)
    def rect(cx, cy, w, h):
        a, b = np.abs(x - cx) - w / 2, np.abs(y - cy) - h / 2
        return np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0)
    for k in (1, -1):
        for _, cx, cy, pw, pd, *_ in zones(): d = np.minimum(d, rect(cx * k, cy * k, pw, pd))
        d = np.minimum(d, rect(COLUMN * k, 0, 1.55, 1.6))
        for at, r in ((GRAVE, .69), (EXILE, .51)): d = np.minimum(d, np.hypot(x - at.x * k, y - at.y * k) - r)
    return d
def field(nx, ny, x1, y1, tall, keep):
    x, y = np.meshgrid(np.linspace(-x1[0], x1[0], nx, dtype=np.float32), np.linspace(y1[0], y1[1], ny, dtype=np.float32)); z = tall(x, y); i = np.arange(nx * ny).reshape(ny, nx)
    f = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1); return np.stack([x, y, z], -1).reshape(-1, 3), f[keep(x[:-1, :-1], y[:-1, :-1])].reshape(-1, 4)
def pitless(x, y): return np.all([np.hypot(x - at.x * k, y - at.y * k) > r for at, r in ((GRAVE, .44), (EXILE, .37)) for k in (1, -1)], 0)
RAKE = .125
def raked(x, y):
    d = around(x, y); p = np.where(d < RAKE * 3, d, np.abs(y) + .02); e = step(-.12, .04, np.maximum(np.abs(x) - 5.88, np.abs(y) - 4.4))   # smooth and sunk at the rim
    return FLOOR - .018 - .1 * e + .022 * (1 - e) * np.abs(np.sin(p * math.pi / RAKE)) ** .8 + dice.normal(0, .0016, x.shape).astype(np.float32)
quick('Bricks', *field(740, 555, (6.05,), (-4.55, 4.55), raked, pitless), material('Gravel', gravel, rough=.8)); say('table')

# Stream and banks --------------------------------------------------------------------------
ISLETS = ((-11.0, 2.95, 1.2, .9), (-10.1, 4.9, 1.3, .9), (9.9, 3.9, 1.3, 1.2), (-9.2, -5.0, 1.5, .8), (9.5, -4.9, 1.3, .9), (9.9, -2.6, .9, .6), (0, 7.4, 5, .8), (0, -7.0, 5, .7), (7.75, 3.35, .75, .6))
def bank(x, y):
    """Distance to dry land, below 0 on it."""
    a, b = np.abs(x) - 6.25, np.abs(y) - 4.8; d = np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0)
    for k in (1, -1):
        a, b = np.abs(x - MATE.x * k) - 1.05, np.abs(y - MATE.y * k) - 1.05; d = np.minimum(d, np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0))
        for at in (MAIN, EXTRA): d = np.minimum(d, np.hypot(x - at.x * k, y - at.y * k) - 1.15)
    for cx, cy, rx, ry in ISLETS: d = np.minimum(d, (np.hypot((x - cx) / rx, (y - cy) / ry) - 1) * min(rx, ry))
    return d
def land(x, y):
    p = np.stack([x, y], -1); d = bank(x, y) + .1 * swell(p, 2.6, 3)
    z = FLOOR + .035 * step(.0, .2, d) * swell(p, 7, 8) - (FLOOR - BED) * step(.1, .8, d) + .04 * step(.4, 1, d) * swell(p, 2, 12)
    return np.where((np.abs(x) < 5.93) & (np.abs(y) < 4.44), FLOOR - .3, z).astype(np.float32)
def at(x, y): return float(land(np.array([x], np.float32), np.array([y], np.float32))[0])
soil = material('Soil', ground, rough=.95); quick('Soil', *field(620, 400, (15.5,), (-9, 11), land, pitless), soil)
quick('Depth', [(-16, -9.5, -1), (16, -9.5, -1), (16, 11.5, -1), (-16, 11.5, -1)], [(0, 1, 2, 3)], dark)   # or the sky shows through the open pits
quick('Water', [(x, y, WATER) for w, a, b in ((16, -9.5, 11.5), (5.95, -4.45, 4.45)) for x, y in ((-w, a), (w, a), (w, b), (-w, b))], [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)], material('Water', water))   # open in the middle: the pits go deeper

def strew(name, n, mat, lo, hi, x1=13.5, ys=(-7.4, 8.4), where=lambda x, y, z: z < WATER + .03, flatness=(.45, .75)):
    """Loose pebbles lying on the land."""
    x, y = dice.uniform(-x1, x1, n * 3).astype(np.float32), dice.uniform(*ys, n * 3).astype(np.float32); z = land(x, y)
    ok = where(x, y, z) & ~((np.abs(x) < 6.3) & (np.abs(y) < 4.85)); x, y, z = x[ok][:n], y[ok][:n], z[ok][:n]; n = len(x)
    scree(name, x, y, z, lo + (hi - lo) * dice.power(.45, n), mat, flatness)
def scree(name, x, y, z, r, mat, flatness=(.45, .75)):
    n = len(x); y = np.where(np.abs(x) > 6, np.where(y < 0, -1, 1) * np.maximum(np.abs(y), r * 1.5), y)   # the picture is cut along y = 0
    r = np.stack([r * dice.uniform(1, 1.45, n), r * dice.uniform(.8, 1, n), r * dice.uniform(*flatness, n)], -1).astype(np.float32); t = dice.uniform(0, 6.3, n)
    v = BALL2[0][None] * r[:, None]; c, q = np.cos(t)[:, None], np.sin(t)[:, None]
    v = np.stack([v[..., 0] * c - v[..., 1] * q + x[:, None], v[..., 0] * q + v[..., 1] * c + y[:, None], v[..., 2] + z[:, None]], -1).reshape(-1, 3)
    quick(name, v, (BALL2[1][None] + np.arange(n)[:, None, None] * len(BALL2[0])).reshape(-1, 3), mat)
drifts = lambda x, y, z: (z < WATER + .03) & (swell(np.stack([x, y], -1), 1.3, 21) + 1.6 * step(.95, .35, bank(x, y)) > dice.uniform(-.1, .9, len(x)))
strew('Bed stones', 4000, bed, .06, .16, where=drifts)
def footing(x, y, z): d = bank(x, y); return (d > .03) & (d < .34) & (dice.random(len(x)) < .5)
strew('Foot stones', 420, bed, .055, .13, 10.5, (-6.4, 7), footing, (.6, .9))
rim = np.concatenate([[(5.93 * k, q * w) for q in np.arange(3.45, 4.4, .13) for k in (1, -1) for w in (1, -1)], [(q * w, 4.45 * k) for q in np.arange(4.1, 5.9, .13) for k in (1, -1) for w in (1, -1)]]).T
x, y = rim
def dry(x, y, z): return (z > WATER + .03) & (swell(np.stack([x, y], -1), 2.2, 33) > .1)
strew('Moss cushions', 700, soil, .07, .22, 11, (-6.5, 7.5), dry, (.35, .55))
scree('Rim stones', x + dice.normal(0, .035, len(x)), y + dice.normal(0, .035, len(x)), np.full(len(x), FLOOR - .0), dice.uniform(.04, .085, len(x)), bed); say('stream')

rocks = []
for k in range(6):
    p = BALL5[0].copy(); p *= (1 + .24 * swell(p, 1.5, 30 + k) + .05 * swell(p, 5, 40 + k))[:, None]; r = np.random.default_rng(60 + k)
    for _ in range(9):                                            # flat breaks, or it looks like dough
        d = r.normal(size=3); d /= np.linalg.norm(d); over = np.maximum(p @ d - r.uniform(.62, .85), 0); p -= (over * .85)[:, None] * d
    p *= np.array((1.25, .95, .72)); rocks.append(quick(f'Boulder{k}', p + .012 * swell(p, 13, 50 + k)[:, None], BALL5[1], boulder, link=False))
NEAR = np.array([(q * math.cos(a), q * math.sin(a)) for q in np.arange(0, 1.2, .06) for a in np.arange(0, 6.2, .5)], np.float32)
def ashore(x, y, gap=.12, low=.025):
    """The nearest dry spot to a place, clear of the table."""
    p = NEAR + (x, y); z = land(p[:, 0], p[:, 1])
    return next((tuple(q) for q, h in zip(p.tolist(), z) if h > WATER + low and outside(*q, gap)), (x, y))
def crag(x, y, r, z=None, turn=None): put(random.choice(rocks), x, y, (max(at(x, y), WATER - .2) if z is None else z) + r * .3, u(0, 6.3) if turn is None else turn, r)
CRAGS = ((-7.35, 4.75, .42), (-7.95, 5.25, .6), (-9.3, 1.45, .36), (-9.25, .75, .5), (-6.95, .45, .22),
                (-8.75, -2.75, .36), (-6.75, -4.75, .3), (-8.2, -4.85, .5), (-7.3, -5.3, .4), (-9.6, -3.7, .5),
                (8.65, 2.75, .34), (9.2, 3.2, .52), (6.95, 4.75, .4), (7.7, 5.2, .55), (6.8, 2.75, .2),
                (8.95, -.8, .36), (9.5, -1.45, .5), (6.85, -.55, .2), (7.35, -4.85, .45), (8.1, -5.15, .6), (6.85, -2.2, .18), (8.95, -3.85, .36),
                (-3.4, 5.75, .3), (2.2, 5.85, .38), (3.0, 5.6, .2), (-2.2, -5.75, .3), (3.6, -5.7, .34), (0.4, -5.9, .25), (-.4, 6.1, .3),
         (-11.6, 1.7, .55), (-11.1, 2.3, .3), (-11.6, 4.6, .5), (-10.9, -5.2, .4), (11.2, .7, .45), (11.7, 1.4, .6), (11.3, -2.2, .4), (11.6, 5.6, .5), (10.9, -5.4, .45))   # the last nine only show on wide screens
for q in CRAGS: crag(*q)

# Stepping stones lead from the right bank to the wall.
slabs = []
for k in range(3):
    p = BALL5[0].copy(); m = np.maximum(np.abs(p[:, 2]) - .42, 0) * np.sign(p[:, 2]); p[:, 2] -= m * .93; q = np.random.default_rng(80 + k)
    for _ in range(6): d = np.array([*q.normal(size=2), 0]); d /= np.linalg.norm(d); p -= (np.maximum(p @ d - q.uniform(.66, .85), 0) * .8)[:, None] * d
    p[:, :2] *= (1 + .08 * swell(p[:, :2], 1.8, 80 + k))[:, None] * np.array((1.3, 1.0))
    slabs.append(quick(f'Step{k}', p + .006 * swell(p, 11, 90 + k)[:, None], BALL5[1], flat, link=False))
STEPS = ((6.98, -3.75, .29, .4), (7.66, -3.42, .33, 1.9), (8.33, -3.3, .27, .2), (8.95, -2.95, .33, 2.6), (-9.3, -3.35, .3, 1))
for i, (x, y, r, a) in enumerate(STEPS): put(slabs[i % 3], x, y, FLOOR - .13, a, (r, r, .4))

BRIDGE = (-8.48, 2.5, -.13, 3.56, 1.2)                            # middle, turn, length, width
def spanned(x, y, gap=0.0):
    c, q = math.cos(BRIDGE[2]), math.sin(BRIDGE[2]); x, y = x - BRIDGE[0], y - BRIDGE[1]
    return abs(x * c + y * q) < BRIDGE[3] / 2 + gap and abs(y * c - x * q) < BRIDGE[4] / 2 + gap

# Plants ------------------------------------------------------------------------------------
def fronds(name, mat, count, length, seed):
    """A fern as seen from above: arching stems with pairs of leaflets."""
    r = random.Random(seed); h = Heap()
    for k in range(count):
        a = k * 2.399 + r.uniform(-.25, .25); L = length * r.uniform(.75, 1.1); lift = r.uniform(.7, 1.2); n = 13
        for i in range(1, n + 1):
            t = i / n; x = L * t * (1 - .12 * t); z = L * lift * (t - t * t * .8); w = L * .21 * math.sin(math.pi * min(1, t * .86 + .1)) ** .8 * (1 if i < n else .5); b = L * .021
            for side in (1, -1):
                h.lay([(0, 0, 0), (w * .22 + b, side * (w * .45 - b * .5), .012), (w * .5, side * w, -.02 - w * .12), (w * .22 - b, side * (w * .45 + b * .5), .012)], [(0, 1, 2, 3)], x * math.cos(a), x * math.sin(a), z, a)
        h.lay(*sweep([(L * t * (1 - .12 * t), 0, L * lift * (t - t * t * .8)) for t in (0, .25, .5, .75, 1)], [.007, .006, .005, .004, .002], 4), turn=a)
    return quick(name, np.concatenate(h.v), h.f, mat, link=False)
grass = [cluster(f'Grass{k}', leaf(f'Grass{k}', 0x44602b, 0x7c9143, .7), 20, .17, .008, .5, .02, (.7, 1.35), k) for k in range(3)]
fern = [fronds(f'Fern{k}', leaf(f'Fern{k}', 0x28532f, 0x4b7a3f, .6), 9, .7, 9 + k) for k in range(3)]
reed = [cluster(f'Reed{k}', leaf(f'Reed{k}', 0x35603a, 0x6d8f4a, .5), 17, .62, .021, .45, .03, (.75, 1.4), 40 + k) for k in range(2)]
x, y = dice.uniform(-12.5, 12.5, 2600).astype(np.float32), dice.uniform(-7, 8.5, 2600).astype(np.float32)
for x, y, z in zip(x.tolist(), y.tolist(), land(x, y).tolist()):   # tufts on the moss
    if z > WATER + .03 and abs(y) > .2 and outside(x, y, .14) and onscreen(x, y) and not spanned(x, y, .12): put(random.choice(grass), x, y, z - .01, u(0, 6.3), u(.5, 1.15))
for x, y, r in ((-6.85, 3.6, .75), (-6.6, .75, .55), (-9.7, 3.95, .9), (-8.3, 4.6, .9), (-7.0, 5.35, .9), (-6.75, -2.75, .7), (-8.75, -3.5, .95), (-8.75, -5.0, 1), (-6.6, -5.3, .8),
                (6.7, 3.0, .7), (8.55, 3.75, .95), (9.5, 2.5, 1), (8.3, 4.75, .9), (6.65, 5.3, .8), (6.72, -.65, .5), (9.1, -1.2, .8), (6.8, -4.75, .8), (8.75, -4.7, 1), (9.35, -2.2, .85), (7.7, -5.4, .8),
                (-4.6, 5.9, .8), (-1.6, 5.75, .7), (1.2, 5.7, .75), (4.2, 5.85, .85), (-4.4, -5.8, .8), (-.9, -5.6, .7), (2.0, -5.7, .75), (4.7, -5.6, .8), (-10.4, .9, 1.1), (10.6, 1.4, 1.1), (-10.6, -2.2, 1.1), (10.4, -4, 1.1)): x, y = ashore(x, y, .5 * r, -.1); put(random.choice(fern), x, y, max(at(x, y), WATER) - .02, u(0, 6.3), r * u(.95, 1.2))
for x, y, r in ((-7.6, 4.35, .8), (-8.95, -2.55, .8), (-6.7, -3.75, .75), (7.05, 2.8, .8), (8.45, 3.05, .8), (7.1, 4.35, .75), (7.05, -.85, .75), (6.75, -2.9, .7), (8.45, -4.45, .85), (-10.2, 3.6, 1), (10.0, -.9, 1)): put(random.choice(reed), x, y, max(at(x, y), -.3), u(0, 6.3), r)

culm = pebbled('Bamboo', (0x4a6c34, 0x647e3b, 0x3e632c), rough=.35, grain=3); joint = plain('Bamboo joint', 0xb4bd86, .5); blades = leaf('Bamboo leaf', 0x335c30, 0x638540, .45, .2)
def grove(name, count, tall, lean, seed):
    """Bamboo clump that bends over to one side (+X)."""
    r = random.Random(seed); stems, leaves, joints = Heap(), Heap(), Heap(); leafs = [blade(q, q * .085, .28, 4, .3) for q in (.3, .38, .46)]
    for k in range(count):
        a = r.uniform(0, 6.3); x, y = .5 * math.sqrt(r.random()) * math.cos(a), .45 * math.sqrt(r.random()) * math.sin(a); L = tall * r.uniform(.7, 1.05); side = r.uniform(-.55, .55); bow = lean * r.uniform(.6, 1.2); m = 11
        def on(t): return Vector((x + bow * t ** 1.8, y + side * t ** 1.6, L * (t - .16 * lean * t * t)))
        p, q = [], []
        for i in range(m):                                        # a joint every hand's breadth, a little thicker
            for t, w in ((i + .02, 1.18), (i + .07, 1), (i + .95, 1)): p.append(on(t / m)); q.append((.06 - .036 * i / m) * w)
        stems.lay(*sweep(p, q, 9)); [joints.lay(*sweep([on((i - .035) / m), on((i + .03) / m)], [(.066 - .036 * i / m)] * 2, 9)) for i in range(1, m)]
        for i in range(8 if k % 3 else 5, m + 1):
            for _ in range(2):
                b = r.uniform(0, 6.3); c = on(i / m); e = c + Vector((math.cos(b), math.sin(b), r.uniform(.05, .5))) * r.uniform(.2, .5) * (1.2 - .5 * i / m)
                stems.lay(*sweep([c, (c + e) / 2 + Vector((0, 0, .04)), e], [.008, .006, .003], 4))
                for _ in range(6): leaves.lay(*r.choice(leafs), *e, r.uniform(0, 6.3), (r.uniform(-.4, .4), r.uniform(.0, .75)))
    return [quick(name + j, np.concatenate(h.v), h.f, m_, link=False) for j, h, m_ in ((' stems', stems, culm), (' leaves', leaves, blades), (' joints', joints, joint))]
groves = [grove(f'Bamboo{k}', 9, 2.9, .35, 70 + k) for k in range(2)]; say('plants')
for x, y, t, r, k in ((-9.4, 4.45, 2.7, 1.0, 0), (9.05, 3.75, .5, 1.0, 1), (-8.75, -4.95, .5, .9, 1), (8.75, -5.0, 2.6, .9, 0), (-10.4, 6.0, -.4, 1.2, 1), (11, 6.4, 3.4, 1.2, 0), (-10.7, -2.9, .1, 1.1, 0), (10.9, 2.9, 3, 1.1, 1)):
    for me in groves[k]: put(me, x, y, at(x, y) - .02, t, r)

# Koi ---------------------------------------------------------------------------------------
def scales(name, white, patch, spots):
    def build(t, b):
        g = Graph(t); c = g.node('ShaderNodeTexCoord').outputs['Object']; a = g.node('ShaderNodeVectorMath', operation='ADD'); g.put(a.inputs[0], c)
        k = g.node('ShaderNodeCombineXYZ'); g.put(k.inputs[0], g.mul(one(g), 50)); g.put(k.inputs[1], g.mul(one(g), 31)); g.put(a.inputs[1], k.outputs[0]); g.place = a.outputs[0]
        blot = g.noise(4.2, 2, .4, .3); ink = g.noise(6.5, 1, .4, seed=20)
        c = g.mix(g.ramp(blot, .47, .5), rgb(white), rgb(patch)); c = g.mix(g.ramp(ink, .66 - .12 * spots, .68 - .12 * spots), c, rgb(0x20262b)) if spots else c
        g.put(b.inputs['Base Color'], c); b.inputs['Subsurface Weight'].default_value = .2; b.inputs['Subsurface Scale'].default_value = .03
    return material(name, build, rough=.35)
fin = leaf('Fin', 0xf0d9c4, 0xfaeedd, .4, .5); eye = plain('Eye', 0x0a0c0e, .15)
def koi(name, mat, sway):
    """One fish along +X, 0.9 long, bent like an S. The fins are broad because they are all one sees from above."""
    T = [0, .03, .08, .16, .27, .4, .54, .67, .78, .87, .93]; W = [.012, .05, .078, .102, .118, .118, .1, .074, .05, .034, .03]; H = [.012, .045, .07, .095, .115, .115, .098, .075, .055, .045, .05]
    def spine(t): return Vector((.42 - .78 * t, sway * .16 * math.sin(2.6 * t + .2) * (t * 1.4), 0))
    v, f = [], []; N = 14
    for t, w, h in zip(T, W, H):
        d = (spine(t + .01) - spine(t - .01)).normalized(); side = Vector((-d.y, d.x, 0)); c = spine(t); v += [c + side * w * math.cos(a) + Vector((0, 0, h * math.sin(a))) for a in (i * math.tau / N for i in range(N))]
    f = [(i * N + k, i * N + (k + 1) % N, (i + 1) * N + (k + 1) % N, (i + 1) * N + k) for i in range(len(T) - 1) for k in range(N)]
    fins = []; ff = []
    def fan(root, turn, length, spread, notch=0.0, n=8, z=0.0, lift=0.0):
        base = len(fins); fins.append(root)
        for i in range(n + 1):
            a = turn + spread * (i / n - .5); r = length * (1 - notch * (1 - abs(2 * i / n - 1))) * (1 if notch else math.sin(math.pi * (.2 + .65 * i / n))); fins.append(root + Vector((math.cos(a) * r, math.sin(a) * r, z + lift * abs(math.sin(i * 1.9)))))
        ff.extend((base, base + i, base + i + 1) for i in range(1, n + 1))
    d = spine(.99) - spine(.9); fan(spine(.91), math.atan2(d.y, d.x), .27, 1.25, .5, 12, .01, .02)
    for t, L, w in ((.24, .2, .9), (.6, .11, .7)):
        for side in (1, -1): fan(spine(t) + Vector((0, side * .08, -.03)), side * 2.15, L, w, z=-.02, lift=.012)
    top = len(fins); fins.extend([spine(t) + Vector((0, 0, h)) for t, h in ((.33, .11), (.36, .165), (.46, .15), (.6, .11), (.62, .09))]); ff.append((top, top + 1, top + 2)); ff.append((top, top + 2, top + 3)); ff.append((top, top + 3, top + 4))
    body = quick(name, v, f, mat, link=False); more = quick(name + ' fins', fins, ff, fin, link=False)
    b, q = BALL2; c = [spine(.075) + Vector((0, e * .062, .042)) for e in (1, -1)]; eyes = quick(name + ' eyes', np.concatenate([b * .014 + np.array(p) for p in c]), np.concatenate([q, q + len(b)]), eye, link=False)
    return body, more, eyes
red = scales('Kohaku', 0xf4eee2, 0xd8452a, 0); three = scales('Sanke', 0xf2ece0, 0xe0592c, 1); amber = scales('Ogon', 0xe99a35, 0xf0b858, 0)
fish = [koi('Koi a', red, 1), koi('Koi b', three, -1), koi('Koi c', amber, .7), koi('Koi d', red, -.8)]
SWIM = ((-7.7, 3.82, .12, 0, .95), (-7.32, 1.2, 1.1, 1, 1.0), (-8.13, .77, 3.96, 2, .95), (-8.11, 1.44, .34, 3, .9), (8.3, -1.5, 1.41, 2, .95), (7.65, -2.52, 2.74, 3, 1.0), (-10.9, .9, 1, 0, 1.1), (10.9, -1.19, 2.62, 1, 1.1), (-11.3, 6.6, .4, 1, 1.1))
FX, FY = 7.5, -1.25                                              # the frog's leaf
def free(x, y):
    """Deep water that nothing stands in, lies on or bridges."""
    return bank(x, y) > .55 and not spanned(x, y, .1) and min(math.hypot(x - a, y - b) - 1.2 * r for a, b, r in [q[:3] for q in CRAGS + STEPS] + [(FX, FY, .48)]) > .22
for x, y, t, k, r in SWIM:
    for q in np.linspace(-.58, .42, 7): assert free(x + q * r * math.cos(t), y + q * r * math.sin(t)), ('koi out of open water', x, y, round(q, 2))
for x, y, t, k, r in SWIM:
    for me in fish[k]: put(me, x, y, WATER - .13, t, r)

# Bridge ------------------------------------------------------------------------------------
def planks(t, b):
    g = Graph(t); grain = g.noise(3, 6, .6, .5, stretch=(9, .9, 1)); c = g.mix(g.each(), rgb(0x7f5c3d), rgb(0x9f7a54)); c = g.mix(g.ramp(grain, .42, .62, (.0, .6)), c, rgb(0x5f432c)); c = g.mix(g.ramp(g.corner(.12), .9, .4, (0, .7)), c, rgb(0x3b2a1c), 'MULTIPLY')
    g.put(b.inputs['Base Color'], c); g.bump(b, grain, .4, .01)
wood = material('Planks', planks, rough=.7); lacquer = stone('Rail', 0x7e3a2a, 0x4e2219, 0xa55a40, None, crack=0, wear=.5, rough=.45, grain=6)
def deck(t): return BRIDGE[3] * (t - .5), .12 + .5 * (1 - (2 * t - 1) ** 2)
boards, rails = Heap(), Heap(); n = 21
for i in range(n):
    x, z = deck((i + .5) / n); x2, z2 = deck((i + .6) / n); v, f = prism(box(0, 0, BRIDGE[3] / n * .93, BRIDGE[4] * u(.98, 1.02)), -.03, .03); boards.lay(v, f, x, u(-.01, .01), z, u(-.012, .012), (0, -math.atan2(z2 - z, x2 - x)))
for side in (1, -1):
    y = side * BRIDGE[4] * .47
    for lift, r, over in ((-.06, .06, 0), (.42, .043, .03)): rails.lay(*sweep([(deck(t)[0], y, deck(t)[1] + lift) for t in np.linspace(-over, 1 + over, 15)], [r] * 15, 8))
    for t in (.04, .35, .65, .96):
        x, z = deck(t); rails.lay(*prism(box(x, y, .1, .1), z - .3, z + .52)); rails.lay(*lathe([(.001, .62), (.06, .585), (.077, .54), (.06, .49)], 12), x, y, z)
for h, m, bev in ((boards, wood, .008), (rails, lacquer, .008)):
    o = h.done('Bridge', m, bev)[0]; o['solid'] = 0; o.location = (BRIDGE[0], BRIDGE[1], FLOOR); o.rotation_euler.z = BRIDGE[2]
for e in (1, -1): put(slabs[1], BRIDGE[0] + e * 1.68 * math.cos(BRIDGE[2]), BRIDGE[1] + e * 1.68 * math.sin(BRIDGE[2]), FLOOR - .06, BRIDGE[2], (.26, .8, .36))   # a flat stone carries each end

# Basin with a bamboo spout, on the islet at the upper right -----------------------------------
BX, BY = 7.72, 3.3
def solo(name, shape, mat, x, y, z, turn=0.0, r=1.0, tilt=(0, 0)): put(quick(name, *shape, mat, link=False), x, y, z, turn, r, tilt)
solo('Basin', lathe([(.001, 0), (.44, 0), (.53, .16), (.54, .34), (.49, .42), (.38, .42), (.34, .36), (.3, .22), (.001, .2)], 40), flat, BX, BY, FLOOR)
pool = material('Basin water', color=rgb(0x3b5f5e), rough=.05); solo('Basin pool', lathe([(q, .37 + .006 * math.sin(q * 62) * (1 - q)) for q in np.linspace(.36, .001, 40)], 40), pool, BX, BY, FLOOR)
pipe = Heap(); pipe.lay(*sweep([(.98, .42, .62), (.62, .27, .60), (.60, .26, .60), (.58, .25, .60), (.18, .08, .55), (.12, .05, .54)], [.055, .055, .066, .055, .055, .055], 14)); pipe.lay(*sweep([(.8, .345, -.2), (.8, .345, .72)], [.06, .06], 12)); solo('Spout', (np.concatenate(pipe.v), pipe.f), culm, BX, BY, FLOOR)
solo('Jet', sweep([(.12, .05, .53), (.07, .03, .48), (.05, .02, .37)], [.02, .018, .022], 8), plain('Jet', 0xdff0ea, .1), BX, BY, FLOOR)

ladle = Heap(); ladle.lay(*sweep([(-.75, -.2, .47), (.0, -.27, .455)], [.018, .018], 8)); ladle.lay(*lathe([(.001, -.06), (.085, -.06), (.095, .05), (.08, .05), (.075, -.03), (.001, -.03)], 18), .08, -.28, .46); solo('Ladle', (np.concatenate(ladle.v), ladle.f), wood, BX, BY, FLOOR)

# Tea for whoever wins: a flat rock with a tray, a clay pot and cups ----------------------------
TX, TY = -7.62, -3.35
top = BALL5[0].copy(); top[:, 2] -= np.maximum(np.abs(top[:, 2]) - .4, 0) * np.sign(top[:, 2]) * .95; w = 1 + .09 * swell(top[:, :2], 1.7, 101); top[:, :2] *= w[:, None]; solo('Tea rock', (top * np.array((.98, .78, .62)), BALL5[1]), boulder, TX, TY, FLOOR - .12, .15)
TZ, TEA = FLOOR + .15, .7; clay = stone('Tea clay', 0xa85a3a, 0x74381f, 0xc98058, None, crack=0, rough=.4, wear=.3); tray = stone('Tray', 0x6d4630, 0x43291c, 0x96694a, None, crack=0, rough=.4); cup = plain('Cup', 0xe9eee2, .25); tea = plain('Tea', 0xa9b84a, .08)
solo('Tray', lathe([(.001, .02), (.5, .02), (.52, .07), (.56, .07), (.56, .0), (.5, -.03)], 48), tray, TX, TY, TZ, 0, TEA)
pot = Heap(); pot.lay(*lathe([(.001, 0), (.14, 0), (.22, .08), (.23, .15), (.17, .23), (.1, .25), (.1, .262), (.06, .28), (.02, .29), (.035, .32), (.02, .35), (.001, .352)], 30)); pot.lay(*sweep([(.18, 0, .1), (.27, 0, .14), (.32, 0, .22), (.37, 0, .25)], [.05, .038, .028, .022], 10)); pot.lay(*sweep([(-.17 - .15 * math.sin(a), 0, .13 + .09 * math.cos(a)) for a in np.linspace(.0, math.pi, 9)], [.022] * 9, 8)); solo('Pot', (np.concatenate(pot.v), pot.f), clay, TX - .15 * TEA, TY + .1 * TEA, TZ + .03 * TEA, .5, TEA)
for x, y in ((.24, .12), (.17, -.22), (-.14, -.3)):
    solo('Cup', lathe([(.001, 0), (.05, 0), (.085, .06), (.095, .11), (.085, .11), (.07, .05)], 22), cup, TX + x * TEA, TY + y * TEA, TZ + .025 * TEA, 0, TEA); solo('Tea', lathe([(.084, .085), (.001, .085)], 22), tea, TX + x * TEA, TY + y * TEA, TZ + .025 * TEA, 0, TEA)

# Frog on a leaf ----------------------------------------------------------------------------
say('props')
def skin(t, b):
    g = Graph(t); g.place = g.node('ShaderNodeTexCoord').outputs['Object']; q = g.node('ShaderNodeSeparateXYZ'); g.put(q.inputs[0], g.place); x, y, z = q.outputs; wart = g.ramp(g.noise(17, 1, .4), .58, .7)
    side = g.math('ABSOLUTE', y, 0); back = g.ramp(side, .3, .2)
    k = g.mix(g.ramp(g.noise(4, 2, .4), .4, .6), rgb(0x55803a), rgb(0x6c8f42)); k = g.mix(g.mul(g.ramp(g.noise(9, 1, .3, .4, seed=6), .54, .58), g.ramp(back, 0, 1, (.85, .35))), k, rgb(0x2f4c25))
    ridge = g.mul(g.ramp(g.math('ABSOLUTE', g.math('SUBTRACT', side, .13), 0), .035, .015), g.ramp(z, .22, .3)); k = g.mix(g.mul(ridge, .8), k, rgb(0xa9b065)); k = g.mix(g.mul(wart, .25), k, rgb(0x93a05c))
    g.put(b.inputs['Base Color'], g.mix(g.ramp(z, .11, .03), k, rgb(0xb5b684))); g.bump(b, g.plus(wart, ridge), .5, .008); b.inputs['Subsurface Weight'].default_value = .1; b.inputs['Subsurface Scale'].default_value = .03
limb = lambda pts, r0, r1: [(*(Vector(a).lerp(Vector(b), t)), r0 + (r1 - r0) * t) for a, b in zip(pts, pts[1:]) for t in (0, .34, .67)]
half = lambda q: [(x, y * e, *r) for e in (1, -1) for x, y, *r in q]
frog = blob([(0, 0, .2, .36, 1.15, .9, .62), (.3, 0, .23, .3, 1.0, .95, .62), (-.22, 0, .17, .26)] + half([(.36, .15, .37, .13)] + limb([(-.22, .2, .12), (.06, .42, .14), (-.26, .5, .06)], .19, .11) + limb([(-.26, .5, .05), (-.08, .6, .03), (.02, .68, .03)], .09, .06) + [(-.02, .58, .03, .06), (.05, .6, .03, .055), (.24, .28, .1, .13), (.32, .38, .06, .1), (.42, .42, .03, .07), (.5, .38, .03, .05), (.5, .45, .03, .05), (.44, .5, .03, .05)]), material('Frog', skin, rough=.55), 'Frog', .03)
N = 96; a = np.linspace(0, math.tau, N + 1)[:-1]; heart = (.5 + .1 * np.cos(a) - .37 * np.exp(-(np.abs(a - math.pi) / .2) ** 2)) * .98; v = [(0, 0, 0)]
def lift(q, t): return .03 * q * q + .012 * q * math.sin(5 * t) + .05 * float(step(.86, 1, q))   # the rim stands up
RINGS = (.2, .4, .6, .75, .86, .92, .97, 1)
for q in RINGS: v += [(r * q * math.cos(t), r * q * math.sin(t), lift(q, t)) for r, t in zip(heart, a)]
f = [(0, 1 + i, 1 + (i + 1) % N) for i in range(N)]
for k in range(len(RINGS) - 1): f += [t for i in range(N) for o, e in ((1 + N * k + i, 1 + N * k + (i + 1) % N),) for t in ((o, o + N, e + N), (o, e + N, e))]
def pad(t, b):
    g = Graph(t); g.place = g.node('ShaderNodeTexCoord').outputs['Object']; z = level(g)
    c = g.mix(g.ramp(g.noise(5, 5, .65), .38, .62), rgb(0x1f3d2a), rgb(0x37532d)); c = g.mix(g.ramp(g.noise(8, 5, .7, seed=4), .56, .7, (0, .75)), c, rgb(0x6a5a33)); c = g.mix(g.ramp(z, .035, .08, (0, .75)), c, rgb(0x7a4a35))
    g.put(b.inputs['Base Color'], c); g.bump(b, g.noise(16, 4), .35, .01)
def gloom(t, b):
    """The leaf's shadow on the water, which is too clear to catch one."""
    g = Graph(t); n = g.node('ShaderNodeVectorMath', operation='LENGTH'); g.put(n.inputs[0], g.node('ShaderNodeTexCoord').outputs['Object']); b.inputs['Base Color'].default_value = rgb(0x0a2024); b.inputs['Specular IOR Level'].default_value = 0; g.put(b.inputs['Alpha'], g.ramp(n.outputs['Value'], .68, .42, (0, .72)))
veins = Heap()
for q in range(-5, 6):
    t = q * .52; r = float(np.interp(t % math.tau, a, heart)) * .86; veins.lay(*sweep([(r * w * math.cos(t), r * w * math.sin(t), lift(w * .86, t) + .001) for w in (0, .25, .5, .75, 1)], [.007, .006, .005, .0035, .0015], 5))
LEAF = 2.36                                                       # the notch points to the lower right, away from the frog's head
solo('Leaf shade', ([(0, 0, 0)] + [(.7 * math.cos(q), .7 * math.sin(q), 0) for q in a], f[:N]), material('Gloom', gloom), FX + .02, FY + .1, WATER + .006)
solo('Leaf', (v, f), material('Pad', pad, rough=.5), FX, FY, WATER + .02, LEAF); solo('Leaf veins', (np.concatenate(veins.v), veins.f), plain('Vein', 0x5d7a45, .55), FX, FY, WATER + .02, LEAF)
HEAD, TOAD = 2.0, .5; HX, HY = FX - .1, FY + .1
put(frog, HX, HY, WATER + .03, HEAD, TOAD); gaze = plain('Frog eye', 0xc99a35, .25); b_, q_ = BALL3
for e in (1, -1):
    c, q = math.cos(HEAD), math.sin(HEAD)
    for (px, py, pz, r), m in (((.39, .17 * e, .41, .075), gaze), ((.425, .195 * e, .445, .046), eye)): solo('Gaze', (b_ * r * TOAD, q_), m, HX + (px * c - py * q) * TOAD, HY + (px * q + py * c) * TOAD, WATER + .03 + pz * TOAD)

# Fallen plum blossom, in drifts --------------------------------------------------------------
petal = leaf('Plum petal', 0xf0a3b6, 0xfbdde3, .55, 0); yolk = plain('Stamen', 0xe9c04a, .6)
def scoop(r, z=.02, wide=.52): return [(r * .55, 0, z * .3)] + [(r * (.55 + .5 * math.cos(q)), r * wide * math.sin(q), z * (.55 + .5 * math.cos(q))) for q in (i * math.tau / 12 for i in range(12))], [(0, 1 + i, 1 + (i + 1) % 12) for i in range(12)]
loose, hearts, buds = Heap(), Heap(), Heap(); b_, q_ = BALL2; q_ = q_.tolist()
def flower(c, w, lean):
    turn = Matrix.Rotation(lean[1], 3, 'Y') @ Matrix.Rotation(lean[0], 3, 'X'); t = u(0, 6.3)
    for k in range(5):
        v, f = scoop(w, w * .42); q = Matrix.Rotation(t + k * math.tau / 5, 3, 'Z'); loose.lay([turn @ (q @ Vector(a) + Vector((0, 0, .002 * k))) for a in v], f, *c)
    hearts.lay(b_ * w * .22 * np.array((1, 1, .6), np.float32), q_, *(Vector(c) + turn @ Vector((0, 0, .008))))
for cx, cy, r, n in ((-8.0, 3.7, .8, 4), (-9.0, .7, .5, 2), (-7.0, .8, .5, 3), (-8.0, -4.5, .6, 2), (-9.0, -2.5, .4, 1), (7.4, 4.5, .7, 2), (8.8, 2.6, .5, 1), (8.4, -.9, .5, 2), (7.0, -2.3, .4, 2), (8.7, -3.7, .4, 2), (7.1, -4.4, .4, 1), (-4, 5.6, 1.3, 2), (2, 5.7, 1.6, 2), (-2, -5.6, 1.6, 2), (4, -5.5, 1, 1)):
    for i in range(n):                                            # the stream leaves them in little drifts along the banks
        x, y = next((q for q in ((random.gauss(cx, r), random.gauss(cy, r)) for _ in range(300)) if .3 < bank(*q) < .5 and outside(*q, .1) and abs(q[1]) > .25 and not spanned(*q, .1) and min(math.hypot(q[0] - k[0], q[1] - k[1]) for k in SWIM) > .75), (99, 99))
        if x > 90: continue
        for k in range(random.randint(2, 4)):
            px, py = x + random.gauss(0, .1), y + random.gauss(0, .08); loose.lay(*scoop(u(.05, .068), .03, .36), px, py, max(at(px, py) + .03, WATER + .008), u(0, 6.3), (u(-.5, .5), u(-.5, .3)))
        if i % 3 == 0: flower((x, y, max(at(x, y) + .03, WATER + .008)), u(.05, .06), (u(-.15, .15), u(-.15, .15)))
bark = stone('Bark', 0x4d3b33, 0x2c211d, 0x7d6a5c, None, crack=0, wear=.3); twig = Heap()
def bough(points, r0, r1, clusters):
    """A crooked branch with blossom and buds in bunches on short twigs."""
    p = [Vector(q) for q in points]; p = [p[0]] + [(a.lerp(b, w) + Vector((u(-.05, .05), u(-.05, .05), u(-.04, .04)))) for a, b in zip(p, p[1:]) for w in (.33, .67, 1)]
    twig.lay(*sweep(p, np.linspace(r0, r1, len(p)), 7))
    for i in range(clusters):
        k = 1 + (i * (len(p) - 1)) // clusters; root = p[k - 1].lerp(p[k], random.random()); a = u(0, 6.3); d = Vector((math.cos(a), math.sin(a), u(.1, .5))); tip = root + d * u(.1, .24)
        twig.lay(*sweep([root, (root + tip) / 2 + Vector((u(-.02, .02), u(-.02, .02), .015)), tip, tip + d * .1], [.011, .008, .006, .003], 5))
        for _ in range(random.randint(3, 6)): flower(tip + Vector((u(-.085, .085), u(-.085, .085), u(-.01, .05))), u(.045, .065), (u(-.6, .6), u(-.6, .4)))
        for q in range(random.randint(1, 3)): buds.lay(b_ * u(.016, .024) * np.array((1, 1, 1.25), np.float32), q_, *(tip + d * (.04 + .045 * q) + Vector((u(-.02, .02), u(-.02, .02), .015))))
bough([(-7.6, 6.8, 1.2), (-7.9, 5.8, 1.35), (-7.5, 4.95, 1.3), (-7.8, 4.2, 1.2), (-7.35, 3.55, 1.05)], .085, .02, 8)
bough([(-7.5, 4.95, 1.3), (-6.95, 4.5, 1.4), (-6.75, 3.95, 1.3)], .04, .012, 5); bough([(-7.8, 4.2, 1.2), (-8.3, 3.95, 1.3), (-8.5, 3.5, 1.25)], .035, .01, 4); bough([(-7.9, 5.8, 1.35), (-8.6, 5.2, 1.5), (-8.8, 4.6, 1.4)], .04, .012, 5)
twig.done('Bough', bark)[0]['solid'] = 0
for h, m in ((loose, petal), (hearts, yolk), (buds, plain('Bud', 0xc75f80, .5))): h.done('Petals', m, smooth=True)[0]['solid'] = 0
say('petals')

sun(s, 5.0, (1, .94, .82), (.50, .68, .80), .85); s.view_settings.look = 'AgX - Medium High Contrast'
w = s.world.node_tree; g = Graph(w); n = g.node('ShaderNodeTexNoise'); g.put(n.inputs['Vector'], g.node('ShaderNodeTexCoord').outputs['Generated']); n.inputs['Scale'].default_value = 5; n.inputs['Detail'].default_value = 3
clouds = g.node('ShaderNodeBackground'); g.put(clouds.inputs[0], g.mix(g.ramp(n.outputs[0], .42, .62), (.20, .42, .52, 1), (1.0, 1.05, 1.0, 1))); m = g.node('ShaderNodeMixShader')   # only polished stone and water see them
g.put(m.inputs[0], g.node('ShaderNodeLightPath').outputs['Is Glossy Ray']); g.put(m.inputs[1], w.nodes['Background'].outputs[0]); g.put(m.inputs[2], clouds.outputs[0]); g.put(w.nodes['World Output'].inputs[0], m.outputs[0])
shoot(s, out, samples, size)
