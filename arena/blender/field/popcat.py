"""The meme ring: the graveyard is the head of a cat that pops its mouth open for every card, the banished pit is a toilet.
Both look at the player of this screen on either half, so the far ones are models of their own and not twins."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from rings import MIDDLE, REACH, feather, bed

OPEN = (0, .34, .72, 1)                       # the mouth in the four pictures the game flips through
HEAD, TILT_HEAD = 1.72, math.radians(17)      # width of the drawing area, and how far the face turns to the camera
MOUTH = (0, -.225)                            # middle of the mouth on the face

def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def hump(x, y, cx, cy, rx, ry, p=2.0): return np.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2) ** (p / 2))
def meet(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)      # smooth union of two distances
def corner3(x, y, pts, r):
    """Distance to a triangle with round corners, negative inside."""
    d, inside = np.full_like(x, 9), np.ones_like(x, bool)
    for (ax, ay), (bx, by) in zip(pts, pts[1:] + pts[:1]):
        ex, ey = bx - ax, by - ay; t = np.clip(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey), 0, 1)
        d = np.minimum(d, np.hypot(x - ax - ex * t, y - ay - ey * t)); inside &= ex * (y - ay) - ey * (x - ax) > 0
    return np.where(inside, -d, d) - r
def mix(c, a, colour): a = np.clip(a, 0, 1)[..., None]; return c * (1 - a) + np.array(rgb(colour)[:3]) * a
def line(x, y, pts):
    d = np.full_like(x, 9)
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        ex, ey = bx - ax, by - ay; t = np.clip(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey), 0, 1)
        d = np.minimum(d, np.hypot(x - ax - ex * t, y - ay - ey * t))
    return d

def face(open_, n=460):
    """Height, colour and wetness of the face over a square, with the mouth open that far. The jaw drops and the cheeks stretch."""
    a = np.linspace(-HEAD / 2, HEAD / 2, n); x, y = np.meshgrid(a, a); m = np.abs(x); o = open_
    # Outline: a wide round head, a jaw that drops, two ears.
    jaw = .085 * o
    d = np.hypot(x / 1.12, (y - .0) / np.where(y < 0, 1.03 + jaw * 1.6, .90)) - .60
    d = meet(d, np.hypot((m - .33) / 1.05, (y + .14 + jaw * .6) / 1.0) - .34, .12)      # cheeks
    for s in (1, -1): d = meet(d, corner3(x * s, y, [(.17, .44), (.62, .14), (.60, .69)], .045), .08)
    inside = d < 0; e = np.clip(-d, 0, None)
    z = .42 * np.sqrt(1 - (1 - np.clip(e / .52, 0, 1)) ** 2)                               # blown up like a cushion
    ear = step(.52, .66, y + (m - .45) * .3) * (m > .12); z *= 1 - .45 * ear
    cx, cy = MOUTH; cy -= .055 * o
    # Muzzle: two cushions, the chin below, the bridge of the nose, brows and eye sockets.
    puff = hump(m, y, .125 + .06 * o, -.135 + .05 * o, .15, .125); z += .125 * puff
    z += .06 * hump(x, y, 0, -.36 - .13 * o, .17, .10) + .055 * hump(x, y, 0, .10, .10, .22)
    z += .04 * hump(m, y, .27, .335, .16, .06) - .05 * hump(m, y, .265, .175, .125, .09)
    # Colours: silver tabby above, white below.
    fur = np.zeros((n, n, 3)) + np.array(rgb(0x8d8a92)[:3])
    grain = np.sin(x * 61 + 3 * np.sin(y * 23)) * np.sin(y * 47 + 2 * np.sin(x * 31)); wob = .012 * np.sin(y * 19) + .008 * np.sin(x * 41 + y * 13)
    fur = mix(fur, .30 * step(-.2, 1, grain), 0xb5b2b8)
    back = step(.05, .62, np.hypot(x, y)); fur = mix(fur, .35 * back, 0x6d6a74)
    bars = 0
    for q, w, y0, y1 in ((0, .020, .31, .60), (.085, .022, .30, .585), (.175, .024, .325, .545)):          # the M on the forehead
        bars = np.maximum(bars, step(w * 1.25, w * .7, np.abs(m - q - (y - y0) * .16 * (q > 0) + wob)) * step(y0 - .04, y0 + .02, y) * step(y1 + .03, y1 - .05, y))
    for k, (px, py) in enumerate(((.40, .10), (.45, .0), (.46, -.11))):                                    # stripes on the cheeks
        bars = np.maximum(bars, step(.024, .012, line(m + wob, y, [(px, py), (px + .10, py + .012), (px + .24, py + .05 + .02 * k)])) * step(px - .02, px + .06, m))
    fur = mix(fur, .85 * bars, 0x3f3c47)
    white = step(.03, -.05, np.minimum(np.hypot((m - .13 - .04 * o) / 1.25, (y + .16) / 1.02) - .245, np.hypot(x / .9, (y + .40 + jaw) / 1) - .30) + .012 * grain)
    white = np.maximum(white, step(.075, .02, np.abs(x) + np.clip(y - .10, 0, 1) * .33 + wob) * step(-.1, 0, y) * step(.36, .22, y))
    fur = mix(fur, white, 0xfaf6f4); fur = mix(fur, .30 * hump(m, y, .37, -.10, .10, .075), 0xff8fa8)       # a blush
    pink = step(.0, -.05, corner3(m, y, [(.275, .45), (.545, .25), (.545, .61)], .02)); fur = mix(fur, pink, 0xf2a0ae); z -= .055 * pink
    wet = np.zeros_like(x)
    # Eyes: almonds that squint a little when the mouth is wide.
    ex, ey = m - .255, y - .19; lid = 1 - .16 * o; tilt = ey - ex * .06 + .9 * ex * ex
    eye = np.hypot(ex / .112, tilt / (.092 * lid)); rim = step(1.26, 1.10, eye); ball = step(1.03, .97, eye)
    fur = mix(fur, rim, 0x1d1a24); iris = mix(mix(np.zeros_like(fur) + np.array(rgb(0xb9d44a)[:3]), step(.05, -.09, tilt), 0xf0d95a), step(.62, 1.02, eye), 0x4f7a28)
    look = x - np.sign(x) * .255 + .028
    pupil = np.hypot(look / .056, tilt / .076); iris = mix(iris, step(1.05, .93, pupil), 0x0c0a12)
    for hx, hy, r in ((-.030, .040, .024), (.034, -.030, .011)): iris = mix(iris, step(r, r * .7, np.hypot(look - hx, tilt - hy)), 0xffffff)
    fur = fur * (1 - ball[..., None]) + iris * ball[..., None]; z += .035 * np.sqrt(np.clip(1 - np.clip(eye, 0, 1) ** 2, 0, 1)); wet = np.maximum(wet, ball)
    # Nose.
    ny = .015 + .05 * o; nose = corner3(m, y - ny, [(-.10, .028), (0, -.036), (.058, .028)], .016); q = step(.006, -.006, nose)
    fur = mix(fur, q, 0xef7f92); z += .035 * step(.02, -.03, nose); wet = np.maximum(wet, .7 * q)
    fur = mix(fur, step(.013, .008, np.hypot(m - .030, y - ny + .004)) , 0x7a2c3c)
    # Mouth: closed it is a line under the nose, open a cat's own mouth: a dark throat, a tongue on the jaw and two fangs.
    if o < .02:
        w = [(0, -.02), (0, -.12)] + [(.09 - .09 * math.cos(q), -.12 - .062 * math.sin(q)) for q in [i * 2.75 / 14 for i in range(1, 15)]]
        g = line(m, y, w); fur = mix(fur, step(.0125, .0070, g), 0x3a1a22); z -= .045 * step(.03, .0, g)
    else:
        rx, ry = .115 + .145 * o, .045 + .255 * o
        u, v = (x - cx) / (rx * (1 + .14 * np.clip((cy - y) / ry, -1, 1))), (y - cy) / ry      # wider at the jaw
        v = v + .18 * np.exp(-((np.abs(u) - .50) / .26) ** 2) * step(0, .5, v)                  # both halves of the upper lip hang down
        r = np.hypot(u, v); out = (r - 1) * min(rx, ry)
        z += .035 * np.exp(-((out - .030) / .030) ** 2) * (r > 1) + .03 * np.exp(-(out / .030) ** 2) * (r <= 1)
        fur = mix(fur, step(.015, .006, out) * (out > -.02), 0x4a2029); wet = np.maximum(wet, step(.012, .0, out))
        inner = r < 1; k = np.clip(1 - r, 0, 1)
        deep = -.56 * step(0, .45, k) * (.35 + .65 * o)
        tongue = step(1.0, .82, np.hypot(x / (rx * .70), (y - cy + ry * .66) / (ry * .62))) * step(.05, .14, k); deep += .40 * o * tongue
        c = mix(np.zeros_like(fur) + np.array(rgb(0x9c3347)[:3]), step(.03, .24, k), 0x34091a); c = mix(c, step(.22, .50, k), 0x100308)
        c = mix(c, tongue, 0xf08498); c = mix(c, tongue * step(-.10, .22, (y - cy) / ry + .25), 0xb04a62)      # darker towards the throat
        c = mix(c, .5 * tongue * step(.014, .004, np.abs(x)) * step(cy + .02, cy - ry * .25, y), 0xb84a62)
        for top, side, wide, long in ((1, .47, .058, .46), (-1, .40, .036, .20)):               # upper fangs, and two small ones below
            root = cy + top * ry * (.80 if top > 0 else .90); t = np.clip((root - y) * top / (ry * long), -1, 1)
            fang = step(.006, -.004, np.abs(m - rx * side) - wide * (.35 + .65 * o) * np.sqrt(np.clip(1 - t, 0, 1))) * (t > -.6) * (t < 1) * inner
            c = mix(c, fang, 0xfffaf0); deep = deep * (1 - fang) - .03 * fang
        z = np.where(inner, z + deep, z)
        fur = np.where(inner[..., None], c, fur); wet = np.where(inner, 1 + step(0, .12, k), wet)          # over 1: inside
    # Points next to the outline are pulled onto it, and the next ones tuck in under it, down to the bed.
    rims = [inside]
    for k in range(2):
        q = rims[-1].copy()
        for ax in (0, 1):
            for s in (1, -1): q |= np.roll(rims[-1], s, ax)
        rims.append(q)
    gy, gx = np.gradient(d, a[1] - a[0]); s = np.where(inside, 0, np.where(rims[1], d, d + .07)) / np.maximum(gx * gx + gy * gy, .2)
    return x - gx * s, y - gy * s, np.where(inside, z, 0), fur, wet, inside, rims[1], rims[2]

def coat(tree, b):
    g = Graph(tree); a = lambda n, s: g.node('ShaderNodeAttribute', attribute_name=n).outputs[s]
    hair = g.noise(70, 5, .7); wet = a('wet', 'Fac')
    c = g.mix(g.mul(g.ramp(hair, .35, .7, (.0, .28)), g.math('SUBTRACT', 1, wet)), a('paint', 'Color'), (.02, .015, .03, 1))
    c = g.mix(g.ramp(g.corner(.10), .95, .35, (0, .45)), c, (.05, .02, .06, 1)); g.put(b.inputs['Base Color'], c)
    g.put(b.inputs['Roughness'], g.math('SUBTRACT', .62, g.mul(wet, .52))); g.put(b.inputs['Coat Weight'], g.mul(wet, .9)); b.inputs['Coat Roughness'].default_value = .05
    g.put(b.inputs['Emission Color'], a('paint', 'Color')); g.put(b.inputs['Emission Strength'], g.mul(a('inner', 'Fac'), .55))
    b.inputs['Sheen Weight'].default_value = .25; b.inputs['Sheen Roughness'].default_value = .4
    g.bump(b, hair, .18, .006)

def cat(at, open_, mats):
    """One head with its foot on the bed."""
    x, y, z, paint, wet, inside, rim, keep = face(open_); n = len(x)
    index = -np.ones((n, n), int); index[keep] = np.arange(keep.sum()); v = np.stack([x[keep], y[keep], z[keep] + .22], 1)
    q = np.stack([index[:-1, :-1], index[:-1, 1:], index[1:, 1:], index[1:, :-1]], -1).reshape(-1, 4); q = q[(q >= 0).all(1)]
    c, s = math.cos(TILT_HEAD), math.sin(TILT_HEAD); v = np.stack([v[:, 0], v[:, 1] * c - v[:, 2] * s, v[:, 1] * s + v[:, 2] * c], 1)
    v[(~rim)[keep], 2] = -.12
    v += (at[0], at[1] + .085, 0)
    me = bpy.data.meshes.new('Cat'); me.from_pydata(v.tolist(), [], q.tolist()); me.materials.append(mats['coat']); me.shade_smooth()
    p = me.color_attributes.new('paint', 'FLOAT_COLOR', 'POINT'); p.data.foreach_set('color', np.concatenate([paint[keep], np.ones((keep.sum(), 1))], 1).astype(np.float32).ravel())
    for name, value in (('wet', np.where(wet > 1, .45, wet)), ('inner', np.clip(wet - 1, 0, 1))):
        w = me.attributes.new(name, 'FLOAT', 'POINT'); w.data.foreach_set('value', value[keep].astype(np.float32))
    o = bpy.data.objects.new('Cat', me); o['solid'] = 1; bpy.context.collection.objects.link(o)
    hairs = Heap(); rnd = random.Random(4)
    for s in (1, -1):
        for k in range(4):
            a0 = math.radians(14 - 13 * k); p0 = Vector((s * (.20 + .05 * open_), -.10 - .035 * k + .03 * open_, .66)); far = rnd.uniform(.44, .56)
            pts = [p0 + Vector((s * math.cos(a0) * far * t, math.sin(a0) * far * t, .10 * t - .30 * t * t)) for t in (0, .25, .5, .75, 1)]
            vv, ff = [], []
            for i, p1 in enumerate(pts):
                p1 = Vector((p1.x, p1.y * math.cos(TILT_HEAD) - p1.z * math.sin(TILT_HEAD), p1.y * math.sin(TILT_HEAD) + p1.z * math.cos(TILT_HEAD))); r = .0065 * (1 - .75 * i / 4)
                vv += [(p1.x, p1.y + r * math.cos(b), p1.z + r * math.sin(b)) for b in (0, 2.1, 4.2)]
                if i: j = 3 * i; ff += [(j - 3 + q0, j - 3 + (q0 + 1) % 3, j + (q0 + 1) % 3, j + q0) for q0 in range(3)]
            hairs.lay(vv, ff, at[0], at[1] + .085)
    return [o] + hairs.done('Whiskers', mats['hair'], smooth=True)

def oval(rx, ry, y0, z, n=64, square=2.0):
    return [(rx * math.copysign(abs(math.cos(a)) ** (2 / square), math.cos(a)), y0 + ry * math.copysign(abs(math.sin(a)) ** (2 / square), math.sin(a)), z) for a in [i * math.tau / n for i in range(n)]]
def skin(rings_, cap=True):
    n = len(rings_[0]); v = [p for r in rings_ for p in r]; f = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(rings_) - 1) for i in range(n)]
    return v, f + ([tuple(range(len(v) - n, len(v)))] if cap else [])

def toilet(at, mats):
    """What goes down here never comes back. Seat, bowl with a whirl, cistern with a button."""
    made = []
    def lay(name, shape, mat, bevel=0.0): h = Heap(); h.lay(*shape, at[0], at[1]); made.extend(h.done(name, mat, bevel=bevel, smooth=True))
    m = -.075
    lay('Bowl', skin([oval(.37, .385, m, -.12), oval(.40, .415, m, .10), oval(.405, .42, m, .17), oval(.385, .40, m, .19), oval(.27, .285, m, .19), oval(.262, .277, m, .14), oval(.22, .235, m, -.02), oval(.12, .13, m, -.16), oval(.001, .001, m, -.17)], False), mats['china'])
    lay('Seat', skin([oval(.392, .407, m, .192), oval(.398, .413, m, .215), oval(.385, .40, m, .240), oval(.340, .355, m, .250), oval(.285, .30, m, .240), oval(.268, .283, m, .222), oval(.272, .287, m, .192)], False), mats['seat'])
    lay('Water', skin([oval(.235, .25, m, .035), oval(.001, .001, m, .033)], False), mats['water'])
    lay('Cistern', skin([oval(.325, .105, .385, -.12, square=5), oval(.335, .112, .385, .30, square=5), oval(.355, .128, .385, .305, square=5), oval(.355, .128, .385, .345, square=5), oval(.335, .108, .385, .362, square=5)]), mats['china'])
    lay('Button', skin([oval(.062, .046, .385, .36), oval(.062, .046, .385, .382), oval(.050, .035, .385, .388)]), mats['button'])
    for s in (1, -1): lay('Hinge', skin([oval(.045, .03, .27, .20, square=4), oval(.045, .03, .27, .262, square=4), oval(.036, .022, .27, .268, square=4)]), mats['china'])
    return [q for q in made]

def materials():
    def whirl(tree, b):
        """Rings of cyan and violet that turn into a black hole."""
        g = Graph(tree); p = g.node('ShaderNodeSeparateXYZ'); u = g.node('ShaderNodeTexCoord'); g.put(p.inputs[0], u.outputs['Object']); parts = []
        for k in (1, -1):
            x, y = g.plus(p.outputs[0], -EXILE.x * k), g.plus(p.outputs[1], -(EXILE.y * k) + .075); parts.append((x, y, g.math('SQRT', g.plus(g.mul(x, x), g.mul(y, y)), 0)))
        near = g.math('LESS_THAN', parts[0][2], 1); far = g.math('SUBTRACT', 1, near)
        x, y, r = [g.plus(g.mul(a, near), g.mul(c, far)) for a, c in zip(*parts)]
        turn = g.plus(g.mul(g.math('ARCTAN2', y, x), 3), g.mul(g.math('LOGARITHM', g.plus(r, .02), math.e), 6.5)); arm = g.math('SINE', turn, 0)
        c = g.mix(g.ramp(arm, -.7, .8), rgb(0x1597e8), rgb(0x8ff0ff)); c = g.mix(g.ramp(r, .15, .05), c, rgb(0x5a24c8)); c = g.mix(g.ramp(r, .085, .035), c, rgb(0x08020f))
        g.put(b.inputs['Base Color'], c); b.inputs['Roughness'].default_value = .08; b.inputs['Coat Weight'].default_value = 1; g.put(b.inputs['Emission Color'], c); b.inputs['Emission Strength'].default_value = .25
        g.bump(b, arm, .25, .02)
    return dict(coat=material('Coat', coat), hair=plain('Whisker', 0xffffff, .4), china=vinyl('China', 0xf6f4fb, .12, .9), seat=vinyl('Seat', 0xff5fae, .18, .9), water=material('Whirl', whirl), button=vinyl('Button', 0xffd23a, .2, .8))

def build(k):
    mats = materials(); parts = []; bed(vinyl('Bed', 0x6a35d6, .25, .8))
    for t in (1, -1): parts += cat(GRAVE * t, OPEN[k], mats) + toilet(EXILE * t, mats)
    return parts

def light(s): s.view_settings.view_transform = 'Standard'; sun(s, 2.35, (1, 1, 1), (.5, .5, .5), .62)

def preview(folder, size, samples):
    """All four mouths beside each other: the near place of the table, closer than in a match."""
    s = reset(5); mats = materials(); device(s); cam = camera(s)
    for i, o in enumerate(OPEN): cat(Vector((i * 1.75, 0)), o, mats)
    toilet(Vector((7.0, .1)), mats)
    v, f = prism(box(3.5, 0, 40, 40), -1, FLOOR); add('Soil', v, f, vinyl('Bed', 0x5b2fc9, .3), both=False); light(s)
    r = s.render; r.resolution_x, r.resolution_y, r.resolution_percentage = 1800, 440, int(100 * size); wide = 8.9
    cam.location = (3.5, .12 - FAR * math.cos(TILT), FAR * math.sin(TILT)); cam.data.sensor_fit = 'HORIZONTAL'; cam.data.angle = 2 * math.atan(wide / 2 / FAR)
    c = s.cycles; c.samples = samples; c.use_denoising = True; r.image_settings.media_type = 'IMAGE'; r.image_settings.file_format = 'PNG'
    r.filepath = folder + '/mouths.png'; bpy.ops.render.render(write_still=True); say('mouths')

if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]
    if a[-1] == 'preview': preview(os.path.abspath(a[0]), float(a[1]), int(a[2])); sys.exit()
    out, size, samples, final = options('ring0')
    if final:                                  # the whole ring with the mouth shut, then only the cat in every state
        s = reset(40); build(0); light(s); cutout(s, out, MIDDLE, REACH, samples, size); feather(out, size)
        for k in range(len(OPEN)):
            s = reset(40); build(k); light(s); cutout(s, f'{out}-pop{k}', (GRAVE.x, GRAVE.y + .10), .93, samples, size, fine=5)
            for name in ('near', 'far'): os.replace(f'{out}-pop{k}-{name}.piece', f'{out}-{name}-{k}.piece')
        sys.exit()
    s = reset(40); build(int(os.environ.get('MOUTH', 0))); light(s)
    tiles(vinyl('Plate', 0xcfc4f2), vinyl('Slab', 0xf0eaff)); wall(vinyl('Wall', 0xff5fae)); plinths(vinyl('Plinth', 0xe8defc)); seam(vinyl('Seam', 0x38d5ff))
    v, f = prism(box(0, 0, 40, 30), -1, FLOOR); pierce(add('Soil', v, f, vinyl('Ground', 0x241552), both=False))
    shoot(s, out, samples, size)
