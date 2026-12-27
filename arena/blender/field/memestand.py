"""The stand of the meme field: a giant key to pay respects on, at MATE, for both seats.

All shapes are given around the middle of the stand. Heights are those of the table: the mascot's feet
are at .12, the ground at FLOOR. The two rows in front of and behind the mascot stay below .15.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from math import sin, cos, pi, tau, hypot
import rig

rig.pool = lambda w, h, *_: np.ones((h, w), np.float32)      # no dark edges in this set: its light comes from outside. Field, stand and pits must agree

DRAWN, WIDE, TOP = 2.14, 2.0, .12       # shapes are drawn 2.14 wide and fitted to 2.0; settle() lifts them to their height
FIT = WIDE / DRAWN

def part(name, verts, faces, mat, **how):
    return add(name, [(x * FIT + MATE.x, y * FIT + MATE.y, z) for x, y, z in verts], faces, mat, **how)
def heap(name, h, mat, **how): return part(name, np.concatenate(h.v).tolist(), h.f, mat, **how)

def loft(rings, cap=True):
    """Skin over outlines with the same number of points."""
    n = len(rings[0]); v = [p for r in rings for p in r]
    f = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(rings) - 1) for i in range(n)]
    return v, f + ([tuple(range(len(v) - n, len(v)))] if cap else [])

def rounded(half, r, z, n=8):
    return [(sx * (half - r) + r * cos(a), sy * (half - r) + r * sin(a), z)
            for q, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))) for a in [(q + i / n) * pi / 2 for i in range(n + 1)]]

HOLE, ROUND, CAP, CORNER, FACE_WIDE = .95, .30, .90, .26, 1.6       # the opening in the plate, the key's foot, the printed top
DAWN = (0xff3fa4, 0xff8a2a, 0xffd83a, 0x3df0b0, 0x38d5ff, 0x5b2fc9)

def gap(x, y, half=HOLE, r=ROUND): return hypot(max(abs(x) - half + r, 0), max(abs(y) - half + r, 0)) - r
class Pen(Graph):
    """Reads the place from the middle of the stand, so painted patterns go with the far one."""
    def __init__(self, tree):
        self.t = tree; m = self.node('ShaderNodeMapping'); self.t.links.new(self.node('ShaderNodeTexCoord').outputs['Object'], m.inputs[0])
        m.inputs['Scale'].default_value = (1 / FIT, 1 / FIT, 1); m.inputs['Location'].default_value = (-MATE.x / FIT, -MATE.y / FIT, 0); self.place = m.outputs[0]
        s = self.node('ShaderNodeSeparateXYZ'); self.put(s.inputs[0], self.place); self.x, self.y = s.outputs[0], s.outputs[1]
    def gap(self, half=HOLE, r=ROUND):
        """How far a point lies outside a rounded square, as gap() tells it."""
        a, b = (self.math('POWER', self.math('MAXIMUM', self.plus(self.math('ABSOLUTE', v, 0), r - half), 0), 2) for v in (self.x, self.y))
        return self.plus(self.math('SQRT', self.plus(a, b), 0), -r)
    def dawn(self, at, step=False):
        n = self.node('ShaderNodeValToRGB'); e = n.color_ramp.elements; n.color_ramp.interpolation = 'CONSTANT' if step else 'LINEAR'
        tints = DAWN if step else DAWN + DAWN[:1]; k = len(tints) if step else len(tints) - 1
        for i, tint in enumerate(tints): q = e[i] if i < 2 else e.new(1); q.position = i / k; q.color = rgb(tint)
        self.put(n.inputs[0], at); return n.outputs[0]
    def around(self): return self.dawn(self.math('FRACT', self.plus(self.math('DIVIDE', self.math('ARCTAN2', self.y, self.x), tau), .62), 0))

def candy(name, paint, rough=.25, coat=.8, dirt=.5):
    """Glossy plastic. paint(g) gives its colour, the colour of its own light and how strong that is."""
    def build(tree, b):
        g = Pen(tree); c, light, glow = paint(g)
        g.put(b.inputs['Base Color'], g.mix(g.ramp(g.corner(.10), .95, .35, (0, dirt)), c, rgb(0x1a0d3c)))
        g.put(b.inputs['Emission Color'], light); g.put(b.inputs['Emission Strength'], glow)
        b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .08
    return material(name, build, rough=rough)

def upright(made):
    """The far twin is moved, not turned: its letter faces the same player."""
    far = made[1]; far.data = far.data.copy(); far.rotation_euler.z = 0; far.location = (-2 * MATE.x, -2 * MATE.y, 0)

PIXELS = [(x / 7 - .5, y / 7 - 3 / 7) for x, y in ((3, 0), (4, 0), (4, 1), (5, 1), (5, 2), (6, 2), (6, 3), (7, 3), (7, 5), (6, 5), (6, 6), (4, 6), (4, 5), (3, 5), (3, 6), (1, 6), (1, 5), (0, 5), (0, 3), (1, 3), (1, 2), (2, 2), (2, 1), (3, 1))]

def keycap():
    """Press F: one giant key in its switch plate, with the light of the board leaking out around it."""
    def white(g):
        d = g.gap(.80, .216); rim, far = g.ramp(d, -.42, -.03), g.ramp(g.plus(g.x, g.y), -1.1, 1.1)          # the dish is shallow, so its shade is helped along:
        c = g.mix(g.mul(rim, g.ramp(far, .75, .1, (0, .75))), rgb(0xf4e9fa), rgb(0xb7a6ea))         # its near left side turns from the sun,
        c = g.mix(g.mul(g.mul(g.ramp(d, -.150, -.138), g.ramp(d, -.058, -.070)), g.ramp(far, .80, .90)), c, rgb(0xffffff))   # and a lamp is mirrored in the far right one
        c = g.mix(g.ramp(g.gap(CAP, CORNER), -.075, -.005, (0, .8)), c, g.around())
        t = g.node('ShaderNodeTexImage'); t.image = art('keycap'); t.extension = 'CLIP'
        at = g.node('ShaderNodeCombineXYZ'); g.put(at.inputs[0], g.plus(g.mul(g.x, 1 / FACE_WIDE), .5)); g.put(at.inputs[1], g.plus(g.mul(g.y, 1 / FACE_WIDE), .5)); g.put(t.inputs['Vector'], at.outputs[0])
        return g.mix(t.outputs['Alpha'], c, t.outputs['Color']), g.around(), g.ramp(g.gap(CAP, CORNER), -.075, .0, (0, .30))
    def indigo(g):
        d = g.gap(); c = g.mix(g.ramp(g.gap(1.07, .17), -.030, -.012), rgb(0x2a1663), rgb(0x6a3ae0))
        return c, g.around(), g.math('POWER', g.ramp(d, .115, -.01), 1.6)
    def lamp(g):
        seen_by_eye = g.node('ShaderNodeLightPath').outputs['Is Camera Ray']
        return rgb(0), g.around(), g.ramp(seen_by_eye, 0, 1, (3.5, 1.1))                            # it lights more than it shows, or its colours burn out
    cap, plate, strip = candy('Cap', white, .22, 1), candy('Switch plate', indigo, .3), candy('Lamp', lamp, 1, 0, 0)
    pink, glint = vinyl('Pixel heart', 0xff3fa4, .4, 0), vinyl('Glint', 0xfff6ff)
    paper = candy('Confetti', lambda g: (g.dawn(g.each(), True), rgb(0), 0), .35, .5)

    n = 14; dish = lambda x, y, drop: TOP + .026 * (x * x + y * y) - drop
    v, f = loft([[(x, y, dish(x, y, drop)) for x, y, _ in rounded(half, r, 0, n)] for half, r, drop in
                 [(CAP, CORNER, .26), (.893, .255, .20), (.880, .25, .13), (.866, .245, .075), (.857, .24, .045), (.850, .236, .029), (.841, .232, .016), (.830, .228, .007), (.817, .223, .0015), (.80, .216, 0)]
                 + [(.80 * k, .216 * k, 0) for k in (.97, .92, .85, .75, .6, .45, .3, .15, .01)]])
    upright(part('Cap', v, f, cap, smooth=True))
    v, f = loft([rounded(half, r, z, n) for half, r, z in ((1.07, .17, FLOOR - .2), (1.07, .17, -.053), (1.067, .17, -.037), (1.058, .17, -.025), (1.045, .17, -.020), (HOLE + .015, ROUND, -.020), (HOLE + .006, ROUND, -.023), (HOLE, ROUND, -.031), (HOLE, ROUND, -.12))], cap=False)
    upright(part('Switch plate', v, f, plate, smooth=True))
    v, f = loft([rounded(HOLE + .01, ROUND, -.030, n), rounded(CAP - .03, CORNER, -.030, n)], cap=False); upright(part('Lamp', v, f, strip))                # above the side wall (.30), or that hides it

    hearts, lights = Heap(), Heap(); spots = ((-.945, -.940, .21, .16), (.955, -.955, .15, -.30), (-.30, -1.010, .10, .25))   # none at the wall: its shadow would fall over the side
    for x, y, wide, turn in spots:
        hearts.lay(*prism(PIXELS, 0, .26), x, y, -.020, turn, size=wide)
        lights.lay(*prism(box(-2 / 7, 1.5 / 7, .13, .13), .26, .28), x, y, -.020, turn, size=wide)
    upright(heap('Hearts', hearts, pink, bevel=.006)); upright(heap('Glints', lights, glint))
    bits = Heap(); laid = [(k * x, k * y, wide * .62) for x, y, wide, _ in spots for k in (1, -1)]      # paper turns with the far twin, hearts do not: keep both clear
    while len(laid) < 34:
        x, y, w = random.uniform(-1.03, 1.03), random.uniform(-1.03, 1.03), random.uniform(.038, .078)
        if gap(x, y) < w * .6 or gap(x, y, 1.06, .17) > -w * .6 or any(hypot(x - a, y - b) < c + w * .75 for a, b, c in laid): continue
        laid.append((x, y, w * .75)); bits.lay(*prism(box(0, 0, w, w), 0, .010), x, y, -.014, random.uniform(0, 1.57), (random.uniform(-.12, .12), random.uniform(-.12, .12)))
    heap('Confetti', bits, paper, bevel=.002)

STYLES = (keycap,)

def surround():
    pale, slab, low = vinyl('Tile', 0x4a2fa0), vinyl('Slab', 0xc9b8ff), vinyl('Wall', 0x3a2390)
    v, f = prism(box(0, 0, 90, 70), -1, FLOOR); add('Yard', v, f, vinyl('Yard', 0x241552), both=False)
    tiles(pale, slab); wall(low); plinths(low); seam(pale)

def close(scene, out, samples):
    """The two stands alone, twice as large as in the game's picture."""
    device(scene); r = scene.render; scene.camera or camera(scene)
    r.resolution_x, r.resolution_y, r.resolution_percentage = int(1920 * MARGIN * SCALE), int(1080 * MARGIN * SCALE), 200
    r.use_border = r.use_crop_to_border = True; c = scene.cycles; c.samples = samples; c.use_denoising = True; c.max_bounces = 6
    for name, k in (('near', 1), ('far', -1)):
        u, v = seen(MATE.x * k, MATE.y * k); x, y = (u / 1920 - .5) / MARGIN + .5, .5 - (v / 1080 - .5) / MARGIN
        w, h = 150 / 1920 / MARGIN, 140 / 1080 / MARGIN
        r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = x - w, x + w, y - h, y + h
        r.image_settings.file_format = 'PNG'; r.filepath = f'{out}-{name}-close.png'; bpy.ops.render.render(write_still=True); say(name)

def show(style):
    out, size, samples, final = options(f'stand{style}')
    s = reset(40 + style); STYLES[style](); s.view_settings.view_transform = 'Standard'; sun(s, 2.65, (1, 1, 1), (.5, .5, .5), .8); say('built')
    for o in bpy.data.objects:                                 # the mascot must never be hidden, from either seat
        if o.type != 'MESH' or o.name.endswith('.far'): continue
        for x, y, z in (o.matrix_world @ v.co for v in o.data.vertices):
            ahead = abs(x - MATE.x) < .63 and abs(y - MATE.y) > .58
            assert z < (.15 if ahead else .35), (o.name, x - MATE.x, y - MATE.y, z)
    if final: return cutout(s, out, MATE, 1.35, samples, size)
    for o in bpy.data.objects: o['part'] = 'stand'              # so that settle() lifts the preview as it lifts the piece
    surround()
    if size: shoot(s, out, samples, size)                      # size 0: only the two close views
    else: settle()
    close(s, out, samples)
