"""Đá đêm: a street-food alley at night, just after rain. Riven blue slate with a worn copper line on
wet asphalt; around it a bread cart, plastic stools, a parked scooter, lanterns, cables and a sleeping cat."""
import os, sys
from functools import lru_cache
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from paint import *
from mathutils import Euler, noise as field_noise
out, size, samples, final = options('slate')
s = reset(11); say('start')
u = random.uniform

# Shapes: every one returns (vertices, faces) ------------------------------------------------
@lru_cache(None)
def block(w, d, h, r=.02):
    """A rounded box standing on height 0."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for q in bm.verts: q.co = (q.co.x * w, q.co.y * d, (q.co.z + .5) * h)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(r, w * .45, d * .45, h * .45), segments=2, profile=.5, affect='EDGES')
    bm.verts.index_update(); shape = [tuple(q.co) for q in bm.verts], [tuple(q.index for q in p.verts) for p in bm.faces]; bm.free(); return shape

def lathe(profile, n=28):
    v = [(r * math.cos(i * math.tau / n), r * math.sin(i * math.tau / n), z) for r, z in profile for i in range(n)]
    return v, [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(profile) - 1) for i in range(n)]

def wheel(profile, n=28, axis=1):
    """The same, lying along y (1) or x (0)."""
    v, f = lathe(profile, n); return [(q[0], q[2], q[1]) if axis else (q[2], q[1], q[0]) for q in v], f

def curve(points, k=6):
    """More points on a smooth line through the given ones."""
    p = [Vector(q) for q in points]; p = [p[0] * 2 - p[1]] + p + [p[-1] * 2 - p[-2]]; o = []
    for i in range(1, len(p) - 2):
        for j in range(k):
            t = j / k; a, b, c, d = p[i - 1:i + 3]
            o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return o + [p[-2]]

def pipe(points, r, n=8):
    """A round tube along a line; r is one radius or one for each point."""
    p = [Vector(q) for q in points]; v, f = [], []; side = None
    for i, q in enumerate(p):
        d = (p[min(i + 1, len(p) - 1)] - p[max(i - 1, 0)]).normalized()
        side = (d.cross(Vector((0, 0, 1)) if abs(d.z) < .95 else Vector((1, 0, 0))) if side is None else side - d * side.dot(d)).normalized(); up = side.cross(d)
        w = r[i] if isinstance(r, (list, tuple)) else r
        v += [q + side * math.cos(a * math.tau / n) * w + up * math.sin(a * math.tau / n) * w for a in range(n)]
        if i: f += [((i - 1) * n + a, (i - 1) * n + (a + 1) % n, i * n + (a + 1) % n, i * n + a) for a in range(n)]
    return v, f + [tuple(range(n - 1, -1, -1)), tuple(range(len(v) - n, len(v)))]

def loft(rings, n=24):
    """A body along x from cross-sections (x, half width, bottom, top, squareness)."""
    v = []
    for x, w, a, b, *q in rings:
        e = 2 / (q[0] if q else 2.6)
        for i in range(n):
            c, d = math.cos(i * math.tau / n), math.sin(i * math.tau / n)
            v.append((x, w * math.copysign(abs(c) ** e, c), (a + b) / 2 + (b - a) / 2 * math.copysign(abs(d) ** e, d)))
    k = len(rings)
    return v, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(k - 1) for i in range(n)] + [tuple(range(n)), tuple(range((k - 1) * n, k * n))]

class Kit:
    """One prop of several materials in one mesh, to be copied with put()."""
    def __init__(self): self.v, self.f, self.m, self.mats = [], [], [], []; self.n = 0
    def on(self, shape, mat, x=0, y=0, z=0, turn=0.0, tilt=(0, 0), size=1.0):
        a = np.array([tuple(p) for p in shape[0]], np.float32) * np.array(size, np.float32)
        m = np.array(Matrix.Rotation(turn, 3, 'Z') @ Matrix.Rotation(tilt[1], 3, 'Y') @ Matrix.Rotation(tilt[0], 3, 'X'), np.float32)
        if mat not in self.mats: self.mats.append(mat)
        self.v.append(a @ m.T + np.array((x, y, z), np.float32))
        self.f += [tuple(i + self.n for i in q) for q in shape[1]]; self.m += [self.mats.index(mat)] * len(shape[1]); self.n += len(a); return self
    def mesh(self, name, sharp=38):
        me = bpy.data.meshes.new(name); me.from_pydata(np.concatenate(self.v).tolist(), [], self.f)
        for m in self.mats: me.materials.append(m)
        me.polygons.foreach_set('material_index', self.m)
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
        me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(sharp)); return me

# Materials ----------------------------------------------------------------------------------
def slate(name, base, dark, light, vary=.1, rust=.3, ledges=5, moss=0.0):
    """Slate split along its layers: broad flat ledges with low steps between them, fine grain, a damp sheen."""
    def build(tree, b):
        g = Graph(tree); own = g.node('ShaderNodeObjectInfo').outputs['Random']                # one number for each stone
        turn = g.node('ShaderNodeVectorRotate', rotation_type='Z_AXIS'); g.put(turn.inputs['Vector'], g.place); g.put(turn.inputs['Angle'], g.mul(g.math('ROUND', g.mul(own, 3), 0), .8)); g.place = turn.outputs[0]
        broad = g.noise(.8, 4, .55, .5); fine = g.noise(17, 8, .7); grain = g.noise(3.4, 7, .7, .15, (1, 7, 3), 4)
        n = g.mul(g.noise(.75, 3, .45, .35, (1, 1.3, 9), 7), ledges); f = g.math('FRACT', n, 0)
        ledge = g.mul(g.plus(g.math('FLOOR', n, 0), g.ramp(f, 0, .06)), 1 / ledges)
        c = g.mix(g.mul(g.ramp(broad, .38, .7), .6), rgb(base), rgb(dark))
        c = g.mix(g.mul(g.ramp(grain, .5, .72), .34), c, rgb(light)); c = g.mix(g.mul(g.ramp(grain, .48, .3), .35), c, rgb(dark))
        c = g.mix(g.mul(g.ramp(fine, .45, .3), .5), c, rgb(dark))
        c = g.mix(g.mul(g.ramp(f, .93, 1.0), .45), c, rgb(dark)); c = g.mix(g.mul(g.ramp(f, .07, .02), .1), c, rgb(light))
        c = g.mix(g.mul(g.cracks(.55, .012), .55), c, rgb(dark), 'MULTIPLY')
        c = g.mix(g.mul(g.ramp(g.noise(1.5, 5, .6, seed=21), .58, .76), rust), c, rgb(0x94714f))
        c = g.mix(g.mul(g.worn(.03), .55), c, rgb(light))
        c = g.mix(g.ramp(g.corner(.2), .95, .45, (0.0, .7)), c, rgb(dark), 'MULTIPLY')
        if moss: c = g.mix(g.mul(g.ramp(g.plus(g.noise(3.5, 6, .7, seed=9), g.ramp(g.corner(.2), .95, .5, (0., .16))), .56, .7), moss), c, rgb(0x46583a))
        tone = g.ramp(g.math('FRACT', g.mul(own, 7), 0), 0, 1, (1 - vary, 1 + vary * .6)); k = g.node('ShaderNodeCombineColor'); [g.put(k.inputs[i], tone) for i in range(3)]
        g.put(b.inputs['Base Color'], g.mix(1.0, c, k.outputs[0], 'MULTIPLY'))
        g.put(b.inputs['Roughness'], g.ramp(g.noise(1.7, 4, seed=13), .4, .62, (.36, .68)))
        g.bump(b, g.plus(ledge, g.plus(g.mul(fine, .09), g.mul(grain, .12))), .6, .045)
    return material(name, build)

def asphalt(t, b):
    g = Graph(t); wet = g.ramp(g.noise(.55, 4, .55, .4, seed=3), .42, .6)
    c = g.mix(g.ramp(g.noise(42, 2, .7), .48, .7), rgb(0x414953), rgb(0x5c666f))
    c = g.mix(g.ramp(g.noise(.8, 4, seed=8), .4, .7), c, rgb(0x363d46)); c = g.mix(g.mul(wet, .5), c, rgb(0x2a3038))
    g.put(b.inputs['Base Color'], g.mix(g.mul(g.cracks(.5, .012), .6), c, rgb(0x171a1f)))
    g.put(b.inputs['Roughness'], g.mix(wet, (.6,) * 3 + (1,), (.2,) * 3 + (1,))); g.bump(b, g.noise(38, 3, .7), .35, .01)

def paver(t, b):
    g = Graph(t); r = g.each()
    c = g.mix(g.ramp(r, .78, .82), rgb(0x424953), rgb(0x52454a)); c = g.mix(g.mul(g.ramp(g.noise(9, 7, .7), .45, .7), .5), c, rgb(0x59616c))
    c = g.mix(g.ramp(g.noise(.7, 4, seed=2), .4, .7), c, rgb(0x23282f)); c = g.mix(g.ramp(g.corner(.08), .9, .4, (0., .35)), c, rgb(0x14171c))
    g.put(b.inputs['Base Color'], c); g.put(b.inputs['Roughness'], g.ramp(g.noise(1.1, 4, seed=5), .42, .6, (.24, .6))); g.bump(b, g.noise(26, 5, .7), .35, .01)

def puddle(t, b):
    """A dark film that lets the paving through and mirrors what hangs above."""
    g = Graph(t); clear = g.node('ShaderNodeBsdfTransparent'); clear.inputs[0].default_value = (.42, .5, .56, 1)
    gloss = g.node('ShaderNodeBsdfGlossy'); gloss.inputs['Roughness'].default_value = .06
    n = g.node('ShaderNodeBump'); n.inputs['Strength'].default_value = .06; n.inputs['Distance'].default_value = .03; g.put(n.inputs['Height'], g.noise(5, 2, .5, .5, (.5, 1.6, 1))); g.put(gloss.inputs['Normal'], n.outputs[0])
    m = g.node('ShaderNodeMixShader'); m.inputs[0].default_value = .085; g.put(m.inputs[1], clear.outputs[0]); g.put(m.inputs[2], gloss.outputs[0])
    g.put(t.nodes['Material Output'].inputs[0], m.outputs[0])

def painted(name, colour, rough=.38, grime=.45, drops=True, metal=0.0):
    """Used plastic or enamel: uneven dirt, and rain still standing on it."""
    def build(t, b):
        g = Graph(t); k = rgb(colour); low = tuple(q * .38 for q in k[:3]) + (1,)
        c = g.mix(g.mul(g.ramp(g.noise(3.2, 7, .7), .45, .72), grime), k, low)
        g.put(b.inputs['Base Color'], g.mix(g.ramp(g.corner(.12), .9, .35, (0., .7)), c, low)); b.inputs['Metallic'].default_value = metal
        if drops:
            d = g.node('ShaderNodeTexVoronoi'); g.put(d.inputs['Vector'], g.place); d.inputs['Scale'].default_value = 16
            g.bump(b, g.ramp(d.outputs['Distance'], .34, .1), .35, .012)
    return material(name, build, rough=rough)

def copper(t, b):
    g = Graph(t); c = g.mix(g.ramp(g.noise(5, 4, .6), .4, .7), rgb(0xcf9a6e), rgb(0x9c6c4c)); c = g.mix(g.mul(g.ramp(g.noise(2.3, 5, seed=4), .56, .7), .8), c, rgb(0x5e5e45))
    g.put(b.inputs['Base Color'], c); b.inputs['Metallic'].default_value = .45; g.put(b.inputs['Alpha'], g.ramp(g.noise(3.6, 6, .75, seed=17), .34, .38))

plate = slate('Plate slate', 0x6d7886, 0x47515e, 0x8d98a6, .08)
slab = slate('Slab slate', 0xaab8c9, 0x788799, 0xd0dae4, .06, .26)
rough = slate('Wall slate', 0x707b89, 0x434c58, 0x97a2af, .2, .4, 8, .7)
dark = plain('Dark', 0x04050a, 1)
bed = stone('Soil', 0x32363a, 0x202326, 0x44494c, (0x2c3826, 0x44523a), .5, crack=0, wear=0, vary=0)
red, blue, teal, ivory = painted('Red plastic', 0x96453d), painted('Blue plastic', 0x45637f), painted('Teal enamel', 0x4f8480, .3), painted('Ivory plastic', 0xb9ad8c, .5)
green = painted('Green plastic', 0x3d7a5c); steel = painted('Steel', 0x9aa3ad, .28, .4, True, .7); black = painted('Rubber', 0x17191d, .5, .2); chrome = plain('Chrome', 0xc4ccd4, .16, .9)
wood = stone('Crate wood', 0x8a6544, 0x573c28, 0xb18a60, None, crack=.2, grain=6, vary=.25); foam = painted('Foam box', 0x8d959c, .8, .5)
hole = plain('Hole', 0x0b0c10, .9); white = painted('Bowl', 0xb4bac0, .25, .2, False)

# Ground -------------------------------------------------------------------------------------
v, f = prism(box(0, 0, 90, 70), -1, FLOOR - .085); pierce(add('Soil', v, f, bed, both=False))
v, f = prism(box(0, 0, 11.96, 9.06, 0, .75), -.9, FLOOR); pierce(add('Soil', v, f, material('Asphalt', asphalt), both=False))
LEVEL = FLOOR - .055
v, f = prism(box(0, 0, 60, 50), LEVEL - .02, LEVEL); w = pierce(add('Water', [(x, y, LEVEL) for x, y in box(0, 0, 60, 50)], [(0, 1, 2, 3)], material('Puddle', puddle), both=False))
DIPS = [(-7.2, .55, .54), (-6.75, 4.0, .6), (7.0, 2.85, .7), (9.3, 2.75, .8), (7.0, -3.5, .8), (8.9, -3.6, .9), (-8.75, -3.0, .7), (-6.7, -4.0, .5), (-2.9, 5.45, .8), (2.0, 5.6, .9), (-1.6, -5.4, .8), (3.0, -5.5, .8), (6.75, -.55, .5)]
def height(x, y):
    h = field_noise.noise(Vector((x * .5, y * .5, 3))) * .05
    for a, b, r in DIPS: h -= .075 * max(0, 1 - ((x - a) ** 2 + (y - b) ** 2) / r ** 2)
    return FLOOR - .022 + h
# Interlocking zigzag pavers, the kind most pavements here are made of.
L, W, e = .64, .32, .05; floor = Heap()
side = [(e if k % 2 else 0, -L / 2 + .005 + (L - .01) * k / 4) for k in range(5)]
zig = [(W / 2 - .005 + a - e / 2, b) for a, b in side] + [(-W / 2 + .005 + a - e / 2, b) for a, b in side[::-1]]
v, f = prism(zig, -.14, 0, .004)
for i in range(-44, 45):
    for j in range(-13, 17):
        x, y = i * W, (j + (.5 if i % 2 else 0)) * L
        if abs(x) < 5.7 and abs(y) < 4.2 or not onscreen(x, y, 120): continue
        floor.lay(v, f, x, y, height(x, y) + u(-.008, .008), 0, (u(-.02, .02), u(-.02, .02)))
floor.done('Bricks', material('Paver', paver), .008); say('ground')

# Table --------------------------------------------------------------------------------------
def hewn(kind, x, y, w, d):
    """A slab with straight sides, uneven chips along them and one broken corner."""
    p = []; big = random.randrange(4); cut = [u(.09, .13) if k == big else u(.02, .045) for k in range(4)]
    for k, (cx, cy, dx, dy) in enumerate(((-1, -1, 1, 0), (1, -1, 0, 1), (1, 1, -1, 0), (-1, 1, 0, -1))):
        X, Y = x + cx * w / 2, y + cy * d / 2; run, half = (w, d / 2) if dx else (d, w / 2); a, b = cut[k], run - cut[(k + 1) % 4]
        if k == big: q, r = a * u(.5, .7), a * u(.5, .7); p.append((X + dx * q - dy * r, Y + dy * q + dx * r))
        n = random.randint(1, 3); edge = [(a, 0)]
        for i in range(n):
            wide = u(.05, .17); deep = .006 + .022 * random.random() ** 1.5; t = a + (b - a) * i / n + u(.01, (b - a) / n - wide - .005)
            edge += [(t, 0), (t + wide * u(.2, .45), deep), (t + wide * u(.6, .85), deep * u(.5, 1)), (t + wide, 0)]
        for t, deep in edge + [(b, 0)]:
            deep += .022 * (1 - half / math.hypot(half, t - run / 2))          # prism() pulls the top towards the middle; without this straight sides would bow
            p.append((X + dx * t - dy * deep, Y + dy * t + dx * deep))
    return p
tiles(plate, slab, shape=hewn); wall(rough); plinths(rough); seam(plate)
line, groove = Heap(), Heap()
def inlay(x, y, w, d):
    """A closed copper line with stepped corners, let into the slab."""
    a, b, n = w / 2 - .09, d / 2 - .09, .1
    p = [(-a + n, -b), (a - n, -b), (a - n, -b + n), (a, -b + n), (a, b - n), (a - n, b - n), (a - n, b), (-a + n, b), (-a + n, b - n), (-a, b - n), (-a, -b + n), (-a + n, -b + n)]
    way = [((q[0] > o[0]) - (q[0] < o[0]), (q[1] > o[1]) - (q[1] < o[1])) for o, q in zip(p, p[1:] + p[:1])]
    for heap, t, z in ((groove, .023, .0008), (line, .0145, .002)):
        v = [(px + k * t * (-e[1] - f[1]), py + k * t * (e[0] + f[0]), z) for k in (-1, 1) for (px, py), e, f in zip(p, way[-1:] + way, way)]
        heap.lay(v, [(i, (i + 1) % 12, 12 + (i + 1) % 12, 12 + i) for i in range(12)], x, y)
for kind, x, y, pw, pd, sw, sd in zones(): inlay(x, y, sw, sd); inlay(-x, -y, sw, sd)
for x in (-COLUMN, COLUMN): inlay(x, 0, 1.24, 1.24)
flat = line.done('Inlay', material('Copper', copper)) + groove.done('Groove', plain('Groove', 0x5d5f60, .8))
if not final: pits(rough, slab, dark); mate_base(rough, plate)
say('table')

# Street furniture ---------------------------------------------------------------------------
def square(half, z, n=48, p=6):
    o = []
    for i in range(n):
        c, d = math.cos((i + .5) * math.tau / n), math.sin((i + .5) * math.tau / n); r = half / (abs(c) ** p + abs(d) ** p) ** (1 / p); o.append((r * c, r * d, z))
    return o
def stool(mat):
    """The low plastic stool: one moulded piece with an arch between each pair of legs."""
    n = 48; rows = [(.05, .50), (.055, .592), (.262, .598), (.272, .615), (.30, .615), (.315, .59), (.33, .50)]
    v = [q for half, z in rows for q in square(half, z, p=2 if half < .1 else 6)]
    k = Kit().on((v, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rows) - 1) for i in range(n)]), mat)
    m, w = 12, 14
    for thick in (0, .035):                                                          # outside and inside of the legs
        for leg in range(4):
            v = []
            for j in range(m + 1):
                t = j / m; span = math.pi / 4 * (1 - .62 * math.sqrt(max(0, 1 - ((1 - t) / .66) ** 2))); half = .33 + .11 * t - thick
                for i in range(w + 1):
                    a = math.pi / 4 + leg * math.pi / 2 + span * (2 * i / w - 1); c, d = math.cos(a), math.sin(a); r = half / (abs(c) ** 6 + abs(d) ** 6) ** (1 / 6); v.append((r * c, r * d, .5 * (1 - t)))
            k.on((v, [(j * (w + 1) + i, j * (w + 1) + i + 1, (j + 1) * (w + 1) + i + 1, (j + 1) * (w + 1) + i) for j in range(m) for i in range(w)]), mat)
            for i in (0, w): k.on(pipe([v[j * (w + 1) + i] for j in range(m + 1)], .02, 6), mat)
    for i in range(8): a = i * math.tau / 8 + .39; k.on(block(.12, .024, .004, .001), hole, .155 * math.cos(a), .155 * math.sin(a), .5975, a)
    return k.mesh('Stool')
stools = {'r': stool(red), 'b': stool(blue), 'g': stool(teal)}

broth, noodle, beef, herb, tea, lime = plain('Broth', 0x8a5526, .12), plain('Noodle', 0xcbbd98, .5), plain('Beef', 0x7a4238, .5), leaf('Herb', 0x3c6a2a, 0x7aa046, .5), plain('Tea', 0x9a5a1c, .1), plain('Lime', 0x7fa03c, .4)
def bowl(seed):
    r = random.Random(seed); k = Kit().on(lathe([(.001, .02), (.09, .02), (.1, 0), (.12, .03), (.2, .1), (.235, .175), (.222, .178), (.19, .12)]), white).on(lathe([(.21, .14), (.001, .14)]), broth)
    for i in range(9):
        a, q = r.uniform(0, 6.3), r.uniform(.03, .11); k.on(pipe(curve([(q * math.cos(a + b) * r.uniform(.8, 1.3), q * math.sin(a + b) * r.uniform(.8, 1.3), .142 + .01 * r.random()) for b in (0, 1, 2, 3, 4)], 4), .009, 5), noodle)
    for i in range(4): a = r.uniform(-.6, 1.4); k.on(block(.12, .07, .012, .005), beef, .1 * math.cos(a), .1 * math.sin(a), .15 + i * .004, r.uniform(0, 3), (r.uniform(-.2, .2), .1))
    for i in range(12): k.on(blade(.06, .016, .4, 3), herb, r.uniform(-.12, .06), r.uniform(-.12, .08), .16, r.uniform(0, 6.3))
    for q in (-.012, .018): k.on(block(.52, .013, .012, .003), wood, .1, .03 + q, .186, .5 + q)
    return k.mesh('Bowl')
bowls = [bowl(q) for q in range(3)]
glass = Kit().on(lathe([(.05, 0), (.07, .19), (.062, .19), (.055, .15)], 18), chrome).on(lathe([(.06, .15), (.001, .15)], 18), tea).mesh('Glass')
caddy = Kit().on(block(.34, .24, .05), steel).on(lathe([(.05, 0), (.055, .2), (.03, .24), (.02, .3), (.001, .3)], 14), red, -.09, .04, .04).on(lathe([(.045, 0), (.05, .18), (.02, .25), (.001, .25)], 14), broth, .02, .05, .04).on(lathe([(.05, 0), (.05, .12), (.001, .12)], 14), ivory, .1, -.03, .04).mesh('Caddy')
plateful = Kit().on(lathe([(.001, .01), (.12, .01), (.17, .035), (.16, .04), (.12, .02)]), white)
for i in range(26): plateful.on(blade(.13, .03, .6, 4), herb, u(-.08, .08), u(-.08, .08), .03, u(0, 6.3))
for a in (0, 2.2, 4): plateful.on(lathe([(.045, 0), (.045, .02), (.001, .02)], 14), lime, .09 * math.cos(a), .09 * math.sin(a), .06, 0, (.3, .2))
plateful = plateful.mesh('Greens')
def table(w, d, top):
    k = Kit().on(block(w, d, .05, .025), steel, z=.78).on(block(w - .07, d - .07, .02, .008), top, z=.822)
    for a in (-1, 1): k.on(pipe([(a * w * .42, -d * .45, 0), (-a * w * .3, -d * .35, .78)], .026), steel).on(pipe([(a * w * .42, d * .45, 0), (-a * w * .3, d * .35, .78)], .026), steel)
    return k.mesh('Folding table')
def laid(x, y, turn, w, d, top, plan):
    """A folding table with things on it; plan holds (thing, x, y) on the table."""
    put(table(w, d, top), x, y, FLOOR, turn); c, q = math.cos(turn), math.sin(turn)
    for what, a, b in plan: put(what, x + a * c - b * q, y + a * q + b * c, FLOOR + .842, u(0, 6.3))

def blob(parts, name, fine):
    m = bpy.data.metaballs.new(name); m.resolution = m.render_resolution = fine; m.threshold = .25
    for x, y, z, r, *q in parts:
        e = m.elements.new(); e.co = (x, y, z); e.radius = r
        if q: e.type = 'ELLIPSOID'; e.size_x, e.size_y, e.size_z = q
    o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); me.shade_smooth(); return me

def cat():
    """A ginger cat curled up, its chin on its tail. The coat is painted on the points."""
    parts = []
    for a, r, t in ((-62, .27, .33), (-90, .28, .33), (-118, .28, .33), (-148, .27, .34), (180, .27, .34), (150, .27, .34), (122, .27, .33), (96, .27, .31), (72, .28, .28), (50, .29, .24)):
        a = math.radians(a); parts.append((r * math.cos(a), r * math.sin(a) * .92, .19, t))
    parts += [(.34, .10, .27, .25), (.29, .13, .30, .19), (.355, -.045, .24, .085), (.405, -.03, .235, .085), (.46, .02, .1, .12), (.10, -.10, .1, .2)]
    me = blob(parts, 'Cat', .022); n = len(me.vertices); p = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', p); p = p.reshape(-1, 3)
    k = Kit().on(([tuple(q) for q in p], [tuple(q.vertices) for q in me.polygons]), None)
    tail = curve([(.10, -.44, .12), (.30, -.45, .09), (.50, -.32, .08), (.585, -.12, .08), (.54, .05, .09)], 6); k.on(pipe(tail, [.075] * 14 + [.07] * 6 + [.062, .055, .045, .03, .012], 12), None)
    for x, y, lean in ((.25, .235, -.35), (.455, .20, .35)):
        k.on(([(-.075, 0, 0), (.075, 0, 0), (0, .035, 0), (lean * .15, .13, .13), (0, -.028, .01)], [(0, 1, 2), (0, 3, 2), (2, 3, 1), (0, 4, 3), (4, 1, 3)]), None, x, y, .36, lean * -.4)
    skin = BVHTree.FromPolygons([tuple(q) for q in p], [tuple(q.vertices) for q in me.polygons]); on = lambda x, y, lift: (x, y, skin.ray_cast(Vector((x, y, 2)), Vector((0, 0, -1)))[0].z + lift)
    k.on(pipe([on(.362, -.078, .004), on(.398, -.070, .004)], .014, 8), plain('Nose', 0xa85f58, .5))
    for x, y in ((.275, .040), (.415, .066)): k.on(pipe(curve([on(x - .038, y + .014, .003), on(x, y - .012, .003), on(x + .038, y + .018, .003)], 4), .010, 6), plain('Lash', 0x2c1810))
    fur = lambda t, b: (lambda g: (g.put(b.inputs['Base Color'], g.mix(g.mul(g.noise(40, 4, .7), .35), g.node('ShaderNodeVertexColor', layer_name='Coat').outputs[0], rgb(0x5a3318))), g.bump(b, g.noise(38, 5, .75, .5), .5, .012)))(Graph(t))
    k.mats[0] = material('Fur', fur, rough=.9); body = k.mesh('Cat', 60)
    q = np.empty(len(body.vertices) * 3, np.float32); body.vertices.foreach_get('co', q); x, y, z = q.reshape(-1, 3).T
    a = np.arctan2(y, x); wave = np.sin(a * 13 + np.sin(np.hypot(x, y) * 11) * .8) * .5 + .5; stripe = np.clip((wave - .56) * 5, 0, 1) * np.clip((np.hypot(x, y) - .16) * 6, 0, 1)
    ginger, deep, cream = (np.array(rgb(c)[:3]) for c in (0xd2904e, 0x8c4c22, 0xcbb897))
    head = np.hypot(x - .345, y - .1) < .2; brow = np.clip((np.sin((x - .345) * 62) - .1) * 4, 0, 1) * (y > .12) * head; stripe = np.where(head, brow, stripe)
    col = ginger + (deep - ginger) * stripe[:, None]
    pale = np.clip(1 - np.hypot((x - .385) / .10, (y + .05) / .085), 0, .34)[:, None] * 3 * ((z > .1) & (y < .05))[:, None]; col = col + (cream - col) * np.clip(pale, 0, 1)
    i = np.arange(len(x)); ringed = (i >= n) & (i < n + len(tail) * 12); t = (i - n) / (len(tail) * 12)
    col = np.where((ringed & (t > .86))[:, None], cream, np.where((ringed & (np.sin(t * 46) > .25))[:, None], deep, np.where(ringed[:, None], ginger, col)))
    ear = (i >= n + len(tail) * 12) & (i < n + len(tail) * 12 + 10); col = np.where(ear[:, None], deep * .8, col); col = np.where((ear & ((i - n - len(tail) * 12) % 5 == 4))[:, None], np.array(rgb(0xc08a78)[:3]), col)
    paint_ = body.color_attributes.new('Coat', 'FLOAT_COLOR', 'POINT'); paint_.data.foreach_set('color', np.column_stack([col, np.ones(len(x))]).astype(np.float32).ravel())
    return body

def crate(w, d, h):
    k = Kit()
    for i in range(6): k.on(block(w, d / 6 - .02, .035, .008), wood, u(-.01, .01), (i + .5) * d / 6 - d / 2, h - .035, u(-.008, .008))
    for z in (.02, h * .36, h * .7):
        for a in (-1, 1): k.on(block(w, .03, h * .25, .008), wood, 0, a * d / 2, z).on(block(.03, d, h * .25, .008), wood, a * w / 2, 0, z)
    for a in (-1, 1):
        for b in (-1, 1): k.on(block(.07, .07, h - .04, .008), wood, a * (w / 2 - .03), b * (d / 2 - .03))
    return k.mesh('Crate')

def bottles(mat):
    k = Kit(); w, d = 1.0, .72
    for a in (-1, 1): k.on(block(w, .04, .42, .012), mat, 0, a * d / 2).on(block(.04, d, .42, .012), mat, a * w / 2, 0)
    k.on(block(w, d, .03), mat)
    for i in range(1, 5): k.on(block(.016, d, .3, .004), mat, i * w / 5 - w / 2, 0)
    for i in range(1, 4): k.on(block(w, .016, .3, .004), mat, 0, i * d / 4 - d / 2)
    brown = painted('Bottle glass', 0x3a2a18, .12, .1, False)
    for i in range(5):
        for j in range(4):
            if random.random() < .8: k.on(lathe([(.07, .02), (.07, .3), (.03, .42), (.028, .5), (.036, .5), (.036, .53), (.001, .53)], 14), brown if (i + j) % 7 else green, (i + .5) * w / 5 - w / 2, (j + .5) * d / 4 - d / 2)
    return k.mesh('Bottle crate')

def sandal(flip):
    """The honeycomb house slipper everybody owns."""
    o = [(.40, .02), (.37, .10), (.28, .145), (.12, .135), (-.10, .10), (-.27, .105), (-.36, .07), (-.39, 0), (-.36, -.075), (-.27, -.11), (-.10, -.115), (.12, -.135), (.28, -.13), (.37, -.07)]
    c = [(q.x, q.y * flip) for q in curve([(a, b, 0) for a, b in o] + [(*o[0], 0)], 3)[:-1]]; k = Kit().on(prism(c, 0, .065, .01), ivory)
    n = 14; arch = lambda x, a, r=0: (x, (.15 + r) * math.cos(a), .05 + (.14 + r) * math.sin(a))
    k.on(([arch(x, i * math.pi / n) for x in (.0, .29) for i in range(n + 1)], [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)]), ivory)
    for i in range(6):
        for j in range(5):
            x, a = .035 + j * .055, .42 + (i + (j % 2) * .5) * .42
            if a < 2.8: p = arch(x, a, .003); k.on(lathe([(.019, 0), (.001, .001)], 6), hole, *p, 0, (a - math.pi / 2, 0))
    for i in range(7):
        for j in range(3): k.on(lathe([(.012, 0), (.001, .001)], 6), hole, -.31 + i * .045, (j - 1) * .05, .0655)
    return k.mesh('Sandal')

def scooter():
    """An old step-through, nose along +x, leaning on its stand."""
    k = Kit(); cream = painted('Cream enamel', 0xb5ac92, .25, .35); seat = painted('Seat', 0x4a2c22, .4, .3)
    for x, w in ((1.02, .065), (-.92, .075)):
        k.on(wheel([(.36, -w), (.39, 0), (.36, w), (.25, w), (.24, 0), (.25, -w), (.36, -w)], 30), black, x, 0, .37)
        k.on(wheel([(.001, -.07), (.1, -.06), (.24, -.02), (.24, .02), (.1, .06), (.001, .07)], 20), chrome, x, 0, .37)
    k.on(loft([(.68, .05, .48, .62), (.82, .10, .56, .76), (1.02, .115, .60, .80), (1.22, .10, .54, .72), (1.38, .05, .42, .5)]), teal)          # front mudguard
    k.on(loft([(.52, .30, .36, 1.02, 4), (.57, .36, .32, 1.06, 4), (.63, .34, .34, 1.08, 4), (.70, .20, .44, 1.1, 3), (.76, .11, .56, 1.12, 2)], 32), teal)     # leg shield
    k.on(loft([(.60, .30, .42, .98, 4), (.515, .27, .42, .98, 4)], 32), cream)
    k.on(block(.72, .54, .07, .025), teal, .24, 0, .33).on(block(.62, .40, .012, .004), black, .24, 0, .4)
    for q in (-.15, -.05, .05, .15): k.on(block(.56, .018, .012, .004), hole, .24, q, .41)
    k.on(loft([(-.02, .13, .36, .82, 3), (-.14, .21, .34, .90, 3), (-.45, .29, .36, .95, 2.6), (-.85, .28, .42, .94, 2.4), (-1.15, .19, .52, .88, 2.2), (-1.36, .06, .62, .78, 2)], 32), teal)  # rear body
    for a in (-1, 1): k.on(loft([(-.25, .02, .46, .62), (-.42, .07, .38, .74), (-.75, .09, .36, .78), (-1.02, .06, .42, .72), (-1.2, .02, .52, .62)]), cream, 0, a * .25)
    k.on(loft([(.02, .10, .93, .98, 2.6), (-.04, .18, .90, 1.05, 2.8), (-.35, .235, .92, 1.07, 3), (-.62, .22, .92, 1.10, 3), (-.92, .19, .92, 1.10, 3), (-1.04, .10, .94, 1.04, 2.6)], 28), seat)
    k.on(pipe([(-.5, .238, 1.06), (-.5, 0, 1.1), (-.5, -.238, 1.06)], .012), chrome)
    k.on(loft([(.60, .09, 1.08, 1.24), (.70, .15, 1.08, 1.34), (.84, .15, 1.10, 1.36), (.93, .10, 1.12, 1.32)]), teal).on(wheel([(.10, 0), (.09, .03), (.001, .045)], 20, 0), chrome, .92, 0, 1.22)
    k.on(lathe([(.075, 0), (.07, .012), (.001, .012)], 18), white, .70, 0, 1.335, 0, (0, -.2))
    for a in (-1, 1):
        k.on(pipe(curve([(.74, a * .12, 1.24), (.70, a * .36, 1.27), (.62, a * .46, 1.27)], 4), .024), chrome).on(pipe([(.64, a * .43, 1.27), (.53, a * .62, 1.26)], .036, 10), black)
        k.on(pipe([(.74, a * .40, 1.28), (.66, a * .64, 1.255)], .012, 6), chrome)                                                                          # brake levers
        k.on(pipe(curve([(.70, a * .3, 1.27), (.74, a * .42, 1.45), (.70, a * .52, 1.54)], 4), .012, 6), chrome).on(lathe([(.001, .02), (.08, .015), (.095, 0), (.08, -.02), (.001, -.025)], 20), chrome, .69, a * .56, 1.56, 0, (0, .6), (1, 1.25, 1))
    for a in (-.13, 0, .13): k.on(pipe([(-1.0, a, .99), (-1.42, a, .99)], .014, 6), chrome)
    for x in (-1.1, -1.42): k.on(pipe([(x, -.15, .99), (x, .15, .99)], .014, 6), chrome)
    k.on(block(.05, .16, .09), red, -1.36, 0, .68).on(block(.02, .24, .17, .008), white, -1.38, 0, .50)
    k.on(pipe([(-.2, -.30, .26), (-.7, -.34, .28), (-1.15, -.34, .33)], [.03, .06, .055], 12), chrome).on(pipe([(-.05, .2, .3), (.02, .42, .01)], .02, 6), black)
    helmet = lathe([(.21, 0), (.215, .07), (.19, .16), (.12, .23), (.001, .255)], 28); k.on(helmet, red, -.62, .02, 1.09, 0, (.05, -.08), (1.15, 1, 1)).on(lathe([(.218, .055), (.219, .085)], 28), ivory, -.62, .02, 1.09, 0, (.05, -.08), (1.15, 1, 1))
    k.on(block(.12, .30, .012, .005), black, -.36, .02, 1.12, 0, (0, .12))
    return k.mesh('Scooter', 45)

def stripes(a, b, along=0, width=.32, name='Canvas'):
    def build(t, bs):
        g = Graph(t); d = g.node('ShaderNodeSeparateXYZ'); g.put(d.inputs[0], g.place)
        on = g.ramp(g.math('PINGPONG', d.outputs[along], width), width * .48, width * .52); c = g.mix(on, rgb(a), rgb(b))
        g.put(bs.inputs['Base Color'], g.mix(g.mul(g.ramp(g.noise(2.4, 7, .7), .42, .7), .6), c, rgb(0x2c2f33))); g.bump(bs, g.noise(5, 3), .3, .03)
    return material(name, build, rough=.7)
crust = stone('Crust', 0xc98a45, 0x8a4f22, 0xe6bd7c, None, crack=0, wear=0, grain=7, rough=.55, vary=.2)
bulb = plain('Bulb', 0xffc67a, .4, 0, 9)
def cart():
    """The bread and noodle cart. Its open counter faces +x, its awning covers the back."""
    k = Kit(); w, d, h = 1.55, 3.0, .95
    k.on(block(w - .2, d - .15, h - .3, .03), teal, 0, 0, .28).on(block(w, d, .06, .02), steel, 0, 0, h - .05)
    for a in (-1, 1): k.on(block(w - .1, .05, .1, .015), steel, 0, a * (d / 2 - .03), h)
    k.on(block(.05, d - .1, .1, .015), steel, -w / 2 + .05, 0, h)
    for a in (-1, 1):
        k.on(wheel([(.34, -.04), (.38, 0), (.34, .04), (.28, .03), (.28, -.03), (.34, -.04)], 28), black, 0, a * (d / 2 + .02), .38)
    k.on(pipe(curve([(-.5, -d / 2, .7), (-.5, -d / 2 - .4, .78), (.5, -d / 2 - .4, .78), (.5, -d / 2, .7)], 6), .025), steel)
    # Bread basket
    k.on(block(.86, .98, .09, .03), wood, .22, -.86, h)
    for i in range(17):
        a = i % 6; row = i // 6
        loaf = loft([(-.24, .015, .03, .06), (-.2, .05, .005, .10), (-.1, .075, 0, .13), (0, .08, 0, .14), (.1, .075, 0, .13), (.2, .05, .005, .10), (.24, .015, .03, .06)], 14)
        k.on(loaf, crust, .22 + (row - 1) * .12 + u(-.03, .03) + (.17 if a % 2 else -.17) * (row < 2), -1.22 + a * .145 + u(-.02, .02), h + .07 + row * .10, u(-.25, .25) + (.5 if row == 2 else 0), (0, u(-.08, .08)))
    # Pot of broth with its ladle, herb basket, bowls, board
    k.on(lathe([(.30, 0), (.34, .02), (.34, .34), (.365, .35), (.365, .365), (.325, .365), (.32, .26)], 36), steel, .18, .12, h).on(lathe([(.325, .27), (.001, .27)], 36), broth, .18, .12, h)
    k.on(pipe(curve([(.30, .02, .30), (.46, -.08, .5), (.62, -.16, .52)], 4), .014, 6), chrome, .0, .12, h)
    for i in range(16): a, q = u(0, 6.3), u(0, .24); k.on(blade(.07, .02, .3, 3), herb, .18 + q * math.cos(a), .12 + q * math.sin(a), h + .275, u(0, 6.3))
    k.on(lathe([(.001, .01), (.2, .01), (.27, .1), (.285, .1), (.21, 0)], 24), ivory, .38, .78, h)
    for i in range(46): a, q = u(0, 6.3), u(0, .2); k.on(blade(.17, .035, .7, 4), herb, .38 + q * math.cos(a), .78 + q * math.sin(a), h + .07 + u(0, .06), u(0, 6.3))
    for x, y, n in ((.0, 1.2, 6), (.45, 1.24, 4)):
        for i in range(n): k.on(lathe([(.09, 0), (.2, .08), (.215, .13), (.2, .13), (.1, .03), (.001, .03)], 24), white, x + u(-.008, .008), y + u(-.008, .008), h + i * .045)
    k.on(block(.3, .42, .04, .015), wood, -.42, -.2, h)
    for q in range(4): k.on(lathe([(.05, 0), (.055, .2), (.03, .25), (.022, .31), (.001, .31)], 14), (red, broth, green, red)[q], -.2 - .02 * q, .72 + q * .14, h)
    for a in (-1, 1): k.on(pipe([(-.55, a * 1.42, h), (-.55, a * 1.42, 1.78)], .025), steel).on(pipe([(-.05, a * 1.42, h), (-.05, a * 1.42, 1.62)], .02), steel)
    # Awning: a sagging sheet with a scalloped edge
    n, m = 32, 6; v = [(-1.05 + 1.12 * i / m, -1.62 + 3.24 * j / n, 1.86 - .24 * (i / m) ** 1.6 - .035 * math.sin(math.pi * (j % 8) / 8) * (i > 0)) for i in range(m + 1) for j in range(n + 1)]
    v += [(.085, -1.62 + 3.24 * j / n, 1.52 - .055 * abs(math.sin(math.pi * j / 4))) for j in range(n + 1)]
    k.on((v, [(i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j) for i in range(m + 1) for j in range(n)]), stripes(0x9a3a36, 0xa9a08c, 1, .405))
    k.on(pipe([(-.05, .3, 1.6), (.3, .3, 1.72), (.34, .3, 1.55)], .012, 6), black).on(lathe([(.02, .12), (.035, .1), (.075, .02), (.06, -.05), (.001, -.075)], 18), bulb, .34, .3, 1.42)
    return k.mesh('Cart')

thread = plain('Thread', 0xa07a3c, .8)
def silk(colour, power):
    """Lit from inside: brightest at the belly, darker towards the wooden caps, a weave across it."""
    def build(t, b):
        g = Graph(t); d = g.node('ShaderNodeSeparateXYZ'); g.put(d.inputs[0], g.node('ShaderNodeTexCoord').outputs['Object']); k = rgb(colour); face = g.node('ShaderNodeLayerWeight'); face.inputs[0].default_value = .35
        c = g.mix(g.ramp(g.math('ABSOLUTE', d.outputs[2], 0), .28, .05), k, tuple(min(1, q * 1.2 + .10 * w) for q, w in zip(k[:3], (1, .7, .3))) + (1,))
        g.put(b.inputs['Base Color'], k); g.put(b.inputs['Emission Color'], g.mix(g.mul(g.ramp(g.noise(9, 6, .7), .4, .7), .35), c, tuple(q * .5 for q in k[:3]) + (1,)))
        g.put(b.inputs['Emission Strength'], g.mul(g.ramp(d.outputs[2], .30, .02, (.35, 1)), g.mul(g.ramp(face.outputs['Facing'], .1, .95, (1, .45)), power)))
    return material(f'Silk {colour:x}', build, rough=.6)
def lantern(colour, power, squash=.82):
    """Silk over sixteen bamboo ribs, with a wooden cap at both ends."""
    n = 64; rows = 12; skin = silk(colour, power); v = []
    for k in range(rows + 1):
        t = math.pi * (.09 + .82 * k / rows)
        for i in range(n): r = .36 * math.sin(t) * (1 - .06 * (1 - abs(math.sin(i * math.pi / 4)))); a = i * math.tau / n; v.append((r * math.cos(a), r * math.sin(a), .36 * squash * math.cos(t)))
    k = Kit().on((v, [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for r in range(rows) for i in range(n)]), skin)
    for i in range(16): a = i * math.tau / 16; k.on(pipe([(.368 * math.sin(t) * math.cos(a), .368 * math.sin(t) * math.sin(a), .368 * squash * math.cos(t)) for t in [math.pi * (.09 + .82 * j / 10) for j in range(11)]], .007, 5), wood)
    k.on(lathe([(.07, 0), (.12, 0), (.12, .05), (.07, .05), (.07, 0)], 20), wood, 0, 0, .27).on(lathe([(.11, 0), (.11, .04), (.001, .04)], 20), wood, 0, 0, -.32)
    return k.mesh('Lantern', 25)

def tassel(line, ground=-9):
    """A knot and limp silk threads along a line; they come to rest on the ground."""
    k = Kit().on(pipe(line[:2], .011, 6), thread).on(lathe([(.001, -.035), (.03, -.02), (.036, 0), (.03, .02), (.001, .035)], 12), thread, *line[1]); r = random.Random(5)
    for i in range(60):
        a, q, long = i * 2.4, .045 * math.sqrt((i + .5) / 60), r.uniform(.96, 1.02); p = []
        for j, w in enumerate(line[1:]):
            w = line[1].lerp(w, long) + Vector((math.cos(a), math.sin(a), 0)) * q * (.55 + .3 * j) + Vector((r.uniform(-1, 1), r.uniform(-1, 1), 0)) * .006 * j; w.z = max(w.z, ground + .008 + .02 * r.random()); p.append(w)
        k.on(pipe(curve(p, 4), .005, 5), thread)
    return k.mesh('Tassel')

def lamp(x, y, z, colour, power, radius=.12):
    l = bpy.data.lights.new('Lamp', 'POINT'); l.energy = power; l.color = colour; l.shadow_soft_size = radius
    o = bpy.data.objects.new('Lamp', l); o.location = (x, y, z); s.collection.objects.link(o)
WARM, CYAN = (1, .58, .24), (.25, .82, 1)

# Far half: the cart on the left, a laid table on the right.
put(cart(), -7.95, 2.35, FLOOR, .05); lamp(-7.45, 2.65, 1.3, WARM, 70, .08)
for c, x, y, t in (('b', -7.08, 4.52, .3), ('g', 6.95, 3.95, .2), ('r', 8.35, 2.88, .1), ('b', 8.0, 5.0, .4)): put(stools[c], x, y, FLOOR - .02, t, u(.93, 1.0))
laid(8.25, 3.92, -.10, 1.75, 1.15, blue, ((bowls[0], -.45, -.2), (bowls[1], .40, .18), (glass, -.1, -.32), (glass, .05, .36), (caddy, -.42, .28), (plateful, .42, -.28)))
# Near half: the scooter on the right, the cat on the left.
put(scooter(), 7.55, -2.45, FLOOR - .01, 1.36, 1.38, (.09, 0))
put(crate(1.32, 1.12, .62), -7.45, -3.35, FLOOR - .02, .08); cloth = stripes(0x5b6f8c, 0x8d99a6, 0, .12, 'Blanket')
v, f = block(1.16, .98, .06, .025); put(Kit().on((v, f), cloth).mesh('Blanket'), -7.44, -3.34, FLOOR + .60, .16); put(cat(), -7.50, -3.33, FLOOR + .645, .12, 1.06)
for c, x, y, t in (('r', -9.4, -3.0, .5), ('g', 9.4, -3.4, .8)): put(stools[c], x, y, FLOOR - .02, t, u(.93, 1.0))
put(bottles(green), 7.45, -5.2, FLOOR - .02, .22); put(bottles(red), -9.95, .8, FLOOR - .02, .1); put(bottles(blue), 10.05, -.98, FLOOR - .02, -.15)
put(sandal(1), -6.56, -2.98, FLOOR - .02, 1.75); put(sandal(-1), -6.95, -4.25, FLOOR - .02, 2.5)

lit = {'r': lantern(0xb02c1e, .8), 'o': lantern(0xcf7a2c, .7), 'c': lantern(0x3f9c9c, .56)}; cord = plain('Cord', 0x15161a, .7); hanging = tassel([Vector((0, 0, h)) for h in (-.32, -.4, -.5, -.6)])
# The lamps stand outside the silk, so that every lantern can throw a shadow.
def hang(c, x, y, z, power=32):
    if z > .8: put(mesh('Cord', *pipe([(0, 0, 0), (0, 0, 2.5 - z)], .009, 5), cord), x, y, z + .28)
    put(lit[c], x, y, z); put(hanging, x, y, z); bpy.context.collection.objects[-1].visible_shadow = False      # the lamp hangs inside the threads
    lamp(x, y, z - .5, CYAN if c == 'c' else WARM, power, .2)
def lying(c, x, y, tilt, turn, power=21):
    """On its side, mouth up, pressed 3 cm into the paving, its tassel spilled over the stones."""
    m = Euler((tilt, 0, turn)).to_matrix(); ground = max(height(x, y), LEVEL); at = Vector((x, y, ground - .03 - min((m @ q.co).z for q in lit[c].vertices)))
    put(lit[c], *at, turn, 1.0, (tilt, 0)); foot = at + m @ Vector((0, 0, -.36)); d = m @ Vector((0, 0, -1)); d.z = 0; d.normalize(); e = Vector((-d.y, d.x, 0))
    put(tassel([foot] + [Vector((*(foot + d * a + e * b).xy, ground + h)) for a, b, h in ((.07, .0, .07), (.15, .02, 0), (.25, .06, 0), (.33, .13, 0))], ground), 0, 0, 0)
    lamp(*(at + m @ Vector((0, 0, .42))), WARM, power, .1)
hang('r', -9.0, 4.5, 1.1); hang('o', -6.75, 5.5, .9); hang('c', 9.6, 4.7, 1.0); hang('r', 6.9, 5.5, .9); hang('o', -6.74, 1.2, .72, 10); lying('r', 6.98, 2.98, 1.15, -1.2)
hang('o', 9.2, -5.2, .9); hang('r', -9.0, -5.1, .9); hang('c', 9.8, -2.1, 1.0, 28); hang('r', -9.7, -1.4, 1.0, 28); lying('r', 6.80, -1.15, 1.2, -.35); lying('o', -7.6, -4.5, 1.1, .9)
put(mesh('Bracket', *pipe(curve([(-7.2, .98, .8), (-7.2, .98, 1.25), (-7.0, 1.08, 1.42), (-6.74, 1.2, 1.38), (-6.74, 1.2, 1.2)], 5), .018, 6), steel), 0, 0, 0)

# Greens in foam boxes and stacked stools along both ends.
salad = [cluster(f'Salad{k}', leaf(f'Salad{k}', a, b, .6), 14, .30, .07, .7, .03, (.4, 1.2), 30 + k) for k, (a, b) in enumerate(((0x2f5a2c, 0x5f8a3c), (0x35603a, 0x7a9a4a), (0x55702c, 0x93a648)))]
def planter(x, y, turn, w=1.05):
    k = Kit()
    for a in (-1, 1): k.on(block(w, .06, .34), foam, 0, a * .27).on(block(.06, .6, .34), foam, a * (w / 2 - .03), 0)
    k.on(block(w - .06, .54, .26), bed); put(k.mesh('Foam box'), x, y, FLOOR - .02, turn); kind = random.choice(salad)
    for i in range(8): q = (i % 4 - 1.5) * .23; r = (-.12, .12)[i // 4]; put(kind, x + q * math.cos(turn) - r * math.sin(turn), y + q * math.sin(turn) + r * math.cos(turn), FLOOR + .22, u(0, 6.3), u(.75, 1.05))
for x, y, t in ((-3.35, 5.35, .04), (3.3, 5.4, -.06), (2.1, 5.36, .05), (-3.3, -5.4, -.05), (-2.05, -5.45, .06), (3.22, -5.38, .03), (-.4, 6.6, 0), (1.0, -6.5, 0)): planter(x, y, t)
for c, x, y, n in (('r', -2.2, 6.9, 4), ('g', 1.3, 6.9, 3), ('b', 2.4, -6.9, 4), ('g', -.9, -6.9, 3), ('r', 5.7, -6.5, 4), ('b', -6.0, 6.9, 4)):
    for i in range(n): put(stools[c], x + u(-.02, .02), y, FLOOR - .02 + i * .13, .1 + u(-.05, .05), .95)

def umbrella(a, b):
    """A wide stall umbrella of eight panels, its cloth sagging between the ribs."""
    k = Kit(); R = 1.55; m = 6
    for p in range(8):
        v = [(R * r / m * math.cos((p + q / 6) * math.pi / 4) * (1 - .05 * math.sin(math.pi * q / 6) * (r == m)), R * r / m * math.sin((p + q / 6) * math.pi / 4) * (1 - .05 * math.sin(math.pi * q / 6) * (r == m)), .62 * (1 - (r / m) ** 1.35) - .05 * math.sin(math.pi * q / 6) * r / m) for r in range(m + 1) for q in range(7)]
        k.on((v, [(r * 7 + q, r * 7 + q + 1, (r + 1) * 7 + q + 1, (r + 1) * 7 + q) for r in range(m) for q in range(6)]), (a, b)[p % 2], 0, 0, 1.25).on(pipe([(R * r / m * math.cos(p * math.pi / 4), R * r / m * math.sin(p * math.pi / 4), .632 * (1 - (r / m) ** 1.35) + 1.25) for r in range(m + 1)], .012, 5), steel)
    return k.on(pipe([(0, 0, 0), (0, 0, 1.95)], .035, 8), steel).on(lathe([(.09, 0), (.05, .06), (.001, .08)], 14), steel, 0, 0, 1.88).mesh('Umbrella', 25)
cloth_a, cloth_b, cloth_c = (stripes(c, c, 0, 1, 'Umbrella cloth') for c in (0x39636a, 0x9a937f, 0x8a4038))
put(umbrella(cloth_a, cloth_b), 9.7, 6.6, FLOOR, .2); put(umbrella(cloth_c, cloth_b), -7.7, -6.5, FLOOR, .3)
put(bottles(blue), .5, 5.48, FLOOR - .02, -.07)
for x, y, t in ((-10.1, -4.2, .3), (3.9, 7.0, .25), (-1.45, 5.5, .1), (-7.95, 5.4, -.2), (.4, -5.5, -.08)): put(crate(1.0, .8, .5), x, y, FLOOR - .02, t)
# Dry leaves blown down by the rain
fallen = [mesh('Leaf', *blade(.16, .032, .25, 4, .15), leaf(f'Dry {c:x}', c, d, .5, .1)) for c, d in ((0x6b5a2a, 0x94813c), (0x5a3f26, 0x7f5a30), (0x4b5a2c, 0x7a8440))]
n = 0
while n < 130:
    x, y = u(-10.3, 10.3), u(-7, 7.8)
    if outside(x, y, .12): put(random.choice(fallen), x, y, height(x, y) + .012, u(0, 6.3), u(.6, 1.2), (u(-.2, .2), u(-.1, .1))); n += 1

# House fronts beyond the outer edges, seen only on wide screens: tin roofs over dark plaster.
tin = stone('Tin roof', 0x4c5a66, 0x33291f, 0x71808c, None, crack=0, wear=.3, grain=5, rough=.5, vary=.1); plaster = stone('Plaster', 0x4a4d50, 0x2c2f33, 0x5f6266, None, crack=.6, wear=0)
for side, y0, y1 in ((1, .12, 8.6), (-1, .12, 8.6), (1, -7.6, -.95), (-1, -7.6, -.95)):
    n = 200; x0, x1 = 10.5, 15; v = [(side * a, y0 + (y1 - y0) * j / n, 1.45 + (.5 if a > x0 else 0) + .035 * math.sin((y1 - y0) * j / n * 26)) for a in (x0, x1) for j in range(n + 1)]
    put(Kit().on((v, [(j, j + 1, n + 2 + j, n + 1 + j) for j in range(n)]), tin).on(prism(box(side * (x0 + 2.5), (y0 + y1) / 2, 4.6, y1 - y0 - .1), 0, 1.38), plaster).mesh('House', 80), 0, 0, FLOOR)

# Cables over the four corners. They never cross the table or the line between the two halves.
wires = Heap()
def strand(a, b, count, slack=.35):
    a, b = Vector(a), Vector(b)
    for i in range(count):
        p, q = a + Vector((u(-.35, .35), u(-.35, .35), u(-.2, .2))), b + Vector((u(-.35, .35), u(-.35, .35), u(-.2, .2))); g = slack * u(.5, 1.5); side = u(-.45, .45)
        wires.lay(*pipe([p.lerp(q, t / 18) + Vector((side * math.sin(math.pi * t / 18), side * math.sin(math.tau * t / 18), -4 * g * (t / 18) * (1 - t / 18))) for t in range(19)], u(.014, .03), 6))
def aloft(x, y, h): k = 1 - h / EYE.z; return x * k, EYE.y + (y - EYE.y) * k, h     # where a cable hangs that is seen over this place
for a, b, n in (((-13.8, .5), (-6.6, 8.2), 7), ((13.4, -.9), (6.4, -7.6), 7), ((5.4, 8.4), (15.5, 2.6), 6), ((-5.8, -7.6), (-13.4, -.9), 6)): strand(aloft(*a, 2.4), aloft(*b, 2.4), n)
for o in wires.done('Cables', black, smooth=True) + flat: del o['solid']             # neither may hide a card
say('street')

# What the wet ground mirrors: lit windows and tubes high above, drawn where their image should fall.
@lru_cache(None)
def lights(colour, power):
    def build(t, b):
        g = Graph(t); c = g.node('ShaderNodeSeparateXYZ'); g.put(c.inputs[0], g.node('ShaderNodeTexCoord').outputs['Generated'])
        soft = g.mul(*[g.ramp(g.math('ABSOLUTE', g.math('SUBTRACT', c.outputs[i], .5), 0), .5, .1) for i in (0, 1)])
        e = g.node('ShaderNodeEmission'); e.inputs[0].default_value = rgb(colour); g.put(e.inputs[1], g.mul(soft, power)); g.put(t.nodes['Material Output'].inputs[0], e.outputs[0])
    return material(f'Light {colour:x} {power}', build)
def mirrored(points, colour, power, h=7, wide=None):
    up = lambda x, y: (x + x * h / EYE.z, y + (y - EYE.y) * h / EYE.z, h)
    v, f = pipe([up(*p) for p in points], wide, 6) if wide else ([up(*p) for p in points], [tuple(range(len(points)))])
    me = mesh('Mirrored', v, f, lights(colour, power)); put(me, 0, 0, 0); o = bpy.context.collection.objects[-1]
    o.visible_camera = o.visible_diffuse = o.visible_shadow = o.visible_transmission = False
def window(x, y, w, h, colour, power):
    for a in (-1, 1): mirrored(box(x + a * w * .26, y, w * .46, h), colour, power)
AMBER, ICE = 0xffa850, 0x59d6ff
for x, y, w, h, c in ((-7.2, .52, .6, .7, AMBER), (7.0, 2.85, .6, .7, AMBER), (9.3, 2.7, .7, .5, ICE), (-8.8, -3.0, .5, .7, ICE), (-2.9, 5.5, .7, .6, ICE), (2.0, 5.6, .8, .6, AMBER), (3, -5.5, .7, .6, ICE)): window(x, y, w, h, c, 8)
for x, y, c in ((-6.7, 4.0, ICE), (8.9, -3.6, ICE)): mirrored([(q.x, q.y) for q in curve([(x - .4, y - .2, 0), (x - .1, y + .1, 0), (x + .2, y - .1, 0), (x + .45, y + .2, 0)], 5)], c, 13, wide=.07)
mirrored(box(-4.6, 1.5, 2.4, 2.2), AMBER, 2.4); mirrored(box(4.6, -1.5, 2.4, 2.2), AMBER, 2.4); mirrored(box(0, .9, 2.2, .9), ICE, 2.6); mirrored(box(0, -.9, 2.2, .9), ICE, 2.6)

# Moonlight falls into the alley between the roofs: full on the table, dimmer towards the houses.
sun(s, 4.8, (.75, .86, 1), (.13, .20, .36), .75)
toward = bpy.data.objects['Sun'].rotation_euler.to_matrix() @ Vector((0, 0, 1)); H = 14
def shade(t, b):
    g = Graph(t); q = g.node('ShaderNodeVectorMath', operation='SUBTRACT'); g.put(q.inputs[0], g.place); q.inputs[1].default_value = toward * (H / toward.z)
    a = g.node('ShaderNodeVectorMath', operation='ABSOLUTE'); g.put(a.inputs[0], q.outputs[0]); d = g.node('ShaderNodeVectorMath', operation='SUBTRACT'); g.put(d.inputs[0], a.outputs[0]); d.inputs[1].default_value = (6.6, 3.6, 0)
    m = g.node('ShaderNodeVectorMath', operation='MAXIMUM'); g.put(m.inputs[0], d.outputs[0]); m.inputs[1].default_value = (0, 0, 0); k = g.node('ShaderNodeVectorMath', operation='MULTIPLY'); g.put(k.inputs[0], m.outputs[0]); k.inputs[1].default_value = (1, 1, 0)
    n = g.node('ShaderNodeVectorMath', operation='LENGTH'); g.put(n.inputs[0], k.outputs[0]); see = g.node('ShaderNodeBsdfTransparent'); g.put(see.inputs[0], g.ramp(n.outputs['Value'], 1.2, 4.2, (1.0, .42))); g.put(t.nodes['Material Output'].inputs[0], see.outputs[0])
put(mesh('Roofs', [(x, y, 0) for x, y in box(0, 0, 90, 70)], [(0, 1, 2, 3)], material('Roof shade', shade)), 0, 0, H); o = bpy.context.collection.objects[-1]
o.visible_camera = o.visible_diffuse = o.visible_glossy = o.visible_transmission = False
s.view_settings.look = 'AgX - Medium High Contrast'
shoot(s, out, samples, size)
