"""Weathered materials shared by the fields. All of them read the place in metres, so no two tiles match."""
from rig import *

def rgb(h, a=1.0):
    """A colour as seen on screen, for a shader that works in linear light."""
    f = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
    return tuple(f(((h >> s) & 255) / 255) for s in (16, 8, 0)) + (a,)

class Graph:
    """Short names for the few nodes used here. Sockets are passed around as values."""
    def __init__(self, tree): self.t = tree; self.place = self.node('ShaderNodeNewGeometry').outputs['Position']
    def node(self, kind, **props):
        n = self.t.nodes.new(kind)
        for k, v in props.items(): setattr(n, k, v)
        return n
    def put(self, socket, value):
        if hasattr(value, 'links') or hasattr(value, 'is_linked'): self.t.links.new(value, socket)
        else: socket.default_value = value
    def noise(self, scale, detail=4, rough=.6, warp=0.0, stretch=None, seed=0.0):
        v = self.place
        if stretch or seed:
            m = self.node('ShaderNodeMapping'); self.put(m.inputs[0], v)
            m.inputs['Scale'].default_value = stretch or (1, 1, 1); m.inputs['Location'].default_value = (seed, seed * .7, 0); v = m.outputs[0]
        n = self.node('ShaderNodeTexNoise'); self.put(n.inputs['Vector'], v)
        n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail
        n.inputs['Roughness'].default_value = rough; n.inputs['Distortion'].default_value = warp
        return n.outputs['Fac'] if 'Fac' in n.outputs else n.outputs[0]
    def cracks(self, scale, width, warp=.25):
        """1 on thin broken lines."""
        w = self.node('ShaderNodeTexNoise'); self.put(w.inputs['Vector'], self.place); w.inputs['Scale'].default_value = scale * 2.2
        a = self.node('ShaderNodeVectorMath', operation='SCALE'); self.put(a.inputs[0], w.outputs['Color']); a.inputs['Scale'].default_value = warp
        b = self.node('ShaderNodeVectorMath', operation='ADD'); self.put(b.inputs[0], self.place); self.put(b.inputs[1], a.outputs[0])
        v = self.node('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE'); self.put(v.inputs['Vector'], b.outputs[0]); v.inputs['Scale'].default_value = scale
        return self.mul(self.ramp(v.outputs['Distance'], width, 0.0), self.ramp(self.noise(scale * .9, 2, seed=5), .5, .58))
    def ramp(self, value, a, b, to=(0.0, 1.0)):
        n = self.node('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); self.put(n.inputs[0], value)
        lo, hi = (a, b) if a < b else (b, a)
        n.inputs[1].default_value = lo; n.inputs[2].default_value = hi
        n.inputs[3].default_value, n.inputs[4].default_value = to if a < b else to[::-1]
        return n.outputs[0]
    def math(self, op, a, b):
        n = self.node('ShaderNodeMath', operation=op); self.put(n.inputs[0], a); self.put(n.inputs[1], b); return n.outputs[0]
    def mul(self, a, b): return self.math('MULTIPLY', a, b)
    def plus(self, a, b): return self.math('ADD', a, b)
    def mix(self, fac, a, b, blend='MIX'):
        n = self.node('ShaderNodeMix', data_type='RGBA', blend_type=blend)
        self.put(n.inputs[0], fac); self.put(n.inputs[6], a); self.put(n.inputs[7], b); return n.outputs[2]
    def each(self):
        """A number of its own for every loose piece, also inside a joined mesh."""
        return self.node('ShaderNodeNewGeometry').outputs['Random Per Island']
    def corner(self, reach): 
        """0 in crevices, 1 in the open."""
        n = self.node('ShaderNodeAmbientOcclusion', samples=4); n.inputs['Distance'].default_value = reach; return n.outputs['AO']
    def worn(self, radius):
        """1 on edges: where a rounded normal differs from the true one."""
        b = self.node('ShaderNodeBevel', samples=3); b.inputs[0].default_value = radius
        d = self.node('ShaderNodeVectorMath', operation='DOT_PRODUCT'); self.put(d.inputs[0], b.outputs[0]); self.put(d.inputs[1], self.node('ShaderNodeNewGeometry').outputs['Normal'])
        return self.ramp(d.outputs['Value'], .995, .9)
    def bump(self, bsdf, height, strength=.4, distance=.02):
        n = self.node('ShaderNodeBump'); n.inputs['Strength'].default_value = strength; n.inputs['Distance'].default_value = distance
        self.put(n.inputs['Height'], height); self.put(bsdf.inputs['Normal'], n.outputs[0])

def stone(name, base, dark, light, moss=None, mossy=.5, crack=.55, wear=.5, rough=.9, grain=9, vary=.16):
    def build(tree, b):
        g = Graph(tree)
        fine = g.noise(grain, 8, .65); broad = g.noise(1.15, 4, .55, .6)
        c = g.mix(g.ramp(broad, .38, .68), rgb(base), rgb(dark))
        c = g.mix(g.mul(g.ramp(fine, .5, .72), .55), c, rgb(light))
        c = g.mix(g.mul(g.ramp(fine, .46, .3), .4), c, rgb(dark))
        line = g.cracks(.85, .028)
        c = g.mix(g.mul(line, crack), c, rgb(dark), 'MULTIPLY')
        c = g.mix(g.mul(g.worn(.03), wear), c, rgb(light))
        c = g.mix(g.ramp(g.corner(.22), .95, .45, (0.0, .65)), c, rgb(dark), 'MULTIPLY')
        if moss:
            green = g.mix(g.noise(5, 5, seed=3), rgb(moss[0]), rgb(moss[1]))
            where = g.plus(g.ramp(g.noise(1.7, 6, .7, seed=9), .62 - .16 * mossy, .74 - .1 * mossy), g.mul(g.ramp(g.corner(.16), .9, .5), g.ramp(g.noise(3.1, 4, seed=2), .5 - .2 * mossy, .62)))
            c = g.mix(g.math('MINIMUM', g.mul(where, .82), .86), c, green)
        tone = g.ramp(g.each(), 0, 1, (1 - vary, 1 + vary * .6))
        k = g.node('ShaderNodeCombineColor'); [g.put(k.inputs[i], tone) for i in range(3)]
        c = g.mix(1.0, c, k.outputs[0], 'MULTIPLY')
        g.put(b.inputs['Base Color'], c)
        g.bump(b, g.math('SUBTRACT', g.mul(fine, .6), g.mul(line, .9)), .55, .02)
    return material(name, build, rough=rough)

def leaf(name, low, high, gloss=.55, through=.25):
    """Leaves: darker at the root of each plant, and a different green for every plant."""
    def build(tree, b):
        g = Graph(tree)
        c = g.mix(g.each(), rgb(low), rgb(high))
        c = g.mix(g.mul(g.noise(6, 3), .5), c, rgb(low))
        g.put(b.inputs['Base Color'], c)
        if 'Transmission Weight' in b.inputs: b.inputs['Subsurface Weight'].default_value = through; b.inputs['Subsurface Radius'].default_value = (.05, .08, .02); b.inputs['Subsurface Scale'].default_value = .4
    return material(name, build, rough=gloss)

def plain(name, colour, rough=.6, metal=0.0, glow=0.0):
    m = material(name, color=rgb(colour), rough=rough); b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Metallic'].default_value = metal
    if glow: b.inputs['Emission Color'].default_value = rgb(colour); b.inputs['Emission Strength'].default_value = glow
    return m

def mesh(name, verts, faces, mat, smooth=True):
    """A shape to be copied with put()."""
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.materials.append(mat)
    if smooth: me.shade_smooth()
    return me

def put(me, x, y, z=FLOOR, turn=0.0, size=1.0, tilt=(0, 0), both=False):
    for k in ((0, 1) if both else (0,)):
        o = bpy.data.objects.new(me.name, me); s = -1 if k else 1
        o.location = (x * s, y * s, z); o.rotation_euler = (tilt[0], tilt[1], turn + math.pi * k)
        o.scale = (size,) * 3 if not isinstance(size, tuple) else size
        bpy.context.collection.objects.link(o)

def blade(length, width, bend, n=5, fold=.25):
    """One leaf along +X that rises and falls; returns vertices and faces."""
    v, f = [], []
    for i in range(n + 1):
        t = i / n; w = width * math.sin(math.pi * min(1, t * .92 + .08)) ** .7
        x, z = length * t * (1 - .15 * bend * t), length * bend * (t - t * t * 1.15)
        v += [(x, -w, z + w * fold), (x, 0, z), (x, w, z + w * fold)]
        if i: k = 3 * i; f += [(k - 3, k, k + 1, k - 2), (k - 2, k + 1, k + 2, k - 1)]
    return v, f

def cluster(name, mat, count, length, width, bend, spread=.06, lift=(.2, .9), seed=1):
    """A plant made of leaves around one root."""
    r = random.Random(seed); v, f = [], []
    for k in range(count):
        a = k * 2.399 + r.uniform(-.3, .3); up = r.uniform(*lift); s = r.uniform(.7, 1.1)
        bv, bf = blade(length * s, width * s, bend * r.uniform(.7, 1.2)); base = len(v)
        for x, y, z in bv:
            x, z = x * math.cos(up) - z * math.sin(up) * .3 + spread, x * math.sin(up) + z
            v.append((x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a), z))
        f += [tuple(i + base for i in q) for q in bf]
    return mesh(name, v, f, mat)

def outside(x, y, gap=0.0):
    """True where nothing of the table lies: outside the wall, the plinths and both stands."""
    if abs(x) < WALL_OUT + gap and abs(y) < END_OUT + gap: return False
    for s in (1, -1):
        if max(abs(x - MATE.x * s), abs(y - MATE.y * s)) < 1.15 + gap: return False
        for p in (MAIN, EXTRA):
            if (Vector((x, y)) - p * s).length < 1.35 + gap: return False
    return True

def onscreen(x, y, edge=60):
    u, v = seen(x, y); return -edge - 240 < u < 2160 + edge and -edge - 135 < v < 1215 + edge

class Heap:
    """Many loose pieces in one mesh. A thousand separate objects take minutes to prepare."""
    def __init__(self): self.v, self.f, self.n = [], [], 0
    def lay(self, verts, faces, x=0, y=0, z=0, turn=0.0, tilt=(0, 0), size=1.0):
        a = np.asarray([tuple(p) for p in verts], np.float32) if not isinstance(verts, np.ndarray) else verts
        m = np.array(Matrix.Rotation(turn, 3, 'Z') @ Matrix.Rotation(tilt[1], 3, 'Y') @ Matrix.Rotation(tilt[0], 3, 'X'), np.float32)
        self.v.append(a @ m.T * size + np.array((x, y, z), np.float32))
        self.f += [tuple(i + self.n for i in q) for q in faces]; self.n += len(a)
    def shape(self, me, *at, **how):
        a = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', a)
        self.lay(a.reshape(-1, 3), [tuple(p.vertices) for p in me.polygons], *at, **how)
    def done(self, name, mat, bevel=0.0, smooth=False):
        if self.n: return add(name, np.concatenate(self.v).tolist(), self.f, mat, both=False, bevel=bevel, smooth=smooth)
