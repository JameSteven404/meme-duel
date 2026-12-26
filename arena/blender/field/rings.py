"""The frame of the graveyard and the banished pit in four styles, both pits in one piece of masonry.
Lit without any colour: the game multiplies a piece by the light of the field it is put into."""
from paint import *

PITS = ((GRAVE, .69, .37), (EXILE, .51, .30))
MIDDLE, REACH = (4.93, -2.15), 1.7
SMOKE, VIOLET = 0x757281, 0x6f4a96            # the inner bands tell the graveyard from the banished pit

INK = {SMOKE: (0x474451, 0x9b98a5), VIOLET: (0x3d2758, 0xa58cc6)}        # their dark and light shades

# Shapes -----------------------------------------------------------------------------------

def soft(points, r=.014, k=4):
    """A turned profile with rounded corners."""
    p = [Vector(q) for q in points]; out = [points[0]]
    for a, b, c in zip(p, p[1:], p[2:]):
        u, w = a - b, c - b; d = min(r, u.length * .45, w.length * .45)
        s, e = b + u.normalized() * d, b + w.normalized() * d
        out += [tuple(s.lerp(b, i / k).lerp(b.lerp(e, i / k), i / k)) for i in range(k + 1)]
    return out + [points[-1]]

def turned(name, at, profile, mat, r=.014, n=96): tube(name, at.x, at.y, soft(profile, r), n, mat, smooth=True)

def twin(heap, name, mat, **how): add(name, np.concatenate(heap.v).tolist(), heap.f, mat, **how)

def shaft(at, hole, top, mat, depth=.9):
    """A little narrower than the hole that pierce() leaves in the ground, or the ground shows inside."""
    tube('Shaft', at.x, at.y, [(hole - .001, top), (hole - .001, -depth), (.001, -depth)], 64, mat)

def bed(mat, top=.03):
    """The shared stones between the rings and the wall."""
    for k, o in enumerate(([(4.65, -3.39), (5.77, -3.39), (5.77, -2.54), (4.30, -2.54)], [(4.30, -2.52), (5.77, -2.52), (5.77, -1.84), (4.52, -1.84)],
              [(4.53, -1.82), (5.77, -1.82), (5.77, -0.90), *[(EXILE.x + .62 * math.cos(math.radians(a)), EXILE.y + .62 * math.sin(math.radians(a))) for a in (100, 125, 150, 175)]])):   # .1 m of stone all round the ring
        v, f = prism(o, FLOOR - .1, top - .012 * (k % 2), .012); pierce(add('Bed', v, f, mat, bevel=.02, segments=3))

def onto(at, profile):
    """Height of a turned surface under a point, to lay an inlay on it."""
    p = sorted(profile); r, h = [q[0] for q in p], [q[1] for q in p]
    return lambda x, y: float(np.interp(math.hypot(x - at.x, y - at.y), r, h))

def inlay(heap, outline, height, rise=.006):
    n = len(outline)
    v = [(x, y, height(x, y) - .02) for x, y in outline] + [(x, y, height(x, y) + rise) for x, y in outline]
    heap.lay(v, [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])

def star(x, y, r, points=5, turn=0.0, waist=.42):
    return [(x + math.cos(turn + i * math.pi / points) * r * (waist if i % 2 else 1), y + math.sin(turn + i * math.pi / points) * r * (waist if i % 2 else 1)) for i in range(2 * points)]

def cross(at, r, arm, wide):
    """The mark of the banished pit, on the side of the band that faces its player."""
    a, b = arm, wide
    return [(at.x + x, at.y - r + y) for x, y in ((-b, -a), (b, -a), (b, -b), (a, -b), (a, b), (b, b), (b, a), (-b, a), (-b, b), (-a, b), (-a, -b), (-b, -b))]

def dome(r, h, n=12, rows=4):
    v = [(r * math.cos(t) * math.cos(a), r * math.cos(t) * math.sin(a), h * math.sin(t)) for t in [i * math.pi / 2 / rows for i in range(rows)] for a in [j * math.tau / n for j in range(n)]] + [(0, 0, h)]
    return v, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(rows - 1) for j in range(n)] + [((rows - 1) * n + j, (rows - 1) * n + (j + 1) % n, rows * n) for j in range(n)]

def spots(at, r, n, phase=0.0): return [(at.x + r * math.cos(a), at.y + r * math.sin(a), a) for a in [phase + i * math.tau / n for i in range(n)]]

# Materials --------------------------------------------------------------------------------

def metal(name, base, dark, light, crust=None, crusty=.5, rough=.45, shine=.5, wear=.8, grain=16):
    """Old cast metal: bright on edges, dirty in corners, with a crust of verdigris or rust."""
    def build(tree, b):
        g = Graph(tree); fine = g.noise(grain, 7, .68)
        c = g.mix(g.ramp(g.noise(2.6, 5, .6, .5), .36, .68), rgb(base), rgb(dark))
        c = g.mix(g.mul(g.ramp(fine, .52, .74), .45), c, rgb(light))
        c = g.mix(g.mul(g.worn(.018), wear), c, rgb(light))
        shade = g.corner(.1); c = g.mix(g.ramp(shade, .95, .4, (0, .75)), c, rgb(dark), 'MULTIPLY')
        shiny = shine
        if crust:
            where = g.math('MINIMUM', g.plus(g.ramp(g.noise(3.6, 7, .72, seed=4), .66 - .16 * crusty, .76 - .12 * crusty), g.mul(g.ramp(shade, .92, .5), g.ramp(g.noise(7, 4, seed=8), .55 - .3 * crusty, .66))), .9)
            c = g.mix(where, c, g.mix(g.noise(9, 5, seed=1), rgb(crust[0]), rgb(crust[1]))); shiny = g.mul(g.math('SUBTRACT', 1, where), shine)
        g.put(b.inputs['Base Color'], c); g.put(b.inputs['Metallic'], shiny)
        g.put(b.inputs['Roughness'], g.ramp(fine, .3, .7, (rough - .08, rough + .2)))
        g.bump(b, fine, .3, .01)
    return material(name, build)

def deep(name, top, reach=.42):
    """The inside of a pit: whatever it is made of is lost in the dark after half a metre."""
    def build(tree, b):
        g = Graph(tree); z = g.node('ShaderNodeSeparateXYZ'); g.put(z.inputs[0], g.place)
        c = g.mix(g.ramp(g.noise(9, 5), .4, .7), rgb(top), rgb(0x0a0a10))
        g.put(b.inputs['Base Color'], g.mix(g.ramp(z.outputs[2], .10, -reach), c, rgb(0x020206))); b.inputs['Specular IOR Level'].default_value = .1
    return material(name, build, rough=1)

def polar(g, at):
    """Place around the middle of a pit, the same for both seats: x, y and distance."""
    c = g.node('ShaderNodeVectorMath', operation='SUBTRACT'); g.put(c.inputs[0], g.node('ShaderNodeTexCoord').outputs['Object']); c.inputs[1].default_value = (at.x, at.y, 0)
    p = g.node('ShaderNodeSeparateXYZ'); g.put(p.inputs[0], c.outputs[0]); x, y = p.outputs[0], p.outputs[1]
    return x, y, g.math('SQRT', g.plus(g.mul(x, x), g.mul(y, y)), 0)

def ivory(): return metal('Ivory inlay', 0xf0e8d6, 0xc9bda2, 0xffffff, None, rough=.4, shine=0, wear=.3)

# Styles -----------------------------------------------------------------------------------

def bronze():
    """Vòng đồng: two bronze dishes, chased like an old drum, the mouths rubbed bright by hands."""
    old = metal('Old bronze', 0x8d6a3a, 0x4a3820, 0xd9ab62, (0x3f7668, 0x7fb3a0), .42)
    chased = metal('Chased bronze', 0xb98d4c, 0x6d5128, 0xf0cc85, None, rough=.38)
    bright = metal('Bright bronze', 0xe3b566, 0xb0803c, 0xffe9b4, None, rough=.24, shine=.75, grain=30)
    bed(stone('Bed stone', 0x9d988f, 0x6c675f, 0xc6c1b6, crack=.5)); hollow = deep('Bronze shaft', 0x6b4c24)
    for (at, out, hole), colour in zip(PITS, (SMOKE, VIOLET)):
        r = lambda t: out + (hole - out) * t
        dish = [(out, FLOOR - .1), (out, .12), (r(.05), .165), (r(.13), .165), (r(.17), .135), (r(.36), .125), (r(.38), .137), (r(.41), .137), (r(.43), .118)]
        turned('Dish', at, dish, old, .012)
        floor = [(r(.42), .122), (r(.82), .075)]; h = onto(at, floor)
        groove = [(r(t) - d * .006 * (1 if out > .6 else .8), h(at.x + r(t), at.y) - .009 * (d == 0)) for t in (.50, .53, .74) for d in (-1, 0, 1)]
        turned('Band', at, [floor[0], *groove, floor[1]], metal(f'Band {colour:x}', colour, *INK[colour], (0x4d3b22, 0x8a6a3c), 1.05, rough=.45, shine=.2, wear=.7), .002)
        turned('Mouth', at, [(r(.80), .06), (r(.82), .105), (r(.93), .118), (hole, .10), (hole, -.02)], bright, .02)
        shaft(at, hole, .05, hollow)
        teeth, beads = Heap(), Heap(); h = onto(at, dish); n = 40 if out > .6 else 30
        for x, y, a in spots(at, r(.19), n):
            w = math.pi / n * .86
            inlay(teeth, [(at.x + q * math.cos(a + s), at.y + q * math.sin(a + s)) for q, s in ((r(.20), -w), (r(.20), w), (r(.345), 0))], h, .009)
        for x, y, a in spots(at, r(.09), n // 2): beads.lay(*dome(.017, .013), x, y, .162)
        twin(teeth, 'Teeth', chased); twin(beads, 'Beads', chased, smooth=True)
        if colour == VIOLET:
            mark = Heap(); inlay(mark, cross(at, r(.61), .050, .015), onto(at, floor), .008); twin(mark, 'Cross', ivory())

def well():
    """Giếng cổ: the rim of a village well. Hewn blocks, moss, a worn inner course, and water far below."""
    MOSS = (0x46602a, 0x86974a); rnd = random.Random(5)
    hewn = stone('Hewn stone', 0x9b968b, 0x625e55, 0xcac5b8, MOSS, .8, crack=.4, vary=.24, grain=7)
    bed(stone('Bed stone', 0x8f8a80, 0x5f5b52, 0xbbb6aa, MOSS, 1.0, crack=.5)); hollow = deep('Well shaft', 0x5d6250, .6)
    def water(at):
        """Rings run out from a drop that has just fallen."""
        def build(t, b):
            g = Graph(t); g.put(b.inputs['Base Color'], rgb(0x081a1e)); b.inputs['Roughness'].default_value = .06
            r = polar(g, at + Vector((.08, -.06)))[2]; wave = g.mul(g.ramp(g.math('SINE', g.plus(g.mul(r, 75), g.mul(g.noise(5, 3), 6)), 0), .3, 1), g.mul(g.ramp(r, .24, .06), g.ramp(r, .02, .07)))
            c = g.mix(g.noise(5, 3, warp=1.5), rgb(0x0a1c20), rgb(0x1f484c)); g.put(b.inputs['Emission Color'], g.mix(g.mul(wave, .45), c, rgb(0x6fa3a0))); b.inputs['Emission Strength'].default_value = .32
        return material('Well water', build)
    def block(heap, at, a0, a1, r0, r1, h, edge):
        """A wedge of stone with a worn, uneven top."""
        cut = (0, .03, .1, .25, .5, .75, .9, .97, 1); n = len(cut); la, lr = (a1 - a0) * (r0 + r1) / 2, r1 - r0
        lean, v = (rnd.uniform(-.012, .012), rnd.uniform(-.012, .012)), []
        for i, p in enumerate(cut):
            for j, q in enumerate(cut):
                e = min(min(p, 1 - p) * la, min(q, 1 - q) * lr); drop = edge - math.sqrt(max(0, edge ** 2 - max(0, edge - e) ** 2))
                a, r = a0 + (a1 - a0) * p, r0 + lr * q
                inside = 0 < i < n - 1 and 0 < j < n - 1
                v.append((at.x + r * math.cos(a), at.y + r * math.sin(a), h - drop + (p - .5) * lean[0] + (q - .5) * lean[1] + (rnd.uniform(-.006, .006) if inside else 0)))
        f = [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(n - 1) for j in range(n - 1)]
        rim = [i * n for i in range(n)] + [(n - 1) * n + j for j in range(1, n)] + [i * n + n - 1 for i in range(n - 2, -1, -1)] + [j for j in range(n - 2, 0, -1)]
        low = len(v); v += [(v[i][0], v[i][1], FLOOR - .1) for i in rim]; m = len(rim)
        heap.lay(v, f + [(rim[k], rim[(k + 1) % m], low + (k + 1) % m, low + k) for k in range(m)])
    for (at, out, hole), colour, n, step, m in zip(PITS, (SMOKE, VIOLET), (11, 9), (.525, .418), (17, 13)):
        ringed, course = Heap(), Heap()
        joints = [(k + rnd.uniform(-.2, .2)) * math.tau / n for k in range(n)]
        for a, b in zip(joints, joints[1:] + [joints[0] + math.tau]):
            block(ringed, at, a + .009 / out, b - .009 / out, step + rnd.uniform(.004, .014), out - rnd.uniform(0, .03), rnd.uniform(.13, .185), .04)
        for k in range(m): block(course, at, (k + .02) * math.tau / m + .2, (k + .98) * math.tau / m + .2, hole, step - .004, rnd.uniform(.098, .112), .016)
        twin(ringed, 'Rim stones', hewn, smooth=True)
        twin(course, 'Course', stone(f'Course {colour:x}', colour, *INK[colour], (0x46503a, 0x6f7a58), .45, crack=.7, vary=.6, rough=.7, grain=13), smooth=True)
        shaft(at, hole, .06, hollow)
        tube('Pool', at.x, at.y, [(hole, -.60), (.001, -.60)], 48, water(at))
        if colour == VIOLET:
            mark = Heap(); inlay(mark, cross(at, (hole + step) / 2, .050, .015), lambda x, y: .104, .010); twin(mark, 'Cross', ivory())
    tuft = cluster('Tuft', leaf('Tuft', 0x4a6428, 0x90a048, .7), 18, .13, .008, .5, .015, (.6, 1.3), 3)
    for x, y in ((4.45, -2.10), (4.61, -1.78), (4.86, -0.95), (5.70, -2.28), (5.58, -3.36), (5.35, -3.40), (4.34, -3.24), (4.16, -2.56), (5.56, -0.86), (5.72, -1.96)):
        for k in range(5): put(tuft, x + rnd.uniform(-.09, .09), y + rnd.uniform(-.09, .09), FLOOR + .01, rnd.uniform(0, 6), rnd.uniform(.35, .85), both=True)

def gate():
    """Cổng sao: midnight enamel with inlaid gold stars, and a slow spiral of light deep inside."""
    rnd = random.Random(11)
    def enamel(name, base, dark, light, dust=0):
        def build(tree, b):
            g = Graph(tree); c = g.mix(g.ramp(g.noise(3.2, 6, .62, 1.2), .36, .66), rgb(dark), rgb(base))
            c = g.mix(g.mul(g.ramp(g.noise(2.1, 7, .7, 2, seed=6), .54, .74), .6), c, rgb(light))
            if dust: c = g.mix(g.mul(g.ramp(g.noise(5.5, 8, .74, seed=3), .47, .66), dust), c, rgb(0x57524c))
            c = g.mix(g.ramp(g.corner(.08), .95, .45, (0, .7)), c, rgb(0x05060f), 'MULTIPLY')
            g.put(b.inputs['Base Color'], c); g.put(b.inputs['Roughness'], g.ramp(g.noise(12, 5), .35, .7, (.12, .3)))
            b.inputs['Coat Weight'].default_value = .6; b.inputs['Coat Roughness'].default_value = .08
            g.bump(b, g.noise(5, 2), .06, .02)
        return material(name, build)
    night = enamel('Night enamel', 0x1c2f74, 0x0d1640, 0x3f62b8); gold = metal('Gold', 0xe0ae4e, 0xa87628, 0xffe6a0, None, rough=.26, shine=.65, grain=30)
    def swirl(name, at, hole, colour):
        """Two arms of light that fade towards the middle, where the number stands."""
        def build(tree, b):
            g = Graph(tree); x, y, r = polar(g, at)
            turn = g.plus(g.mul(g.math('ARCTAN2', y, x), 2), g.mul(g.math('LOGARITHM', g.plus(r, .01), math.e), 5))
            arm = g.math('SINE', g.plus(turn, g.mul(g.noise(9, 6, .7), 2.6)), 0)
            glow = g.mul(g.mul(g.mul(g.ramp(arm, -.1, 1), g.ramp(g.noise(14, 6, .7), .3, .7, (.35, 1))), g.ramp(r, .05, hole * .6)), g.ramp(r, hole * 1.02, hole * .7, (.3, 1)))
            spark = g.node('ShaderNodeTexVoronoi'); g.put(spark.inputs['Vector'], g.place); spark.inputs['Scale'].default_value = 17
            c = g.mix(glow, rgb(0x05051a), rgb(colour)); c = g.mix(g.ramp(spark.outputs['Distance'], .13, .04), c, rgb(0xd8d4ff))
            g.put(b.inputs['Base Color'], rgb(0)); b.inputs['Specular IOR Level'].default_value = 0
            g.put(b.inputs['Emission Color'], c); b.inputs['Emission Strength'].default_value = .26
        return material(name, build, rough=1)
    bed(stone('Night stone', 0x4b5068, 0x2b2e42, 0x7d84a0, crack=.4)); hollow = deep('Gate shaft', 0x1a2658, .4)
    for (at, out, hole), colour in zip(PITS, (SMOKE, VIOLET)):
        r = lambda t: out + (hole - out) * t
        face = [(r(.10), .148), (r(.50), .160)]; inner = [(r(.54), .160), (r(.86), .128)]
        turned('Edge', at, [(out, FLOOR - .1), (out, .115), (r(.08), .150), (r(.12), .146)], night, .03)
        turned('Face', at, face, night)
        turned('Band', at, inner, enamel(f'Band {colour:x}', colour, *INK[colour], .7))
        for q, h, w in ((.09, .147, .011), (.52, .160, .012), (.90, .118, .020)): turned('Wire', at, [(r(q) + w, h - .02), (r(q) + w, h + .008), (r(q) - w, h + .008), (r(q) - w, h - .03)], gold, .011)
        turned('Throat', at, [(r(.90), .11), (hole, .085), (hole, .02)], night, .02)
        shaft(at, hole, .06, hollow, .34)
        tube('Swirl', at.x, at.y, [(hole, -.33), (.001, -.33)], 48, swirl(f'Swirl {colour:x}', at, hole, 0x8f8ad0 if colour == SMOKE else 0x8a62cc))
        sky, h = Heap(), onto(at, face); big = 9 if out > .6 else 7
        for x, y, a in spots(at, r(.31), big, .3): inlay(sky, star(x, y, rnd.uniform(.036, .05) * (1 if out > .6 else .8), 5, rnd.uniform(0, 6)), h, .004)
        for k in range(big * 5):
            a, q = (k + rnd.uniform(-.3, .3)) * math.tau / (big * 5), r(rnd.uniform(.17, .45))
            inlay(sky, star(at.x + q * math.cos(a), at.y + q * math.sin(a), rnd.uniform(.009, .018), 4, a, .35), h, .003)
        if colour == VIOLET: mark = Heap(); inlay(mark, cross(at, r(.70), .046, .014), onto(at, inner), .006); twin(mark, 'Cross', ivory())
        twin(sky, 'Stars', gold)

def manhole():
    """Nắp cống: cast-iron street covers. The big one is pushed aside and peeps into its own hole."""
    RUST = (0x6e3b20, 0x9a5a30)
    iron = metal('Cast iron', 0x5c5f64, 0x34363a, 0xa9adb2, RUST, .22, rough=.5, shine=.45)
    lid = metal('Lid iron', 0x6a6d72, 0x3c3e43, 0xbfc3c8, RUST, .12, rough=.45, shine=.45)
    white = metal('Rubbed iron', 0xe4e6e4, 0xb4b6b4, 0xffffff, None, rough=.4, shine=.15, wear=.2); black = plain('Pupil', 0x0a0a0c, .35)
    bed(stone('Concrete', 0x9b9a96, 0x73726e, 0xbdbcb7, crack=.6, grain=22, vary=.08)); hollow = deep('Pipe', 0x55524c)
    for (at, out, hole), colour in zip(PITS, (SMOKE, VIOLET)):
        r = lambda t: out + (hole - out) * t
        turned('Frame', at, [(out, FLOOR - .1), (out, .095), (r(.10), .100), (r(.11), .080), (r(.40), .080), (r(.41), .100), (r(.46), .100), (r(.47), .078)], iron, .006)
        paint = metal(f'Band {colour:x}', colour, *INK[colour], (0x3b3a3d, 0x6b5a50), 1.25, rough=.5, shine=.1, wear=.8)
        turned('Band', at, [(r(.465), .082), (r(.86), .082)], paint)
        turned('Seat', at, [(r(.85), .07), (r(.86), .098), (hole, .098), (hole, .045), (hole - .012, .045), (hole - .012, -.02)], iron, .007)
        shaft(at, hole, .05, hollow)
        bars = Heap(); n = 34 if out > .6 else 26; w = .019
        for x, y, a in spots(at, r(.255), n):
            v, f = prism(box(0, 0, (out - hole) * .20, w * 1.5, 0, .006), 0, .020, .004); bars.lay(v, f, x, y, .078, a)
        twin(bars, 'Bars', iron, bevel=.003)
        if colour == VIOLET:
            mark = Heap(); inlay(mark, cross(at, r(.655), .040, .013), lambda x, y: .082, .009); twin(mark, 'Cross', ivory())
    # The lid is modelled flat around the origin, then leans on the frame's rim, the edge of the bed and the ground.
    made = set(bpy.data.meshes); R, base, c = .385, 0, Vector((0, 0)); rest, slope = Vector((4.475, -1.815, .035)), Vector((-.370, .230, 1))
    turned('Lid', c, [(.001, base), (R, base), (R, base + .042), (R - .035, base + .042), (R - .042, base + .030), (.001, base + .030)], lid, .006)
    top = base + .030; look = (GRAVE - rest.xy).normalized(); eyes = [c + Vector((s * .135, .035)) for s in (-1, 1)]; studs = Heap()
    for i in range(-6, 7):
        for j in range(-6, 7):
            p = Vector((i * .058 + (j % 2) * .029, j * .05))
            if p.length < R - .075 and all((c + p - e).length > .165 for e in eyes): v, f = prism(box(0, 0, .036, .015, 0, .004), 0, .011, .003); studs.lay(v, f, c.x + p.x, c.y + p.y, top, math.radians(45 if (i + j) % 2 else -45))
    twin(studs, 'Lid studs', lid, bevel=.002)
    for e in eyes:
        turned('Eye rim', e, [(.128, top - .01), (.128, top + .020), (.106, top + .020), (.106, top - .01)], lid, .008, 48)
        ball, pupil = Heap(), Heap(); ball.lay(*dome(.108, .026, 40, 6), e.x, e.y, top); twin(ball, 'Eye', white, smooth=True)
        q = e + look * .046; pupil.lay(*dome(.054, .016, 28, 5), q.x, q.y, top + .016); twin(pupil, 'Pupil', black, smooth=True)
    for me in set(bpy.data.meshes) - made: me.transform(Matrix.Translation(rest) @ Vector((0, 0, 1)).rotation_difference(slope).to_matrix().to_4x4())

STYLES = (bronze, well, gate, manhole)

def feather(out, size, wide=40):
    """The shading around a piece reaches the border of its picture and would end there in a line: let it die out before."""
    import zlib
    for path in (f'{out}-near.piece', f'{out}-far.piece'):
        raw = bytearray(zlib.decompress(open(path, 'rb').read(), -15)); w, h, _, _, nx, ny = struct.unpack_from('<6i', raw, 8)
        a = np.frombuffer(raw, np.uint8, offset=32 + 12 * nx * ny).reshape(h, w, 4)[..., 3]; x, y = np.arange(w), np.arange(h)[:, None]
        t = np.clip(np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)) / (wide * size), 0, 1); assert a[t < 1].max() < 200, path   # the piece itself must stay clear of it
        a[:] = a * (t * t * (3 - 2 * t)); assert not max(a[0].max(), a[-1].max(), a[:, 0].max(), a[:, -1].max())
        z = zlib.compressobj(9, zlib.DEFLATED, -15); open(path, 'wb').write(z.compress(raw) + z.flush())

def run(style):
    out, size, samples, final = options(f'ring{style + 1}')   # ring 0 is popcat.py
    s = reset(40 + style); STYLES[style]()
    sun(s, color=(1, 1, 1), sky=(.5, .5, .5)); say(STYLES[style].__name__)
    if final: cutout(s, out, MIDDLE, REACH, samples, size); return feather(out, size)
    pale, rough = stone('Sandstone', 0xd9c69c, 0xa88d62, 0xf3e6c4, vary=.1), stone('Wall stone', 0xc9b68e, 0x8f7750, 0xe9dab4, vary=.2)
    tiles(pale, stone('Slab', 0xe8d8b0, 0xbca274, 0xfbf0d2, vary=.08)); wall(rough); plinths(rough); seam(pale)
    v, f = prism(box(0, 0, 40, 30), -1, FLOOR); pierce(add('Soil', v, f, stone('Brick', 0x7f4531, 0x5b3024, 0x97604a), both=False))
    if size > .5:                              # a close look at the near pits only
        u, w = zip(*[seen(MIDDLE[0] + a, MIDDLE[1] + b) for a in (-1.7, 1.7) for b in (-1.7, 1.7)]); r = s.render; r.use_border = True
        r.border_min_x, r.border_max_x = [(q - 960) / (1920 * MARGIN) + .5 for q in (min(u), max(u))]
        r.border_min_y, r.border_max_y = [.5 - (q - 540) / (1080 * MARGIN) for q in (max(w), min(w))]
    shoot(s, out, samples, size)
