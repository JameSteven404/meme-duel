"""Meme: an indigo candy table that floats in a rainbow dawn. Table and ground are made here,
toys and stickers belong in surroundings()."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import rig
rig.pool = lambda w, h, *_: np.ones((h, w), np.float32)               # no dark edges: here the light comes in from outside and the table is the quiet part
out, size, samples, final = options('meme')
s = reset(7); say('start')
INDIGO, VIOLET, MAGENTA, ORANGE, YELLOW, MINT, CYAN, WHITE = 0x241552, 0x5b2fc9, 0xff3fa4, 0xff8a2a, 0xffd83a, 0x3df0b0, 0x38d5ff, 0xfff6ff
CANDY = (0xff3b8d, 0xff7a2a, 0xffce2e, 0x8fe84a, 0x2fe0b4, 0x2fbcff, 0x6a5cff, 0xc04dff)          # once round the rainbow

def mixed(row, t):
    """A colour of the rainbow row at t (0..1), in linear light."""
    t = min(max(t, 0), 1) * (len(row) - 1); i = min(int(t), len(row) - 2); a, b = rgb(row[i]), rgb(row[i + 1])
    return tuple(p + (q - p) * (t - i) for p, q in zip(a, b))
def shown(c): return .2126 * c[0] ** (1 / 2.2) + .7152 * c[1] ** (1 / 2.2) + .0722 * c[2] ** (1 / 2.2)
def tint(c, light):
    """c at one brightness on screen, so that no column looks heavier than another. Washed with white only as far as it must be: white that is darkened again looks like beige."""
    pale = next((k / 50 for k in range(50) if shown([p + (1 - p) * k / 50 for p in c[:3]]) >= light), 1); c = [p + (1 - p) * pale for p in c[:3]]; k = min(1, light / shown(c)) ** 2.2
    return tuple(p * k for p in c) + (1,)

# Candy blocks ------------------------------------------------------------------------------
def candy(name, sheen=.16, glint=.3, dirt=.45, rough=.24):
    """Glossy blocks in the object's own colour. `tone` on a face makes it paler (1) or deeper (-1)."""
    def build(tree, b):
        g = Graph(tree); own = g.node('ShaderNodeObjectInfo').outputs['Color']
        tone = g.node('ShaderNodeAttribute', attribute_name='tone').outputs['Fac']
        c = g.mix(tone, own, rgb(WHITE))
        rich = g.node('ShaderNodeGamma'); g.put(rich.inputs[0], own); rich.inputs[1].default_value = 1.9         # deeper AND more saturated: a plain dark mix goes grey
        c = g.mix(g.mul(tone, -1), c, g.mix(1.0, rich.outputs[0], (.62, .45, .9, 1), 'MULTIPLY'))
        at = g.node('ShaderNodeSeparateXYZ'); g.put(at.inputs[0], g.node('ShaderNodeTexCoord').outputs['Generated'])
        half = g.node('ShaderNodeAttribute', attribute_type='OBJECT', attribute_name='turned').outputs['Fac']      # the far seat's blocks are turned, the light is not
        x, y = (g.math('ABSOLUTE', g.math('SUBTRACT', half, at.outputs[k]), 0) for k in (0, 1))
        slope = g.plus(y, g.mul(x, -.45))
        c = g.mix(g.ramp(slope, -.3, 1.0, (0, sheen)), c, rgb(WHITE))
        band = g.plus(g.mul(g.ramp(slope, .40, .42), g.ramp(slope, .60, .58)), g.mul(g.ramp(slope, .65, .67), g.ramp(slope, .72, .70)))     # the double streak of a shiny sticker
        c = g.mix(g.mul(band, glint), c, rgb(WHITE))
        c = g.mix(g.mul(g.worn(.018), .55), c, rgb(WHITE))
        c = g.mix(g.ramp(g.corner(.12), .95, .35, (0, dirt)), c, g.mix(1.0, c, (.25, .10, .60, 1), 'MULTIPLY'))
        g.put(b.inputs['Base Color'], c); b.inputs['Coat Weight'].default_value = .7; b.inputs['Coat Roughness'].default_value = .05
    return material(name, build, rough=rough)

def rounded(a, b, r, bend=6):
    """Outline of a rectangle 2a x 2b with round corners; always the same number of points, so that outlines can be joined."""
    return [(sx * (a - r) + r * math.cos(q), sy * (b - r) + r * math.sin(q)) for k, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))) for q in [(k + i / bend) * math.pi / 2 for i in range(bend + 1)]]

def blocks(kind, colour, corner=.05, edge=.03, squares=()):
    """Models the plain blocks laid by rig.py again as candy: round corners, a soft rim and concentric squares in the top.
    squares: (distance from the rim, step up or down, tone of what lies inside, width of the slope). colour(x, y) of the block's place."""
    done = {}
    for o in [o for o in bpy.data.objects if o.name.split('.')[0] == kind]:
        me = o.data
        if me not in done:
            p = np.array([q.co[:] for q in me.vertices]); along = p[1, :2] - p[0, :2]; along /= np.hypot(*along); across = np.array((-along[1], along[0]))
            at = p[:len(p) // 2, :2].mean(0); a, b = np.abs((p[:, :2] - at) @ along).max(), np.abs((p[:, :2] - at) @ across).max(); z0, top = p[:, 2].min(), p[:, 2].max()
            if kind == 'Wall': b, top = (.375 if b > .31 else .245), WALL_TOP                         # rig.py gives every stone its own height and width: candy blocks come out of one mould
            loops = [(0, z0, 0), (0, top - edge, 0)] + [(edge * (1 - math.cos(k * math.pi / 8)), top - edge * (1 - math.sin(k * math.pi / 8)), 0) for k in range(1, 5)] + [(edge + .012, top, 0)]
            for inwards, step, tone, run in squares:
                old = loops[-1][2]
                if step: loops += [(inwards, top, old), (inwards + run, top + step, tone)]; top += step
                else: loops += [(inwards, top, tone)]
            v, f, tones = [], [], []; n = 28
            for k, (i, z, tone) in enumerate(loops):
                v += [(*(at + along * x + across * y), z) for x, y in rounded(a - i, b - i, max(corner - i, .012))]
                if k: f += [((k - 1) * n + i, (k - 1) * n + (i + 1) % n, k * n + (i + 1) % n, k * n + i) for i in range(n)]; tones += [loops[k - 1][2]] * n
            f.append(tuple(range(len(v) - n, len(v)))); tones.append(loops[-1][2])
            me.clear_geometry(); me.from_pydata(v, [], f); me.attributes.new('tone', 'FLOAT', 'FACE').data.foreach_set('value', tones)
            me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(32)); done[me] = at
        far = abs(o.rotation_euler.z) > 1; x, y = done[me] * (-1 if far else 1)
        o['turned'] = float(far); o.color = colour(x, y); o.modifiers.clear()

# Ground ------------------------------------------------------------------------------------
W, SOUTH, NORTH = 28.0, -7.4, 8.4                                                      # what the widest picture shows of the ground
SPARKLES = [(6.81, -2.91, 0.26), (11.6, 0.55, 0.38), (2.32, -6.25, 0.42), (-6.59, 6.98, 0.4), (-3.53, 6.41, 0.4), (3.09, 6.98, 0.4), (8.72, 7.24, 0.42), (-10.2, -6.25, 0.42), (5.21, -6.37, 0.34)]      # few and large, on free ground
def dawn(px):
    """The light on the ground, painted in linear colours: (rows, columns, rgb) from the south up."""
    X, Y = np.meshgrid((np.arange(int(W / px)) + .5) * px - W / 2, (np.arange(int((NORTH - SOUTH) / px)) + .5) * px + SOUTH); X, Y = X.astype(np.float32), Y.astype(np.float32)
    soft = lambda v, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
    wx, wy = X + .45 * np.sin(Y * .9 + 1) + .2 * np.sin(Y * 2.1 + X), Y + .4 * np.sin(X * 1.1) + .2 * np.sin(X * 1.9 - Y)
    def sky(lights):
        top, low = 0, 1e-6
        for x, y, r, c, much in lights:
            k = much * np.exp(-((wx - x) ** 2 + (wy - y) ** 2) / (r * r)); low = low + k; top = top + k[..., None] * np.array(rgb(c)[:3], np.float32)
        return top / low[..., None]
    # The player's half is the sunrise, the rival's half the night it chases away.
    near = sky([(-9.3, -5.7, 2.3, YELLOW, 1.4), (-8.2, -3.7, 1.6, 0xff7a3a, 1), (-7.6, -2.2, 2.0, 0xf0359c, 1), (-10.4, -1.2, 2.2, 0xff5fb8, 1), (-6.4, -.2, 1.8, 0x7a2fd6, 1), (-3.6, -5.8, 1.9, 0xf23c9a, 1), (0, -6.4, 2.2, 0x8a35dd, 1),
                (3.6, -5.8, 1.9, 0x5b3fe0, 1), (7.0, -.6, 1.8, 0x6a2bd0, 1), (8.2, -2.4, 1.8, 0xc22fc0, 1), (10.6, -1.4, 2.2, 0xff4fa8, 1), (8.0, -4.6, 1.7, 0xff5a86, 1), (9.7, -5.3, 2.2, 0xffb23a, 1.2), (0, 0, 3.5, 0x5a2ac0, 1)])
    far = sky([(-9.4, 5.6, 2.2, 0x35dcff, 1.2), (-8.4, 3.2, 1.8, 0x2a9cf5, 1), (-10.4, 1.6, 2.0, 0x3df0c8, .9), (-6.6, .8, 1.8, 0x4a35d8, 1), (-7.0, 6.4, 2.0, 0x3b7cf0, 1), (-3, 6.4, 2.4, 0x5a3be0, 1), (1.5, 6.6, 2.4, 0x8c3be6, 1),
               (7.0, 5.6, 2.0, 0xb23cf0, 1), (9.8, 6.4, 2.6, 0xff5fc4, 1.1), (8.0, 3.2, 1.7, 0x6a3cf0, 1), (10.2, 2.6, 2.2, 0x30c4f8, 1), (7.4, .8, 1.8, 0x5230cc, 1), (0, 0, 3.5, 0x4a2cc4, 1)])
    c = near + (far - near) * soft(Y, -.8, .8)[..., None]
    away = np.hypot(np.maximum(np.abs(X) - WALL_OUT, 0), np.maximum(np.abs(Y) - END_OUT, 0))   # it is still night around the table, so that the wall stands out
    c = c + (np.array(rgb(0x2a1670)[:3], np.float32) - c) * (.76 * (1 - soft(away, 0, 1.15)))[..., None]
    add_ = lambda k, colour: c + (np.array(rgb(colour)[:3], np.float32) - c) * np.clip(k, 0, 1)[..., None]
    # Shafts: one crisp side, one that fades.
    for sx, sy, half, shafts in ((-12.5, -9.0, -1, ((22, 9, .42, 0xffe98a), (34, 6, .30, 0xffb0d8), (45, 14, .42, 0xffd0a0), (63, 7, .30, 0xff9ade), (74, 12, .35, 0xffc6e6))),
                                 (13.5, -9.5, -1, ((103, 7, .30, 0xffd9a0), (113, 12, .40, 0xffa8dc), (130, 8, .32, 0xffc090), (143, 12, .3, 0xff8fd0))),
                                 (12.5, 10.5, 1, ((196, 8, .30, 0xffb8f2), (210, 12, .38, 0xd0b0ff), (228, 7, .30, 0x9fd8ff), (240, 13, .36, 0xffb0ea))),
                                 (-13.0, 10.0, 1, ((-20, 8, .32, 0xa0fff0), (-33, 12, .42, 0xb0f0ff), (-50, 8, .30, 0xa8c8ff), (-66, 13, .36, 0x90ffe6)))):
        a = np.degrees(np.arctan2(Y - sy, X - sx)) % 360; r = np.hypot(X - sx, Y - sy); mine = soft(Y * half, 0, 1.2) * np.exp(-np.maximum(r - 4, 0) / 5.5) * 1.35
        for at, wide, much, colour in shafts:
            t = ((a - at + 180) % 360 - 180) / wide; k = np.clip(1 - t, 0, 1) ** 1.6 * np.clip(t * wide * np.radians(1) * r / (2 * px), 0, 1); c = add_(k * mine * much, colour)
    for x, y, r, much, colour in ((-9.7, -4.7, 2.3, .95, 0xfff6c4), (-9.9, -.9, 1.3, .45, 0xffc0e8), (9.7, -4.6, 2.0, .85, 0xffeab8), (9.5, -.7, 1.1, .40, 0xffb0f0), (-9.8, 4.2, 2.1, .85, 0xdcfff8), (-7.4, 6.0, 1.6, .45, 0xa8ecff), (12.2, 6.2, 2.4, .85, 0xffdcf6), (9.8, 1.8, 1.3, .45, 0xa8e8ff)):
        c = add_(much * np.exp(-((wx - x) ** 2 + (wy - y) ** 2) / (r * r)), colour)          # where the light itself comes through
    # A synthwave grid that runs to a horizon, in two corners.
    for x0, horizon, way, colour, a, b in ((8.4, -.2, -1, 0xffc8f0, (6.3, -5.4), 2.7), (-8.6, .5, 1, 0xa8f4ff, (-6.6, 5.5), 2.7)):
        d = np.maximum((Y - horizon) * way, .02); u = (X - x0) / d * 4.2; v = 9.5 / (d + .55); g = 0
        for q, wide in ((u, 4.2 / d), (v, 9.5 / (d + .55) ** 2)):
            off = np.abs((q + .5) % 1 - .5) / wide; g = np.maximum(g, np.exp(-(off / .013) ** 2) + .28 * np.exp(-off / .05))
        c = add_(g * .62 * soft(d, .5, 1.6) * (1 - soft(np.hypot(X - a[0] - 1.4 * np.sign(a[0]), Y - a[1] + .9 * way), 1.2, b)), colour)
    grey = c @ np.array((.2126, .7152, .0722), np.float32)[:, None]; c = np.clip(grey + (c - grey) * 1.3, 0, 1)      # the lights above wash it out
    for x, y, r in SPARKLES:                                                                 # the glow around each star
        d = np.hypot(X - x, Y - y) / r; c = add_(.55 * np.exp(-(d * 1.5) ** 2) + .25 * np.exp(-d), WHITE)
    return c

def ground():
    px = .014 if size > .6 else .02
    c = dawn(px); h, w, _ = c.shape; im = bpy.data.images.new('Dawn', w, h, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
    im.pixels.foreach_set(np.concatenate((c, np.ones((h, w, 1), np.float32)), 2).astype(np.float32).ravel()); im.update()
    def morning(tree, b):
        g = Graph(tree); at = g.node('ShaderNodeMapping'); g.put(at.inputs[0], g.place)
        at.inputs['Location'].default_value = (.5, -SOUTH / (NORTH - SOUTH), 0); at.inputs['Scale'].default_value = (1 / W, 1 / (NORTH - SOUTH), 0)
        t = g.node('ShaderNodeTexImage', image=im, extension='EXTEND'); g.put(t.inputs['Vector'], at.outputs[0])
        g.put(b.inputs['Base Color'], t.outputs['Color']); g.put(b.inputs['Emission Color'], t.outputs['Color']); b.inputs['Emission Strength'].default_value = .16
        b.inputs['Coat Weight'].default_value = .5; b.inputs['Coat Roughness'].default_value = .04
    def night(tree, b):
        g = Graph(tree); at = g.node('ShaderNodeSeparateXYZ'); g.put(at.inputs[0], g.place); near = 9.0
        x, y = (g.math('ABSOLUTE', at.outputs[k], 0) for k in (0, 1))
        for q, lines in ((x, [k * COLUMN / 2 for k in range(8)]), (y, (0, .935, 1.805, 2.675, 3.44, 4.2))):   # along the gaps and through the middles of the places
            for v in lines: near = g.math('MINIMUM', near, g.math('ABSOLUTE', g.math('SUBTRACT', q, v), 0))
        c = g.mix(g.ramp(g.noise(.35, 2, .5), .35, .65), rgb(0x46349f), rgb(0x5639a9))
        c = g.mix(g.ramp(near, .10, .0, (0, .16)), c, rgb(0x8a7bff)); c = g.mix(g.ramp(near, .016, .009, (0, .42)), c, rgb(0x9fa4ff))
        c = g.mix(g.ramp(g.corner(.25), .95, .3, (0, .5)), c, rgb(0x2a1a6c))
        g.put(b.inputs['Base Color'], c); b.inputs['Coat Weight'].default_value = .3; b.inputs['Coat Roughness'].default_value = .1
    v, f = prism(box(0, 0, 2 * WALL_IN + .3, 2 * END_IN + .3), -1, FLOOR); pierce(add('Soil', v, f, material('Night', night, rough=.35), both=False))
    light = material('Morning', morning, rough=.2)
    a, b = box(0, 0, 2 * WALL_IN + .28, 2 * END_IN + .28), box(0, 0, 60, 50)                     # a frame: the table has its own floor
    add('Soil', [(*p, FLOOR) for p in a + b], [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)], light, both=False)

    for k in (1, -1):                                                                          # closes the notches between the wall and the deck plinths
        for x, y, w, d in ((5.975, -4.5, .75, .7), (4.25, -4.65, .7, .4)): v, f = prism(box(x * k, y, w, d), FLOOR, LAND - .002); add('Blocks', v, f, light)

def glitter():
    """Four-pointed stars and square confetti, flat on the ground."""
    random.seed(11); star = Heap(); u = random.uniform                                         # the same in a preview, which has more parts
    for x, y, r in SPARKLES:
        ring_ = [(math.cos(k * math.pi / 4) * q, math.sin(k * math.pi / 4) * q * 1.15, .02) for k, q in ((k, 1 if k % 2 == 0 else .17) for k in range(8))]
        star.lay([(0, 0, .05)] + ring_, [(0, i + 1, (i + 1) % 8 + 1) for i in range(8)], x, y, FLOOR, 0, size=r)
    star.done('Bricks', plain('Star', WHITE, .3, glow=1.1))
    bits = {c: Heap() for c in (MAGENTA, YELLOW, MINT, CYAN, WHITE, ORANGE)}; n = 0; v, f = prism(box(0, 0, 1, 1), 0, .22, .06)
    knots = [(u(-12, 12), u(-6.8, 7.8)) for _ in range(90)]                                       # it lies in drifts, not evenly
    while n < 420:
        kx, ky = random.choice(knots); x, y = random.gauss(kx, .5), random.gauss(ky, .5); q = random.choice((.05, .06, .08, .08, .11, .15))
        if not outside(x, y, .12) or abs(y) < .3 or not onscreen(x, y, 200) or any(math.hypot(x - a, y - b) < c for a, b, c in SPARKLES) or any(max(abs(x - a), abs(y - b)) < .45 for a, b, _, _ in STEPS) or any(math.hypot(x - a, y - b) < w * .55 for _, a, b, w, _ in STICKERS): continue
        bits[random.choice(list(bits))].lay(v, f, x, y, FLOOR + .004, u(-.5, .5), (u(-.12, .12), u(-.12, .12)), q); n += 1
    for c, heap in bits.items(): heap.done('Bricks', vinyl(f'Confetti{c:x}', c, glow=.25), .006)

STEPS = [(9.39, -3.05, .34, 6), (9.39, -3.77, .52, 7), (9.39, -4.49, .52, 7), (-8.35, -5.25, .16, 1), (-9.07, -5.25, .34, 2),       # x, y, height, colour of the rainbow
         (8.75, 4.25, .16, 0), (9.47, 4.25, .34, 7), (9.47, 4.97, .52, 7), (8.75, 4.97, .34, 0)]
def steps(mat):
    """Glossy candy steps at the edges; toys may stand on them."""
    for x, y, h, k in STEPS:
        assert outside(x, y, .4), (x, y)
        v, f = prism(box(x, y, .70, .70), FLOOR - .2, FLOOR + h); add('Step', v, f, mat, both=False)
    lift = {(round(x, 2), round(y, 2)): k for x, y, h, k in STEPS}
    blocks('Step', lambda x, y: rgb(CANDY[lift[min(lift, key=lambda p: (p[0] - x) ** 2 + (p[1] - y) ** 2)]]), .07, .045, ((.065, -.04, -.8, .035), (.115, .04, .18, .035), (.20, .02, .75, .03)))

# Table -------------------------------------------------------------------------------------
def table():
    sweet = candy('Candy'); calm = candy('Pastel', sheen=.10, glint=.10, dirt=.35)
    PASTEL = (0xb06cff, 0xff5fae, 0xff8f5a, 0xffdc66, 0x4fe6a4, 0x4cc4ff, 0x9a7cff)                  # from the left field place over five columns to the right one
    DEEP = (0x8a4cff, 0xff2f92, 0xff4030, 0xff7c10, 0x0cc494, 0x1e90ff, 0x7a58ff)                    # the plates under them: a dark lemon would be olive, so it is orange
    hue = lambda row, x: mixed(row, (x / COLUMN + 3) / 6); sunny = lambda x: max(0, 1 - abs(x) / COLUMN)
    tiles(calm, calm, shape=lambda kind, x, y, w, d: box(x, y, w, d)); wall(sweet, wobble=0, step=False); plinths(sweet)
    blocks('Plate', lambda x, y: tint(hue(DEEP, x), .445 + .065 * max(sunny(x), sunny(x - COLUMN))), .13, .022)
    blocks('Slab', lambda x, y: tint(hue(PASTEL, x), .81 + .01 * sunny(x)), .09, .022, ((.080, -.016, -.55, .014), (.106, .016, 0, .014), (.30, 0, .4, 0), (.33, 0, 0, 0)))
    def around(x, y):                                                                           # once through the rainbow on each side of the seam
        return mixed(CANDY, math.atan2(y / END_OUT, x / WALL_OUT) % math.pi / math.pi)
    blocks('Wall', around, .06, .04, ((.05, -.035, -.8, .03), (.09, .035, .18, .03), (.15, .02, .75, .025)))
    blocks('Plinth', lambda x, y: tint(rgb(0x7a4dff if x * y > 0 else 0xff4fb0), .50), .14, .05, ((.10, -.03, -.8, .025), (.14, .03, .15, .025)))
    def light(tree, b):
        g = Graph(tree); at = g.node('ShaderNodeSeparateXYZ'); g.put(at.inputs[0], g.place)
        r = g.node('ShaderNodeValToRGB'); n = len(CANDY); g.put(r.inputs[0], g.math('FRACT', g.plus(g.mul(at.outputs[0], 1 / 12.5), .5), 0))
        for k in range(n + 1):
            e = r.color_ramp.elements[k] if k < 2 else r.color_ramp.elements.new(1); e.position = k / n; e.color = rgb(CANDY[k % n])
        c = g.mix(g.ramp(g.math('ABSOLUTE', at.outputs[1], 0), .035, .0, (0, .6)), r.outputs[0], (1, 1, 1, 1))
        g.put(b.inputs['Base Color'], c); g.put(b.inputs['Emission Color'], c); b.inputs['Emission Strength'].default_value = .9
    seam(material('Light bar', light, rough=.2), .12)
    if final: return
    pits(sweet, sweet, plain('Dark', 0x0a0420, 1)); old = set(bpy.data.objects)    # previews only: rings and stands are pictures of their own
    import memestand; memestand.keycap()
    for o in set(bpy.data.objects) - old: o['part'] = 'stand'
    for kind, colour in (('Yoke', 0x8a5cff), ('Pit', 0x8a5cff), ('Pit band', 0x4fe0ff), ('Pit lip', 0xffffff)):
        for o in bpy.data.objects:
            if o.name.split('.')[0] == kind: o.color = rgb(colour)

# Toys and stickers --------------------------------------------------------------------------
# what, x, y, size, turn in degrees, how much of the way it turns towards the camera
TOYS = [
    # far left: the desktop that broke
    ('cascade', -8.38, 1.12, .78, 0, .5), ('pointer', -6.88, .73, .74, 0, .5), ('shiba', -7.0, 3.02, 1.02, 4, .3), ('laugh', -8.78, 3.05, .84, 0, 1),
    # near right: the party
    ('frog', 7.42, -1.75, 1.08, -4, .3), ('air_horn', 8.0, -3.38, .82, 0, .4),
    # near left: snacks
    ('chips', -7.40, -3.53, 1.2, 0, .3), ('soda', -8.36, -1.62, .64, 0, .4),
    # far right: the market
    ('money', 7.48, 3.32, .70, -4, .2), ('hearts', 8.65, 1.45, .75, 0, 1),
    # above and below the table, beside both hands
    ('shades', -3.3, 5.08, .62, 0, .2), ('marker', 3.62, -5.22, .42, 0, .2),
    # beyond 16:9
    ('synth_sun', -11.05, 3.7, 1.4, 0, .5), ('scream', -10.6, 1.35, 1.25, 0, 1), ('duck', -7.4, 5.4, 1.0, 0, .3), ('banana', -4.9, 6.15, 1.1, 0, .2), ('boom', -9.3, 5.35, 1.0, 0, 1),
    ('clown', -10.2, -2.2, 1.2, 0, 1), ('hourglass', -10.0, -4.6, 1.15, 0, .4), ('moai', -6.9, -6.4, .88, 0, .3), ('cool', -9.0, -6.4, .95, 0, 1),
    ('sob', 10.3, -1.5, 1.2, 0, 0), ('trophy', 10.2, -3.8, 1.1, 0, .4), ('think', 9.75, -5.5, 1.1, 0, 1), ('bat', 7.4, -6.05, 1.0, 0, .3),
    ('skull', 10.6, 1.5, 1.3, 0, 1), ('loading', 10.75, 3.7, 1.2, 0, .5), ('flushed', 7.2, 5.4, 1.0, 0, 1), ('stonks', 11.0, 5.75, 1.05, 0, .5), ('suspect', -1.9, 6.45, 1.1, 0, 1), ('melt', 4.9, 6.72, .9, 0, 0),
    ('cloud', -4.9, -6.4, .62, 0, .2), ('cloud', 1.3, 6.4, .8, 0, .2),
]
STICKERS = [('st_dots', -6.70, 1.86, .70, 0), ('st_fire', 6.72, -.62, .50, 8), ('st_bolt', -8.42, -.66, .45, 10), ('st_plus1', 8.65, .60, .75, 10), ('st_omg', 7.06, -3.98, 1.46, 4), ('st_burst', 8.94, 3.0, 1.25, 0),
            ('st_100', -3.95, -5.24, .72, 0), ('st_404', .3, -6.3, 1.7, 5), ('st_lol', 3.4, 5.2, .95, 3), ('st_gg', -2.4, -6.5, 1.4, 8), ('st_burst2', -12.3, 6.3, 2.2, 0)]

def clear(o):
    """What a toy hides or crosses that it must not, seen from the camera: rings, stands and the other half are separate pictures."""
    p = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', p); m = np.array(o.matrix_world); p = p.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3]; p[:, 2] += LAND - FLOOR
    e = np.array(EYE); wrong = []
    def over(top):                                                                              # where a point lies, or what it covers at that height
        k = np.where(p[:, 2] > top, (e[2] - top) / (e[2] - p[:, 2]), 1)[:, None]; return (e + (p - e) * k)[:, :2]
    q = np.abs(over(WALL_TOP))
    if ((q[:, 0] < WALL_OUT + .02) & (q[:, 1] < END_OUT + .02)).any(): wrong.append('wall')
    for k in (1, -1):
        q = np.abs(over(MATE_RISE) - np.array(MATE) * k)
        if (q.max(1) < 1.03).any(): wrong.append('stand')
        for at, turn in ((MAIN, -1), (EXTRA, 1)):
            c, s_ = math.cos(LEAN * turn), math.sin(LEAN * turn); q = over(PLINTH) - np.array(at) * k; q = np.abs(np.stack((q[:, 0] * c - q[:, 1] * s_, q[:, 0] * s_ + q[:, 1] * c), 1))
            if ((q[:, 0] < .68) & (q[:, 1] < 1.0)).any(): wrong.append('plinth')
    y = over(LAND)[:, 1]
    if y.min() < .09 and y.max() > -.13: wrong.append(f'seam {y.min():.2f} {y.max():.2f}')
    return wrong

def lowest(me, turn=Matrix()):
    p = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', p); return (p.reshape(-1, 3) @ np.array(turn.to_3x3())[2]).min()

def surroundings(made):
    """A collage: a few heroes on each half, smaller things in front of and behind them, stickers flat on the ground."""
    laid = []
    for kind, x, y, size_, turn, look in TOYS:
        me = made[kind]; tilt = -math.atan(x / FAR) * look
        up = lowest(me) - lowest(me, Matrix.Rotation(math.radians(turn), 3, 'Z') @ Matrix.Rotation(tilt, 3, 'Y'))      # leaning to the camera lifts one side: down again
        put(me, x, y, FLOOR + up * size_, math.radians(turn), size_, (0, tilt)); laid.append((kind, bpy.context.collection.objects[-1]))
    for i, (kind, x, y, wide, turn) in enumerate(STICKERS):                                       # each at its own height: two at the same one turn black
        put(emoji.label(kind, wide), x, y, FLOOR + .006 + .003 * i, math.radians(turn)); laid.append((kind, bpy.context.collection.objects[-1]))
    bpy.context.view_layer.update(); wrong = [f'{kind} at {o.location.x:.2f} {o.location.y:.2f}: {w}' for kind, o in laid for w in [clear(o)] if w]
    eye = Vector(EYE) - Vector((0, 0, LAND - FLOOR)); dg = bpy.context.evaluated_depsgraph_get()
    for x, y, r in SPARKLES:                                                                      # half a star under a toy looks like a splinter
        for k in range(8):
            p = Vector((x + math.cos(k * math.pi / 4) * r * .7, y + math.sin(k * math.pi / 4) * r * .7, FLOOR + .02)); hit, at, *_ = s.ray_cast(dg, eye, (p - eye).normalized())
            if hit and (at - p).length > .2: wrong.append(f'star at {x} {y} is covered'); break
    for w in wrong: print('STEP error', w, flush=True)
    assert not (wrong and final), wrong

import toys, emoji
made = {kind: getattr(toys if hasattr(toys, kind) else emoji, kind)() for kind in dict.fromkeys(t[0] for t in TOYS)}; say('toys')      # first: every shape waits for the whole scene to be evaluated
ground(); say('ground')
table(); say('table')
glitter(); steps(candy('Step')); say('glitter')
surroundings(made); say('surroundings')
vivid(s)
shoot(s, out, samples, size)
