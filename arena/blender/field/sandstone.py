"""Sa thạch: the yard of a village communal house. Pale sandstone on old red brick, two lotus
ponds, and the stone dogs that guard Vietnamese village gates."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from paint import *
out, size, samples, final = options('sandstone')
s = reset(7); say('start')
MOSS = (0x55682c, 0x84913f)
pale = stone('Sandstone', 0xd9c69c, 0xa88d62, 0xf3e6c4, MOSS, .25, vary=.1)
slab = stone('Slab', 0xe8d8b0, 0xbca274, 0xfbf0d2, MOSS, .1, crack=.7, vary=.08)
rough = stone('Wall stone', 0xc9b68e, 0x8f7750, 0xe9dab4, MOSS, .75, vary=.22)
brick = stone('Brick', 0x926048, 0x774c3a, 0xa3745c, MOSS, .4, crack=.15, wear=.15, vary=.12)
soil = stone('Soil', 0x46482a, 0x2b2f1a, 0x646a34, MOSS, 1.0, crack=0, wear=0, vary=0)
dark = plain('Dark', 0x05060c, 1)

v, f = prism(box(0, 0, 90, 70), -1, FLOOR - .05); pierce(add('Soil', v, f, soil, both=False))
# Old square bricks, a little uneven. None under the pits or the ponds.
def pond(x, y): return any(((x - 8.7 * k) / 2.0) ** 2 + ((y + 4.4 * k) / 1.35) ** 2 < 1 for k in (1, -1))
P = .47; floor = Heap()
def beyond_wall(x, y): return abs(x) > WALL_IN or abs(y) > END_IN
for i in range(-32, 33):
    for j in range(-22, 26):
        x, y = i * P, j * P
        if not onscreen(x, y, 80) or pond(x, y): continue
        if any((Vector((x, y)) - q * k).length < r for q, r in ((GRAVE, .62), (EXILE, .48)) for k in (1, -1)): continue
        far = outside(x, y, .5)
        if beyond_wall(x, y) and random.random() < .72: continue          # outside, the yard is overgrown: floor and surround must not look alike
        t = random.uniform
        v, f = prism(box(0, 0, P - .014, P - .014, t(-.012, .012)), -.12, t(-.012, .012) - (.03 if far else 0), .008)
        floor.lay(v, f, x, y, FLOOR, 0, (t(-.015, .015), t(-.015, .015)))
floor.done('Bricks', brick, .012); say('bricks')

tiles(pale, slab); wall(rough); plinths(rough); seam(pale)
if not final: pits(rough, slab, dark); mate_base(rough, pale)
say('table')

# Green: tufts in the joints and along the wall, bigger plants towards the edges.
grass = [cluster(f'Grass{k}', leaf(f'Grass{k}', 0x4d6426, 0x8d9a3c, .7), 22, .17, .008, .5, .02, (.7, 1.35), k) for k in range(3)]
fern = [cluster(f'Fern{k}', leaf(f'Fern{k}', 0x2f5a2a, 0x66923c), 16, .55, .055, .55, .03, (.3, 1.0), 9 + k) for k in range(2)]
banana = [cluster(f'Banana{k}', leaf(f'Banana{k}', 0x3d7030, 0x86a83e, .4), 9, 1.75, .26, .5, .1, (.35, 1.05), 20 + k) for k in range(2)]
u = random.uniform
n = 0
while n < 5200:
    x, y = u(-12.5, 12.5), u(-7.2, 9.5)
    if not onscreen(x, y) or pond(x, y): continue
    out_ = outside(x, y, -.1)
    near_wall = 5.4 < abs(x) < 6.7 and abs(y) < 4.6 or 4.0 < abs(y) < 5.1 and abs(x) < 4.4
    edge = min(1, max(0, (abs(x) - 6.6) / 4))
    if random.random() > (.75 if near_wall and out_ else .16 + .7 * edge if out_ else .0): continue
    put(random.choice(grass), x, y, FLOOR - .01, u(0, 6.3), u(.6, 1.3)); n += 1
for k in range(150):
    x, y = u(6.6, 12), u(-6.5, 8.5); x *= random.choice((1, -1))
    if outside(x, y, .35) and not pond(x, y): put(random.choice(fern), x, y, FLOOR, u(0, 6.3), u(.6, 1.15))
for x, y, z in ((-10.6, 5.2, 1.0), (-9.3, 6.9, 1.1), (10.9, 2.9, 1.05), (11.5, 5.6, 1.2), (-10.3, 1.7, .85), (10.0, -1.5, .8), (-9.9, -4.3, .85), (-9.0, -5.9, .9), (9.2, 7.6, 1.1), (12.2, .4, 1)):
    put(random.choice(banana), x, y, FLOOR, u(0, 6.3), z)

say('green')
# Two ponds with lotus.
def water(t, b):
    g = Graph(t); g.put(b.inputs['Base Color'], g.mix(g.noise(.9, 3), rgb(0x1f3f3a), rgb(0x38604a))); b.inputs['Roughness'].default_value = .08
    g.bump(b, g.noise(3.2, 2, warp=.4), .12, .03)
pool = material('Water', water)
lily = leaf('Lily pad', 0x3f7a3c, 0x8db04a, .45); pink = leaf('Petal', 0xe78fa6, 0xf9d3d8, .5, .4); gold = plain('Heart', 0xe9b93c)
def pad(r):
    a = [(.12 * r, 0, 0)] + [(r * math.cos(q), r * math.sin(q), .02 * math.sin(3 * q)) for q in [(.22 + i * (math.tau - .44) / 22) for i in range(23)]]
    return mesh('Pad', a, [(0, i, i + 1) for i in range(1, 23)], lily)
pads = [pad(.2), pad(.29), pad(.24)]
flower = cluster('Lotus', pink, 14, .24, .06, .75, .0, (.35, 1.25), 4)
for k in (1, -1):
    cx, cy = 8.7 * k, -4.4 * k
    add('Water', [(cx + 1.95 * math.cos(a), cy + 1.3 * math.sin(a), FLOOR - .03) for a in [i * math.tau / 48 for i in range(48)]], [tuple(range(48))], pool, both=False)
    for i in range(26):
        a = i * math.tau / 26 + u(-.03, .03); w = u(.30, .46)
        v, f = prism(box(0, 0, w, u(.26, .34), 0, .05), -.15, u(.08, .16), .02)
        o = add('Kerb', v, f, rough, both=False, bevel=.03)[0]; o.location = (cx + 2.05 * math.cos(a), cy + 1.42 * math.sin(a), FLOOR); o.rotation_euler.z = math.atan2(1.42 * math.cos(a), -2.05 * math.sin(a))
    for i in range(15):
        a, r = u(0, 6.28), math.sqrt(u(0, .8)); put(random.choice(pads), cx + 1.75 * r * math.cos(a), cy + 1.12 * r * math.sin(a), FLOOR - .015 + i * .001, u(0, 6.3), u(.7, 1.1))
    for dx, dy, q in ((-.5, .2, 1.1), (.55, -.35, .9), (.2, .55, .75)): put(flower, cx + dx, cy + dy, FLOOR, u(0, 6), q)

# Stone dogs, one by each side wall, and jars.
def blob(parts, mat, name='Dog'):
    m = bpy.data.metaballs.new(name); m.resolution = m.render_resolution = .035; m.threshold = .25
    for x, y, z, r, *q in parts:
        e = m.elements.new(); e.co = (x, y, z); e.radius = r
        if q: e.type = 'ELLIPSOID'; e.size_x, e.size_y, e.size_z = q
    o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    me.materials.clear(); me.materials.append(mat); me.shade_smooth(); return me
dog = blob([(0, 0, .30, .42, 1, .85, 1.05), (.16, 0, .52, .34), (.34, 0, .86, .36), (.58, 0, .78, .20), (.68, 0, .76, .12), (.25, .22, 1.10, .13), (.25, -.22, 1.10, .13), (.22, .25, 1.2, .09), (.22, -.25, 1.2, .09),
    (.36, .17, .16, .17), (.36, -.17, .16, .17), (.44, .17, .05, .14), (.44, -.17, .05, .14), (-.18, .28, .14, .25), (-.18, -.28, .14, .25), (-.42, 0, .22, .16), (-.5, .05, .4, .11)], rough)
def lathe(profile, mat, name):
    v = [(r * math.cos(i * math.tau / 28), r * math.sin(i * math.tau / 28), z) for r, z in profile for i in range(28)]
    return mesh(name, v, [(k * 28 + i, k * 28 + (i + 1) % 28, (k + 1) * 28 + (i + 1) % 28, (k + 1) * 28 + i) for k in range(len(profile) - 1) for i in range(28)], mat)
clay = stone('Glazed clay', 0x7c3f22, 0x4a2414, 0xa9653a, None, crack=.1, rough=.35)
jar = lathe([(.001, 0), (.2, 0), (.34, .18), (.38, .38), (.32, .56), (.24, .62), (.28, .68), (.24, .68), (.2, .6), (.001, .56)], clay, 'Jar')
for k in (1, -1):
    v, f = prism(box(7.35 * k, .95 * -k if k > 0 else .95, 1.0, 1.0, 0, .1), FLOOR - .2, .1, .04); add('Dog base', v, f, rough, both=False, bevel=.03)
    put(dog, 7.35 * k, -.95 * k, .1, math.pi if k > 0 else 0, 1.0)
for x, y, z in ((7.0, -2.6, 1), (7.75, -2.35, .75), (-6.9, 3.0, 1), (-7.6, 2.7, .8), (-7.3, 3.6, .7), (6.9, 4.3, .9)): put(jar, x, y, FLOOR, u(0, 6), z)

say('dogs')
sun(s, 4.2, (1, .93, .80), (.50, .60, .74), .75)
shoot(s, out, samples, size)
