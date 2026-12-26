"""Meme things for the field: toys in glossy vinyl, and flat drawings (art/*.svg, made into PNG by draw.mjs) laid on them."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from paint import *

ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'art')
UP = math.radians(66.89)                                         # how steeply the camera looks down
FACE = Matrix.Rotation(math.pi / 2 - UP, 3, 'X')                 # turns a thing that looks straight up so that it looks at the camera

def art(name):
    im = bpy.data.images.get(name + '.png') or bpy.data.images.load(os.path.join(ART, name + '.png')); im.alpha_mode = 'STRAIGHT'
    return im

def vinyl(name, colour, rough=.28, coat=.6, glow=0.0, metal=0.0, dirt=.35):
    """Smooth toy plastic with a clear coat; corners are darker, or a toy looks weightless."""
    def build(tree, b):
        g = Graph(tree); c = g.mix(g.ramp(g.corner(.12), .95, .4, (0, dirt)), rgb(colour), (.02, .0, .05, 1), 'MULTIPLY' if dirt > .8 else 'MIX')
        g.put(b.inputs['Base Color'], c); b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .06; b.inputs['Metallic'].default_value = metal
        if glow: b.inputs['Emission Color'].default_value = rgb(colour); b.inputs['Emission Strength'].default_value = glow
    return material(name, build, rough=rough)

def painted(name, picture, under=None, rough=.35, coat=.5, glow=0.0):
    """A drawing read through the mesh's own UV map. Where it is clear: the colour `under`, or nothing at all."""
    def build(tree, b):
        g = Graph(tree); t = g.node('ShaderNodeTexImage'); t.image = art(picture); t.extension = 'CLIP'
        g.put(t.inputs['Vector'], g.node('ShaderNodeUVMap').outputs[0])
        c = t.outputs['Color'] if under is None else g.mix(t.outputs['Alpha'], under if isinstance(under, tuple) else rgb(under), t.outputs['Color'])
        g.put(b.inputs['Base Color'], c)
        if under is None: g.put(b.inputs['Alpha'], t.outputs['Alpha'])
        if glow: g.put(b.inputs['Emission Color'], c); b.inputs['Emission Strength'].default_value = glow
        b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .08
    return material(name, build, rough=rough)

def lay_uv(me, u, v):
    """Give a mesh a UV map from two functions of a vertex."""
    layer = me.uv_layers.new(name='UVMap')
    for loop in me.loops: q = me.vertices[loop.vertex_index].co; layer.data[loop.index].uv = (u(q), v(q))

def sticker(name, picture, wide, thick=.012, rough=.4):
    """A flat die-cut drawing lying on the ground: only a sheet, its white border is drawn in the SVG."""
    im = art(picture); h = wide * im.size[1] / im.size[0]
    me = bpy.data.meshes.new(name); me.from_pydata([(-wide / 2, -h / 2, thick), (wide / 2, -h / 2, thick), (wide / 2, h / 2, thick), (-wide / 2, h / 2, thick)], [], [(0, 1, 2, 3)])
    me.materials.append(painted(name, picture, rough=rough)); lay_uv(me, lambda q: q.x / wide + .5, lambda q: q.y / h + .5)
    return me

def ball(name, picture, r=.6, under=0xffc928):
    """An emoji: a glossy ball with a face drawn on the side that looks at the camera (put it down without turning it).
    The drawing covers the disc one sees from the front, so draw it as the flat emoji."""
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=40, radius=r)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    lay_uv(me, lambda q: q.x / (2 * r) + .5 if q.z > 0 else 9, lambda q: q.y / (2 * r) + .5 if q.z > 0 else 9)
    me.transform((Matrix.Translation((0, 0, r * .96)) @ FACE.to_4x4()))
    me.materials.append(painted(name, picture, under, rough=.22, coat=.8)); me.shade_smooth()
    return me

def vivid(scene, strength=2.5, sky_strength=.75):
    """The light of the meme field: the usual film curve washes out saturated colours, so this one has none."""
    scene.view_settings.view_transform = 'Standard'
    sun(scene, strength, (1, .97, .92), (.66, .62, .88), sky_strength)
