"""Meme toys in glossy vinyl. Every function returns one mesh: foot at 0, middle at x = y = 0, already leaning towards the camera.
Toys are modelled STANDING (front to -y, up to z) and laid back by pose(). all() is the photograph of the whole box."""
from kit import *
import openvdb

__all__ = 'air_horn soda chips pointer error cascade hourglass shades shiba frog moai banana money marker duck trophy bat cloud stonks synth_sun loading SIZE skin mirror glass'.split()      # all() and the short names stay out of a star import

R = lambda deg, axis: Matrix.Rotation(math.radians(deg), 4, axis)
T = lambda x=0, y=0, z=0: Matrix.Translation((x, y, z))
S = lambda x, y=None, z=None: Matrix.Diagonal((x, x if y is None else y, x if z is None else z, 1))
EYEWARD = Vector((0, -math.cos(UP), math.sin(UP))); SCREEN_UP = Vector((0, math.sin(UP), math.cos(UP)))
INK, INDIGO, VIOLET, MAGENTA, ORANGE, YELLOW, MINT, CYAN, WHITE, RED = 0x17102e, 0x241552, 0x5b2fc9, 0xff3fa4, 0xff8a2a, 0xffd83a, 0x3df0b0, 0x38d5ff, 0xfff6ff, 0xf5203a
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def lin(h): return np.array(rgb(h)[:3])

# Paint --------------------------------------------------------------------------------------

def studio(g, corner, window, rim):
    """What the plain sky of the scene cannot give: the reflection of a softbox at the upper left, and coloured light along the outline."""
    def dot(a, d): n = g.node('ShaderNodeVectorMath', operation='DOT_PRODUCT'); g.put(n.inputs[0], a); n.inputs[1].default_value = d; return n.outputs['Value']
    seen_in = g.node('ShaderNodeTexCoord').outputs['Reflection']; geo = g.node('ShaderNodeNewGeometry')
    n = (EYEWARD * math.cos(.55) + (SCREEN_UP * .8 - Vector((.6, 0, 0))) * math.sin(.55)).normalized(); l = (2 * n.dot(EYEWARD) * n - EYEWARD).normalized()
    a = l.cross(SCREEN_UP).normalized(); b = a.cross(l); depth = g.math('MAXIMUM', dot(seen_in, l), .02)
    side = lambda axis, wide: g.ramp(g.math('ABSOLUTE', g.math('DIVIDE', dot(seen_in, axis), depth), 0), wide, wide * .6)
    box_ = g.mul(g.mul(side(a, .36), side(b, .5)), g.mul(corner, window))
    v = g.node('ShaderNodeVectorMath', operation='DOT_PRODUCT'); g.put(v.inputs[0], geo.outputs['Normal']); g.put(v.inputs[1], geo.outputs['Incoming'])
    edge = g.mul(g.math('POWER', g.math('SUBTRACT', 1.0, g.math('ABSOLUTE', v.outputs['Value'], 0)), 3.0), g.mul(corner, rim))
    tint = g.mix(g.ramp(dot(geo.outputs['Normal'], (1, 0, 0)), -.5, .5), rgb(MAGENTA), rgb(CYAN))
    k = lambda f, c: (lambda n: (g.put(n.inputs[0], c), g.put(n.inputs['Scale'], f), n.outputs[0])[2])(g.node('ShaderNodeVectorMath', operation='SCALE'))
    s = g.node('ShaderNodeVectorMath', operation='ADD'); g.put(s.inputs[0], k(box_, (1, 1, 1))); g.put(s.inputs[1], k(edge, tint)); return s.outputs[0], k, box_

def skin(name, colour=None, picture=None, rough=.26, coat=.7, dirt=.75, window=.5, rim=.5, glow=0.0, level=.8, speck=None, stripes=0):
    """Toy vinyl. Colour: a number, a drawing read through the UV map (colour where it is clear), or, with none, the mesh's own painted 'Col'."""
    def build(tree, b):
        g = Graph(tree); c = rgb(colour) if colour is not None else g.node('ShaderNodeAttribute', attribute_name='Col').outputs['Color']
        if picture:
            t = g.node('ShaderNodeTexImage'); t.image = art(picture); t.extension = 'CLIP'; g.put(t.inputs['Vector'], g.node('ShaderNodeUVMap').outputs[0]); c = g.mix(t.outputs['Alpha'], c, t.outputs['Color'])
        if speck: c = g.mix(g.ramp(g.noise(26, 3, .7), .58, .66), c, rgb(speck[0])); c = g.mix(g.ramp(g.noise(34, 2, .6, seed=7), .62, .68), c, rgb(speck[1]))
        if stripes:
            z = g.node('ShaderNodeSeparateXYZ'); g.put(z.inputs[0], g.place); c = g.mix(g.ramp(g.math('SINE', g.mul(z.outputs[2], stripes), 0), .2, .7, (0, .55)), c, rgb(0x5a8f7a))
        ao = g.corner(.16); c = g.mix(g.ramp(ao, .95, .3, (0, dirt)), c, (.20, .10, .38, 1), 'MULTIPLY')
        light, k, _ = studio(g, g.ramp(ao, .35, .8), g.mul(g.node('ShaderNodeAttribute', attribute_name='Col').outputs['Alpha'], window), rim); g.put(b.inputs['Base Color'], k(level, c))
        if glow: s = g.node('ShaderNodeVectorMath', operation='ADD'); g.put(s.inputs[0], light); g.put(s.inputs[1], k(glow, c)); light = s.outputs[0]
        g.put(b.inputs['Emission Color'], light); b.inputs['Emission Strength'].default_value = 1
        b.inputs['Coat Weight'].default_value = coat * .35; b.inputs['Coat Roughness'].default_value = .05; b.inputs['Specular IOR Level'].default_value = .25   # the even sky mirrored at full strength turns black into grey
    return material(name, build, rough=rough)

GOLD = ((0, 0xc87410), (.16, 0x8a3c06), (.28, 0xe89414), (.42, 0xffc021), (.6, 0xffe04a), (.72, 0xfffbd8), (.86, 0xffc22e), (1, 0xd98a14))
CHROME = ((0, 0xa9a2da), (.16, 0x4a3f78), (.28, 0x9d97c8), (.42, 0xd6d5f0), (.6, 0xf2f2ff), (.72, 0xffffff), (.86, 0xa9d8ff), (1, 0x8a88cc))
def mirror(name, stops, rough=.22, rib=0):
    """Polished metal: the scene has nothing to mirror, so a painted horizon is looked up by where the reflection points."""
    def build(tree, b):
        g = Graph(tree); d = g.node('ShaderNodeVectorMath', operation='DOT_PRODUCT'); g.put(d.inputs[0], g.node('ShaderNodeTexCoord').outputs['Reflection']); d.inputs[1].default_value = SCREEN_UP
        where = g.plus(g.mul(d.outputs['Value'], .42), .58)
        if rib: where = g.plus(where, g.mul(g.plus(g.noise(rib, 1), -.5), .45))
        r = g.node('ShaderNodeValToRGB'); g.put(r.inputs[0], where); e = r.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for q, (at, h) in zip(e, stops): q.position = at; q.color = rgb(h)
        ao = g.corner(.2); c = g.mix(g.ramp(ao, .95, .3, (0, .8)), r.outputs[0], (.25, .10, .25, 1), 'MULTIPLY'); light, k, _ = studio(g, g.ramp(ao, .35, .8), .35, .3)
        s = g.node('ShaderNodeVectorMath', operation='ADD'); g.put(s.inputs[0], light); g.put(s.inputs[1], k(.55, c)); g.put(b.inputs['Base Color'], k(.55, c))
        b.inputs['Metallic'].default_value = .5; g.put(b.inputs['Emission Color'], s.outputs[0]); b.inputs['Emission Strength'].default_value = 1
    return material(name, build, rough=rough)

def glass(name, colour, body=.12):
    """Thin clear plastic: visible at its outline and where the softbox is mirrored."""
    def build(tree, b):
        g = Graph(tree); light, k, box_ = studio(g, 1.0, .9, .4); f = g.node('ShaderNodeLayerWeight'); f.inputs[0].default_value = .35
        g.put(b.inputs['Base Color'], rgb(colour)); g.put(b.inputs['Emission Color'], light); b.inputs['Emission Strength'].default_value = 1
        g.put(b.inputs['Alpha'], g.math('MINIMUM', 1.0, g.plus(g.plus(body, box_), g.ramp(f.outputs['Facing'], .35, 1.0, (0, .85)))))
    return material(name, build, rough=.08)

# Shapes -------------------------------------------------------------------------------------

def rounded(points, r, n=5, closed=True):
    """Cut the corners of an outline into small curves; a point may bring its own radius as a third number."""
    out, m = [], len(points)
    for i, p in enumerate(points):
        q = Vector(p[:2]); k = p[2] if len(p) > 2 else r
        if (not closed and i in (0, m - 1)) or not k: out.append(tuple(q)); continue
        a, b = Vector(points[i - 1][:2]) - q, Vector(points[(i + 1) % m][:2]) - q; a, b = a * min(.48, k / a.length), b * min(.48, k / b.length)
        out += [tuple(q + a * (1 - t) ** 2 + b * t * t) for t in [j / n for j in range(n + 1)]]
    return out

def flow(points, n=6):
    """A smooth curve through the points (Catmull-Rom)."""
    p = np.array(points, float); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); t = np.linspace(0, 1, n, endpoint=False)[:, None]; out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]): out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.vstack(out + [p[-2][None]])

def raw(name, v, f, mat, uv=None, col=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(q) for q in v], [], f); me.materials.append(mat); me.shade_smooth()
    if uv is not None: me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.asarray(uv, np.float32).ravel())
    if col is not None: me.attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[col, np.ones(len(col))][:, :4].astype(np.float32).ravel())      # a fourth number: how much of the softbox shows there
    return me

def lathe(profile, mat, n=56, span=None):
    """Turn (radius, height) pairs, from the bottom up, round z. A drawing wraps once round, its middle to the front, over the heights `span`."""
    p = [(max(q[0], 4e-4), q[1]) for q in profile]; lo, hi = span or (p[0][1], p[-1][1]); v, f, uv = [], [], []
    for r, h in p: v += [(math.sin((i / n - .5) * math.tau) * r, -math.cos((i / n - .5) * math.tau) * r, h) for i in range(n)]
    for k in range(len(p) - 1):
        a, b = ((p[j][1] - lo) / (hi - lo) for j in (k, k + 1))
        for i in range(n): f.append((k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i)); uv += [(i / n, a), ((i + 1) / n, a), ((i + 1) / n, b), (i / n, b)]
    return raw('Lathe', v, f, mat, uv)

def slab(outline, front, back, mat, bevel=.03, seg=4, frame=None):
    """A thick plate standing in x-z with rounded edges. frame (x0, z0, width, height): the rectangle its drawing fills."""
    bm = bmesh.new(); face = bm.faces.new([bm.verts.new((x, front, z)) for x, z in outline]); face.normal_update()
    if face.normal.y > 0: face.normal_flip()
    bm.normal_update(); top = bmesh.ops.extrude_face_region(bm, geom=[face], use_keep_orig=True); bmesh.ops.translate(bm, verts=[e for e in top['geom'] if isinstance(e, bmesh.types.BMVert)], vec=(0, back - front, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle() > .6], offset=bevel, offset_type='OFFSET', segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
    me = bpy.data.meshes.new('Slab'); bm.to_mesh(me); bm.free(); me.materials.append(mat); me.shade_smooth()
    if frame: x0, z0, w, h = frame; lay_uv(me, lambda q: min(.998, max(.002, (q.x - x0) / w)), lambda q: min(.998, max(.002, (q.z - z0) / h)))
    return me

def fade(me, *stops):
    """Paint a mesh from its foot to its top."""
    z = np.array([q.co.z for q in me.vertices]); t = (z - z.min()) / (z.max() - z.min()); k = np.array([lin(h) for h in stops]); at = np.linspace(0, 1, len(k)); c = np.stack([np.interp(t, at, k[:, i]) for i in range(3)] + [np.ones(len(t))], 1)
    me.attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', c.astype(np.float32).ravel()); return me

def rect(x0, z0, x1, z1, r=.05): return rounded([(x0, z0), (x1, z0), (x1, z1), (x0, z1)], r)
def disc(cx, cz, r, n=48, rz=None): return ring(cx, cz, r, rz or r, n)
def grow(outline, d):
    """Move every side of an outline outwards by d."""
    p = [Vector(q) for q in outline]; n = len(p); s = 1 if sum(a.x * b.y - b.x * a.y for a, b in zip(p, p[1:] + p[:1])) > 0 else -1; out = []
    for i in range(n):
        a, b = (p[i] - p[i - 1]).normalized(), (p[(i + 1) % n] - p[i]).normalized(); na, nb = Vector((a.y, -a.x)) * s, Vector((b.y, -b.x)) * s
        m = (na + nb).normalized(); out.append(tuple(p[i] + m * d / max(.35, m.dot(na))))
    return out

def sweep(path, radii, mat, n=20, section=lambda a: 1, colour=None):
    """A bent tube through 3D points."""
    p = [Vector(q) for q in path]; up = Vector((.12, 1, .07)); v, f, col = [], [], []
    for i, q in enumerate(p):
        d = (p[min(i + 1, len(p) - 1)] - p[max(i - 1, 0)]).normalized(); a = up.cross(d).normalized(); b = d.cross(a); up = b
        for j in range(n): t = j / n * math.tau; k = radii[i] * section(t); v.append(q + a * math.cos(t) * k + b * math.sin(t) * k); col.append(colour(i / (len(p) - 1), t) if colour else (1, 1, 1))
        if i: f += [((i - 1) * n + j, (i - 1) * n + (j + 1) % n, i * n + (j + 1) % n, i * n + j) for j in range(n)]
    f += [tuple(range(n))[::-1], tuple(range((len(p) - 1) * n, len(p) * n))]; return raw('Sweep', v, f, mat, col=col)

def egg(rx, ry, rz, mat, n=28):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=n * 2 // 3, radius=1); me = bpy.data.meshes.new('Egg'); bm.to_mesh(me); bm.free(); me.transform(S(rx, ry, rz)); me.materials.append(mat); me.shade_smooth(); return me

def cubes(cells, size, bevel, seg=2):
    """Pixels: cells maps (column, row) to (material, front, back). Hidden sides are never built."""
    out = []
    for (i, j), (mat, front, back) in cells.items(): out.append((slab([(0, 0), (size, 0), (size, size), (0, size)], front, back, mat, bevel, seg), T(i * size, 0, j * size)))
    return out

def letters(text, high, thick, mat, bevel=.02, font='impact.ttf', shear=.15):
    c = bpy.data.curves.new('Text', 'FONT'); path = 'C:/Windows/Fonts/' + font; c.font = bpy.data.fonts.load(path, check_existing=True)
    c.body = text; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.size = high * 1.25; c.extrude = thick / 2; c.bevel_depth = bevel; c.bevel_resolution = 2; c.shear = shear; c.resolution_u = 6; c.space_character = 1.08
    o = bpy.data.objects.new('Text', c); bpy.context.collection.objects.link(o); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    me.materials.clear(); me.materials.append(mat); me.shade_smooth(); me.transform(R(90, 'X')); return me

# Soft bodies: distance fields in numpy, meshed by OpenVDB --------------------------------------

def ell(P, c, r): q = P - np.array(c, np.float32); r = np.array(r, np.float32); a = np.linalg.norm(q / r, axis=-1); b = np.linalg.norm(q / r / r, axis=-1); return a * (a - 1) / np.maximum(b, 1e-6)
def cap(P, a, b, ra, rb):
    a, b = np.array(a, np.float32), np.array(b, np.float32); d = b - a; t = np.clip(((P - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(P - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)
def brick(P, c, h, r): q = np.abs(P - np.array(c, np.float32)) - (np.array(h, np.float32) - r); return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def fuse(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def carve(a, b, k): return -fuse(-a, b, k)
def both(P): q = P.copy(); q[..., 0] = np.abs(q[..., 0]); return q
def turned(P, at, deg, axis='X'): m = np.array(Matrix.Rotation(math.radians(deg), 3, axis), np.float32); at = np.array(at, np.float32); return (P - at) @ m + at   # the points as a part turned by deg sees them
def bump(x, w): return np.exp(-(x / w) ** 2)

def blob(field, colour, lo, hi, step, mat):
    n = [int((b - a) / step) + 1 for a, b in zip(lo, hi)]; ax = [np.arange(k, dtype=np.float32) * step + a for k, a in zip(n, lo)]
    d = field(np.stack(np.meshgrid(*ax, indexing='ij'), -1)).astype(np.float32); g = openvdb.FloatGrid(1.0); g.copyFromArray(np.clip(d / step, -4, 4)); v, q = g.convertToQuads(0.0)
    v = v * step + np.array(lo); return raw('Blob', v, [tuple(map(int, k))[::-1] for k in q], mat, col=np.clip(colour(v.astype(np.float32)), 0, 1))

def touch(field, x, z, start=-3.0):
    """Where a line from the front meets a soft body: the point, and a frame whose -y stands on the skin."""
    p = np.array([[x, start, z]], np.float32)
    for _ in range(90): p[0, 1] += field(p)[0] * .8
    e = .01; n = Vector([float(field(p + np.eye(3, dtype=np.float32)[i] * e)[0] - field(p - np.eye(3, dtype=np.float32)[i] * e)[0]) for i in range(3)]).normalized()
    return T(*map(float, p[0])) @ n.to_track_quat('-Y', 'Z').to_matrix().to_4x4()

# Putting a toy together ------------------------------------------------------------------------

def join(name, parts):
    """One mesh out of meshes or (mesh, matrix) pairs, with their materials, drawings and painted colours."""
    V, L, B, M, U, K, mats, n, m = [], [], [], [], [], [], [], 0, 0
    for p in parts:
        me, x = p if isinstance(p, tuple) else (p, Matrix()); x = np.array(x, np.float64)
        def get(what, key, width, kind=np.float32): a = np.empty(len(what) * width, kind); what.foreach_get(key, a); return a.reshape(-1, width) if width > 1 else a
        co, li, st, mi = get(me.vertices, 'co', 3), get(me.loops, 'vertex_index', 1, np.int32), get(me.polygons, 'loop_start', 1, np.int32), get(me.polygons, 'material_index', 1, np.int32)
        for k in me.materials:
            if k not in mats: mats.append(k)
        V.append(co @ x[:3, :3].T + x[:3, 3]); L.append(li + n); B.append(st + m); M.append(np.array([mats.index(k) for k in me.materials])[mi])
        U.append(get(me.uv_layers[0].data, 'uv', 2) if me.uv_layers else np.full((len(li), 2), 9., np.float32)); K.append(get(me.attributes['Col'].data, 'color', 4) if 'Col' in me.attributes else np.ones((len(co), 4), np.float32)); n += len(co); m += len(li)
    V, L, B = np.concatenate(V), np.concatenate(L), np.concatenate(B); me = bpy.data.meshes.new(name); me.vertices.add(n); me.loops.add(m); me.polygons.add(len(B))
    me.vertices.foreach_set('co', V.astype(np.float32).ravel()); me.loops.foreach_set('vertex_index', L); me.polygons.foreach_set('loop_start', B); me.polygons.foreach_set('material_index', np.concatenate(M).astype(np.int32)); me.update(calc_edges=True)
    for k in mats: me.materials.append(k)
    me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.concatenate(U).ravel()); me.attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.concatenate(K).ravel()); return me

SIZE = {}
def pose(name, parts, lean=0, roll=0, yaw=0, sink=0.0, loose=()):
    """Lay a standing toy back, put its foot on the ground and its middle on 0. `loose` parts are given on the ground already."""
    me = join(name, parts); me.transform(R(-lean, 'X') @ R(roll, 'Y') @ R(yaw, 'Z')); a = np.array([q.co for q in me.vertices]); lo, hi = a.min(0), a.max(0)
    me.transform(T(-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2] - sink)); me = join(name, [me, *loose]) if loose else me
    me.shade_smooth(); me.set_sharp_from_angle(angle=.7)
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); w = o.modifiers.new('Normals', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 80      # large faces stay flat next to round edges
    out = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); out.name = name
    a = np.array([q.co for q in out.vertices]); lo, hi = a.min(0), a.max(0); SIZE[name] = tuple(round(float(k), 2) for k in (*(hi - lo)[:2], hi[2])) + (len(out.polygons),); assert len(out.polygons) < 60000, (name, len(out.polygons)); return out

# The toys --------------------------------------------------------------------------------------

def air_horn():
    white, red, dark, metal = skin('Horn can', WHITE, 'toy_horn', window=.35), skin('Horn red', RED, window=.75), skin('Horn throat', 0x3a0410, dirt=1, window=0), mirror('Horn neck', CHROME)
    can = lathe(rounded([(0, .03), (.29, .03), (.31, 0), (.345, .02), (.36, .07), (.345, .1), (.36, .13), (.36, 1.06), (.345, 1.09), (.35, 1.12), (.25, 1.24), (.25, 1.27)], .02, closed=False), white, 64, (.13, 1.06))
    neck = lathe(rounded([(.26, 1.21), (.29, 1.22), (.29, 1.27), (.2, 1.3), (.2, 1.36)], .015, closed=False), metal)
    collar = lathe(rounded([(.17, 1.30), (.25, 1.30), (.25, 1.40), (.19, 1.45), (.17, 1.55), (.17, 1.66), (.1, 1.76), (0, 1.77)], .035, closed=False), red)
    out = lathe(flow([(.115, -.24), (.11, -.12), (.11, .1), (.125, .32), (.17, .55), (.26, .76), (.42, .93), (.5, .98)], 6), red, 64); lip = lathe(flow([(.5, .98), (.53, 1.0), (.525, 1.035), (.49, 1.04), (.47, 1.02)], 4), red, 64)
    throat = fade(lathe(flow([(.47, 1.02), (.36, .93), (.23, .76), (.14, .52), (.09, .25), (.0, .2)], 5), skin('Horn inside', window=0, rim=0), 64), 0x1c0206, 0x1c0206, 0x3c040c, 0x7a0a18, 0xd01830); hole = lathe([(0, .42), (.115, .43)], dark, 40)
    back = lathe(rounded([(0, -.52), (.13, -.52), (.15, -.47), (.27, -.47), (.29, -.42), (.29, -.32), (.24, -.25), (.13, -.22), (.1, -.2)], .03, closed=False), red); rings = [lathe(flow([(.12, z), (.15, z + .02), (.15, z + .04), (.12, z + .06)], 4), red) for z in (.12, .22)]
    aim = T(0, 0, 1.58) @ R(34, 'Z') @ R(7, 'Y') @ R(-90, 'Y')
    return pose('Air horn', [can, neck, collar] + [(m, aim) for m in (out, lip, throat, hole, back, *rings)], 56, 15)

def soda():
    r = random.Random(3); label, metal, black = skin('Soda label', WHITE, 'toy_soda', window=.6), mirror('Soda metal', CHROME), skin('Soda hole', 0x0c0618, window=0, rim=0); drop = glass('Drop', 0xdff6ff, .1)
    body = lathe(rounded([(.35, .1), (.37, .14), (.37, 1.12), (.35, 1.17)], .02, closed=False), label, 72, (.12, 1.14)); foot = lathe(rounded([(0, .05), (.24, .04), (.27, 0), (.3, .01), (.352, .1)], .02, closed=False), metal)
    top = lathe(rounded([(.352, 1.165), (.305, 1.245), (.318, 1.26), (.318, 1.295), (.295, 1.3), (.28, 1.255), (.25, 1.25), (0, 1.25)], .012, closed=False), metal, 72)
    flat = T(0, 0, 1.255) @ R(-90, 'X'); tab = slab(rounded([(-.075, -.17), (.075, -.17), (.09, .06), (-.09, .06)], .05), -.03, -.002, metal, .01, 3); eye = slab(disc(0, -.11, .042, 20), -.036, -.02, black, .004, 1); rivet = egg(.03, .02, .03, metal, 16)
    mouth = slab(ring(0, .14, .11, .085, 32), -.006, .01, black, 0); parts = [body, foot, top] + [(m, flat @ R(180 + 25, 'Y')) for m in (tab, eye)] + [(rivet, flat @ T(0, -.03, 0)), (mouth, flat @ R(180 + 25, 'Y'))]
    for _ in range(84):
        a, h, s = r.uniform(-1.5, 1.5), r.uniform(.18, 1.1), r.choice((.013, .016, .02, .026, .034))
        if abs(a) < .85 and .42 < h < .86: continue      # none on the word
        parts.append((egg(s, s * .55, s * r.uniform(1, 1.5), drop, 14), R(math.degrees(a), 'Z') @ T(0, -.371, h)))
    return pose('Soda can', parts, 50, 12)

def chip(r, bend, mat):
    """A bent corn triangle with soft corners."""
    n, rings = 36, 6; v, f = [], []; edge = []
    for i in range(n): a = i / n * math.tau; k = r * .62 / max(math.cos((a + math.pi / 6) % (math.tau / 3) - math.pi / 3), .1) ; k = 1 / (1 / k ** 6 + 1 / (r * 1.02) ** 6) ** (1 / 6); edge.append((math.cos(a) * k, math.sin(a) * k))
    for s in (1, -1):
        for j in range(rings + 1):
            t = j / rings; h = .022 * (1 - t ** 6) ** .5 * s
            v += [(x * t, bend * ((x * t) ** 2 - .6 * (z * t) ** 2) - h, z * t) for x, z in edge]
    for q in range(2):
        for j in range(rings):
            for i in range(n): a, b, c, d = (q * (rings + 1) + j) * n + i, (q * (rings + 1) + j) * n + (i + 1) % n, (q * (rings + 1) + j + 1) * n + (i + 1) % n, (q * (rings + 1) + j + 1) * n + i; f.append((a, b, c, d) if q else (d, c, b, a))
    return raw('Chip', v, f, mat)

def chips():
    r = random.Random(8); foil, silver, corn = skin('Bag', 0x2a7bff, 'toy_chips', rough=.3, window=.75), mirror('Bag inside', CHROME, .35), skin('Corn', 0xffa526, rough=.5, coat=.15, window=.1, rim=.25, speck=(0xe2551a, 0xffe79a))
    nu, nv, high = 56, 64, 1.2; parts = []
    def sheet(side, grow_, mat, low=0):
        v, f, uv = [], [], []
        top = high - (.13 if side < 0 else -.02)
        for j in range(nv + 1):
            for i in range(nu + 1):
                u = i / nu * 2 - 1; t = j / nv; torn = (.035 * math.sin(u * 17 + side) + .022 * math.sin(u * 41 + 2) + .05 * u * u) * t ** 5; z = -.09 + (top + .09 + torn) * t; k = max(0, z / high)
                puff = float(smooth(0, .42, k)) * (1 - .22 * float(smooth(.55, 1, k))); deep = .27 * max(0, 1 - abs(u) ** 2.6) ** .62 * puff
                fold = .020 * math.sin(u * 21 + side * 2) * math.exp(-(k / .17) ** 2) * float(smooth(0, .03, k)) + .015 * math.sin(u * 15 + 1 + k * 5) * math.exp(-((1 - k) / .28) ** 2) + .012 * math.sin(u * 6 + k * 11 + side) * puff + .012 * math.sin(-u * 9 + k * 8) * puff
                rib = .006 * math.sin(z * 230) if z < 0 else 0; x = u * (.5 - .055 * puff + .012 * math.sin(k * 17) * puff)
                v.append((x * grow_, side * (deep * grow_ + .006 + fold * max(0, 1 - abs(u) ** 6)) + rib, z)); uv.append((u / 2 + .5, max(.001, min(.999, (z + .09) / (high + .11)))))
        for j in range(low, nv):
            for i in range(nu): a = j * (nu + 1) + i; q = (a, a + 1, a + nu + 2, a + nu + 1); f.append(q if side < 0 else q[::-1])
        return raw('Bag', v, f, mat, [uv[k] for q in f for k in q])
    parts = [sheet(-1, 1, foil), sheet(1, 1, foil), sheet(-1, .97, silver, 40), sheet(1, .97, silver, 40)]
    for k in range(17):
        x = (k % 6 / 5 - .5) * .62 + r.uniform(-.04, .04); parts.append((chip(r.uniform(.17, .22), r.uniform(-.9, .9), corn), T(x, -.06 + .09 * (k // 6) + r.uniform(-.03, .03), 1.06 + .07 * (k // 6) + r.uniform(-.03, .05) - abs(x) * .15) @ R(r.uniform(-28, 28), 'X') @ R(r.uniform(-180, 180), 'Y') @ R(r.uniform(-25, 25), 'Z')))
    ground = [(chip(s, b, corn), T(x, y, z) @ R(-90 + ax, 'X') @ R(ay, 'Y')) for s, b, x, y, z, ax, ay in ((.21, .8, .55, -.58, .06, 14, 20), (.2, -.7, .66, -.18, .05, -10, 75), (.19, .7, .36, -.78, .05, 8, 140), (.2, .8, .62, -.42, .15, 24, 170), (.18, -.6, -.66, -.62, .05, 10, 40), (.19, .7, .12, -.80, .05, 12, 210), (.17, .6, .70, .16, .05, 5, 10))]
    return pose('Chips', parts, 54, -9, loose=ground)

def pointer():
    p = [(0, 0), (0, -1.62), (.37, -1.27), (.63, -1.86), (.90, -1.74), (.64, -1.16), (1.15, -1.13)]; p = [(x, z + 1.9) for x, z in p]
    return pose('Pointer', [slab(rounded(grow(p, .105), .05), -.1, .24, skin('Pointer edge', INK, window=.3, rim=.5), .06, 5), fade(slab(rounded(p, .03), -.2, .0, skin('Pointer white', window=.3, level=.88), .05, 5), 0xc9b8ff, 0xefe4ff, 0xffffff, 0xffffff)], 56, 0, 14)

ERROR = (1.92, 1.28)
def window_parts():
    w, h = ERROR; m = skin('Error', 0xd9c9ff, 'toy_error', rough=.22, window=.28, rim=.5); f = (-w / 2, 0, w, h); u = lambda x, y: (x / 1200 * w - w / 2, h - y / 800 * h)
    def block(x, y, dx, dy, front, r=.035, bevel=.025): a, b = u(x, y + dy), u(x + dx, y); return slab(rect(*a, *b, r), front, -.02, m, bevel, 4, f)
    a, b, c = u(240, 206), u(412, 536), u(68, 536); base = skin('Error back', 0x8f72e8, window=.3, rim=.8)
    return [slab(rect(-w / 2 - .035, -.035, w / 2 + .035, h + .035, .1), -.03, .2, base, .05, 5), slab(rect(-w / 2, 0, w / 2, h, .08), -.075, .05, m, .03, 4, f), block(1052, 26, 118, 98, -.13), block(384, 594, 432, 142, -.14, .05, .035),
            slab(rounded([c, b, a], .09), -.17, 0, m, .045, 5, f)]
def error(): return pose('Error window', window_parts(), 52, 5, -8)
def cascade():
    one = join('One', window_parts()); return pose('Error cascade', [(one, T(-.30 * k, .34 * k, .27 * k)) for k in range(3)], 52, 0, -6)

def hourglass():
    cap_, band, sand, clear = skin('Glass cap', WHITE), skin('Glass band', INK, rim=1), skin('Sand', 0xffa51f, rough=.6, coat=.2, speck=(0xffe27a, 0xe0641a), window=.15, glow=.35), glass('Glass', 0xd4f7ff, .02); parts = []
    for z, s in ((0, 1), (1.5, -1)): parts += [lathe([(r, z + h * s) for r, h in rounded([(0, .035), (.33, .035), (.345, 0), (.44, 0), (.47, .03), (.47, .15), (.44, .18), (0, .18)], .02, closed=False)][::s], cap_, 64), lathe([(r, z + h * s) for r, h in rounded([(.46, .055), (.49, .06), (.49, .12), (.46, .125)], .012, closed=False)][::s], band, 64)]
    wall_ = flow([(.33, .17), (.38, .3), (.36, .46), (.22, .62), (.065, .73), (.055, .77), (.22, .88), (.36, 1.04), (.38, 1.2), (.33, 1.33)], 7); parts.append(lathe(wall_, clear, 64))
    parts += [lathe(flow([(.31, .18), (.352, .28), (.34, .38), (.2, .47), (.05, .56), (.0, .57)], 5), sand), lathe(flow([(.0, .70), (.04, .755), (.195, .885), (.31, 1.0), (.24, 1.0), (.0, .95)], 5), sand), lathe([(.018, .5), (.018, .78)], sand, 12)]
    parts += [(lathe(rounded([(0, .16), (.045, .16), (.045, .3), (.032, .36), (.032, 1.14), (.045, 1.2), (.045, 1.34), (0, 1.34)], .02, closed=False), band, 20), R(a, 'Z') @ T(0, -.425, 0)) for a in (62, 182, 302)]
    return pose('Hourglass', parts, 44, 20)

def shades():
    art_ = ['#######################', '#.#####W#W#.#####W#W#.#', '..####W#W##.####W#W##..', '..###W#W###.###W#W###..', '...#W#W###...#W#W###...', '....#####.....#####....']
    black, white = skin('Shades', INK, window=.4, rim=.55, level=1), skin('Shades glint', WHITE, glow=.25, window=.2); s = .088; cells = {}
    for j, row in enumerate(art_):
        for i, c in enumerate(row):
            if c != '.': cells[i, -j] = (white, -.17, .1) if c == 'W' else (black, -.13 - (.03 if j == 0 else 0), .1)
    cells[11, -1] = cells[0, -1] = cells[22, -1] = (black, -.13, .1); return pose('Pixel shades', cubes(cells, s, .012, 2), 56, -7, 8)

def hold(parts, at, deg): m = T(*at) @ R(deg, 'X') @ T(*(-k for k in at)); return [(p[0], m @ p[1]) if isinstance(p, tuple) else (p, m) for p in parts]

def shiba():
    neck, nod, way = (0, -.2, .5), -34, 34                                  # the head looks up at the player, the loaf goes off to the back right
    def head(P):
        q = both(P); d = ell(q, (0, -.30, .72), (.50, .41, .42)); d = fuse(d, ell(q, (.27, -.42, .60), (.26, .25, .22)), .14); d = fuse(d, ell(q, (0, -.68, .60), (.19, .20, .145)), .09)
        ear = q.copy(); ear[..., 1] = (ear[..., 1] + .25) * 1.7 - .25; d = fuse(d, cap(ear, (.29, -.25, .98), (.37, -.25, 1.24), .185, .055), .07)
        return carve(d, ell(q, (.33, -.44, 1.10), (.085, .10, .14)), .05)
    def cuts(q, wide=1.0): return sum(bump((q[..., 1] - .3 * q[..., 0] - y) / np.sqrt(np.maximum(1 - (q[..., 0] / .46) ** 2, .05)), .065 * wide) for y in (.20, .44, .68)) * smooth(.46, .30, np.abs(q[..., 0]))      # the baker's three slashes
    def body(P):
        q = turned(P, (0, -.1, 0), -way, 'Z'); d = brick(q, (0, .32, .40), (.56, .54, .40), .37); d -= .045 * smooth(.26, .40, q[..., 2]); d += cuts(q) * .045 * smooth(.45, .62, q[..., 2])
        for a, b, ra, rb in (((.05, .84, .55), (.12, .98, .80), .15, .16), ((.12, .98, .80), (.10, .90, 1.02), .16, .14), ((.10, .90, 1.02), (-.02, .76, 1.03), .14, .12), ((-.02, .76, 1.03), (-.05, .74, .90), .12, .08)): d = fuse(d, cap(q, a, b, ra, rb), .05)
        k = both(P); d = fuse(d, ell(k, (0, -.26, .27), (.40, .36, .30)), .10); return fuse(d, ell(k, (.18, -.60, .09), (.135, .17, .10)), .03)      # paws tucked in: a loaf
    def field(P): return fuse(body(P), head(turned(P, neck, nod)), .06)
    toast, crust, cream, pink = lin(0xf09a35), lin(0xb8571a), lin(0xffedcb), lin(0xff8f9a)
    def paint(P):
        h = turned(P, neck, nod); q = both(h); on = smooth(.05, -.05, head(h) - body(P)); b = turned(P, (0, -.1, 0), -way, 'Z'); mix = lambda c, k, t: c + (k - c) * t[:, None]
        c = np.repeat(toast[None], len(P), 0); c = mix(c, crust, .85 * smooth(.46, .74, b[:, 2]) * smooth(1.0, .8, b[:, 2]) * (1 - on)); c = mix(c, lin(0xfff3d6), smooth(.15, .6, cuts(b, 1.2)) * smooth(.45, .6, b[:, 2]) * (1 - on)); c = mix(c, cream, smooth(.30, .14, P[:, 2]) * (1 - on)); c = mix(c, cream, smooth(-.30, -.42, P[:, 1]) * smooth(.4, .3, P[:, 2]) * (1 - on)); c = mix(c, cream, smooth(.04, .0, cap(b, (-.02, .76, 1.03), (-.05, .74, .90), .115, .10)) * (1 - on))
        f = np.repeat(toast[None], len(P), 0); f = mix(f, crust, .55 * smooth(.92, 1.15, q[:, 2])); white = np.minimum(np.minimum(ell(q, (.29, -.62, .56), (.23, .3, .20)), ell(q, (0, -.72, .55), (.19, .3, .16))), ell(q, (0, -.5, .36), (.4, .5, .18))); f = mix(f, cream, smooth(.03, -.03, white)); f = mix(f, cream, smooth(.02, -.02, ell(q, (.15, -.62, .94), (.075, .2, .045)))); f = mix(f, pink, smooth(.03, -.01, ell(q, (.33, -.44, 1.10), (.095, .13, .155)))); return np.c_[mix(c, f, on), on]      # only the head is glossy
    fur = skin('Shiba', picture='toy_shiba', rough=.34, coat=.5, window=.4, rim=.35); me = blob(field, paint, (-.75, -1.05, -.02), (1.0, 1.15, 1.5), .021, fur); back = np.array(R(-nod, 'X'), np.float32)
    lay = me.uv_layers.new(name='UVMap'); co = np.array([q.co for q in me.vertices], np.float32); h = turned(co, neck, nod); uv = np.stack([h[:, 0] / 1.0 + .5, (h[:, 2] - .25) / 1.0], 1); uv[(h[:, 1] > -.42) | (head(h) > .03)] = 9; li = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', li); lay.data.foreach_set('uv', uv[li].ravel())
    nose = (egg(.072, .05, .05, skin('Nose', 0x2a1210, window=.9), 24), touch(head, 0, .665))
    return pose('Shiba loaf', [me] + hold([nose], neck, nod), 8, sink=.03)

def loop_colour(t, stops): c = np.array([lin(s) for s in stops]); t = (t % 1) * len(c); i = t.astype(int) % len(c); f = smooth(0, 1, t - np.floor(t))[:, None]; return c[i] * (1 - f) + c[(i + 1) % len(c)] * f

def frog():
    neck, nod = (0, 0, .7), -30
    smile = lambda q: q[..., 2] - (.90 + .42 * q[..., 0] ** 2 - .03 * np.cos(q[..., 0] * 9))
    def head(P):
        q = both(P); d = ell(q, (0, -.10, .98), (.57, .47, .34)); d = fuse(d, ell(q, (.33, -.10, 1.24), (.20, .20, .20)), .10); d = fuse(d, ell(q, (0, -.42, 1.02), (.25, .16, .13)), .15)
        return d + .035 * bump(smile(q), .022) * smooth(-.05, -.25, q[..., 1]) - .02 * bump(smile(q) + .06, .035) * smooth(-.05, -.25, q[..., 1])
    def body(P):
        q = both(P); d = ell(q, (0, .10, .46), (.50, .46, .52)); d = fuse(d, ell(q, (0, -.16, .52), (.36, .28, .36)), .12); d = fuse(d, ell(q, (.50, .10, .28), (.24, .40, .27)), .05); d = fuse(d, cap(q, (.52, -.16, .12), (.64, -.42, .07), .13, .075), .06)
        for x, y in ((.50, -.60), (.66, -.66), (.80, -.56)): d = fuse(d, cap(q, (.64, -.42, .06), (x, y, .05), .05, .058), .035)
        d = fuse(d, cap(q, (.36, -.22, .60), (.33, -.50, .30), .13, .10), .05); d = fuse(d, cap(q, (.33, -.50, .30), (.27, -.62, .08), .10, .075), .04)
        for x, y in ((.13, -.76), (.26, -.82), (.39, -.77)): d = fuse(d, cap(q, (.27, -.62, .06), (x, y, .05), .05, .056), .03)
        return d
    def field(P): return fuse(body(P), head(turned(P, neck, nod)), .09)
    def paint(P):
        h = turned(P, neck, nod); on = smooth(.05, -.05, head(h) - body(P)); x, y, z = P.T; w = .10 * np.sin(5 * x + 3 * z + 1) + .07 * np.sin(9 * z - 6 * y) + .06 * np.sin(11 * x - 4 * y + 2)
        t = .95 * z - .35 * y + w; c = loop_colour(t + .02, (MAGENTA, 0xff4a3a, ORANGE, YELLOW, 0x8df04a, MINT, CYAN, 0x7a4dff, 0xd23cff)); far = np.min([np.linalg.norm((both(P) - np.array(k[:3])) , axis=1) / k[3] for k in ((.30, -.02, 1.02, .09), (.52, .02, .50, .11), (.66, .16, .36, .075), (.50, -.12, .33, .06), (.44, .30, .62, .09), (.18, .42, .75, .1), (0, .1, 1.32, .1))], 0); c = np.where((far < 1.3)[:, None], c + (loop_colour(t + .45, (MAGENTA, 0xff4a3a, ORANGE, YELLOW, 0x8df04a, MINT, CYAN, 0x7a4dff, 0xd23cff)) - c) * smooth(1.15, .85, far)[:, None], c)
        q = both(h); lip = bump(smile(q), .02) * smooth(-.08, -.2, h[:, 1]) * on; c *= (1 - .85 * lip)[:, None]; groove = smooth(.13, .07, np.abs(smile(q) + .03)) * smooth(-.05, -.2, h[:, 1]) * on; return np.c_[c, 1 - groove]      # the softbox breaks into crumbs there
    me = blob(field, paint, (-1.0, -1.0, -.02), (1.0, .75, 1.75), .021, skin('Frog', rough=.2, coat=1, window=.6, rim=.5, glow=.12)); eye = egg(.175, .175, .175, skin('Frog eye', 0xffe23a, 'toy_eye', window=.9, rim=.2), 40); lay_uv(eye, lambda q: q.x / .35 + .5 if q.y < 0 else 9, lambda q: q.z / .35 + .5 if q.y < 0 else 9)
    dark = skin('Frog nostril', 0x3a0a3c, window=.3); parts = [(eye, T(s * .345, -.19, 1.27) @ R(s * 14, 'Z') @ R(-6, 'X')) for s in (1, -1)] + [(egg(.022, .014, .016, dark, 12), touch(head, s * .075, 1.09)) for s in (1, -1)]
    return pose('Rainbow frog', [me] + hold(parts, neck, nod), 6, sink=.02)

def moai():
    def field(P):
        q = both(P); w = 1 - .10 * smooth(.9, 1.7, P[..., 2]); s = q.copy(); s[..., 0] = s[..., 0] / w; d = brick(s, (0, .06, .86), (.40, .36, .86), .22); d = fuse(d, brick(q, (0, -.33, 1.30), (.38, .17, .10), .06), .06)
        d = carve(d, ell(q, (.20, -.40, 1.10), (.15, .19, .125)), .05); d = fuse(d, cap(P, (0, -.36, 1.30), (0, -.58, .84), .085, .135), .04); d = fuse(d, ell(q, (.115, -.48, .81), (.095, .13, .075)), .03)
        d = fuse(d, ell(q, (.20, -.30, .80), (.17, .12, .20)), .12); d = fuse(d, brick(P, (0, -.38, .60), (.20, .12, .05), .045), .03); d = fuse(d, brick(P, (0, -.38, .475), (.18, .13, .055), .05), .03); d += .05 * bump(P[..., 2] - .54, .018) * smooth(-.25, -.36, P[..., 1]) * smooth(.24, .17, q[..., 0])
        d = fuse(d, brick(P, (0, -.30, .30), (.26, .14, .12), .10), .08); d = fuse(d, brick(q, (.41, .06, .98), (.06, .12, .36), .055), .03); d += .02 * bump(q[..., 1] - .05, .05) * smooth(.40, .46, q[..., 0]) * bump(P[..., 2] - .95, .25)
        return d + .0016 * np.sin(P[..., 0] * 31 + 5 * np.sin(P[..., 2] * 13)) * np.sin(P[..., 2] * 27 + 4 * np.sin(P[..., 1] * 17))
    def paint(P): x, y, z = P.T; n = .5 + .25 * np.sin(7 * z + 4 * np.sin(5 * x)) + .25 * np.sin(13 * x + 9 * y + 5 * z); return lin(0x8d8890) + (lin(0xc6c1c0) - lin(0x8d8890)) * n[:, None]
    me = blob(field, paint, (-.6, -.75, -.05), (.6, .55, 1.85), .019, skin('Moai', rough=.3, coat=.9, dirt=1, window=.25, rim=.4, speck=(0x77717c, 0xdcd8d4)))
    return pose('Moai', [me], 44, 5, -14, sink=.05)

def banana():
    """Half peeled: the fruit stands out of its skin, four flaps hang down."""
    skin_ = skin('Banana', rough=.35, window=.5, rim=.25); n = 44; path = [(math.sin(a) * .95, 0, 1.0 - math.cos(a) * .95) for a in np.linspace(-1.05, 1.0, n)]      # a bow; the stalk is at its left end
    def peel(t, a): c = lin(0xffd21f) * (1 - .2 * float(bump(math.cos(a * 2.5), .22))); c = c + (lin(0xa8c832) - c) * float(smooth(.14, .05, t)); c = c + (lin(0x4a2608) - c) * float(smooth(.05, .02, t)); s = math.sin(t * 91 + a * 3) * math.sin(t * 57 - a * 5); return c + (lin(0x7a4210) - c) * float(smooth(.88, .95, s)) * .8
    def flesh(t, a): return lin(0xfff0c0) * (1 - .10 * float(bump(math.cos(a * 1.5), .15))) - lin(0xfff0c0) * .25 * float(smooth(.5, .42, t))
    cut = 22; parts = [sweep(path[:cut], [.05 + .13 * float(smooth(.05, .36, i / n)) for i in range(cut)], skin_, 30, lambda a: 1 + .045 * math.cos(5 * a), lambda t, a: peel(t * .5, a)),
                       sweep(path[cut - 4:], [.148 * float(smooth(1.03, .72, i / n)) ** .5 + .006 for i in range(cut - 4, n)], skin_, 30, lambda a: 1 + .03 * math.cos(3 * a), flesh)]
    root = Vector(path[cut - 1]); ahead = (Vector(path[cut]) - Vector(path[cut - 2])).normalized(); up = Vector((0, -1, 0)).cross(ahead)
    for deg, long in ((20, .62), (-62, .58), (118, .60), (200, .5)):
        out = up * math.cos(math.radians(deg)) + Vector((0, -1, 0)) * math.sin(math.radians(deg)); side = ahead.cross(out).normalized()
        line = [root + out * .15 + ahead * (.34 * math.sin(q * 2.3) * long / .6) + out * (.52 * (1 - math.cos(q * 1.9)) * long / .6) for q in np.linspace(0, 1, 16)]; v, f, col = [], [], []
        for i, q in enumerate(line):
            t = i / 15; d = (line[min(i + 1, 15)] - line[max(i - 1, 0)]).normalized(); face = side.cross(d).normalized(); w = .16 * (1 - t ** 2.6) + .012
            for j in range(12): a = j / 12 * math.tau; h = .022 * math.sin(a); v.append(q + side * math.cos(a) * w + face * (h - .05 * (math.cos(a) * w / .16) ** 2)); col.append(lin(0xfff3c4) if h > 0 else lin(0xffd21f))
            if i: f += [((i - 1) * 12 + j, (i - 1) * 12 + (j + 1) % 12, i * 12 + (j + 1) % 12, i * 12 + j) for j in range(12)]
        f += [tuple(range(12))[::-1], tuple(range(15 * 12, 16 * 12))]; parts.append(raw('Flap', v, f, skin_, col=np.array(col)))
    return pose('Banana', parts, 50, -14)

def money():
    r = random.Random(6); w, d = .98, .45; note, paper, band = skin('Note', 0xe8fff0, 'toy_note', rough=.6, coat=.1, window=.12, rim=.15), skin('Note edge', 0xf2fff2, rough=.7, coat=0, window=0, rim=.1, stripes=210), skin('Note band', YELLOW, window=.4)
    def sheet(curl, wave, lift=0.0):
        n, m = 26, 10; v = [(x * w / 2, y * d / 2, .012 + curl * abs(x + .25 * y) ** 2.4 + wave * math.sin(x * 4 + y) + lift) for x in np.linspace(-1, 1, n + 1) for y in np.linspace(-1, 1, m + 1)]; f = [(i * (m + 1) + j, (i + 1) * (m + 1) + j, (i + 1) * (m + 1) + j + 1, i * (m + 1) + j + 1) for i in range(n) for j in range(m)]
        me = raw('Note', v, f, note); lay_uv(me, lambda q: q.x / w + .5, lambda q: q.y / d + .5); return me
    def bundle(high): c = slab(rect(-w / 2, 0, w / 2, high, .02), -d / 2, d / 2, paper, .008, 2); b = slab(rect(-w / 2 + .17, -.006, -w / 2 + .33, high + .012, .015), -d / 2 - .012, d / 2 + .012, band, .008, 2); return [c, b, (sheet(0, .0), T(0, 0, high - .008))]
    parts = []
    for x, y, z, a, h in ((-.06, .10, 0, 7, .24), (.03, .06, .25, -9, .22), (-.02, .11, .48, 14, .20)): parts += [(p[0], T(x, y, z) @ R(a, 'Z') @ p[1]) if isinstance(p, tuple) else (p, T(x, y, z) @ R(a, 'Z')) for p in bundle(h)]
    for x, y, z, a, t in ((-.62, -.42, .0, 38, 0), (.66, -.42, .0, -27, 0), (.02, -.62, .13, 6, 0), (.78, .22, .0, 68, 0), (-.80, .30, .02, 104, 0)): parts.append((sheet(r.uniform(.06, .15), r.uniform(.01, .025)), T(x, y, z) @ R(a, 'Z') @ R(t, 'X')))
    return pose('Banknotes', parts, 0)

def marker():
    white, edge = skin('Hit', WHITE, glow=.15, window=.2), skin('Hit edge', INK, rim=1.2); parts = []; p = [(-.045, .17), (.045, .17), (.105, .92), (-.105, .92)]
    for k in range(4): m = T(0, 0, .8) @ R(45 + 90 * k, 'Y'); parts += [(slab(rounded(grow(p, .042), .03), -.05, .16, edge, .035), m), (slab(rounded(p, .02), -.14, 0, white, .03), m)]
    return pose('Hit marker', parts, 58, 6, 10)

def duck():
    neck, nod, way = (0, -.12, .62), -26, -42
    def head(P): return ell(P, (0, -.20, .98), (.38, .38, .37))
    def body(P):
        P = turned(P, (0, -.12, 0), -way, 'Z'); q = both(P); d = ell(q, (0, .12, .36), (.50, .62, .38)); d = fuse(d, cap(P, (0, .52, .46), (0, .74, .70), .24, .085), .14); w = turned(q, (.44, .1, .42), 14, 'Z'); d = fuse(d, ell(w, (.47, .20, .46), (.14, .40, .21)), .025)
        return fuse(d, cap(P, (0, -.12, .55), (0, -.14, .80), .27, .24), .10)
    def field(P): return fuse(body(P), head(turned(P, neck, nod)), .035)
    def paint(P): c = np.repeat(lin(0xffde22)[None], len(P), 0); return c + (lin(0xff9e12) - c) * (.7 * smooth(.35, .02, P[:, 2]))[:, None]
    me = blob(field, paint, (-.95, -.85, -.05), (.75, .95, 1.5), .02, skin('Duck', rough=.2, coat=1, window=.75, rim=.35)); bill = skin('Bill', 0xff6a1a, window=.7)
    lip = lambda P: fuse(ell(P, (0, -.64, .915), (.21, .19, .055)), ell(P, (0, -.58, .95), (.12, .15, .09)), .05); low = lambda P: ell(P, (0, -.60, .845), (.145, .14, .04)); beak = blob(lambda P: np.minimum(lip(P + np.stack([0 * P[..., 0], 0 * P[..., 0], -.35 * P[..., 0] ** 2 * 3], -1)), low(P)), lambda P: np.ones((len(P), 3)), (-.27, -.9, .72), (.27, -.3, 1.15), .014, bill)
    black, shine = skin('Duck eye', 0x140a20, window=.9), skin('Duck shine', WHITE, glow=.6, window=0); parts = [beak]
    for s in (1, -1): at = touch(head, s * .165, 1.09); parts += [(egg(.062, .03, .08, black, 24), at), (egg(.02, .012, .025, shine, 12), at @ T(-.02, -.026, .03))]
    return pose('Rubber duck', [me] + hold(parts, neck, nod), 6, 0, 6, sink=.02)

def trophy():
    gold, black, plate = mirror('Trophy gold', GOLD), skin('Trophy base', 0x2a1766, window=.6, rim=1), skin('Trophy plate', WHITE, window=.2); parts = [slab(rect(-.44, -.16, .44, .3, .04), -.34, .34, black, .035), slab(rect(-.32, .28, .32, .4, .03), -.26, .26, black, .03)]
    cup = flow([(.17, .40), (.15, .47), (.07, .56), (.065, .64), (.12, .70), (.12, .73), (.10, .76), (.27, .90), (.38, 1.10), (.42, 1.36), (.43, 1.48)], 6); parts += [lathe(cup, gold, 64), lathe(flow([(.43, 1.48), (.465, 1.50), (.465, 1.54), (.43, 1.56), (.40, 1.53)], 4), gold, 64), lathe(flow([(.40, 1.53), (.38, 1.3), (.30, 1.05), (.0, .95)], 5), gold, 64)]
    for s in (1, -1): p = flow([(s * .40, 0, 1.40), (s * .56, 0, 1.46), (s * .68, 0, 1.36), (s * .66, 0, 1.18), (s * .52, 0, 1.04), (s * .33, 0, .98)], 8); parts.append(sweep(p, [.045 + .012 * math.sin(i / len(p) * math.pi) for i in range(len(p))], gold, 16))
    star = rounded([(math.sin(i * math.pi / 5) * (.17 if i % 2 else .33 * .98) * .78, 1.2 + math.cos(i * math.pi / 5) * (.17 if i % 2 else .33) * .78) for i in range(10)], .03); parts += [slab(rounded(grow(star, .035), .03), -.47, -.32, plate, .025), slab(star, -.53, -.34, skin('Trophy star', 0xff3fa4, window=.7), .045), slab(rect(-.33, -.09, .33, .25, .03), -.375, -.30, gold, .012), (letters('GG', .25, .03, black, .004, 'tahomabd.ttf'), T(0, -.39, .08))]
    return pose('Trophy', parts, 44, -7)

def bat():
    wood, grip, tip = skin('Bat', 0xeda652, 'toy_bat', window=.7, rim=.35), skin('Grip', 0x2a1766, rough=.5, rim=1), skin('Knob', RED); parts = [lathe(flow([(.075, .42), (.08, .7), (.105, 1.05), (.165, 1.45), (.195, 1.8), (.20, 2.1), (.185, 2.24), (.10, 2.31), (.0, 2.325)], 7), wood, 48, (0, 2.33)), lathe(rounded([(0, 0), (.11, 0), (.13, .03), (.13, .07), (.08, .11), (.08, .14)], .02, closed=False), tip, 40)]
    parts.append(lathe([(.082 + .012 * (1 - abs(math.sin(k * .785))), .1 + k * .0155) for k in range(23)], grip, 40)); m = parts[0]; uv = m.uv_layers[0].data      # the drawing runs along the bat, not round it
    for q in uv: a, h = q.uv; q.uv = (h, 1 - a)
    pow_ = [(math.sin(i * math.pi / 11) * (.36 if i % 2 else .62), math.cos(i * math.pi / 11) * (.36 if i % 2 else .62)) for i in range(22)]; star = [(slab(rounded(grow(pow_, .06), .02), .24, .36, skin('Pow edge', RED, window=.4), .03, 3), T(0, 0, 2.02)), (slab(rounded(pow_, .02), .17, .3, skin('Pow', YELLOW, window=.3), .03, 3), T(0, 0, 2.02))]
    return pose('Bonk bat', parts + star, 64, 58)

def cloud():
    """Round puffs cut out of big pixels, white in front, each with its shade one pixel lower."""
    s = .125; shades_ = [skin(f'Cloud {k}', c, window=.15, glow=.15) for k, c in enumerate((0xffffff, 0xe9e2ff, 0x9fa8ff))]; parts = []
    def puff(cx, cy, r):
        half = [round(math.sqrt(r * r - (j + .5) ** 2)) for j in range(-r, r)]; right = [q for j, h in enumerate(half) for q in ((cx + h, cy - r + j), (cx + h, cy - r + j + 1))]
        p = right + [(2 * cx - x, y) for x, y in right[::-1]]; return [(x * s, y * s) for i, (x, y) in enumerate(p) if p[i - 1] != (x, y)]
    for cx, cy, r, deep, shade in ((-6, 3, 3, .10, 1), (0, 5, 5, .06, 0), (6, 4, 4, .12, 1), (-3, 2, 3, .22, 0), (3, 2, 3, .20, 0), (9, 2, 2, .18, 0), (-9, 2, 2, .16, 0)):
        parts += [slab(puff(cx, cy, r), -deep, .14, shades_[shade], .012, 2), slab([(x, z - s) for x, z in puff(cx, cy, r)], -deep + .05, .12, shades_[2], .012, 2)]
    return pose('Pixel cloud', parts, 56)

def stonks():
    board, line, red, edge = skin('Board', INDIGO, window=.3, rim=1), skin('Grid', 0x5b3fd0, glow=.2, window=0), skin('Arrow', RED, window=.6), skin('Arrow edge', WHITE, window=.2); parts = [slab(rect(-.92, 0, .92, 1.3, .08), -.02, .12, board, .04)]
    parts += [slab(rect(-.84, z - .008, .84, z + .008, .004), -.03, 0, line, 0) for z in (.32, .56, .8, 1.04)]
    tint = skin('Bars', window=.4)
    for k, (h, c, d) in enumerate(((.30, CYAN, 0x2a62ff), (.46, MINT, 0x12a08c), (.38, YELLOW, 0xff8f1a), (.66, ORANGE, 0xf0324a), (.86, MAGENTA, 0x9a22d8))): x = -.70 + k * .32; parts.append(slab(rect(x - .11, .08, x + .11, .08 + h, .03), -.20, 0, tint, .03)); fade(parts[-1], d, c, c)
    a, b = [(-.80, .50), (-.44, .86), (-.16, .66), (.42, 1.22)], .062; n = [Vector((-(q[1] - p[1]), q[0] - p[0])).normalized() * b for p, q in zip(a, a[1:])]; side = lambda s: [(a[0][0] + n[0].x * s, a[0][1] + n[0].y * s)] + [tuple(Vector(a[i]) + (n[i - 1] + n[i]) / (1 + n[i - 1].dot(n[i]) / b ** 2) * s) for i in (1, 2)] + [(a[3][0] + n[2].x * s, a[3][1] + n[2].y * s)]
    d = (Vector(a[3]) - Vector(a[2])).normalized(); w = Vector((-d.y, d.x)); e = Vector(a[3]); arrow = side(1) + [tuple(e + w * .19), tuple(e + d * .30), tuple(e - w * .19)] + side(-1)[::-1]
    return pose('Up only', parts + [slab(rounded(grow(arrow, .035), .02), -.33, -.22, edge, .02, 3), slab(rounded(arrow, .015), -.40, -.27, red, .03)], 54, 0, 10)

def synth_sun():
    m = skin('Synth sun', rough=.3, window=.35, rim=.2, glow=.35); r, parts, z = .82, [slab(disc(0, .82, .86, 64), .04, .16, skin('Sun back', 0x3a1a86, rim=1.2), .03)], .86; bands = [(.86, 1.64)]; y = .86
    for k in range(6): gap = .028 + .012 * k; h = .115 - .008 * k; bands.append((y - gap - h, y - gap)); y -= gap + h
    for lo, hi in bands:
        zs = np.linspace(max(lo, .004), min(hi, 1.636), 24 if hi > 1 else 5); half = [math.sqrt(max(1e-5, r * r - (q - r) ** 2)) for q in zs]; me = slab([(x, q) for x, q in zip(half, zs)] + [(-x, q) for x, q in zip(half[::-1], zs[::-1])], -.12, .06, m, .022, 3)
        t = np.array([q.co.z for q in me.vertices]) / 1.64; stops = np.array([lin(0x8a2bff), lin(MAGENTA), lin(0xff5a4a), lin(ORANGE), lin(0xffe23a)]); c = np.stack([np.interp(t, (0, .25, .5, .7, 1), stops[:, k]) for k in range(3)], 1); me.attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[c, np.ones(len(c))].astype(np.float32).ravel()); parts.append(me)
    return pose('Synth sun', parts, 54, 0, 10)

def loading():
    n = 12; hole = disc(0, 0, .30, 48); back = lathe(rounded([(.28, -.06), (.28, .06), (.78, .06), (.78, -.06), (.28, -.06)], .05, closed=False)[::-1], skin('Ring', INDIGO, window=0, rim=.6), 72, (-1, 1)); parts = [(back, T(0, 0, .8) @ R(90, 'X'))]; stops = (WHITE, 0xc9f2ff, CYAN, 0x3f9dff, VIOLET, 0x4a2aa8, 0x3b2090)
    for k in range(n): t = k / (n - 1); c = stops[min(int(t * 6.99), 6)]; parts.append((slab(rounded([(-.062, .40), (.062, .40), (.075, .70), (-.075, .70)], .06), -.17 + .06 * t, 0, skin(f'Tick {min(int(t * 6.99), 6)}', c, glow=.35 * (1 - t), window=0), .035), T(0, 0, .8) @ R(-30 * k + 30, 'Y')))
    return pose('Loading ring', parts, 48, 0, 16)

BOX = (soda, chips, error, shades, air_horn, cascade, pointer, hourglass, shiba, frog, moai, banana, money, marker, duck, trophy, bat, cloud, stonks, synth_sun, loading)
def some(*pick):
    out = [f() for f in pick]
    for k, q in SIZE.items(): print(f'STEP size {k}: {q[0]} wide {q[1]} deep {q[2]} high, {q[3]} faces', flush=True)
    return out
def all(): return some(*BOX)
# The same in thirds, large enough to judge.
def a(): return some(*BOX[:8])
def b(): return some(*BOX[8:16])
def d(): return some(shiba, frog, duck, banana, air_horn, bat, cloud, stonks)
def c(): return some(*BOX[16:])
