"""Twelve emoji toys and ten die-cut stickers. Drawings: art/emo_*.svg and art/st_*.svg, written by emoji_art.mjs.

A toy is modelled in the frame of its face: x right, y up, z towards the viewer, the head is a ball of radius 1
around the origin. toy() turns it towards the camera and puts its foot on the ground. r = radius of the head in metres.
"""
from kit import *

FACE4 = FACE.to_4x4()
SIT = .96                                                        # height of the middle of the head, as in kit.ball

# Shapes: (vertices as an array, faces) ------------------------------------------------------

def sphere(level):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=level, radius=1)
    v = np.array([q.co[:] for q in bm.verts]); f = [tuple(q.index for q in p.verts) for p in bm.faces]; bm.free(); return v, f
SMALL, BALL, BIG = sphere(3), sphere(4), sphere(6)

def orb(at, r, squash=(1, 1, 1)): return BALL[0] * r * np.array(squash) + np.array(at), BALL[1]
def limb(p, q, r0, r1=None):
    """A finger: two half balls and what lies between."""
    p, q = np.array(p, float), np.array(q, float); v, f = SMALL if r0 < .2 else BALL; ahead = (v @ (q - p) > 0)[:, None]
    return np.where(ahead, q + v * (r1 or r0), p + v * r0), f
def chain(points, radii):
    radii = radii if hasattr(radii, '__len__') else [radii] * len(points)
    return [limb(points[i], points[i + 1], radii[i], radii[i + 1]) for i in range(len(points) - 1)]
def spin(profile, n=40):
    """Turned around z: profile is a list of (radius, height)."""
    a = np.arange(n) * math.tau / n
    v = np.concatenate([np.stack([np.cos(a) * r, np.sin(a) * r, np.full(n, h)], 1) for r, h in profile])
    f = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(profile) - 1) for i in range(n)]
    return v, f
def tear(at, tip, size, fat=1.0):
    """A drop whose tip points along `tip`; `size` is half its length."""
    t = np.linspace(.03, math.pi - .03, 26)
    v, f = spin([(math.sin(a) * math.sin(a / 2) ** 1.7 * .82 * fat, math.cos(a)) for a in t])
    return v @ np.array(Vector(tip).to_track_quat('Z', 'Y').to_matrix()).T * size + np.array(at), f
def pillow(outline, high, low=.3, rings=12):
    """An inflated flat shape around the origin."""
    p = np.array(outline, float); n = len(p); v = []
    for k in range(rings + 1):
        a = -math.pi / 2 * .6 + (math.pi / 2 * 1.6) * k / rings; s = max(.004, math.cos(a)); z = math.sin(a) * (high if a > 0 else low)
        v.append(np.column_stack([p * s, np.full(n, z)]))
    return np.concatenate(v), [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(rings) for i in range(n)]
def curve(points, n=8, closed=False):
    """A smooth line through points."""
    p = [Vector(q) for q in points]; m = len(p); out = []
    at = (lambda i: p[i % m]) if closed else (lambda i: p[min(max(i, 0), m - 1)])
    for i in range(m if closed else m - 1):
        a, b, c, d = at(i - 1), at(i), at(i + 1), at(i + 2)
        for k in range(n):
            t = k / n; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out if closed else out + [p[-1]]
def on(x, y, lift=1.0):
    """The place on the head that one sees at x, y."""
    z = math.sqrt(max(0, 1 - x * x - y * y)); return np.array((x, y, z)) * lift
def ground(x, y, h=0.0):
    """A place on the ground, in head sizes from the middle of the foot, in the frame of the face."""
    return np.array(FACE.inverted() @ Vector((x, y, h - SIT)))

# Materials ----------------------------------------------------------------------------------

def candy(name, *colours, rough=.24, coat=.6, glow=.06, dirt=.4):
    """kit.vinyl with colours that run from one end of the part to the other (v of its UV map)."""
    m = bpy.data.materials.get(name)
    if m: return m
    m = vinyl(name, colours[0], rough, coat, dirt=dirt); t = m.node_tree; b = t.nodes['Principled BSDF']; g = Graph(t)
    uv = g.node('ShaderNodeSeparateXYZ'); g.put(uv.inputs[0], g.node('ShaderNodeUVMap').outputs[0])
    n = g.node('ShaderNodeValToRGB'); e = n.color_ramp.elements; g.put(n.inputs[0], uv.outputs[1])
    while len(e) < len(colours): e.new(.5)
    for i, c in enumerate(colours): e[i].position = i / max(1, len(colours) - 1); e[i].color = rgb(c)
    mixed = b.inputs['Base Color'].links[0].from_node; g.put(mixed.inputs[6], n.outputs[0])
    b.inputs['Specular IOR Level'].default_value = .35
    g.put(b.inputs['Emission Color'], n.outputs[0]); b.inputs['Emission Strength'].default_value = glow
    return m

def skin(picture, glow=.17):
    m = bpy.data.materials.get(picture)
    if m: return m
    m = painted(picture, picture, 0xffb01a, rough=.34, coat=.3, glow=glow); b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Coat Roughness'].default_value = .16; b.inputs['Specular IOR Level'].default_value = .3   # a wide soft gleam; the sharp ones are drawn
    return m

def yellow(): return candy('Emoji hand', 0xff8a14, 0xffc21a, 0xffe03a)
def water(): return candy('Emoji tear', 0x1f8cff, 0x38d0ff, 0xb8f4ff, rough=.1, coat=1, glow=.14, dirt=.2)

# Parts --------------------------------------------------------------------------------------

def solid(name, shape, mat, along=(0, 1, 0), smooth=True):
    v, f = shape; me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], f); me.materials.append(mat)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    h = v @ np.array(along, float); wear(me, np.stack([np.full(len(h), .5), (h - h.min()) / (h.max() - h.min())], 1))
    if smooth: me.shade_smooth()
    return me

def blob(name, shapes, mat, voxel=.03, soften=4, along=(0, 1, 0)):
    """Many shapes grown together, as if cast in one mould."""
    v, f, n = [], [], 0
    for a, b in shapes: v.append(a); f += [tuple(i + n for i in q) for q in b]; n += len(a)
    me = bpy.data.meshes.new(name); me.from_pydata(np.concatenate(v).tolist(), [], f)
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    m = o.modifiers.new('Cast', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel
    m = o.modifiers.new('Soft', 'SMOOTH'); m.factor = .5; m.iterations = soften
    done = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    a = np.empty(len(done.vertices) * 3, np.float32); done.vertices.foreach_get('co', a); faces = [tuple(p.vertices) for p in done.polygons]
    bpy.data.objects.remove(o); return solid(name, (a.reshape(-1, 3).astype(float), faces), mat, along)

def head(picture, relief=(), shape=None):
    """The ball with its drawing. relief: (x, y, rx, ry, height) in pixels of the drawing, height in head sizes.
    The drawing's rim goes on behind, so a toy at the edge of the screen shows no seam."""
    v = BIG[0].copy(); p = v[:, :2] * .5; far = np.maximum(1e-6, np.hypot(p[:, 0], p[:, 1])); k = np.where((v[:, 2] < 0) | (far > .492), .492 / far, 1)
    uv = p * k[:, None] + .5
    for x, y, rx, ry, high in relief:
        d = np.hypot((v[:, 0] * 512 + 512 - x) / rx, (512 - v[:, 1] * 512 - y) / ry); t = np.clip((1.15 - d) / .45, 0, 1); v[:, 2] += np.where(BIG[0][:, 2] > 0, high * t * t * (3 - 2 * t), 0)
    if shape: v = shape(v)
    me = bpy.data.meshes.new(picture); me.from_pydata(v.tolist(), [], BIG[1]); me.materials.append(skin(picture)); wear(me, uv); me.shade_smooth()
    return me

def wear(me, uv):
    """A UV map from one place for every vertex."""
    layer = me.uv_layers.new(name='UVMap'); i = np.empty(len(me.loops), np.int64); me.loops.foreach_get('vertex_index', i); layer.data.foreach_set('uv', uv[i].astype(np.float32).ravel())

def join(name, parts):
    v, f, uv, mats, which, n = [], [], [], [], [], 0
    for me in parts:
        a = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', a); v.append(a.reshape(-1, 3))
        c = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', c); uv.append(c)
        f += [tuple(i + n for i in p.vertices) for p in me.polygons]; n += len(me.vertices)
        m = me.materials[0]; mats += [] if m in mats else [m]; which += [mats.index(m)] * len(me.polygons)
    out = bpy.data.meshes.new(name); out.from_pydata(np.concatenate(v).tolist(), [], f)
    for m in mats: out.materials.append(m)
    out.uv_layers.new(name='UVMap').data.foreach_set('uv', np.concatenate(uv)); out.polygons.foreach_set('material_index', which); out.shade_smooth()
    assert len(out.polygons) < 60000, (name, len(out.polygons))
    return out

def toy(name, r, *parts):
    me = join(name, parts); me.transform(Matrix.Translation((0, 0, r * SIT)) @ FACE4 @ Matrix.Scale(r, 4))
    return me

def heart(size, n=56):
    t = np.arange(n) * math.tau / n
    return np.stack([16 * np.sin(t) ** 3, 13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t) + 1.5], 1) / 16 * size
def facing(shape, at, turn=0.0):
    """Lay a flat shape on the head at x, y, bent halfway between the viewer and the skin."""
    v, f = shape; z = (Vector(on(*at)) + Vector((0, 0, 1.2))).normalized(); x = Vector((0, 1, 0)).cross(z).normalized()
    return v @ np.array(Matrix.Rotation(turn, 3, 'Z')).T @ np.array((x, z.cross(x), z)) + on(*at), f

# The twelve ---------------------------------------------------------------------------------

def laugh(r=.6):
    """Crying with laughter: drops burst from both eyes."""
    m = water(); drops = []
    for s in (-1, 1):
        drops += [solid('Tear', tear((s * 1.0, .02 - .06 * s, .50), (-s * .75, .62, .1), .40), m), solid('Tear', tear((s * 1.30, .36, .30), (-s * .9, -.15, .2), .17), m), solid('Tear', tear((s * 1.12, -.50, .34), (-s * .5, .9, .1), .18), m)]
    return toy('Emoji laugh', r, head('emo_laugh', [(512, 700, 290, 170, -.10), (170, 560, 120, 110, .05), (850, 520, 120, 110, .05)]), *drops)

def cool(r=.6):
    """Sunglasses with a sunset in them."""
    z = lambda x, y: 1.09 - .60 * x * x - .10 * y * y
    lens = [(.13, .27), (.40, .36), (.80, .40), (.84, .22), (.72, -.10), (.46, -.21), (.22, -.12), (.12, .08)]
    fat = lambda p: .062 + .046 * max(0, min(1, (p[1] - .02) / .3))
    frame, glass = [], []
    black = candy('Emoji frame', 0x12061f, 0x2a1046, rough=.16, coat=1, glow=0)
    for s in (-1, 1):
        o = curve([(s * x, y, 0) for x, y in lens], 5, True); q = [(p.x, p.y, z(p.x, p.y)) for p in o]; frame += chain(q + q[:1], [fat(p) for p in q + q[:1]])
        c = np.array((s * .46, .1)); v, f = pillow(np.array([p[:2] for p in o]) - c, .05, .02, 10); v[:, :2] += c; v[:, 2] += z(v[:, 0], v[:, 1]) - .015; glass.append((v, f))
        frame += chain([(s * .84, .33, .70), (s * 1.02, .30, .45), (s * 1.05, .22, -.2)], [.075, .06, .05])
    frame += chain([(-.14, .20, 1.10), (0, .25, 1.12), (.14, .20, 1.10)], [.06, .055, .06])
    shades = []
    for v, f in glass:
        me = bpy.data.meshes.new('Lens'); me.from_pydata(v.tolist(), [], f); me.materials.append(skin('emo_shades', .3)); wear(me, v[:, :2] * .5 + .5); shades.append(me)
    return toy('Emoji cool', r, head('emo_cool', [(566, 760, 230, 90, -.06), (840, 640, 80, 90, .05)]), blob('Frame', frame, black, .024, 3), *shades)

def think(r=.6):
    """One brow up, a hand at the chin."""
    palm = [orb((-.34, -.80, .66), .25, (1.1, 1, .8)), limb((-.40, -.78, .62), (-.52, -1.02, .30), .21, .19)]
    point = chain([(-.24, -.66, .80), (.06, -.60, .95), (.40, -.50, .97)], [.13, .12, .105])
    thumb = chain([(-.46, -.72, .74), (-.62, -.48, .80), (-.60, -.22, .87)], [.135, .125, .105])
    curl = [limb((-.22, -.80 - .15 * i, .84 - .10 * i), (.10 - .05 * i, -.80 - .145 * i, .86 - .11 * i), .108 - .006 * i) for i in range(3)]
    return toy('Emoji think', r, head('emo_think', [(312, 464, 104, 112, .07), (716, 426, 112, 128, .09)]), blob('Hand', palm + point + thumb + curl, yellow(), .022, 3))

def flushed(r=.6):
    """Wide eyes, burning cheeks, one drop of sweat."""
    return toy('Emoji flushed', r, head('emo_flushed', [(308, 430, 142, 150, .10), (716, 430, 142, 150, .10), (190, 670, 170, 130, .07), (834, 670, 170, 130, .07)]), solid('Sweat', tear((.80, .66, .50), (-.12, .95, -.1), .27), water()))

def scream(r=.6):
    """Blue forehead, both hands on the cheeks."""
    hands = []
    for s in (-1, 1):
        p = lambda x, y, k=1.06: on(x, y, k) * (s, 1, 1)
        hand = [orb(p(.72, -.44), .24, (1, 1.1, .75)), limb(p(.76, -.54), (s * .90, -1.02, .34), .18, .20)]
        for x, y, tx, ty in ((.585, -.32, .575, .10), (.735, -.30, .735, .17), (.865, -.34, .875, .07)): hand += chain([p(x, y, 1.08), p((x + tx) / 2, (y + ty) / 2, 1.10), p(tx, ty, 1.07)], [.10, .098, .088])
        hand += chain([p(.60, -.50, 1.08), p(.44, -.50, 1.06), p(.36, -.38, 1.05)], [.11, .105, .092])
        hands.append(blob('Hand', hand, yellow(), .021, 3))
    return toy('Emoji scream', r, head('emo_scream', [(512, 752, 140, 165, -.16), (320, 416, 126, 144, .07), (704, 416, 126, 144, .07)]), *hands)

def skull(r=.6):
    """Bone, with holes for eyes and a jaw full of teeth."""
    bone = candy('Emoji bone', 0xb79cf0, 0xf1e8ff, 0xffffff, rough=.3, glow=.05); tooth = candy('Emoji tooth', 0xe6dcff, 0xffffff, rough=.16, glow=.08); gum = candy('Emoji gum', 0x2a0a4a, 0x3d1068, glow=0)
    def narrow(v):
        k = 1 - .20 * np.clip((-v[:, 1] - .15) / .85, 0, 1) ** 1.2; v[:, 0] *= k; return v
    path = curve([(-.53, -.54, .40), (-.50, -.92, .52), (-.24, -1.10, .68), (.24, -1.10, .68), (.50, -.92, .52), (.53, -.54, .40)], 5); jaw = chain(path, [.13 + .05 * math.sin(math.pi * i / 25) for i in range(26)])
    teeth = []
    for row, y, n, w in ((0, -.735, 6, .155), (1, -.945, 5, .165)):
        for i in range(n):
            x = (i - (n - 1) / 2) * w; z = .86 - .55 * x * x - (.02 if row else 0); teeth.append(solid('Tooth', cube((x, y, z), (w * .47, .105, .09), -x * 1.0), tooth))
    return toy('Emoji skull', r, head('emo_skull', [(306, 492, 150, 148, -.20), (718, 492, 150, 148, -.20), (512, 690, 66, 66, -.12), (190, 690, 110, 80, .07), (834, 690, 110, 80, .07), (300, 330, 150, 40, .04), (724, 330, 150, 40, .04)], narrow), blob('Jaw', jaw, bone, .028, 5), blob('Gum', [orb((0, -.84, .55), .42, (1.05, .55, .62))], gum, .05, 2), *teeth)

def cube(at, half, turn=0.0, e=.45):
    """A block with very round edges."""
    v = BALL[0]; v = np.sign(v) * np.abs(v) ** e * np.array(half); c, s = math.cos(turn), math.sin(turn)
    return np.stack([v[:, 0] * c - v[:, 2] * s, v[:, 1], v[:, 0] * s + v[:, 2] * c], 1) + np.array(at), BALL[1]

def sob(r=.6):
    """Two rivers of tears that end in a puddle."""
    flow, light = [], []
    for s in (-1, 1):
        path = [on(s * .44, .06, .99), on(s * .50, -.18, 1.0), on(s * .56, -.46, 1.0), on(s * .60, -.70, 1.02), ground(s * .72, -.86, .26), ground(s * .86, -1.08, .06)]
        flow += chain(curve(path, 4), list(np.linspace(.10, .17, 9)) + list(np.linspace(.17, .15, 12)))
        light += [blob('Streak', chain(curve([p + np.array((-.05, .02, .115)) for p in (on(s * .50, -.18), on(s * .56, -.46, 1.01), on(s * .60, -.70, 1.04))], 5), .030), candy('Emoji streak', 0xffffff, 0xffffff, glow=.35), .016, 2)]
    flow += [flat(x, y, w, .10) for x, y, w in ((-.95, -1.02, .42), (-.45, -1.22, .40), (.10, -1.28, .42), (.62, -1.20, .42), (1.02, -.96, .40), (-1.22, -.72, .22), (1.28, -.62, .20), (0, -.75, .7))]
    m = water()
    return toy('Emoji sob', r, head('emo_sob', [(512, 720, 170, 145, -.13)]), blob('Tears', flow, m, .03, 5), *light, *[solid('Drop', q, m) for q in (flat(-1.50, -1.02, .12, .08), flat(1.46, -1.05, .15, .09), flat(.62, -1.72, .10, .07))])

def flat(x, y, w, h):
    """A low puddle on the ground."""
    v, f = orb((0, 0, 0), 1, (w, w * .9, h)); m = np.array(FACE.inverted()); return v @ m.T + ground(x, y, h * .35), f

def clown(r=.6):
    """Red nose, two tufts of hair and a small hat."""
    rnd = random.Random(4); tufts = []
    for s in (-1, 1):
        curls = [orb((s * (1.02 + .22 * math.cos(a)), .28 + .36 * math.sin(a), .12 + .16 * math.cos(a * 3)), rnd.uniform(.17, .23)) for a in np.arange(9) * math.tau / 9] + [orb((s * 1.08, .30, .24), .30)]
        tufts.append(blob('Hair', curls, candy('Emoji hair', 0xff2f9a, 0xff6a2a, 0xffc21a, rough=.35), .03, 1))
    parts = [solid('Nose', orb(on(0, -.02, 1.05), .20), candy('Emoji nose', 0xd4103c, 0xff3a4a, 0xff7a6a, rough=.1, coat=1))]
    tip, foot = Vector((.30, 1.72, .12)), Vector((.10, .86, .20)); q = np.array((tip - foot).to_track_quat('Z', 'Y').to_matrix()).T
    hat = lambda s: (s[0] @ q + np.array(foot), s[1]); long = (tip - foot).length; mats = [candy('Emoji hat a', 0x1f8cff, 0x38d5ff), candy('Emoji hat b', 0xffc21a, 0xffe85a)]
    for i in range(5):
        a, b = i / 5, (i + 1) / 5; w = lambda t: .44 * (1 - t) + .03
        parts.append(solid('Hat', hat(spin([(w(a) - .02, a * long), (w(a) + .012, a * long + .02), (w((a + b) / 2) + .022, (a + b) / 2 * long), (w(b) + .012, b * long - .02), (w(b) - .02, b * long)])), mats[i % 2]))
    parts.append(blob('Ruff', [hat(orb((math.cos(a) * .44, math.sin(a) * .44, .0), .10)) for a in np.arange(12) * math.tau / 12], candy('Emoji ruff', 0xff3fa4, 0xff8ac8), .026, 1))
    parts.append(blob('Pompom', [orb(tuple(np.array(tip) + BALL[0][i] * .07), .085) for i in range(0, 40, 3)], candy('Emoji pompom', 0xff3fa4, 0xff9ad0), .022, 1))
    return toy('Emoji clown', r, head('emo_clown', [(512, 770, 300, 130, .05), (512, 790, 200, 70, -.10)]), *tufts, *parts)

def melt(r=.6):
    """A smile that runs away over the floor."""
    c = ground(0, 0, 0); f = [orb((0, .05, 0), 1.0, (1, .97, 1))]
    f += [flat(x, y, w, .15) for x, y, w in ((-.55, -.75, .75), (.45, -.85, .85), (0, -.4, 1.0), (1.0, -.55, .55), (-1.08, -.42, .42), (.15, -1.36, .45), (-.62, -1.22, .34), (1.42, -.72, .26), (.95, -1.18, .30))]
    f += [limb(on(x, y, .62), ground(*foot), a, b) for x, y, foot, a, b in ((0, -.72, (0, -.98, .22), .52, .38), (-.50, -.55, (-.66, -.80, .16), .46, .32), (.50, -.55, (.70, -.82, .16), .46, .32))]
    me = blob('Melt', f, skin('emo_melt'), .034, 22); v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3)
    p = v[:, :2] * .5; far = np.maximum(1e-6, np.hypot(p[:, 0], p[:, 1])); k = np.where((v[:, 2] < 0) | (far > .49), .49 / far, 1)
    me.uv_layers.remove(me.uv_layers[0]); wear(me, p * k[:, None] + .5)
    m = candy('Emoji melt drop', 0xff9a00, 0xffc814); return toy('Emoji melt', r, me, solid('Drop', flat(1.80, -1.05, .13, .09), m), solid('Drop', flat(-1.20, -1.25, .16, .10), m))

def hearts(r=.6):
    """Hearts for eyes, and one that flies off."""
    red = candy('Emoji heart', 0xc4083c, 0xff1f52, 0xff5a7a, rough=.1, coat=1, glow=.12); parts = []
    for x, t in ((-.42, .12), (.42, -.12)): parts.append(solid('Heart', facing(pillow(heart(.41), .22, .10), (x, .27), t), red))
    v, f = pillow(heart(.24), .13, .13); a = -.35; m = np.array(Matrix.Rotation(a, 3, 'Z')).T; parts.append(solid('Heart', (v @ m + np.array((1.02, .86, .35)), f), candy('Emoji heart small', 0xff2f9a, 0xff8ac8, rough=.1, coat=1, glow=.12)))
    return toy('Emoji hearts', r, head('emo_hearts', [(512, 730, 280, 150, -.10), (180, 600, 120, 120, .05), (844, 600, 120, 120, .05)]), *parts)

def boom(r=.6):
    """The top of the head is gone; a mushroom cloud stands in its place."""
    def broken(v):
        a = np.arctan2(v[:, 0], v[:, 2]); saw = np.abs(((a * 8 / math.tau) % 1) * 2 - 1); cut = .36 + .15 * saw - .03 * np.sin(a * 3)
        over = v[:, 1] > cut; v[over, 1] = (cut - (v[:, 1] - cut) * .7)[over]; return v
    rnd = random.Random(7); fire = candy('Emoji blast', 0xff3a1a, 0xff8a14, 0xffd83a, 0xfff6b0, rough=.4, coat=.2, glow=.35, dirt=.2); smoke = candy('Emoji cloud', 0xff2f8a, 0xff7a2a, 0xffb82a, 0xffe27a, 0xfff8e0, rough=.45, coat=.15, glow=.12, dirt=.55)
    stem = chain([(0, .15, .05), (.02, .55, .08), (-.02, .95, .05)], [.50, .30, .30]) + [orb((math.cos(a) * .40, .52 + .05 * math.sin(a * 3), .1 + math.sin(a) * .36), .17) for a in np.arange(9) * math.tau / 9]
    cap = [orb((math.cos(a) * .62, 1.16 + rnd.uniform(-.04, .05), .1 + math.sin(a) * .50), rnd.uniform(.25, .33)) for a in np.arange(10) * math.tau / 10] + [orb((x, y, z), q) for x, y, z, q in ((-.38, 1.45, .25, .32), (.02, 1.60, .20, .38), (.42, 1.44, .22, .31), (0, 1.3, .48, .30), (0, 1.3, .1, .5), (-.22, 1.72, .05, .24), (.28, 1.70, .02, .22))]
    ring = chain([(math.cos(a) * .58, .86 + .03 * math.sin(a * 5), .08 + math.sin(a) * .46) for a in np.arange(25) * math.tau / 24], .10)
    shell = candy('Emoji shell', 0xff9a14, 0xffd82a); bits = []
    for x, y, z, s, t in ((-.98, .78, .5, .17, .5), (1.0, .72, .5, .20, -.6), (-1.18, 1.30, .3, .12, 1.3), (1.22, 1.28, .3, .13, 2.2), (.80, 1.98, .2, .10, .3), (-.86, 1.92, .2, .11, 2.0)):
        k = np.array([(math.cos(q) * s * w, math.sin(q) * s * w) for q, w in ((t, 1.1), (t + 1.3, .8), (t + 2.5, 1.0), (t + 3.9, .75), (t + 5.1, .95))]); k = np.array([p[:2] for p in curve([(*p, 0) for p in k], 5, True)]); v, f = pillow(k, .06, .06, 8); bits.append(solid('Shell', (v + np.array((x, y, z)), f), shell))
    return toy('Emoji boom', r, head('emo_boom', [(312, 546, 136, 142, .08), (712, 546, 136, 142, .08), (512, 802, 80, 88, -.12)], broken), blob('Blast', stem, fire, .032, 3), blob('Ring', ring, fire, .032, 2), blob('Cloud', cap, smoke, .034, 2), *bits)

def suspect(r=.6):
    """Side-eye: heavy lids and one brow far up."""
    brow = candy('Emoji brow', 0x3a0a2c, 0x7a1f58, rough=.3, glow=0)
    def arch(pts, w):
        p = [on(q.x, q.y, 1.05) for q in curve([(x, y, 0) for x, y in pts], 6)]; return chain(p, [w * (.55 + .45 * math.sin(math.pi * min(1, .18 + .9 * i / len(p)))) for i in range(len(p))])
    lids, lash = [], []
    for x, y, w, h, t, cut in ((-.379, .074, .30, .27, .10, .12), (.406, .117, .31, .31, -.14, .30)):
        m = np.array(Matrix.Rotation(t, 3, 'Z')).T; mid = np.array((x, y, on(x, y)[2] + .02)); v = BALL[0] * np.array((w, h, w * .62)); low = v[:, 1] < cut * h; v[low, 1] = cut * h
        lids.append(solid('Lid', (v @ m + mid, BALL[1]), yellow())); e = math.sqrt(1 - cut * cut) * w
        lash += chain([np.array((math.cos(a) * e * 1.02, cut * h, math.sin(a) * e * .62)) @ m + mid for a in np.linspace(.0, math.pi, 13)], .026)
    return toy('Emoji suspect', r, head('emo_suspect', [(318, 474, 136, 120, .10), (720, 452, 142, 140, .12)]), *lids, blob('Lash', lash, brow, .014, 1),
               blob('Brow', arch([(-.74, .36), (-.54, .44), (-.32, .43), (-.10, .34)], .10), brow, .022, 2), blob('Brow', arch([(.10, .50), (.28, .64), (.52, .66), (.73, .50)], .105), brow, .022, 2))

FACES = (laugh, cool, boom, flushed, scream, skull, hearts, think, melt, suspect, sob, clown)      # order of the photograph
def faces(): return [f() for f in FACES]

# Stickers: name -> width in metres ----------------------------------------------------------

STICKERS = {'st_omg': 1.9, 'st_lol': 1.7, 'st_404': 1.9, 'st_gg': 1.5, 'st_bruh': 1.7, 'st_dots': 1.2, 'st_plus1': 1.1, 'st_fire': 1.0, 'st_100': 1.4, 'st_bolt': .9, 'st_burst': 1.4, 'st_burst2': 1.4}
def label(name, wide=None):
    me = sticker(name, name, wide or STICKERS[name]); b = me.materials[0].node_tree.nodes['Principled BSDF']
    b.inputs['Coat Weight'].default_value = .15; b.inputs['Specular IOR Level'].default_value = .2      # a full gloss turns the dark ink grey
    me.materials[0].node_tree.links.new(b.inputs['Base Color'].links[0].from_socket, b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .8 if 'burst' in name else .22      # toys throw long shadows over them
    return me
def stickers(): return [label(n) for n in STICKERS]

def lean(x):
    """tilt= for kit.put: a toy at the side of the table looks at the camera again. Not for sob and melt, their puddles are flat."""
    return 0, -math.atan(x / FAR)
