"""The duel table every field is built on: camera, places and stone parts, in metres.

Table x is Blender X, table z (away from the player) is Blender Y, height is Z. Height 0 is
the top of a zone tile, where cards lie. A field file adds materials and surroundings, then
calls shoot(). Everything is modelled for the near seat and turned by 180 degrees for the far one.
"""
import bpy, bmesh, math, os, random, struct, sys, time
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

COLUMN, UNIT_ROW, BACK_ROW = 1.61, 1.81, 3.43
FOCAL, TILT, FAR, AIM = 2545.0, math.radians(66.89), 23.9, -.441   # focal length in pixels of a 1080-line picture
MARGIN, SCALE = 1.32, 1.6                                           # picture beyond 16:9, pixels per 1080-line pixel: the game shrinks pictures wider than 4096
WALL_IN, WALL_OUT, END_IN, END_OUT = 5.76, 6.25, 4.27, 4.80
FLOOR, WALL_TOP = -.12, .30
LAND = .20                                                           # the ground outside the wall; field files model it at FLOOR, settle() lifts it
MAIN, EXTRA, PLINTH = Vector((5.0, -4.53)), Vector((-5.0, -4.53)), .28
GRAVE, EXILE, PIT_RISE = Vector((4.84, -2.73)), Vector((5.17, -1.54)), .22
FIELD_ZONE = Vector((-4.67, -1.90))
MATE, MATE_RISE = Vector((-7.0, -1.33)), .36
LEAN = math.radians(21)

START = time.time()
def say(what): print(f'STEP {time.time() - START:6.1f}s {what}', flush=True)

def reset(seed=1):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(seed)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    return s

def material(name, build=None, color=(.6, .55, .45, 1), rough=.85):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = color
    b.inputs['Roughness'].default_value = rough
    if build: build(m.node_tree, b)
    return m

def add(name, verts, faces, mat, both=True, bevel=0.0, segments=2, smooth=False):
    """One mesh for the near seat and, unless both is False, its twin for the far seat."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    if mat: me.materials.append(mat)
    if smooth: me.shade_smooth()
    made = []
    for turn in ((0, 1) if both else (0,)):
        o = bpy.data.objects.new(name + ('.far' if turn else ''), me); o['solid'] = 1
        o.rotation_euler.z = math.pi * turn
        bpy.context.collection.objects.link(o)
        if bevel:
            b = o.modifiers.new('Bevel', 'BEVEL'); b.width = bevel; b.segments = segments; b.limit_method = 'ANGLE'
            b.harden_normals = False
        made.append(o)
    return made

def prism(outline, z0, z1, inset=0.0):
    """Vertices and faces of an upright block over an outline; inset narrows its top."""
    n = len(outline); c = sum((Vector(p) for p in outline), Vector((0, 0))) / n
    top = [Vector(p) + (c - Vector(p)).normalized() * inset for p in outline]
    v = [(p[0], p[1], z0) for p in outline] + [(p.x, p.y, z1) for p in top]
    f = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return v, f

def box(cx, cy, w, d, turn=0.0, cut=0.0):
    a, b = w / 2, d / 2
    p = [(-a, -b), (a, -b), (a, b), (-a, b)] if not cut else [(-a + cut, -b), (a - cut, -b), (a, -b + cut), (a, b - cut), (a - cut, b), (-a + cut, b), (-a, b - cut), (-a, -b + cut)]
    c, s = math.cos(turn), math.sin(turn)
    return [(cx + x * c - y * s, cy + x * s + y * c) for x, y in p]

def ring(cx, cy, rx, ry, n, phase=0.0):
    return [(cx + math.cos(phase + i * math.tau / n) * rx, cy + math.sin(phase + i * math.tau / n) * ry) for i in range(n)]

def zones():
    """(kind, x, y, plate width, plate depth, slab width, slab depth) of the near seat."""
    z = [('unit', k * COLUMN, -UNIT_ROW, 1.578, 1.56, 1.20, 1.20) for k in range(-2, 3)]
    z += [('back', k * COLUMN, -BACK_ROW, 1.578, 1.34, 1.18, .93) for k in range(-2, 3)]
    return z + [('field', FIELD_ZONE.x, FIELD_ZONE.y, 1.04, 1.34, 1.01, 1.02)]

def pierce(objects):
    """Open the four pits in a floor or a joining stone."""
    if 'Pit cutter' not in bpy.data.objects:
        for k, (at, r) in enumerate(((GRAVE, .372), (EXILE, .302), (-GRAVE, .372), (-EXILE, .302))):
            v, f = prism(ring(at.x, at.y, r, r, 48), -3, 1)
            o = add('Pit cutter' + (f'.{k}' if k else ''), v, f, None, both=False)[0]
            o.hide_render = o.hide_viewport = True
    for o in objects:
        for c in [c for c in bpy.data.objects if c.name.startswith('Pit cutter')]:
            m = o.modifiers.new('Pit', 'BOOLEAN'); m.object = c; m.operation = 'DIFFERENCE'; m.solver = 'EXACT'

def tube(name, cx, cy, profile, n, mat, phase=0.0, smooth=False, bevel=0.0):
    """A turned part: profile is a list of (radius, height) from the outside in."""
    v, f = [], []
    for r, h in profile: v += [(x, y, h) for x, y in ring(cx, cy, r, r, n, phase)]
    for k in range(len(profile) - 1):
        for i in range(n): f.append((k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i))
    return add(name, v, f, mat, smooth=smooth, bevel=bevel)

def camera(scene):
    cam = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))
    scene.collection.objects.link(cam); scene.camera = cam
    cam.location = (0, AIM - FAR * math.cos(TILT), FAR * math.sin(TILT))
    cam.rotation_euler = (math.pi / 2 - TILT, 0, 0)
    cam.data.sensor_fit = 'VERTICAL'
    cam.data.angle = 2 * math.atan(540 * MARGIN / FOCAL)
    cam.data.clip_end = 200
    return cam

def seen(x, y, h=0.0):
    """Where a point of the table falls in a 1920x1080 picture."""
    d = Vector((x, y - AIM + FAR * math.cos(TILT), h - FAR * math.sin(TILT)))
    depth = d.y * math.cos(TILT) - d.z * math.sin(TILT)
    return 960 + FOCAL * d.x / depth, 540 - FOCAL * (d.y * math.sin(TILT) + d.z * math.cos(TILT)) / depth

def device(scene):
    p = bpy.context.preferences.addons['cycles'].preferences
    api = os.environ.get('FIELD_API', 'CUDA')                 # OptiX compiles the edge-wear shader for minutes first
    p.compute_device_type = api; p.get_devices()
    want = os.environ.get('FIELD_GPU', '2060')               # the second card: the first one draws the desktop
    for d in p.devices: d.use = d.type == api and want in d.name
    scene.cycles.device = 'GPU' if any(d.use for d in p.devices) else 'CPU'

def options(name):
    """Arguments after --: <folder> [size] [samples] [final]. Without 'final' rings and stands are part of the picture."""
    a = sys.argv[sys.argv.index('--') + 1:]
    folder = os.path.abspath(a[0]); os.makedirs(folder, exist_ok=True)   # Blender reads a relative path from the drive's root
    return os.path.join(folder, name), float(a[1]) if len(a) > 1 else .3, int(a[2]) if len(a) > 2 else 16, 'final' in a

def shoot(scene, out, samples=128, size=1.0):
    """Render <out>.png and write <out>.rel: a coarse grid of the table position behind the picture."""
    device(scene); cam = camera(scene); settle()
    r = scene.render
    r.resolution_x, r.resolution_y = int(1920 * MARGIN * SCALE), int(1080 * MARGIN * SCALE)
    r.resolution_percentage = int(100 * size)
    c = scene.cycles
    c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .02
    c.use_denoising = True; c.max_bounces = 6
    r.image_settings.media_type = 'IMAGE'; r.image_settings.file_format = 'PNG'; r.image_settings.color_depth = '8'
    r.filepath = out + '.png'
    bpy.ops.render.render(write_still=True); say('picture')
    relief(scene, out + '.rel'); say('relief')
    halves(out)

def cutout(scene, out, middle, reach, samples=128, size=1.0, fine=0):
    """Render only the part of the picture around a place, transparent around it, for both seats.

    Everything that belongs to the piece must exist already; ground, side walls and plinths only catch
    its shadow, hide it and shade it, as they do in every field. Same view transform as shoot().
    <out>-near.piece and <out>-far.piece: raw deflate of a header (x, y, width, height in picture pixels from
    the top left; first column, first row, columns, rows of the relief), the relief and the RGBA rows from the top.
    With `fine` the relief has a grid of its own, that many picture pixels apart, over exactly this piece; its first column and row are -1."""
    import zlib
    device(scene); camera(scene); r = scene.render; c = scene.cycles
    r.film_transparent = True; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True; c.max_bounces = 6
    r.resolution_x, r.resolution_y, r.resolution_percentage = int(1920 * MARGIN * SCALE), int(1080 * MARGIN * SCALE), round(100 * size)
    r.image_settings.media_type = 'IMAGE'; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '8'
    r.use_border = True; r.use_crop_to_border = True
    for o in bpy.data.objects:
        if o.type != 'CAMERA' and o.name != 'Sun': o['part'] = 'pit' if middle[0] > 0 else 'stand'
    earth = material('Earth', color=(.16, .15, .14, 1))      # a white ground would light the wall so much that a piece seems to darken it
    v, f = prism(box(0, 0, 90, 70), -1, FLOOR); around = add('Catcher soil', v, f, earth, both=False); pierce(around)
    v, f = prism(box((WALL_IN + WALL_OUT) / 2, 0, WALL_OUT - WALL_IN, 7), FLOOR - .3, WALL_TOP); around += add('Catcher', v, f, earth)
    plinths(earth); around += [o for o in bpy.data.objects if o.name.startswith('Plinth')]
    settle()
    for o in around: o.is_shadow_catcher = True; o['solid'] = 0
    W, H = r.resolution_x * r.resolution_percentage // 100, r.resolution_y * r.resolution_percentage // 100
    for name, turn in (('near', 1), ('far', -1)):
        spots = [seen(middle[0] * turn + dx, middle[1] * turn + dy, h) for dx in (-reach, reach) for dy in (-reach, reach) for h in (0, .8)]
        x = [(a - 960 + 960 * MARGIN) * SCALE * size for a, _ in spots]; y = [(b - 540 + 540 * MARGIN) * SCALE * size for _, b in spots]
        x0, x1, y0, y1 = max(0, int(min(x))), min(W, int(max(x))), max(0, int(min(y))), min(H, int(max(y)))
        r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = (x0 + .5) / W, (x1 + .5) / W, (H - y1 + .5) / H, (H - y0 + .5) / H   # Blender cuts off fractions
        r.filepath = f'{out}-{name}.png'; bpy.ops.render.render(write_still=True); say(name)
        im = bpy.data.images.load(r.filepath); w, h = im.size; assert (w, h) == (x1 - x0, y1 - y0), (w, h, x1 - x0, y1 - y0)
        px = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(px)
        px = px.reshape(h, w, 4)[::-1].copy(); px[..., :3] *= pool(w, h, x0, y0, W, H)[..., None]
        px = (np.clip(px, 0, 1) * 255 + .5).astype(np.uint8)
        i0, j0, grid = window(scene, x0 / W, y0 / H, (x0 + w) / W, (y0 + h) / H, around, (round(w / fine), round(h / fine)) if fine else None)
        z = zlib.compressobj(9, zlib.DEFLATED, -15)
        head = struct.pack('<8i', x0, y0, w, h, i0, j0, grid.shape[1], grid.shape[0])
        open(f'{out}-{name}.piece', 'wb').write(z.compress(head + grid.tobytes() + px.tobytes()) + z.flush())

STEP = 10
def grid_size(): return int(1920 * MARGIN * SCALE / STEP) + 1, int(1080 * MARGIN * SCALE / STEP) + 1
def ray(i, row):
    nx, ny = grid_size(); u, v = (i / (nx - 1) - .5) * 1920 * MARGIN / FOCAL, (.5 - row / (ny - 1)) * 1080 * MARGIN / FOCAL
    return (Vector((0, math.cos(TILT), -math.sin(TILT))) + Vector((u, 0, 0)) + Vector((0, math.sin(TILT), math.cos(TILT))) * v).normalized()
EYE = Vector((0, AIM - FAR * math.cos(TILT), FAR * math.sin(TILT)))
def solids(skip=('Bricks', 'Catcher', 'Catcher soil', 'Soil', 'Water'), only=None):
    """One search tree over the masonry. Plants and paving do not matter: nothing ever lies behind them."""
    dg = bpy.context.evaluated_depsgraph_get(); v, f = [], []
    for o in only or bpy.data.objects:
        if not only and (o.type != 'MESH' or not o.get('solid') or o.hide_render or o.name.split('.')[0] in skip): continue
        e = o.evaluated_get(dg); me = e.to_mesh(); n = len(v); w = o.matrix_world
        v += [w @ q.co for q in me.vertices]; f += [[i + n for i in q.vertices] for q in me.polygons]; e.to_mesh_clear()
    return BVHTree.FromPolygons(v, f)

def window(scene, x0, y0, x1, y1, around, own=None):
    """Relief of one part of the picture. Where the piece has nothing, or ground, wall or plinth hide it, the height is 99."""
    tree, cover = solids(), solids(only=around); nx, ny = grid_size()
    i0, i1, j0, j1 = math.ceil(x0 * (nx - 1)), math.floor(x1 * (nx - 1)), math.ceil(y0 * (ny - 1)), math.floor(y1 * (ny - 1))
    across, down = range(i0, i1 + 1), range(j0, j1 + 1)
    if own: across, down = np.linspace(x0, x1, own[0]) * (nx - 1), np.linspace(y0, y1, own[1]) * (ny - 1); i0 = j0 = -1
    g = np.zeros((len(down), len(across), 3), np.float32)
    for b, j in enumerate(down):
        for a, i in enumerate(across):
            at, _, _, far = tree.ray_cast(EYE, ray(i, j)); near = cover.ray_cast(EYE, ray(i, j))[3]
            g[b, a] = (at.x, at.z, at.y) if at and (near is None or far < near) else (0, 99, 0)
    return i0, j0, g

def pool(w, h, x0=0, y0=0, W=None, H=None):
    """How bright each pixel is: the middle of the table is in the light, its ends and the corners fall away. Rows from the top."""
    W, H = W or w, H or h
    u = ((np.arange(w) + x0 + .5) / W - .5) * 1920 * MARGIN / FOCAL; v = (.5 - (np.arange(h) + y0 + .5) / H) * 1080 * MARGIN / FOCAL
    dy, dz = math.cos(TILT) + v * math.sin(TILT), -math.sin(TILT) + v * math.cos(TILT)
    far = -EYE.z / dz; x = u[None, :] * far[:, None]; y = np.broadcast_to((EYE.y + dy * far)[:, None], x.shape)
    r = np.sqrt((x / 8.6) ** 2 + (y / 6.4) ** 2); t = np.clip((r - .12) / 1.0, 0, 1)
    return (1.08 - .36 * t * t * (3 - 2 * t)).astype(np.float32)

def halves(out, quality=92):
    """<out>-near.jpg and <out>-far.jpg, cut at the seam."""
    im = bpy.data.images.load(out + '.png'); w, h = im.size
    px = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(h, w, 4)
    px[..., :3] *= pool(w, h)[::-1, :, None]; np.clip(px, 0, 1, px)
    cut = round((1 - (seen(0, 0)[1] - 540 + 540 * MARGIN) / (1080 * MARGIN)) * h)   # rows from the bottom
    for name, part in (('near', px[:cut]), ('far', px[cut:])):
        o = bpy.data.images.new(name, w, part.shape[0]); o.pixels.foreach_set(part.ravel())
        o.file_format = 'JPEG'; o.filepath_raw = f'{out}-{name}.jpg'; o.save(quality=quality)

def relief(scene, path):
    """Header: columns, rows, picture width and height. Then x, height, z of the table behind each grid point, rows from the top of the picture."""
    tree = solids(); nx, ny = grid_size(); grid = np.zeros((ny, nx, 3), np.float32)
    for j in range(ny):
        for i in range(nx):
            d = ray(i, j); at = tree.ray_cast(EYE, d)[0]
            soil = EYE + d * ((LAND - EYE.z) / d.z)
            if abs(soil.x) < WALL_IN + .2 and abs(soil.y) < END_IN + .2: soil = EYE + d * ((FLOOR - EYE.z) / d.z)
            if at is None or at.z < soil.z: at = soil                  # what lies under the ground is hidden
            grid[j, i] = at.x, at.z, at.y
    with open(path, 'wb') as f: r = scene.render; k = r.resolution_percentage / 100; f.write(struct.pack('<4i', nx, ny, int(r.resolution_x * k), int(r.resolution_y * k))); f.write(grid.astype(np.float16).tobytes())

def settle():
    """Lift what lies outside the wall to LAND, pits and stands to their own heights. Skirts stay on the ground."""
    from collections import defaultdict
    table = {'Plate', 'Slab', 'Wall', 'Blocks', 'Rubble', 'Plinth', 'Seam', 'Catcher', 'Pit cutter'}
    beyond = lambda x, y: abs(x) > WALL_OUT - .02 or abs(y) > END_OUT - .02
    done = set()
    for o in list(bpy.data.objects):
        name = o.name.split('.')[0]
        if name in table or name.startswith('Pit cutter') or o.type in ('CAMERA',) or o.name == 'Sun': continue
        x, y, _ = o.location; own = o.get('part') or ('pit' if name.startswith(('Pit', 'Yoke')) else 'stand' if name.startswith('Base') and name in ('Base', 'Base top') else None)
        if own:                                                      # a piece of a ring or a stand
            by = PIT_RISE if own == 'pit' else MATE_RISE
            if o.type != 'MESH' or abs(x) + abs(y) > .01:
                o.location.z += by; continue
            if o.data in done: continue
            done.add(o.data)
            for q in o.data.vertices:
                if q.co.z > FLOOR + .005: q.co.z += by
            continue
        if o.type != 'MESH' or abs(x) + abs(y) > .01 or o.data.users > 2:
            if beyond(x, y): o.location.z += LAND - FLOOR
            continue
        if o.data in done: continue
        done.add(o.data); me = o.data; n = len(me.vertices)
        if n < 40:                                                   # a slab of ground: cut it where the wall hides the step
            bm = bmesh.new(); bm.from_mesh(me)
            for co, no in [((s * (e + d), 0, 0), (1, 0, 0)) for s in (1, -1) for e, d in ((WALL_IN, .1), (WALL_IN, .3))] + [((0, s * (END_IN + d), 0), (0, 1, 0)) for s in (1, -1) for d in (.1, .3)]:
                bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no)
            bm.to_mesh(me); bm.free(); n = len(me.vertices)
        a = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', a); a = a.reshape(-1, 3)
        # Sheets of ground bend under the wall. A loose piece moves as a whole, and one that belongs to the wall stays.
        e = np.empty(len(me.edges) * 2, np.int64); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); label = np.arange(n)
        for _ in range(80):
            low = np.minimum(label[e[:, 0]], label[e[:, 1]]); new = label.copy()
            np.minimum.at(new, e[:, 0], low); np.minimum.at(new, e[:, 1], low)
            if (new == label).all(): break
            label = new
        lo, hi = np.full((n, 3), 1e9), np.full((n, 3), -1e9); np.minimum.at(lo, label, a); np.maximum.at(hi, label, a)
        lo, hi = lo[label], hi[label]; mid, size = np.abs(lo + hi) / 2, hi - lo
        flat, sheet = size[:, 2] < .09, (size[:, :2] > 3).any(1)
        up = np.where(sheet, (np.abs(a[:, 0]) > WALL_IN + .2) | (np.abs(a[:, 1]) > END_IN + .2),
                      (mid[:, 0] > np.where(flat, WALL_IN + .25, WALL_OUT - .02)) | (mid[:, 1] > np.where(flat, END_IN + .25, END_OUT - .02)))
        a[up, 2] += LAND - FLOOR; me.vertices.foreach_set('co', a.ravel()); me.update()

# Parts every field shares ------------------------------------------------------------------

def tiles(plate, slab, cut=.17, shape=None):
    """Zone plates in a grid with raised slabs. shape(kind, x, y, w, d) may give another outline for a slab."""
    seats = zones()
    for kind, x, y, pw, pd, sw, sd in seats:
        v, f = prism(box(x, y, pw - .03, pd - .03), FLOOR - .1, -.055, .012)
        add('Plate', v, f, plate, bevel=.012)
        o = shape(kind, x, y, sw, sd) if shape else box(x, y, sw, sd, 0, min(sw, sd) * cut * 1.7)
        v, f = prism(o, -.06, 0, .022)
        add('Slab', v, f, slab, bevel=.014, segments=3)
    for x in (-COLUMN, COLUMN):                                   # the two shared zones lie across the seam
        v, f = prism(box(x, 0, 1.57, 1.68), FLOOR - .1, -.055, .012); add('Plate', v, f, plate, both=False, bevel=.012)
        o = shape('duo', x, 0, 1.24, 1.24) if shape else box(x, 0, 1.24, 1.24, 0, .36)
        v, f = prism(o, -.06, 0, .022); add('Slab', v, f, slab, both=False, bevel=.014, segments=3)

def wall(mat, block=.62, wobble=.03, top=WALL_TOP, step=True):
    """A low wall of separate blocks: both sides, and the end behind the back row."""
    mid, w = (WALL_IN + WALL_OUT) / 2, WALL_OUT - WALL_IN
    def lay(x0, y0, x1, y1, w=w):
        run = math.hypot(x1 - x0, y1 - y0); n = max(1, round(run / block)); t = math.atan2(y1 - y0, x1 - x0)
        for k in range(n):
            a = (k + .5) / n; j = random.uniform
            v, f = prism(box(x0 + (x1 - x0) * a + j(-1, 1) * wobble, y0 + (y1 - y0) * a + j(-1, 1) * wobble, run / n - .02, w * j(.94, 1.06), t + j(-1, 1) * wobble), FLOOR - .3, top + j(-.05, .04), .02)
            add('Wall', v, f, mat, bevel=.03, segments=3)
    for k in (-1, 1):
        if step: lay(k * mid, 0, k * mid, -2.5); lay(k * (mid - .13), -2.5, k * (mid - .13), -4.3, w + .26)   # it steps inwards before the plinth
        else: lay(k * mid, 0, k * mid, -4.3)
    e = (END_IN + END_OUT) / 2
    lay(-4.1, -e, 4.1, -e)

def plinths(mat):
    """The two thick stones the decks lie on, over the wall's corners."""
    for at, turn in ((MAIN, -1), (EXTRA, 1)):
        c, s = math.cos(LEAN * -turn), math.sin(LEAN * -turn)
        out = [(at.x + x * c - y * s, at.y + x * s + y * c) for x, y in box(0, 0, 1.31, 1.95, 0, .1)]
        v, f = prism(out, FLOOR - .3, PLINTH, .02)
        add('Plinth', v, f, mat, bevel=.03, segments=3)

def pits(stone, glyph, dark):
    """Graveyard and banished pits, joined by one piece of masonry."""
    v, f = prism([(4.52, -2.1), (4.92, -1.12), (5.8, -1.05), (5.8, -3.35), (5.1, -3.35)], FLOOR - .1, .02, .03)
    pierce(add('Yoke', v, f, stone, bevel=.03))
    for at, outer, hole in ((GRAVE, .69, .37), (EXILE, .51, .30)):
        tube('Pit', at.x, at.y, [(outer, FLOOR - .1), (outer, .02), (outer * .97, .05)], 12, stone, bevel=.0)
        tube('Pit band', at.x, at.y, [(outer * .97, .05), (hole * 1.28, .15)], 12, glyph)
        tube('Pit lip', at.x, at.y, [(hole * 1.28, .15), (hole * 1.08, .16), (hole, .12)], 48, stone, smooth=True)
        tube('Pit hole', at.x, at.y, [(hole, .12), (hole, -.8), (.001, -.8)], 48, dark)

def mate_base(mat, inlay=None, size=2.0):
    v, f = prism(box(MATE.x, MATE.y, size, size, 0, .16), FLOOR - .2, .06, .05); add('Base', v, f, mat, bevel=.04, segments=3)
    v, f = prism(box(MATE.x, MATE.y, size * .74, size * .74, 0, .12), .05, .12, .03); add('Base top', v, f, inlay or mat, bevel=.02)

def seam(mat, wide=.19):
    """A raised bar from one edge of the picture to the other; it stops at the two shared zones and climbs over the wall."""
    a, b = COLUMN - .80, COLUMN + .80; ends = [(-a, a, .02), (b, WALL_IN, .02), (-WALL_IN, -b, .02), (WALL_IN, WALL_OUT, WALL_TOP + .05), (-WALL_OUT, -WALL_IN, WALL_TOP + .05), (WALL_OUT, 14, LAND + .06), (-14, -WALL_OUT, LAND + .06)]
    for x0, x1, top in ends:
        for y, w, h in ((0, wide, top), (0, wide * .28, top + .012)):
            v, f = prism(box((x0 + x1) / 2, y, x1 - x0, w), FLOOR - .1, h, .012); add('Seam', v, f, mat, both=False, bevel=.01)

def sun(scene, strength=3.4, color=(1, .95, .86), sky=(.42, .5, .62), sky_strength=.55, angle=(34, -30, 0), soft=5):
    """Every field and every piece keeps this angle, or the shadows of rings and stands would disagree."""
    l = bpy.data.objects.new('Sun', bpy.data.lights.new('Sun', 'SUN'))
    l.data.energy = strength; l.data.color = color; l.data.angle = math.radians(soft)
    l.rotation_euler = [math.radians(a) for a in angle]
    scene.collection.objects.link(l)
    w = bpy.data.worlds.new('World'); scene.world = w; w.use_nodes = True
    b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (*sky, 1); b.inputs[1].default_value = sky_strength
