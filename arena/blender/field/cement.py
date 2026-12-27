"""Gạch bông: the courtyard of an old Saigon apartment block, late in the morning. Faded cement tiles
and terrazzo inside a wall of ventilated blocks; washing, a bicycle and a sleeping cat around it."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from paint import *
out, size, samples, final = options('cement')
s = reset(11); say('start')
u = random.uniform
sin, cos, pi, tau = math.sin, math.cos, math.pi, math.tau
P = COLUMN / 3                                   # three tiles to a column, so the joints run along the plates

# Shapes ----------------------------------------------------------------------------------------
def pipe(points, r, n=8, closed=False):
    """A round bar along points; r may be a function of the way along, 0 to 1."""
    p = [Vector(q) for q in points]; m = len(p); v, f, side = [], [], None
    for i, q in enumerate(p):
        d = (p[(i + 1) % m if closed else min(i + 1, m - 1)] - p[i - 1 if closed else max(i - 1, 0)]).normalized()
        side = d.orthogonal() if side is None else side - d * side.dot(d); side.normalize()
        up = d.cross(side); w = r(i / (m - 1)) if callable(r) else r
        v += [q + (side * cos(k * tau / n) + up * sin(k * tau / n)) * w for k in range(n)]
    for i in range(m if closed else m - 1):
        a, b = i * n, (i + 1) % m * n; f += [(a + k, a + (k + 1) % n, b + (k + 1) % n, b + k) for k in range(n)]
    return v, f if closed else f + [tuple(range(n))[::-1], tuple(range((m - 1) * n, m * n))]
def turned(profile, n=32):
    """A pot, a tin or a glass from (radius, height) pairs."""
    v = [(r * cos(i * tau / n), r * sin(i * tau / n), z) for r, z in profile for i in range(n)]
    return v, [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(profile) - 1) for i in range(n)]
def block(x0, x1, y0, y1, z0, z1): return prism([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], z0, z1)
def arc(cx, cy, r, a, b, n=16, z=0): return [(cx + r * cos(a + (b - a) * i / n), cy + r * sin(a + (b - a) * i / n), z) for i in range(n + 1)]
def whole(name, mat, parts, smooth=True):
    """Several shapes as one mesh to put down."""
    h = Heap(); [h.lay(*p) for p in parts]; return mesh(name, np.concatenate(h.v).tolist(), h.f, mat, smooth)
def group(parts, x, y, z=FLOOR, turn=0.0, size=1.0, tilt=(0, 0), room=.35):
    assert outside(x, y, room), (x, y)
    for me in parts: put(me, x, y, z, turn, size, tilt)

# Materials -------------------------------------------------------------------------------------
def motif(name, draw, n=256, over=4):
    """A tile drawn by formula: red, green and blue tell where the second, third and fourth colour go."""
    q = (np.arange(n * over) + .5) / (n * over) * 2 - 1; px = np.ones((n, n, 4), np.float32)
    for k, m in enumerate(draw(*np.meshgrid(q, q))): px[..., k] = m.reshape(n, over, n, over).mean((1, 3))
    im = bpy.data.images.new(name, n, n, is_data=True); im.pixels.foreach_set(px.ravel()); im.update(); return im
def star(x, y):
    a, b = abs(x), abs(y); r, t = np.hypot(x, y), np.arctan2(y, x); d, q = np.hypot(1 - a, 1 - b), np.arctan2(1 - b, 1 - a)
    return (d < .56) | (d > .63) & (d < .69), (r < .66 * abs(np.cos(2 * t)) ** .7) & (d > .69), (d < .46 * abs(np.cos(2 * q)) ** .8) | (r < .15)
def lattice(x, y):
    a, b = abs(x), abs(y); r, t = np.hypot(x, y), np.arctan2(y, x); d, q = np.hypot(1 - a, 1 - b), np.arctan2(1 - b, 1 - a)
    return a + b > 1.04, (a + b > .86) & (a + b < .95) | (d < .34 * abs(np.cos(2 * q)) ** .7), r < .52 * np.maximum(abs(np.cos(2 * t)), .62 * abs(np.sin(2 * t))) ** .9

def encaustic(name, art, colours, fade=.35, vary=.12, rough=.5, dirt=0x4a4234):
    def build(tree, b):
        g = Graph(tree); c = rgb(colours[0])
        if art:
            m = g.node('ShaderNodeMapping'); g.put(m.inputs[0], g.place); m.inputs['Location'].default_value = (.5, 0, 0); m.inputs['Scale'].default_value = (1 / P, 1 / P, 1)
            i = g.node('ShaderNodeTexImage', image=art); g.put(i.inputs[0], m.outputs[0]); k = g.node('ShaderNodeSeparateColor'); g.put(k.inputs[0], i.outputs[0])
            for part, colour in zip(k.outputs, colours[1:]): c = g.mix(part, c, rgb(colour))
        mean = tuple(sum(rgb(q)[i] for q in colours) / len(colours) for i in range(3)) + (1,)
        c = g.mix(g.ramp(g.noise(1.3, 6, .7, seed=4), .35, .7, (fade * .35, min(1, fade * 1.5))), c, mean)      # feet have worn the colour off
        c = g.mix(g.ramp(g.noise(.7, 5, .6, seed=8), .5, .74, (0, .45)), c, rgb(dirt), 'MULTIPLY')
        c = g.mix(g.ramp(g.corner(.12), .95, .5, (0.0, .6)), c, rgb(dirt), 'MULTIPLY')
        tone = g.ramp(g.each(), 0, 1, (1 - vary, 1 + vary)); k = g.node('ShaderNodeCombineColor'); [g.put(k.inputs[i], tone) for i in range(3)]
        g.put(b.inputs['Base Color'], g.mix(1.0, c, k.outputs[0], 'MULTIPLY'))
        g.put(b.inputs['Roughness'], g.ramp(g.noise(2.6, 5, seed=1), .3, .7, (rough - .12, rough + .2)))
        g.bump(b, g.noise(17, 5), .12, .01)
    return material(name, build)

def terrazzo(name, base, shade, chips, amount=.5, cells=21, rough=.34, vary=.04):
    def build(tree, b):
        g = Graph(tree)
        v = g.node('ShaderNodeTexVoronoi'); g.put(v.inputs['Vector'], g.place); v.inputs['Scale'].default_value = cells
        e = g.node('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE'); g.put(e.inputs['Vector'], g.place); e.inputs['Scale'].default_value = cells
        p = g.node('ShaderNodeSeparateColor'); g.put(p.inputs[0], v.outputs['Color'])
        tint = g.mix(g.ramp(p.outputs[1], .5, .52), rgb(chips[0]), rgb(chips[1])); tint = g.mix(g.ramp(p.outputs[2], .74, .76), tint, rgb(chips[2]))
        c = g.mix(g.ramp(g.noise(.9, 5, .6, .5), .4, .74, (0, .75)), rgb(base), rgb(shade))
        c = g.mix(g.mul(g.mul(g.ramp(e.outputs['Distance'], .05, .10), g.ramp(p.outputs[0], .50, .55)), amount), c, tint)
        c = g.mix(g.mul(g.cracks(.55, .012), .5), c, rgb(0x85806f), 'MULTIPLY')
        c = g.mix(g.ramp(g.corner(.16), .95, .45, (0.0, .55)), c, rgb(0x7b7663), 'MULTIPLY')
        c = g.mix(g.mul(g.worn(.02), .4), c, rgb(0xf7f6ec))
        tone = g.ramp(g.each(), 0, 1, (1 - vary, 1 + vary)); k = g.node('ShaderNodeCombineColor'); [g.put(k.inputs[i], tone) for i in range(3)]
        g.put(b.inputs['Base Color'], g.mix(1.0, c, k.outputs[0], 'MULTIPLY'))
        g.put(b.inputs['Roughness'], g.ramp(g.noise(3, 5, seed=6), .3, .7, (rough, rough + .25)))
    return material(name, build)

def local(g, axis):
    """Height (or another axis) inside the object, for paint that ends at a line."""
    k = g.node('ShaderNodeSeparateXYZ'); g.put(k.inputs[0], g.node('ShaderNodeTexCoord').outputs['Object']); return k.outputs[axis]
def aged(name, colour, under, rough=.45, chips=.25, coat=0.0, scale=5, stretch=None, sun_=.25):
    """Paint, glaze or plastic that has stood outside: bleached in patches, chipped to what is under it."""
    def build(tree, b):
        g = Graph(tree); c = g.mix(g.ramp(g.noise(1.9, 4, seed=3), .35, .7, (0, sun_)), rgb(colour), rgb(0xe9dfc8))
        c = g.mix(g.ramp(g.corner(.12), .95, .5, (0.0, .5)), c, rgb(0x57452f), 'MULTIPLY')
        c = g.mix(g.math('MAXIMUM', g.ramp(g.noise(scale, 7, .72, seed=6, stretch=stretch), .74 - chips * .4, .78 - chips * .4), g.mul(g.worn(.012), min(1, chips * 2.4))), c, rgb(under))
        g.put(b.inputs['Base Color'], c); g.put(b.inputs['Roughness'], g.ramp(g.noise(7, 4), .3, .7, (rough - .08, rough + .15))); b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .12
    return material(name, build)
def tin(name, colour):
    """A used paint tin: bare metal at both ends, and paint that ran over the rim."""
    def build(tree, b):
        g = Graph(tree); z = local(g, 2)
        runs = g.math('SUBTRACT', .60, g.mul(g.ramp(g.noise(9, 2, stretch=(1, 1, .06)), .42, .72), .42))
        label = g.mul(g.ramp(z, .07, .075), g.ramp(z, .52, .515)); wet = g.math('GREATER_THAN', z, runs); rust = g.ramp(g.noise(6, 7, .75, seed=2), .55, .66)
        c = g.mix(label, rgb(0x8c8b84), rgb(0xcfc4a6)); c = g.mix(g.mul(rust, .8), c, rgb(0x74452a)); c = g.mix(wet, c, rgb(colour)); g.put(b.inputs['Base Color'], c)
        g.put(b.inputs['Metallic'], g.mul(g.math('SUBTRACT', 1.0, g.math('MAXIMUM', label, wet)), .8)); b.inputs['Roughness'].default_value = .42
    return material(name, build)
def cloth(name, draw):
    def build(tree, b):
        g = Graph(tree); k = g.node('ShaderNodeSeparateXYZ'); g.put(k.inputs[0], g.node('ShaderNodeTexCoord').outputs['UV'])
        g.put(b.inputs['Base Color'], draw(g, k.outputs[0], k.outputs[1])); b.inputs['Sheen Weight'].default_value = .15
        g.bump(b, g.noise(5, 5, .6, 1.2), .5, .06)
    return material(name, build, rough=.92)
def told(name, rough=.8):
    """Colour painted on the points of the mesh."""
    def build(tree, b): g = Graph(tree); g.put(b.inputs['Base Color'], g.node('ShaderNodeAttribute', attribute_name='Col').outputs['Color'])
    return material(name, build, rough=rough)

flower, net = motif('Star', star), motif('Lattice', lattice)
calm = encaustic('Faded tiles', net, (0x545143, 0x39433e, 0x523d32, 0x635b49), .25, .05, .55)
bright = encaustic('Bright tiles', flower, (0x857351, 0x27514e, 0x793c25, 0x94702f), .65, .1)
border = encaustic('Border tiles', None, (0x7c402b,), .2, .13)
odd = encaustic('Odd tiles', net, (0x8a7b59, 0x6f392a, 0x27514e, 0x94702f), .6, .1)
patch = encaustic('Plain tiles', None, (0x857c69,), .2, .16)          # what the owner had left when a tile broke
grout = stone('Grout', 0x6a6153, 0x4d463a, 0x857b69, None, crack=0, wear=0, vary=0)
plate = terrazzo('Terrazzo', 0xbfc0b2, 0xa5a798, (0x8c9088, 0x6f8576, 0xd9d6c8), .55)
slab = terrazzo('Polished terrazzo', 0xe6e6da, 0xd3d5c9, (0xa3a79f, 0x82988a, 0xbdb8a9), .42)
granito = terrazzo('Granito', 0xa69b86, 0x877d69, (0x6f695d, 0x8f6552, 0xcdc5b2), .5)
MOSS = (0x5d6438, 0x84864e)
white = stone('Whitewash', 0xc9b68e, 0x968463, 0xdfd0ab, MOSS, .32, crack=.4, vary=.06)
bare = stone('Washed off', 0xa99c82, 0x7d725c, 0xc4b89c, MOSS, .45, crack=.5, vary=.06)
core = stone('Raw cement', 0x9c927d, 0x756b58, 0xb3a992, MOSS, .5, crack=.3)
soilm = stone('Potting soil', 0x3d2d1f, 0x231a12, 0x5a4630, None, crack=0, wear=0, vary=0)
teal, clay = aged('Teal line', 0x2f7f78, 0xb9ab88, chips=.1), aged('Clay line', 0xb5532f, 0xb9ab88, chips=.1)
dark = plain('Dark', 0x05060c, 1); steel = plain('Steel', 0xb9b7ae, .28, 1.0); rubber = plain('Rubber', 0x1b1a19, .7)

# Ground ----------------------------------------------------------------------------------------
v, f = prism(box(0, 0, 90, 70), -1, FLOOR - .011); pierce(add('Soil', v, f, grout, both=False))
floors = {m.name: (m, Heap()) for m in (calm, bright, border, odd, patch)}; rims = Heap()
for i in range(-26, 27):
    for j in range(-15, 17):
        x, y = i * P, (j + .5) * P; row = abs(j + .5)
        if not onscreen(x, y, 80): continue
        ring_ = max(abs(i) - 12, row - 9.5)                       # below 0 inside, 0 along the wall
        rim = max(abs(i) - 19, row - 12.5)                       # 0 where this carpet ends, off a 16:9 screen
        m = calm if ring_ < 0 else border if 0 in (ring_, rim) else odd if rim > 0 else random.choices((bright, odd, patch), (89, 4, 7))[0]
        near = any((Vector((x, y)) - q * k).length < .9 for q in (GRAVE, EXILE) for k in (1, -1)); t = .003 if ring_ < 0 else .006
        v, f = prism(box(0, 0, P - .009, P - .009, u(-.004, .004)), -.12, u(-t, t), .003)
        (rims if near else floors[m.name][1]).lay(v, f, x, y, FLOOR, 0, (u(-t, t), u(-t, t)))
for m, h in floors.values(): h.done('Bricks', m, .004)
pierce(rims.done('Bricks', calm)); say('tiles')

# Table -----------------------------------------------------------------------------------------
def ticket(x, y, w, d, r=.17, n=7):
    """A slab with hollow corners, like the corner pieces of old tile floors."""
    a, b = w / 2, d / 2
    turns = [i / n * pi / 2 for i in range(n + 1)]
    return [(x + sx * (a - r * cos(t)), y + sy * (b - r * sin(t))) for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1)) for t in (turns[::-1] if sx == sy else turns)]
lines = {'teal': Heap(), 'clay': Heap()}
def slab_shape(kind, x, y, w, d):
    h = lines['clay' if kind == 'back' else 'teal']
    if kind == 'field': strips = [block(x - .42, x + .42, y + k * .585 - .02, y + k * .585 + .02, -.07, -.05) for k in (1, -1)]
    else:
        a, b = ticket(x, y, w + .10, d + .10), ticket(x, y, w + .18, d + .18); n = len(a)
        strips = [([(*q, -.0495) for q in a + b], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])]
    for v, f in strips:
        for k in ((1,) if kind == 'duo' else (1, -1)): h.lay(v, f, turn=0 if k > 0 else pi)
    return ticket(x, y, w, d)
tiles(plate, slab, shape=slab_shape); lines['teal'].done('Line', teal); lines['clay'].done('Line', clay)
seam(teal, .07); plinths(granito)
if not final: pits(granito, slab, dark); mate_base(granito, slab)

# The wall: ventilated blocks laid open side up on a cement foot. The plain wall stays only for the depth grid.
wall(core, .5, 0, .10, step=False)
foot = {o.name for o in bpy.data.objects}
wall(None, .5, 0, step=False)
for o in bpy.data.objects:
    if o.name not in foot: o.visible_camera = o.visible_diffuse = o.visible_glossy = o.visible_transmission = o.visible_shadow = False
def breeze(w, d, kind, z0=.08, z1=WALL_TOP):
    """Frame, ring and four arms: the pattern of half the stairwells in the country. Another casting has its arms
    straight; a chipped one has lost a corner and the arm that led to it."""
    a, b, t = w / 2, d / 2, .042; lost = random.randrange(4) if kind == 'chipped' else 9; c = [u(.11, .17) if k == lost else 0 for k in range(4)]
    yield block(-a + c[2], a - c[3], -b, -b + t, z0, z1); yield block(-a + c[1], a - c[0], b - t, b, z0, z1)
    yield block(-a, -a + t, -b + t + c[2] * .7, b - t - c[1] * .7, z0, z1); yield block(a - t, a, -b + t + c[3] * .7, b - t - c[0] * .7, z0, z1)
    if lost < 4: x, y = ((a, b), (-a, b), (-a, -b), (a, -b))[lost]; yield prism(box(x * .72, y * .72, w * .27, d * .27, u(-.1, .1)), z0, z1 - .09, .025)
    o, i = ring(0, 0, .135, .135, 24), ring(0, 0, .095, .095, 24); n = 24
    yield [(*p, z) for z in (z0, z1 - .012) for p in o + i], [(k, (k + 1) % n, 2 * n + (k + 1) % n, 2 * n + k) for k in range(n)] + [(n + k, 3 * n + k, 3 * n + (k + 1) % n, n + (k + 1) % n) for k in range(n)] + [(2 * n + k, 2 * n + (k + 1) % n, 3 * n + (k + 1) % n, 3 * n + k) for k in range(n)]
    for k in range(4):
        if k == lost: continue
        q = pi / 4 + k * pi / 2; r0, r1 = .12, math.hypot(a, b) - .04
        if kind == 'straight': q = k * pi / 2; r1 = (b if k % 2 else a) - .02
        m = (r0 + r1) / 2; yield prism(box(m * cos(q), m * sin(q), r1 - r0, .036, q), z0, z1 - .012)
heaps = {m.name: (m, Heap()) for m in (white, bare)}; inside, bed_ = Heap(), Heap(); planted = []; mid, e = (WALL_IN + WALL_OUT) / 2, (END_IN + END_OUT) / 2
for x0, y0, x1, y1, n in ((-mid, 0, -mid, -4.2, 8), (mid, 0, mid, -4.2, 8), (-4.1, -e, 4.1, -e, 16)):
    for turn in (0, pi):
        kinds = ['straight', 'chipped', 'filled', 'green'] * (n // 7) + ['chipped'] * (n // 16); kinds += [''] * (n - len(kinds)); random.shuffle(kinds)
        for k, kind in enumerate(kinds):
            a = (k + .5) / n; along = x0 == x1; run = 4.2 / 8 if along else 8.2 / 16; t = turn + u(-.02, .02) + (pi / 2 if along else 0)
            x, y = x0 + (x1 - x0) * a, y0 + (y1 - y0) * a; g = 1 if turn == 0 else -1; z = u(-.014, .008); tl = (u(-.014, .014), u(-.014, .014)); dx = u(-.008, .008)
            h = heaps[random.choices((white, bare), (3, 1))[0].name][1]
            for v, f in breeze(run - .014, .485, kind): h.lay(v, f, (x + dx) * g, y * g, z, t, tl)
            deep_ = .245 if kind in ('filled', 'green') else u(.195, .225)     # rubble and dust: an empty hole would be a black spot behind the cards
            v, f = prism(box(0, 0, run - .05, .44), .02, deep_); (bed_ if kind == 'green' else inside).lay(v, f, x * g, y * g, 0, t, (u(-.05, .05), u(-.05, .05)))
            if kind == 'green': planted.append((x * g, y * g, t, deep_))
for m, h in heaps.values(): h.done('Blocks', m, .008)
inside.done('Rubble', core); bed_.done('Rubble', grout); say('table')

# Plants and pots -------------------------------------------------------------------------------
green = leaf('Green', 0x33602c, 0x7da045, .45); deep = leaf('Deep green', 0x1f4a2c, 0x4c7c3a, .35); blue_ = leaf('Aloe', 0x4d7a5c, 0x8fae7c, .4)
pink = leaf('Bracts', 0xc23a70, 0xe87aa0, .6, .4); chilli = plain('Chilli', 0xc22a1c, .3)
def bush(name, mat, n, r, length, wide, seed, top=.9, shell=.5):
    """Small leaves all over a rounded crown, the outer ones lying outward."""
    q = random.Random(seed); h = Heap()
    for k in range(n):
        a, e_ = q.uniform(0, tau), math.asin(q.uniform(-.1, 1)); w = r * q.uniform(shell, 1) * (1 + .22 * sin(3 * a + seed)); s_ = q.uniform(.7, 1.2)
        v, f = blade(length * s_, wide * s_, q.uniform(.1, .5), 3)
        h.lay(v, f, w * cos(a) * cos(e_), w * sin(a) * cos(e_), .12 + w * sin(e_) * top, a + q.uniform(-.9, .9), (q.uniform(-.5, .5), q.uniform(-.7, .5) - .2))
    return mesh(name, np.concatenate(h.v).tolist(), h.f, mat)
def palm(name, mat, fronds, length, seed):
    q = random.Random(seed); h = Heap()
    for k in range(fronds):
        a = k * 2.399 + q.uniform(-.2, .2); l = length * q.uniform(.75, 1.1); lift = q.uniform(.5, 1.25)
        at = lambda t: Vector((l * t * cos(lift) * (1 + .3 * t), 0, l * (t * sin(lift) - .62 * t * t)))
        h.lay(*pipe([at(t / 6) for t in range(7)], .012, 4), turn=a)
        for i in range(3, 20):
            t = i / 20; p = at(t); v, f = blade(l * .34 * sin(pi * min(1, t + .12)) + .05, .022, -.2, 3)
            for side in (1, -1):
                c, s_ = cos(a), sin(a); h.lay(v, f, p.x * c, p.x * s_, p.z, a + side * q.uniform(.75, 1.0), (0, .25))
    return mesh(name, np.concatenate(h.v).tolist(), h.f, mat)
earth = mesh('Earth', [(0, 0, .02)] + [(*p, 0) for p in ring(0, 0, 1, 1, 24)], [(0, i + 1, (i + 1) % 24 + 1) for i in range(24)], soilm)
urn = [(.001, 0), (.20, 0), (.215, .03), (.30, .16), (.345, .30), (.35, .40), (.325, .46), (.375, .50), (.385, .535), (.365, .55), (.32, .53), (.30, .46), (.001, .45)]
tub = [(.001, 0), (.25, 0), (.27, .03), (.36, .36), (.365, .40), (.41, .41), (.42, .46), (.40, .48), (.36, .47), (.345, .40), (.001, .39)]
can = [(.001, 0), (.272, 0), (.28, .02), (.27, .04), (.27, .55), (.283, .57), (.283, .595), (.262, .60), (.255, .58), (.255, .48), (.001, .47)]
def glazed(name, c, under): return aged(name, c, under, .22, .1, .7, 4, None, .12)
pots = {k: (mesh(k, *turned(p), m), r, z) for k, p, m, r, z in (
    ('eel', urn, glazed('Eel glaze', 0x6d4220, 0xa9743a), .31, .47), ('sea', urn, glazed('Sea glaze', 0x1f6a6a, 0x9fb7a0), .31, .47), ('cobalt', tub, glazed('Cobalt glaze', 0x27497e, 0xc7c9bb), .35, .42),
    ('clay', tub, stone('Terracotta', 0xb0623c, 0x7c4028, 0xd09470, (0x6f7448, 0x8f8f58), .35, crack=.1), .35, .42), ('moss', tub, glazed('Celadon', 0x7d9a80, 0xd8d2b4), .35, .42),
    ('red tin', can, tin('Red tin', 0xb23a26), .256, .50), ('blue tin', can, tin('Blue tin', 0x2b6c94), .256, .50), ('ochre tin', can, tin('Ochre tin', 0xd59a34), .256, .50))}
plants = {'bush': [bush('Bush', green, 330, .46, .20, .055, 3)], 'dark': [bush('Dark bush', deep, 240, .5, .27, .075, 5)],
    'flowers': [bush('Vine', green, 260, .50, .17, .05, 7), bush('Bougainvillea', pink, 420, .56, .11, .045, 7, .95, .82)],
    'chilli': [bush('Chilli bush', green, 260, .38, .16, .04, 9), bush('Chillies', chilli, 34, .42, .12, .014, 9, .8, .85)],
    'aloe': [cluster('Aloe', blue_, 22, .50, .045, .35, .02, (.35, 1.25), 2)], 'snake': [cluster('Snake plant', deep, 16, .85, .05, .12, .05, (1.0, 1.45), 6)],
    'palm': [palm('Palm', green, 11, 1.15, 3)], 'broad': [cluster('Taro', green, 9, .72, .20, .45, .05, (.45, 1.05), 12)], 'onion': [cluster('Onions', green, 46, .42, .012, .35, .05, (.8, 1.45), 4)]}
rosette = cluster('Rosette', leaf('Rosette', 0x5d7a62, 0x9aa886, .5), 20, .13, .036, .35, .008, (.25, 1.2), 8)
for x, y, t, z in planted:                                       # house leeks in the holes, no higher than the wall
    for k in range(4):
        q = t + k * pi / 2; put(rosette, x + .165 * cos(q), y + .165 * sin(q), z - .02, u(0, 6), u(.8, 1.1))
def potted(x, y, pot, plant, size=1.0, room=.35):
    me, r, z = pots[pot]; t = u(0, 6.3)
    group([me], x, y, FLOOR, t, size, room=room); put(earth, x, y, FLOOR + z * size, t, (r * size, r * size, size))
    for p in plants[plant]: put(p, x, y, FLOOR + z * size, t, size * u(.95, 1.1))
# Far half
for a in ((-9.85, 5.05, 'eel', 'palm', 1.1), (-8.25, 5.05, 'red tin', 'flowers', 1.0), (-7.0, 4.95, 'cobalt', 'aloe', .95), (-9.4, .62, 'sea', 'dark', .8),
          (9.2, 1.8, 'clay', 'flowers', 1.1), (6.95, 4.75, 'blue tin', 'chilli', .95), (9.3, 4.6, 'eel', 'broad', 1.2), (8.1, 4.95, 'moss', 'bush', 1.0),
# Near half
          (-8.95, -2.95, 'cobalt', 'aloe', 1.0), (-6.85, -4.75, 'red tin', 'onion', .95), (-7.85, -5.05, 'clay', 'bush', .95), (-8.75, -4.45, 'eel', 'flowers', 1.0),
          (8.7, -4.55, 'sea', 'palm', 1.1), (7.55, -5.2, 'ochre tin', 'dark', .95), (8.95, -3.5, 'clay', 'onion', .95)): potted(*a)
# Beyond the 16:9 picture, for wide screens.
taken = [(9.0, -2.2), (10.1, -2.4), (11.1, -2.4)]                # the washing hangs here
while len(taken) < 55:
    x, y = u(-13.4, 13.4), u(-6.8, 8.2); a, b = seen(x, y)
    if (-90 < a < 2010 and -60 < b < 1150) or not onscreen(x, y, 200) or not outside(x, y, .5) or abs(y) < 1 or any(math.hypot(x - p, y - q) < 1.2 for p, q in taken): continue
    taken.append((x, y)); potted(x, y, random.choice(list(pots)), random.choice(('aloe', 'onion') if b > 1080 or -2 < y < 1.4 else list(plants)), u(.95, 1.25))
petals = Heap()
for cx, cy in ((-8.25, 4.9), (9.0, 1.9), (-8.7, -4.2)):
    for k in range(46):
        a, r = u(0, tau), abs(random.gauss(.5, .45)) + .25; x, y = cx + r * cos(a), cy + r * sin(a)
        if outside(x, y, .05): petals.lay(*blade(.10, .042, .3, 2), x, y, FLOOR + .015, u(0, tau), (u(-.3, .3), u(-.2, .2)))
petals.done('Petals', pink); say('green')

# A bicycle thrown down -------------------------------------------------------------------------
def bicycle():
    R, back, front, foot_ = .56, (-.88, .56), (.92, .56), (-.06, .50); seat, head, low = (-.30, 1.18), (.60, 1.24), (.67, 1.02)
    d3 = lambda p, z=0: (*p, z); frame, metal, black, brown = [], [], [], []
    for a, b, r in ((foot_, seat, .034), (seat, head, .034), (foot_, low, .040), (head, low, .044)): frame.append(pipe([d3(a), d3(b)], r))
    for z in (.055, -.055):
        frame += [pipe([d3(foot_, z * .6), d3(back, z)], .020), pipe([d3(seat, z * .5), d3(back, z)], .018), pipe([d3(low, z * .6), (.80, .80, z), d3(front, z)], .020)]
        metal += [pipe([(-1.24, 1.12, z * 1.8), (-.36, 1.12, z * 1.8)], .010, 6), pipe([(-1.15, 1.12, z * 1.8), d3(back, z)], .008, 6)]
    metal += [pipe([(-1.24 + k * .13, 1.12, .10), (-1.24 + k * .13, 1.12, -.10)], .008, 6) for k in range(7)]
    for c, a, b in ((back, .15, 2.9), (front, .75, 2.75)): frame.append(pipe(arc(*c, R + .055, a, b, 20), .032, 6))
    for c in (back, front):
        black.append(pipe(arc(*c, R, 0, tau * 47 / 48, 47), .034, 8, True)); metal.append(pipe(arc(*c, R - .045, 0, tau * 47 / 48, 47), .014, 6, True)); metal.append(pipe([d3(c, .07), d3(c, -.07)], .035, 10))
        metal += [pipe([(c[0] + .03 * cos(q + .5), c[1] + .03 * sin(q + .5), .04 * (-1) ** k), (c[0] + (R - .05) * cos(q), c[1] + (R - .05) * sin(q), 0)], .0045, 4) for k in range(22) for q in [k * tau / 22]]
    metal += [pipe([d3(seat), (-.33, 1.27, 0)], .024), pipe([d3(head), (.575, 1.38, 0)], .016)]
    for k in (1, -1):
        metal.append(pipe([(.575, 1.38, 0), (.60, 1.41, .10 * k), (.55, 1.44, .22 * k), (.42, 1.43, .30 * k), (.24, 1.40, .32 * k)], .014)); black.append(pipe([(.36, 1.42, .312 * k), (.21, 1.395, .322 * k)], .024))
        metal.append(pipe([(foot_[0], foot_[1], .07 * k), (foot_[0] + .16 * k, foot_[1] + .16 * k, .09 * k)], .014)); black.append(prism(box(foot_[0] + .17 * k, foot_[1] + .17 * k, .16, .06, .3), .10 * k - .015 + (.05 * k), .10 * k + .015 + (.05 * k)))
    metal.append(pipe(arc(*foot_, .13, 0, tau * 23 / 24, 23, .05), .012, 6, True))
    frame.append(pipe([(-.06, .635, .05), (-.88, .625, .05)], .022, 6))
    v, f = pipe([(-.60, 1.3, 0), (-.56, 1.3, 0), (-.46, 1.3, 0), (-.30, 1.3, 0), (-.14, 1.3, 0), (-.08, 1.3, 0)], lambda t: (.06, .12, .13, .075, .05, .025)[round(t * 5)], 12)
    brown.append(([(p[0], 1.255 + (p[1] - 1.3) * .55, p[2]) for p in v], f))
    lay = lambda y, w, d: [(1.03 + a * w, y, b * d) for a, b in ((-.5, -1), (.5, -1), (.5, 1), (-.5, 1))]
    wicker = [([*lay(1.00, .28, .15), *lay(1.36, .42, .23)], [(0, 1, 2, 3)] + [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)]), pipe(lay(1.36, .43, .235), .020, 8, True)]
    wicker += [pipe(lay(1.03 + k * .047, .295 + k * .02, .16 + k * .0115), .013, 6, True) for k in range(7)]
    return [whole('Bicycle', aged('Bicycle paint', 0x14505c, 0x6e4a34, .3, .1, .5, 9, None, .1), frame), whole('Bicycle steel', steel, metal), whole('Bicycle rubber', rubber, black), whole('Saddle', plain('Leather', 0x5a2f1a, .45), brown), whole('Basket', aged('Wicker', 0xb08a4e, 0x6d4d28, .7, .15), wicker, False)]
group(bicycle(), -7.0, 2.13, FLOOR + .06, pi / 2 + .05, 1.3, (math.radians(13), 0), .2); say('bicycle')

# Louvred shutters, folded like a screen --------------------------------------------------------
wood = aged('Shutter paint', 0x3f8272, 0xa98a62, .6, .42, 0, 7, (.35, 1.6, 1), .1); L, W = 1.72, .80
def leaf_():
    t = .05; yield block(-W / 2, -W / 2 + .085, -L / 2, L / 2, 0, t); yield block(W / 2 - .085, W / 2, -L / 2, L / 2, 0, t)
    for y, h in ((-L / 2, .13), (-.03, .09), (L / 2 - .11, .11)): yield block(-W / 2 + .085, W / 2 - .085, y, y + h, .004, t - .004)
    for a, b in ((-L / 2 + .13, -.03), (.06, L / 2 - .11)):
        n = 9
        for k in range(n):
            v, f = block(-W / 2 + .07, W / 2 - .07, -.045, .045, -.007, .007); y = a + (b - a) * (k + .5) / n; c, s_ = cos(.6), sin(.6)
            yield [(p[0], y + p[1] * c - p[2] * s_, t / 2 + p[1] * s_ + p[2] * c) for p in v], f
folds = Heap(); q = math.radians(15); step = W * cos(q)
for k in range(3):
    for v, f in leaf_(): folds.lay(v, f, (k - 1) * step, 0, W / 2 * sin(q) + .02, 0, (0, q * (-1) ** k))
screen = mesh('Shutters', np.concatenate(folds.v).tolist(), folds.f, wood, False); group([screen], 7.95, 3.42, FLOOR, -.09, 1.0, room=.2)
o = bpy.data.objects['Shutters']; m = o.modifiers.new('Bevel', 'BEVEL'); m.width, m.segments, m.limit_method = .006, 1, 'ANGLE'

# Washing ---------------------------------------------------------------------------------------
def washing(name, outline, mat, far, lean, seed, pegs_, size=1.1):
    """Cut a pattern out of cloth, hang it by its upper edge and let the wind push it."""
    b = bmesh.new(); b.faces.new([b.verts.new((p, q, 0)) for p, q in outline])
    for no, at in [((1, 0, 0), (k * .035 - .8, 0, 0)) for k in range(46)] + [((0, 1, 0), (0, k * .045, 0)) for k in range(1, 27)]: bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=at, plane_no=no)
    uv = b.loops.layers.uv.new('UV')
    for f in b.faces:
        for l in f.loops: l[uv].uv = l.vert.co.xy
    for p in b.verts:
        a, t = p.co.x, p.co.y; g = lean * (.7 + .5 * t); hang = min(abs(a - q) for q in pegs_)      # folds run down from the pegs and open towards the hem
        fold = (.012 + .12 * t) * sin(a * 10.5 + seed + .9 * t) + .055 * t * sin(a * 23 + 2 * seed) + .05 * max(0, .5 - t) * cos(min(hang * 14, pi))
        p.co = (a * (1 - .09 * t) + .05 * t * sin(3 * t + seed), -t * sin(g) - fold * cos(g), -t * cos(g) + fold * sin(g) - .10 * min(hang, .3) * max(0, 1 - 3 * t))
    me = bpy.data.meshes.new(name); b.to_mesh(me); b.free(); me.materials.append(mat); me.shade_smooth(); put(me, *spot(far), LINE(far), SLANT, size)
    for q in pegs_: v, f = block(-.026, .026, -.035, .035, -.10, .08); pegs.lay(v, f, *spot(far + q * size), LINE(far + q * size), SLANT + u(-.2, .2), (u(-.2, .2), 0))
def stripes(g, x, y): return g.mix(g.math('GREATER_THAN', g.math('FRACT', g.mul(y, 7.5), 0), .55), rgb(0xc4baa3), rgb(0x2f566d))
def flowers(g, x, y):
    v = g.node('ShaderNodeTexVoronoi'); g.put(v.inputs['Vector'], g.node('ShaderNodeTexCoord').outputs['UV']); v.inputs['Scale'].default_value = 7
    return g.mix(g.math('LESS_THAN', v.outputs['Distance'], .16), g.mix(g.math('LESS_THAN', v.outputs['Distance'], .40), rgb(0x8f4538), rgb(0xc4b48c)), rgb(0xb07d38))
vest = [(-.25, 0), (-.16, 0), (-.13, .20), (0, .28), (.13, .20), (.16, 0), (.25, 0), (.29, .26), (.38, .38), (.37, 1.10), (-.37, 1.10), (-.38, .38), (-.29, .26)]
shirt = [(-.15, 0), (-.42, .05), (-.72, .36), (-.55, .49), (-.41, .34), (-.42, 1.12), (.42, 1.12), (.41, .34), (.55, .49), (.72, .36), (.42, .05), (.15, 0), (.09, .08), (0, .11), (-.09, .08)]
shorts = [(-.36, 0), (.36, 0), (.50, .74), (.09, .78), (0, .42), (-.09, .78), (-.50, .74)]
A, B = Vector((6.62, -1.32)), Vector((11.1, -2.35)); RUN = (B - A).length; SLANT = math.atan2(B.y - A.y, B.x - A.x)
spot = lambda d: tuple(A + (B - A) * (d / RUN)); LINE = lambda d: 1.32 - .24 * sin(pi * d / RUN); pegs = Heap()      # low, so that each shadow lies beside its cloth
washing('Shirt', shirt, cloth('Striped cloth', stripes), 1.02, .62, 1.0, (-.27, .27))
washing('Vest', vest, cloth('White cloth', lambda g, x, y: g.mix(g.ramp(g.noise(3), .4, .7), rgb(0xc6bda9), rgb(0xaea58f))), 2.70, .70, 2.6, (-.2, .2))
washing('Shorts', shorts, cloth('Flowered cloth', flowers), 3.78, .6, 4.0, (-.3, .3))
bamboo = aged('Bamboo', 0xa88549, 0x6d5128, .5, .15)
Rope = Heap(); Rope.lay(*pipe([(*spot(d), LINE(d) + .004) for d in np.linspace(0, RUN, 30)], .012, 6)); Rope.done('Rope', plain('Rope', 0xb9b09a, .8))
pegs.done('Pegs', bamboo, .008)
footing = earth.copy(); footing.materials[0] = core                # the poles stand in tins of cement
for p in (A, B):
    group([whole('Pole', bamboo, [pipe([(0, 0, 0), (0, 0, .5), (0, 0, 1.0), (0, 0, 1.58)], .036, 10)] + [pipe([(0, 0, z), (0, 0, z + .025)], .044, 10) for z in (.75, 1.15)])], *p, room=.2)
    me, r, z = pots['blue tin']; group([me], *p, FLOOR, 1, .8, room=.2); put(footing, *p, FLOOR + z * .8, 0, (r * .8, r * .8, 1))
say('washing')

# A low stool with an iced coffee on it, and slippers -------------------------------------------
def stool(mat, hole):
    """The low plastic stool: one moulded piece with an arch between each pair of legs. The same as in slate.py."""
    def square(half, z, n=48, p=6): return [(r * c, r * d, z) for i in range(n) for q in [(i + .5) * tau / n] for c, d in [(cos(q), sin(q))] for r in [half / (abs(c) ** p + abs(d) ** p) ** (1 / p)]]
    n = 48; rows = [(.05, .50), (.055, .592), (.262, .598), (.272, .615), (.30, .615), (.315, .59), (.33, .50)]
    parts = [([q for half, z in rows for q in square(half, z, p=2 if half < .1 else 6)], [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rows) - 1) for i in range(n)])]
    m, w = 12, 14
    for thick in (0, .035):                                          # outside and inside of the legs
        for leg in range(4):
            v = []
            for j in range(m + 1):
                t = j / m; span = pi / 4 * (1 - .62 * math.sqrt(max(0, 1 - ((1 - t) / .66) ** 2))); half = .33 + .11 * t - thick
                for i in range(w + 1): a = pi / 4 + leg * pi / 2 + span * (2 * i / w - 1); c, d = cos(a), sin(a); r = half / (abs(c) ** 6 + abs(d) ** 6) ** (1 / 6); v.append((r * c, r * d, .5 * (1 - t)))
            parts.append((v, [(j * (w + 1) + i, j * (w + 1) + i + 1, (j + 1) * (w + 1) + i + 1, (j + 1) * (w + 1) + i) for j in range(m) for i in range(w)]))
            parts += [pipe([v[j * (w + 1) + i] for j in range(m + 1)], .02, 6) for i in (0, w)]
    slots = [(*block(-.06, .06, -.012, .012, 0, .004), .155 * cos(a), .155 * sin(a), .5975, a) for a in [i * tau / 8 + .39 for i in range(8)]]
    me = whole('Stool', mat, parts); b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free(); me.set_sharp_from_angle(angle=math.radians(38))
    return [me, whole('Slots', hole, slots, False)]
SEAT = (7.32, -3.78, .20, 1.1); group(stool(aged('Red plastic', 0x9c3b2e, 0xc98a72, .42, .08, 0, 6, None, .22), dark), SEAT[0], SEAT[1], FLOOR, *SEAT[2:])
def clear(name, colour, alpha):
    """Thin glass: see-through paint. Real refraction turns a small tumbler black at this size."""
    m = plain(name, colour, .05); m.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = alpha; return m
def coffee(tree, b):
    g = Graph(tree); z = local(g, 2); g.put(b.inputs['Base Color'], g.mix(g.ramp(g.plus(z, g.mul(g.noise(9, 3, warp=1), .10)), .19, .25), rgb(0xdcc7a0), rgb(0x74401f))); b.inputs['Specular IOR Level'].default_value = .15
drink = material('Coffee', coffee, rough=.4); cubes = Heap()
for x, y, z, t in ((-.058, -.045, .47, .3), (.058, -.05, .475, 1.0), (.012, .064, .47, .6)): v, f = block(-.045, .045, -.045, .045, -.045, .045); cubes.lay(v, f, x, y, z, t, (u(-.3, .3), u(-.3, .3)))
cup = [mesh('Glass', *turned([(.001, 0), (.125, 0), (.135, .02), (.152, .53)]), clear('Glass', 0xdfeae4, .05)), mesh('Drink', *turned([(.001, .03), (.118, .03), (.140, .455), (.001, .455)]), drink),
    mesh('Rim', *turned([(.146, .52), (.158, .52), (.160, .535), (.152, .545), (.144, .535), (.146, .52)]), clear('Rim', 0xf0f4ee, .8)), mesh('Ice', np.concatenate(cubes.v).tolist(), cubes.f, clear('Ice', 0xf2ede2, .8), False),
    whole('Straw', plain('Straw', 0x3f8f6a, .4), [pipe([(.05, .02, .10), (-.075, .075, .62), (-.10, .085, .66), (-.21, .12, .69)], .019, 8)])]
drip = [whole('Drip filter', steel, [turned([(.001, 0), (.15, 0), (.16, .015), (.15, .022), (.095, .025), (.095, .16), (.105, .165), (.105, .175), (.03, .185), (.022, .21), (.001, .215)])])]
def seated(parts, x, y, size): c, s_ = cos(SEAT[2]) * SEAT[3], sin(SEAT[2]) * SEAT[3]; group(parts, SEAT[0] + x * c - y * s_, SEAT[1] + x * s_ + y * c, FLOOR + .598 * SEAT[3], 0, size)
seated(cup, -.13, .08, 1.0); seated(drip, .15, -.12, .8)

def slipper(k):
    """One flip-flop; k tells left from right."""
    way = ((0, .085, .085), (.05, .105, .10), (.2, .10, .09), (.33, .115, .10), (.47, .14, .105), (.57, .125, .08), (.63, .07, .03))
    line = [(-.03, 0)] + [(x, -a * k) for x, a, b in way] + [(.655, -.02 * k)] + [(x, b * k) for x, a, b in reversed(way)]
    line = line if k > 0 else line[::-1]; h = Heap(); h.lay(*prism(line, 0, .035, .004)); t = Heap(); t.lay(*prism(line, .036, .055, .010))
    post = (.50, .03 * k, .05); strap = [pipe([post, (.485, .03 * k, .095), (.42, g * .06 + .01 * k, .125), (.31, g * .105, .115), (.20, g * .11, .045)], lambda q: .016 + .006 * sin(pi * q), 8) for g in (1, -1)]
    return [mesh('Sole', np.concatenate(h.v).tolist(), h.f, sole, False), mesh('Footbed', np.concatenate(t.v).tolist(), t.f, bed, False), whole('Strap', strapm, strap)]
sole, bed, strapm = aged('Sole', 0x2c6f9c, 0xc9c2ae, .7, .12), aged('Footbed', 0xc9bfa8, 0x8a7d64, .75, .2), aged('Strap', 0x2c6f9c, 0xc9c2ae, .45, .05)
group(slipper(1), 6.72, -2.95, FLOOR + .015, .55, 1.0); group(slipper(-1), 7.62, -3.02, FLOOR + .015, .16, 1.0)

# The cat ---------------------------------------------------------------------------------------
def flesh(parts):
    """Metaballs as (points, normals, faces)."""
    m = bpy.data.metaballs.new('Flesh'); m.resolution = m.render_resolution = .018; m.threshold = .5
    for x, y, z, r in parts: e = m.elements.new(); e.co = (x, y, z); e.radius = r * 1.28
    o = bpy.data.objects.new('Flesh', m); bpy.context.collection.objects.link(o); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); n = len(me.vertices)
    p, q = np.empty(n * 3, np.float32), np.empty(n * 3, np.float32); me.vertices.foreach_get('co', p); me.vertices.foreach_get('normal', q); return p.reshape(-1, 3), q.reshape(-1, 3), [tuple(f.vertices) for f in me.polygons]
def limb(points, r0, r1, n=14):
    o = []
    for i in range(n): t = i / (n - 1) * (len(points) - 1); a = min(int(t), len(points) - 2); w = t - a; o.append((*(points[a][k] * (1 - w) + points[a + 1][k] * w for k in range(3)), r0 + (r1 - r0) * i / (n - 1)))
    return o
def paw(x, y, z, way, r):
    """The end of a leg, no wider than the leg, with three toes."""
    return [(x, y, z, r * .9)] + [(x + r * .75 * cos(way + k), y + r * .75 * sin(way + k), z + .01, r * .42) for k in (-.75, 0, .75)]
def cat():
    """Asleep on its side, seen from above: back bent like a bow, legs folded along the belly, chin on the forepaws."""
    C = np.array((0, -.62)); face = -.88; m, c = Vector((cos(face), sin(face))), Vector((-sin(face), cos(face))); head = Vector((.575, -.225)); on_head = lambda a, b: head + m * a + c * b
    back = [(-.43, -.17, .14, .20), (-.32, -.07, .15, .225), (-.17, -.01, .155, .23), (0, .015, .155, .225), (.15, -.005, .155, .23), (.29, -.055, .15, .215), (.42, -.135, .15, .165), (-.12, -.13, .13, .18), (.10, -.13, .13, .18), (.26, -.17, .13, .16)]
    skull = [(*head, .165, .19), (*on_head(.045, -.035), .16, .13), (*on_head(.125, -.030), .145, .085), (*on_head(.155, -.018), .15, .062)]
    pieces = [('back', back + skull),
        ('leg', limb([(.26, -.22, .10), (.17, -.36, .07), (.36, -.50, .06)], .10, .062) + paw(.39, -.515, .06, -.45, .068)),
        ('leg', limb([(.34, -.20, .13), (.29, -.36, .10), (.56, -.455, .07)], .11, .064) + paw(.60, -.465, .07, -.25, .070)),
        ('leg', limb([(-.16, -.42, .07), (-.36, -.52, .055), (-.02, -.60, .05)], .07, .060) + paw(.01, -.605, .05, -.1, .064)),
        ('thigh', [(-.37, -.21, .17, .19), (-.27, -.28, .17, .175), (-.17, -.345, .15, .135)] + limb([(-.12, -.39, .12), (-.35, -.455, .08), (-.09, -.50, .08)], .085, .064) + paw(-.06, -.505, .08, -.15, .068)),
        ('tail', limb([(-.50, -.22, .10), (-.64, -.33, .07), (-.69, -.49, .06), (-.60, -.64, .055), (-.42, -.715, .055), (-.20, -.73, .055), (-.02, -.70, .055)], .082, .050, 40))]
    q = np.random.default_rng(5); skin, fur, hues, tufts = Heap(), Heap(), [], []; ginger, stripe, pale = (np.array(rgb(k)[:3]) for k in (0xb87a42, 0x7d4522, 0xd2c2a6)); soft = lambda a, b, v: np.clip((v - a) / (b - a), 0, 1)
    def coat(p, kind):
        x, y, z = p.T; r, a = np.hypot(x - C[0], y - C[1]), np.arctan2(y - C[1], x - C[0]); far = lambda v, k=1: np.hypot(x - v[0], (y - v[1]) * k)
        along, up = (x - head.x) * m.x + (y - head.y) * m.y, (x - head.x) * c.x + (y - head.y) * c.y
        if kind == 'back':
            band = soft(.15, .6, np.sin(a * 35 + .8 * np.sin(r * 16))) * soft(.44, .54, r); on = far(head) < .20
            band = np.where(on, soft(.2, .6, np.sin(up * 78 + .6)) * soft(.02, .06, up) * soft(.03, -.02, along), band); light = np.maximum(soft(.50, .42, r) * ~on, on * np.maximum(soft(.085, .05, np.hypot(along - .135, up + .03)), soft(-.075, -.12, up)))
        elif kind == 'thigh': band = soft(.2, .6, np.sin(far((-.44, -.14)) * 42)) * soft(-.30, -.24, y + .25 * x); light = far((-.03, -.505)) < .075
        elif kind == 'leg': band = soft(.3, .7, np.sin(x * 48)) * .6; light = np.maximum(soft(.10, .05, far((.63, -.47))), np.maximum(soft(.10, .05, far((.42, -.52))), soft(.10, .05, far((.04, -.605)))))
        else: band = soft(.0, .5, np.sin(np.arctan2(y + .46, x + .30) * 9 + x * 14)); light = soft(-.12, -.06, x)
        o = ginger + (stripe - ginger) * band[:, None]; return o + (pale - o) * np.clip(light, 0, 1)[:, None]
    for kind, parts in pieces:
        p, nor, f = flesh(parts); skin.lay(p, f); hues.append(coat(p, kind)); at = np.repeat(np.arange(len(p)), 4); root = p[at] + q.normal(0, .006, (len(at), 3))
        lie = np.c_[-(root[:, 1] - C[1]), root[:, 0] - C[0], np.zeros(len(at))]; lie /= np.linalg.norm(lie, axis=1)[:, None]      # the hair lies away from the head, along the bow
        d = nor[at] * .4 + lie * (.8 if kind == 'back' else .35) + q.normal(0, .22, (len(at), 3)); d /= np.linalg.norm(d, axis=1)[:, None]; side = np.cross(d, nor[at]); side /= np.linalg.norm(side, axis=1)[:, None] + 1e-6
        l = q.uniform(.015, .030, (len(at), 1)) * np.where(np.hypot(root[:, 0] - head.x, root[:, 1] - head.y) < .2, .3, 1)[:, None]; v = np.stack((root + side * .0035, root - side * .0035, root + d * l), 1).reshape(-1, 3)
        fur.lay(v, [(i, i + 1, i + 2) for i in range(0, len(v), 3)]); k = np.repeat(coat(root, kind), 3, 0); tufts.append(k * np.tile((.82, .82, 1.1), len(root))[:, None])
    wool = told('Coat', .85); made = []
    for name, h, col in (('Cat', skin, hues), ('Fur', fur, tufts)):
        me = mesh(name, np.concatenate(h.v).tolist(), h.f, wool); k = np.concatenate(col); me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[k, np.ones(len(k))].astype(np.float32).ravel()); made.append(me)
    ears, inner = Heap(), Heap()
    for a, b, z, lean in ((-.085, .115, .245, .22), (.025, .125, .185, -.18)):      # the upper ear, and the lower one behind it
        x, y = on_head(a, b); way = face + pi / 2 + lean
        for h, k, dz in ((ears, 1, 0), (inner, .58, .030)): h.lay([(-.03, -.075 * k, -.01), (-.03, .075 * k, -.01), (.150 * k + .012, 0, .0), (-.01, 0, .035)], [(0, 2, 3), (2, 1, 3), (1, 0, 3), (0, 1, 2)], x, y, z + dz, way)
    tree = BVHTree.FromPolygons(np.concatenate(skin.v).tolist(), skin.f); on = lambda a, b, lift=.012: (lambda p: (p.x, p.y, tree.ray_cast(Vector((p.x, p.y, 2)), Vector((0, 0, -1)))[0].z + lift))(on_head(a, b))
    eye = pipe([on(.045 + .046 * t, .012 - .024 * (1 - t * t)) for t in (-1, -.5, 0, .5, 1)], .011, 6); mouth = pipe([on(.170 - .045 * t, -.062 - .008 * sin(pi * t)) for t in (0, .33, .66, 1)], .004, 6)
    return made + [whole('Ears', plain('Ear', 0xa8622c, .8), [(np.concatenate(ears.v), ears.f)], False), whole('Inner ears', plain('Inner ear', 0xc98f7a, .7), [(np.concatenate(inner.v), inner.f)], False),
        whole('Closed eye', plain('Eyes', 0x2a1a10, .5), [eye, mouth]), whole('Nose', plain('Nose', 0xb5655a, .4), [pipe([on(.186, -.028), on(.192, -.010), on(.184, .006)], lambda t: .010 + .009 * sin(pi * t), 8)])]
def braid(tree, b):
    """A rag mat: strips of old clothes plaited and sewn round and round."""
    g = Graph(tree); k = g.node('ShaderNodeVectorMath', operation='LENGTH'); g.put(k.inputs[0], g.node('ShaderNodeTexCoord').outputs['Object']); r = k.outputs['Value']; turn_ = g.math('FLOOR', g.mul(r, 13), 0)
    n = g.node('ShaderNodeTexWhiteNoise', noise_dimensions='1D'); g.put(n.inputs['W'], turn_); hue = g.plus(n.outputs['Value'], g.mul(g.math('SUBTRACT', g.noise(9, 3), .5), .9))
    c = g.mix(g.ramp(hue, .30, .34), rgb(0x3d5560), rgb(0x8b8371)); c = g.mix(g.ramp(hue, .62, .66), c, rgb(0x7a4a3c)); g.put(b.inputs['Base Color'], g.mix(g.ramp(g.math('FRACT', g.mul(r, 13), 0), .22, .02), c, rgb(0x2b2721)))
    g.bump(b, g.plus(g.math('PINGPONG', g.mul(r, 13), .5), g.mul(g.noise(26, 2), .5)), .8, .03)
mat_ = mesh('Mat', *turned([(1, 0), (1, .012), (.985, .028), (.5, .034), (.001, .034)], 64), material('Rag mat', braid, rough=.95))
group([mat_], -7.42, -3.45, FLOOR + .012, .10, (.88, .64, 1)); group(cat(), -7.40, -3.20, FLOOR + .045, .10, .95); say('cat')

for o in bpy.data.objects:                                       # only the masonry belongs in the depth grid
    if o.name.split('.')[0] not in ('Bricks', 'Soil', 'Plate', 'Slab', 'Seam', 'Wall', 'Plinth', 'Yoke', 'Pit', 'Pit band', 'Pit lip', 'Pit hole', 'Base', 'Base top'): o['solid'] = 0
bpy.context.view_layer.update(); edge = seen(0, 0)[1]           # the picture is cut here: nothing may stand across
for o in bpy.data.objects:
    if o.type == 'MESH' and 'solid' not in o:
        a = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', a); w = np.array(o.matrix_world, np.float32); a = a.reshape(-1, 3) @ w[:3, :3].T + w[:3, 3]
        y, h = a[:, 1] - EYE.y, a[:, 2] - EYE.z; row = 540 - FOCAL * (y * sin(TILT) + h * cos(TILT)) / (y * cos(TILT) - h * sin(TILT))
        assert row.min() > edge if o.location.y < 0 else row.max() < edge, (o.name, tuple(o.location), row.min(), row.max(), edge)
sun(s, 6.0, (1, .90, .74), (.54, .62, .74), .62)
shoot(s, out, samples, size)
