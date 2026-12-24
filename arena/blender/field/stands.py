"""The four stands a companion can have: its own small plate at MATE, the same for both seats.

All shapes are given around the middle of the stand. Heights are those of the table: the mascot's feet
are at .12, the ground at FLOOR. The two rows in front of and behind the mascot stay below .15.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from paint import *
from math import sin, cos, pi, tau, hypot

DRAWN, WIDE, TOP = 2.14, 2.0, .12       # shapes are drawn 2.14 wide and fitted to 2.0; settle() lifts them to their height
FIT = WIDE / DRAWN

def part(name, verts, faces, mat, **how):
    return add(name, [(x * FIT + MATE.x, y * FIT + MATE.y, z) for x, y, z in verts], faces, mat, **how)
def heap(name, h, mat, **how): return part(name, np.concatenate(h.v).tolist(), h.f, mat, **how)
def turned(name, profile, mat, x=0, y=0, n=48, **how): return tube(name, MATE.x + x * FIT, MATE.y + y * FIT, [(r * FIT, h) for r, h in profile], n, mat, smooth=True, **how)
def smooth(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)

def loft(rings, cap=True):
    """Skin over outlines with the same number of points."""
    n = len(rings[0]); v = [p for r in rings for p in r]
    f = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(rings) - 1) for i in range(n)]
    return v, f + ([tuple(range(len(v) - n, len(v)))] if cap else [])

def rounded(half, r, z, n=8):
    return [(sx * (half - r) + r * cos(a), sy * (half - r) + r * sin(a), z)
            for q, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))) for a in [(q + i / n) * pi / 2 for i in range(n + 1)]]

def cord(h, path, r, lay=.11, closed=False):
    """Three strands laid around each other along a path."""
    p = [Vector(q) for q in path]; n = len(p); far = sum((p[i + 1] - p[i]).length for i in range(n - 1))
    turns = max(1, round(far / lay))
    for s in range(3):
        v = []
        for i in range(n):
            t = (p[(i + 1) % n] - p[i - 1]) if closed else p[min(i + 1, n - 1)] - p[max(i - 1, 0)]
            t.normalize(); side = t.cross(Vector((0, 0, 1))).normalized(); up = side.cross(t)
            a = (i / n if closed else i / (n - 1)) * turns * tau + s * tau / 3; c = p[i] + (side * cos(a) + up * sin(a)) * r * .52
            v += [c + (side * cos(b) + up * sin(b)) * r * .58 for b in [k * tau / 6 for k in range(6)]]
        m = n if closed else n - 1
        h.lay(v, [(i * 6 + k, i * 6 + (k + 1) % 6, (i + 1) % n * 6 + (k + 1) % 6, (i + 1) % n * 6 + k) for i in range(m) for k in range(6)])

DOME = [(cos(a) * r, sin(a) * r, z) for r, z in ((1, 0), (.93, .32), (.7, .62), (.38, .8), (.01, .86)) for a in [i * tau / 12 for i in range(12)]]
DOME_F = [(k * 12 + i, k * 12 + (i + 1) % 12, (k + 1) * 12 + (i + 1) % 12, (k + 1) * 12 + i) for k in range(4) for i in range(12)]

class Local(Graph):
    """Reads the place from the middle of the stand, so painted patterns turn with the far one."""
    def __init__(self, tree):
        self.t = tree; m = self.node('ShaderNodeMapping'); self.t.links.new(self.node('ShaderNodeTexCoord').outputs['Object'], m.inputs[0])
        m.inputs['Scale'].default_value = (1 / FIT, 1 / FIT, 1); m.inputs['Location'].default_value = (-MATE.x / FIT, -MATE.y / FIT, 0); self.place = m.outputs[0]
        s = self.node('ShaderNodeSeparateXYZ'); self.put(s.inputs[0], self.place); self.x, self.y = s.outputs[0], s.outputs[1]
    def away(self, x, y): 
        d = lambda a, b: self.math('POWER', self.math('ABSOLUTE', self.math('SUBTRACT', a, b), 0), 2)
        return self.math('SQRT', self.plus(d(self.x, x), d(self.y, y)), 0)
    def told(self, name): return self.node('ShaderNodeAttribute', attribute_name=name).outputs['Fac']

def finish(name, base, dark, light, rough=.5, metal=0.0, coat=0.0, grain=11, stretch=None, chip=None, wear=.8, edge=.018, bump=.2, grime=.75, pattern=None, ridges=None):
    """A used surface: clouded colour, dirt in the corners, edges rubbed down to what lies under the paint."""
    def build(tree, b):
        g = Local(tree)
        fine = g.noise(grain, 7, .65, stretch=stretch); broad = g.noise(2.3, 4, .6, .5, seed=4)
        c = g.mix(g.ramp(broad, .42, .68), rgb(base), rgb(dark))
        c = g.mix(g.mul(g.ramp(fine, .5, .74), .55), c, rgb(light))
        c = g.mix(g.mul(g.ramp(fine, .47, .3), .5), c, rgb(dark))
        if pattern: c = pattern(g, c)
        if chip:
            rub = g.mul(g.worn(edge), g.ramp(g.noise(19, 5, .7, seed=8), .40, .56))
            c = g.mix(g.mul(rub, wear), c, rgb(chip))
        c = g.mix(g.ramp(g.corner(.10), .95, .35, (0.0, grime)), c, rgb(dark), 'MULTIPLY')
        g.put(b.inputs['Base Color'], c); b.inputs['Metallic'].default_value = metal
        g.put(b.inputs['Roughness'], g.ramp(g.noise(6, 5, .7, seed=6), .32, .68, (rough * .7, min(1, rough * 1.35))))
        b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .12
        g.bump(b, g.plus(fine, ridges(g)) if ridges else fine, bump, .012)
    return material(name, build)

def brass(name='Brass', rough=.42): return finish(name, 0xc99a45, 0x7b5522, 0xf0cf83, rough, .72, grain=16, chip=0xf7e0a0, bump=.1)
def wood(name, base, dark, light, along=0, **how):
    s = [13, 13, 13]; s[along] = 1.1
    return finish(name, base, dark, light, how.pop('rough', .6), grain=2.2, stretch=tuple(s), bump=.5, **how)

# 0 ----------------------------------------------------------------------------------------
def arcade():
    """An arcade cabinet's control deck laid flat around its old screen."""
    hands = [(-.87, -.87), (.87, .87)]
    knobs = [(k * x, k * y, c) for k in (1, -1) for x, y, c in ((.905, -.905, 0), (.905, -.69, 1), (.905, -.475, 2), (.69, -.905, 3))]
    def stripes(g, c):
        d = g.math('MAXIMUM', g.math('ABSOLUTE', g.x, 0), g.math('ABSOLUTE', g.y, 0))
        for a, b, tint in ((.79, .825, 0xd9a441), (.825, .86, 0xc65a35), (.985, 1.0, 0xe8dcc0)):
            c = g.mix(g.mul(g.ramp(d, a, a + .003), g.ramp(d, b, b - .003)), c, rgb(tint))
        rub = None                                             # bare steel where hands have rested for years
        for x, y in hands + [(k[0] * .97, k[1]) for k in knobs if k[2] == 1]:
            one = g.ramp(g.plus(g.away(x, y), g.mul(g.noise(9, 6, .75, seed=11), .5)), .47, .40)
            rub = one if rub is None else g.math('MAXIMUM', rub, one)
        return g.mix(g.mul(rub, .85), c, rgb(0x9a9890))
    side = finish('Cabinet side', 0x8a2f24, 0x55190f, 0xa8483a, .45, coat=.3, chip=0xc9a273, edge=.03)
    deck = finish('Deck', 0x24505a, 0x16343d, 0x3a6d74, .42, .15, coat=.25, chip=0xb9b6aa, pattern=stripes, bump=.12)
    steel = finish('Steel', 0xa9a8a2, 0x5d5b56, 0xd8d6cd, .38, .7, chip=0xf0eee6, bump=.1)
    bezel = finish('Bezel', 0x34332f, 0x1b1a18, 0x4c4a44, .5, .2, chip=0x8d877a, bump=.35, grain=40)
    def tubeglass(g, c):
        d = g.math('MAXIMUM', g.math('ABSOLUTE', g.x, 0), g.math('ABSOLUTE', g.y, 0))
        lit = g.mul(g.ramp(d, .598, .602), g.ramp(d, .652, .648))
        for v in (g.x, g.y): lit = g.mul(lit, g.ramp(g.math('ABSOLUTE', g.math('SUBTRACT', g.math('FRACT', g.mul(v, 20), 0), .5), 0), .36, .30))
        r = g.away(0, 0)
        c = g.mix(g.ramp(r, .10, .62, (.30, .0)), c, rgb(0x7d9184))                             # the bulge of the tube
        c = g.mix(g.ramp(g.plus(g.mul(d, .55), g.mul(r, .45)), .36, .74, (.0, .85)), c, rgb(0x18201d))
        c = g.mix(g.mul(lit, .30), c, rgb(0x9fc4a6))                                             # the frame of a game burnt into the phosphor
        arc = g.mul(g.mul(g.ramp(r, .62, .67), g.ramp(r, .74, .69)), g.mul(g.ramp(g.x, -.22, -.42), g.ramp(g.y, .22, .42)))
        return g.mix(g.mul(arc, .30), c, rgb(0xd5ded4))                                          # a window in the glass
    glass = finish('Screen', 0x55655c, 0x4f5f57, 0x5b6b62, .14, coat=1.0, bump=.0, grain=3, pattern=tubeglass)
    black = plain('Slot', 0x0b0b0c, .9)
    v, f = prism(box(0, 0, DRAWN, DRAWN, 0, .09), FLOOR - .2, .035); part('Cabinet', v, f, side, bevel=.018, segments=3)
    v, f = prism(box(0, 0, DRAWN - .07, DRAWN - .07, 0, .08), 0, .06, .004); part('Deck', v, f, deck, bevel=.01)
    v, f = loft([rounded(.785, .20, .05), rounded(.78, .20, .125), rounded(.765, .19, .144), rounded(.745, .18, .148), rounded(.725, .17, .142), rounded(.67, .14, .09)], cap=False)
    part('Bezel', v, f, bezel, smooth=True)
    v, f = loft([rounded(.70 * k, .15 * k, .104 + .018 * (1 - k ** 2)) for k in (1, .9, .75, .55, .3, .05)]); part('Screen', v, f, glass, smooth=True)
    def scuffs(chip): return lambda g, c: g.mix(g.mul(g.ramp(g.noise(12, 7, .8, .8, seed=31), .62, .66), .7), c, rgb(chip))
    paints = [finish(f'Knob{i}', a, d, l, .34, coat=.5, chip=0x8f8a80, wear=.95, edge=.022, bump=.10, grime=.9, pattern=scuffs(s)) for i, (a, d, l, s) in enumerate(((0xb82a1e, 0x741209, 0xd2503c, 0x4a1a12), (0xd99a26, 0x95600f, 0xefbd57, 0x7a5a2c), (0xe2d7bd, 0xa8977a, 0xf6efdc, 0x8a7a60), (0x2f7f7a, 0x174c49, 0x57a49b, 0x1d3b38)))]
    for x, y in hands:
        turned('Stick plate', [(.155, .055), (.155, .064), (.145, .069), (.09, .070), (.001, .070)], steel, x, y)
        turned('Dust cap', [(.105, .068), (.10, .078), (.05, .086), (.001, .088)], bezel, x, y)
        turned('Stick', [(.034, .07), (.03, .14)], steel, x, y, 20)
        turned('Ball', [(.115 * sin(a) + .0005, .215 - .115 * cos(a)) for a in [(.35 + (pi - .35) * i / 16) for i in range(17)]], paints[0], x, y, 40)
    for x, y, c in knobs:
        turned('Collar', [(.098, .055), (.097, .082), (.088, .092), (.074, .090), (.070, .070)], steel, x, y, 36)
        turned('Button', [(.068, .06), (.067, .108), (.058, .117), (.04, .112), (.001, .108)], paints[c], x, y, 36)
    slots, bolts = Heap(), Heap()
    for k in (1, -1):
        for x in (-.12, .12):
            turned('Start ring', [(.062, .055), (.06, .072), (.05, .074), (.046, .06)], steel, x, -.92 * k, 28)
            turned('Start', [(.044, .055), (.043, .086), (.034, .092), (.001, .092)], paints[2], x, -.92 * k, 28)
        for i in range(7): slots.lay(*prism(box(0, 0, .15, .026, 0, .005), 0, .0035), -.925 * k, (-.36 + i * .072) * k, .058)
        for x, y in ((-.99, -.56), (-.99, .27), (-.45, -.99), (.43, -.99)): bolts.lay(DOME, DOME_F, x * k, y * k, .058, size=.024)
    heap('Slots', slots, black); heap('Bolts', bolts, steel, smooth=True)

# 1 ----------------------------------------------------------------------------------------
def drum():
    """A village festival drum let into a square wooden frame."""
    def skin(g, c):
        r = g.away(0, 0)
        c = g.mix(g.mul(g.ramp(r, .60, .74), .7), c, rgb(0xb98b52))              # greasy towards the nails
        c = g.mix(g.mul(g.ramp(g.math('ABSOLUTE', g.math('SUBTRACT', r, .665), 0), .010, .006), .75), c, rgb(0x8e2a1c))
        nail = g.math('ABSOLUTE', g.math('SUBTRACT', g.math('FRACT', g.mul(g.math('ARCTAN2', g.y, g.x), 44 / tau), 0), .5), 0)
        c = g.mix(g.mul(g.ramp(nail, .30, .06), g.ramp(r, .66, .77, (.0, .55))), c, rgb(0x9c7440))   # folds pulled out by the nails
        c = g.mix(g.mul(g.ramp(g.noise(5.5, 7, .75, .9, seed=14), .53, .66), .38), c, rgb(0xb98d58))
        return g.mix(g.mul(g.ramp(g.plus(r, g.mul(g.noise(5, 5), .3)), .50, .12), .34), c, rgb(0xa87e4e))   # where the sticks fall
    def staves(g, c):
        a = g.math('FRACT', g.mul(g.math('ARCTAN2', g.y, g.x), 26 / tau), 0)
        return g.mix(g.mul(g.ramp(g.math('ABSOLUTE', g.math('SUBTRACT', a, .5), 0), .47, .495), .7), c, rgb(0x3a0a06))
    hide = finish('Hide', 0xceb181, 0xb7915a, 0xe0c99c, .58, grain=26, pattern=skin, bump=.22, grime=.5)
    red = finish('Lacquer', 0xa61c14, 0x6e0d09, 0xc4362a, .44, coat=.2, chip=0x5c3018, pattern=staves, bump=.10)
    boards = [wood(f'Frame wood{k}', 0x7a4a2a, 0x46260f, 0x9c6a40, k, chip=0xb98a5a, rough=.5, edge=.025) for k in (0, 1)]
    gold = finish('Gold thread', 0xd9a336, 0x8d5c14, 0xf6d47a, .5, .35, grain=60, bump=.3)
    metal = brass()
    for k in range(4):                                         # four planks, mitred at the corners
        a = k * pi / 2; h = DRAWN / 2 - .004; arc = [(.99 * cos(t), .99 * sin(t)) for t in [-pi / 4 - i * pi / 2 / 28 for i in range(29)]]
        o = [(x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)) for x, y in [(-h, -h - .004), (h, -h - .004)] + arc]
        v, f = prism(o, FLOOR - .2, .045); part('Frame', v, f, boards[k % 2], bevel=.014, segments=3)
    turned('Drum', [(.90, -.25), (.965, -.12), (.978, -.05), (.965, .0), (.93, .035), (.88, .062), (.82, .082), (.76, .092)], red, n=96)
    turned('Hide', [(.800, .082), (.803, .092), (.790, .104), (.765, .114), (.73, .119), (.68, TOP), (.4, TOP), (.001, TOP)], hide, n=96)
    studs = Heap()
    for i in range(44):
        a = i * tau / 44; studs.lay(DOME, DOME_F, .775 * cos(a), .775 * sin(a), .106, a, (0, .45), .034)
    heap('Studs', studs, metal, smooth=True)
    rope = Heap(); n = 520
    cord(rope, [(.925 * cos(a), .925 * sin(a), .056) for a in [i * tau / n for i in range(n)]], .019, closed=True)
    plates, nails = Heap(), Heap()
    for k in range(4):
        a = pi / 4 + k * pi / 2; turn = lambda x, y, z: (x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z)
        for s in (1, -1):                                      # the rope is tied to a ring in every corner
            cord(rope, [turn(.925 * cos(q) + (1.16 - .925 * cos(q)) * t, (.925 * sin(q)) * (1 - t) * s, .062 + .012 * sin(pi * t)) for q in (.26,) for t in [i / 30 for i in range(31)]], .017)
        v, f = loft([[(*turn(1.20 + (.062 + .017 * cos(b)) * cos(t), (.062 + .017 * cos(b)) * sin(t), 0)[:2], .062 + .017 * sin(b)) for t in [i * tau / 28 for i in range(28)]] for b in [j * tau / 8 for j in range(9)]], cap=False)
        part('Ring', v, f, metal, smooth=True)
        c = DRAWN / 2 - .012; q = k * pi / 2
        o = [(x * cos(q) - y * sin(q), x * sin(q) + y * cos(q)) for x, y in ((c, c), (c - .34, c), (c - .37, c - .05), (c - .34, c - .10), (c - .10, c - .10), (c - .10, c - .34), (c - .05, c - .37), (c, c - .34))]
        plates.lay(*prism(o, .03, .053))
        for x, y in ((c - .05, c - .05), (c - .30, c - .05), (c - .05, c - .30)): nails.lay(DOME, DOME_F, x * cos(q) - y * sin(q), x * sin(q) + y * cos(q), .052, size=.022)
    heap('Rope', rope, gold, smooth=True); heap('Corner plates', plates, metal, bevel=.004); heap('Nails', nails, metal, smooth=True)

# 2 ----------------------------------------------------------------------------------------
CHIPS = ((-.335, .040, .050), (.120, .026, .034), (.600, .050, .052))      # where the rim is broken: place, depth, half width
def scallop(R=.93, ribs=17, half=1.14, lines=340, rows=120):
    """A fan of ribs from the hinge at the back, and its two ears. Returns the mesh, how far each point has grown (0..1) and its rib (-1..1)."""
    v, f, grow, rib = [], [], [], []
    def skin(high, wide):
        n = len(v) - high * wide; f.extend((n + j * wide + i, n + j * wide + i + 1, n + (j + 1) * wide + i + 1, n + (j + 1) * wide + i) for j in range(high - 1) for i in range(wide - 1))
    for j in range(rows + 3):
        under = max(0, j - rows)
        for k in range(-1, lines + 2):                         # one more on each side hangs down to the sand
            i = min(lines, max(0, k)); u = i / lines * 2 - 1; a = u * half
            w = cos((u + (1 - u * u) * (.010 * sin(9 * u + 1) + .006 * sin(23 * u))) * ribs * pi)      # no two ribs are equally wide
            t = min(.001 + .999 * min(1, j / rows), 1 - max(0, *(deep * min(1, 1.7 - 1.7 * abs(u - at) / wide) * (1 + .28 * sin(120 * u) + .12 * sin(290 * u)) for at, deep, wide in CHIPS)))
            d = t * 2 * R * cos(a) * (1 + .024 * w * smooth(.6, 1, t)); x, y = d * sin(a), R - d * cos(a)
            e = smooth(.72, 1, t); calm = .25 + .75 * smooth(.45, .85, hypot(x, y))                     # nearly flat under the mascot
            z = .114 + e * (.010 + .10 * smooth(.70, 1, abs(x) / R)) + w * calm * (.0055 * smooth(0, .4, t) + .0165 * e)
            z += sum(.0045 * math.exp(-((t + .004 * w - year) / .009) ** 2) for year in (.50, .66, .77, .86, .925))
            if under: x, y, z = x * (1.004 if under < 2 else .97), y * (1.004 if under < 2 else .97), z - .022 if under < 2 else .0
            if k != i: z = .0
            v.append((x, y, z)); grow.append(1 + .02 * under if under else t); rib.append(w)
    skin(rows + 3, lines + 3)
    for side, reach in ((-1, .47), (1, .40)):
        for j in range(42):
            s = min(1, j / 40)
            for k in range(50):
                q = min(1, k / 48); w = cos(11 * pi * q ** .85)
                x = s * (reach + .07 * (1 - q) - .085 * sin(pi * q)); low = .90 - .46 * x
                z = .110 - .058 * s ** 1.3 + .0045 * w * smooth(.05, .5, s) + sum(.004 * math.exp(-((s + .012 * w - year) / .022) ** 2) for year in (.42, .66, .84))
                v.append((x * side, low + (.944 + .018 * s - low) * q, .0 if j > 40 or k > 48 else z)); grow.append(.12 + .80 * s if j <= 40 else 1.02); rib.append(w)
        skin(42, 50)
    return v, f, grow, rib

def shell():
    """A scallop lying open on wet sand, in a tray of driftwood."""
    def pearl(g, c):
        grow, rib = g.told('grow'), g.told('rib'); calm = g.ramp(g.away(0, 0), .42, .85, (.25, 1.0))
        c = g.mix(g.mul(g.ramp(g.noise(1.9, 3, .5, 1.2, seed=21), .42, .6), .40), c, rgb(0xb08a7a))
        c = g.mix(g.mul(g.ramp(g.noise(2.3, 3, .5, 1.2, seed=33), .5, .66), .35), c, rgb(0x9da392))
        age = g.plus(grow, g.mul(g.noise(3, 4, .7), .06))
        c = g.mix(g.mul(g.mul(g.ramp(rib, .1, -.9), g.ramp(grow, .1, .9, (.16, .55))), calm), c, rgb(0xa06c5a))
        c = g.mix(g.ramp(g.plus(age, g.mul(rib, -.05)), .80, 1.0, (.0, .85)), c, rgb(0xa84c38))
        band = g.math('SINE', g.mul(age, 120), 0); slow = g.math('SINE', g.mul(age, 43), 0)
        c = g.mix(g.mul(g.ramp(band, .2, .9), g.ramp(grow, .45, .95, (.06, .30))), c, rgb(0xc79a7c))
        c = g.mix(g.mul(g.ramp(slow, .5, 1), g.ramp(grow, .6, .95, (.0, .35))), c, rgb(0x8c3a2e))
        dirt = g.mul(g.ramp(rib, -.30, -.95), g.ramp(g.noise(6, 5, .7, seed=17), .36, .60, (.15, .75)))
        c = g.mix(g.mul(dirt, calm), c, rgb(0x5a4434))
        return g.mix(g.ramp(grow, .985, 1.0, (.0, .7)), c, rgb(0xc4af95))
    def years(g): return g.mul(g.math('SINE', g.mul(g.plus(g.told('grow'), g.mul(g.noise(4, 3), .03)), 330), 0), g.ramp(g.noise(3, 4, .7, seed=23), .36, .64, (.05, .26)))
    lining = finish('Pearl', 0xb0a088, 0x8c7862, 0xc6b79f, .5, coat=.15, grain=14, pattern=pearl, ridges=years, bump=.3, grime=.9)
    sand = finish('Wet sand', 0x9a7a4e, 0x644a2d, 0xc6a677, .36, coat=.25, grain=60, bump=.8, grime=.5)
    drift = [wood(f'Driftwood{k}', 0x8f8170, 0x4c4238, 0xbfb3a2, k, rough=.8, chip=0xcabfae, wear=.6) for k in (0, 1)]
    star = finish('Starfish', 0xc9553a, 0x8b2f1d, 0xeda27f, .7, grain=38, bump=.8)
    pebble = stone('Pebble', 0x8f8a80, 0x55524c, 0xc9c3b4, None, crack=0, wear=0, vary=.5, rough=.4)
    for k in range(4):
        q = k * pi / 2; o = [(x * cos(q) - y * sin(q), x * sin(q) + y * cos(q)) for x, y in box(-.0475, -DRAWN / 2 + .0475, DRAWN - .101, .095)]
        v, f = prism(o, FLOOR - .2, .055 - .006 * (k % 2)); part('Tray', v, f, drift[k % 2], bevel=.014, segments=3)
    n = 90; h = DRAWN / 2 - .08; v = []
    for j in range(n + 1):
        for i in range(n + 1):
            x, y = (i / n * 2 - 1) * h, (j / n * 2 - 1) * h; r = hypot(x, y)
            v.append((x, y, .008 + .011 * sin(30 * (x * .5 + y) + 2.2 * sin(3.1 * x)) * smooth(.95, 1.12, r) + .026 * math.exp(-((r - .98) / .06) ** 2) + .012 * smooth(h - .07, h, max(abs(x), abs(y)))))
    part('Sand', v, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)], sand, smooth=True)
    v, f, grow, rib = scallop()
    def tell(objects, k=1):
        for key, values in (('grow', grow), ('rib', rib)): objects[0].data.attributes.new(key, 'FLOAT', 'POINT').data.foreach_set('value', values * k)
    tell(part('Shell', v, f, lining, smooth=True))
    # Small finds in the corners.
    def fish(x, y, size, turn):
        r = lambda a: size * (.30 + .70 * abs(cos(2.5 * a)) ** 2.6)
        v, f = loft([[(x + r(a) * k * cos(a + turn), y + r(a) * k * sin(a + turn), z) for a in [i * tau / 90 for i in range(90)]] for k, z in ((1, .008), (.93, .032), (.7, .048), (.35, .062), (.02, .07))])
        part('Starfish', v, f, star, smooth=True)
    fish(.79, -.79, .185, .4); fish(-.80, .80, .15, 1.1)
    small = Heap(); spots = ((-.82, -.77, 2.5, .135), (-.66, -.89, .7, .075), (.80, .82, 4.0, .135))
    for x, y, a, k in spots: small.lay([(p[0], p[1], p[2] * 1.6) for p in v], f, x, y, .012, a, size=k)
    tell(heap('Small shells', small, lining, smooth=True), len(spots))
    u = random.uniform; stones = Heap()
    for k in range(70):
        x, y = u(-.95, .95), u(-.95, .95)
        if hypot(x, y) > 1.04 and all(hypot(x - a, y - b) > .19 for a, b in ((.79, -.79), (-.80, .80), (-.82, -.77), (.80, .82), (-.66, -.89))):
            r = u(.014, .036); stones.lay([(p[0] * 1.3, p[1], p[2] * .8) for p in DOME], DOME_F, x, y, .008, u(0, 6), size=r)
    heap('Pebbles', stones, pebble, smooth=True)

# 3 ----------------------------------------------------------------------------------------
def orrery():
    """An enamel plate with the paths of the planets let in as brass wire."""
    def deep(g, c):
        c = g.mix(g.mul(g.ramp(g.away(0, 0), .55, 1.25), .75), c, rgb(0x0b1020))
        return g.mix(g.mul(g.mul(g.cracks(3.2, .010), .32), g.ramp(g.away(0, 0), .35, .75, (.35, 1.0))), c, rgb(0x6f8096))
    enamel = finish('Enamel', 0x1c2d4b, 0x131f38, 0x2b4364, .22, coat=.9, chip=0xb06a42, edge=.03, wear=.95, grain=8, pattern=deep, bump=.04)
    bronze = finish('Bronze', 0x7d5a35, 0x3d2a18, 0xa98253, .5, .55, chip=0xd9b277, edge=.03, bump=.3)
    metal = brass(rough=.36)
    v, f = prism(box(0, 0, DRAWN, DRAWN, 0, .17), FLOOR - .2, .055, .02); part('Casting', v, f, bronze, bevel=.022, segments=3)
    v, f = prism(box(0, 0, DRAWN - .10, DRAWN - .10, 0, .155), .03, .098, .005); part('Brass edge', v, f, metal, bevel=.012, segments=3)
    v, f = prism(box(0, 0, DRAWN - .17, DRAWN - .17, 0, .145), .06, TOP, .008); part('Plate', v, f, enamel, bevel=.012, segments=3)
    def wire(r, w): turned('Orbit', [(r + w, TOP - .002), (r + w * .8, TOP + .0035), (r - w * .8, TOP + .0035), (r - w, TOP - .002)], metal, n=160)
    for r, w in ((.685, .007), (.775, .007), (.865, .007), (.965, .014)): wire(r, w)
    marks = Heap()
    for i in range(72):
        a = i * tau / 72; long = .055 if i % 6 == 0 else .026
        marks.lay(*prism(box(0, 0, long, .011 if i % 6 == 0 else .007), TOP - .002, TOP + .003), (.952 - long / 2) * cos(a), (.952 - long / 2) * sin(a), 0, a)
    def gem(name, a, d, l, stretch=(1, 7, 1), **how): return finish(name, a, d, l, .2, coat=.9, grain=6, stretch=stretch, bump=.02, **how)
    gems = [gem('Jasper', 0xb5472f, 0x6d1f14, 0xe08a5e), gem('Lapis', 0x3b74b8, 0x1f4685, 0x9cc4e6), gem('Ivory', 0xeadbb8, 0xc2a474, 0xfff6e0), gem('Malachite', 0x3f9276, 0x1d5a49, 0x8fd0b0), gem('Amber', 0xdc9430, 0x97530f, 0xf6cc74)]
    def planet(orbit, angle, r, m):
        x, y = orbit * cos(math.radians(angle)), orbit * sin(math.radians(angle))
        turned('Setting', [(r + .016, TOP - .002), (r + .014, TOP + .007), (r + .002, TOP + .007), (r, TOP)], metal, x, y, 40)
        turned('Planet', [(r + .002, TOP), (r * .93, TOP + .009), (r * .7, TOP + .016), (r * .35, TOP + .020), (.001, TOP + .021)], gems[m], x, y, 40)
    for p in ((.685, 203, .045, 0), (.775, 148, .062, 1), (.775, 322, .042, 2), (.865, 28, .075, 4), (.865, 245, .055, 3), (.685, 74, .036, 2), (.865, 108, .045, 0)): planet(*p)
    stars = Heap()
    def spark(x, y, r, n=4, turn=0.0):
        o = [(cos(a) * q, sin(a) * q) for i in range(2 * n) for a, q in [(i * pi / n + turn, r if i % 2 == 0 else r * .27)]]
        stars.lay(*prism(o, TOP - .002, TOP + .004), x, y)
    # One sign in each corner: a sun, a new moon, a ringed planet and a comet's star.
    spark(-.82, .82, .125, 8); turned('Sun', [(.052, TOP), (.045, TOP + .012), (.001, TOP + .016)], gems[4], -.82, .82, 32)
    moon = [(.10 * cos(a), .10 * sin(a)) for a in [.75 + i * (tau - 1.5) / 30 for i in range(31)]]
    c, r = .045, hypot(.10 * cos(.75) - .045, .10 * sin(.75)); b = math.atan2(.10 * sin(.75), .10 * cos(.75) - c)
    moon += [(c + r * cos(a), r * sin(a)) for a in [-b - i * (tau - 2 * b) / 30 for i in range(1, 30)]]
    stars.lay(*prism(moon, TOP - .002, TOP + .004), .82, -.82, 0, .8)
    spark(.82, .82, .12); spark(-.80, -.80, .12)
    for x, y, r in ((.70, .90, .035), (.92, .68, .03), (-.91, -.66, .035), (-.67, -.92, .03), (-.68, .925, .026), (-.93, .66, .03), (.68, -.92, .03), (.93, -.69, .035)): spark(x, y, r)
    heap('Marks', marks, metal); heap('Stars', stars, metal)

STYLES = (arcade, drum, shell, orrery)

def surround():
    pale = stone('Sandstone', 0xd9c69c, 0xa88d62, 0xf3e6c4, vary=.1); slab = stone('Slab', 0xe8d8b0, 0xbca274, 0xfbf0d2, vary=.08)
    rough = stone('Wall stone', 0xc9b68e, 0x8f7750, 0xe9dab4, vary=.2); floor = stone('Yard', 0x8a6a4c, 0x5f4630, 0xa98a66, crack=.7)
    v, f = prism(box(0, 0, 90, 70), -1, FLOOR); add('Yard', v, f, floor, both=False)
    tiles(pale, slab); wall(rough); plinths(rough); seam(pale)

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
    out, size, samples, final = options(f'stand{style + 1}')   # stand 0 is memestand.py
    s = reset(40 + style); STYLES[style](); sun(s, color=(1, 1, 1), sky=(.5, .5, .5)); say('built')
    for o in bpy.data.objects:                                 # the mascot must never be hidden, from either seat
        if o.type != 'MESH' or o.name.endswith('.far'): continue
        for x, y, z in (o.matrix_world @ v.co for v in o.data.vertices):
            ahead = abs(x - MATE.x) < .63 and abs(y - MATE.y) > .58
            assert z < (.15 if ahead else .35), (o.name, x - MATE.x, y - MATE.y, z)
    if final: return cutout(s, out, MATE, 1.35, samples, size)
    surround()
    if size: shoot(s, out, samples, size)                      # size 0: only the two close views
    close(s, out, samples)
