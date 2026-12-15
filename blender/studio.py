"""Native Blender geometry and look development. Z up, cut face z=.12."""
import bpy as b
import math, random
from pathlib import Path
from math import sin, cos, pi, tau, sqrt
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / 'release' / 'studio'
WORK.mkdir(exist_ok=True, parents=True)
SIZE = [(2.5, 1.35, .85, .915, .94, .965), (4.5, 1.7, 1.35, .89, .925, .947)]
rng = random.Random(42)
D = b.data
cache = {}


def start():
    b.ops.wm.read_factory_settings(use_empty=True)
    cache.clear()
    rng.seed(42)
    s = b.context.scene
    s.render.engine = 'CYCLES'
    p = b.context.preferences.addons['cycles'].preferences
    for device in ('OPTIX', 'CUDA', 'HIP', 'METAL'):
        try:
            p.compute_device_type = device
            p.refresh_devices()
        except (TypeError, RuntimeError):
            continue
        if any(d.type == device for d in p.devices):
            for d in p.devices:
                d.use = d.type == device
            s.cycles.device = 'GPU'
            break
    s.cycles.samples = 1
    s.cycles.use_auto_tile = False
    s.cycles.use_denoising = s.cycles.use_adaptive_sampling = False
    s.cycles.max_bounces = 0
    s.render.use_persistent_data = True
    s.render.resolution_x, s.render.resolution_y = 3840, 2160
    s.render.resolution_percentage = 100
    s.render.fps = 24
    s.frame_start, s.frame_end = 1, 144
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - Medium High Contrast'
    s.world = D.worlds.new('Aqueous')
    s.world.use_nodes = True
    return s


def node(tree, kind, **values):
    n = tree.nodes.new('ShaderNode' + kind)
    for key, val in values.items():
        setattr(n, key, val)
    return n


def ramp(tree, source, stops):
    n = node(tree, 'ValToRGB')
    r = n.color_ramp
    r.interpolation = 'EASE'
    r.elements.remove(r.elements[1])
    for i, (p, col) in enumerate(stops):
        stop = r.elements.new(p) if i else r.elements[0]
        stop.position = p
        stop.color = (*col, 1)
    tree.links.new(source, n.inputs[0])
    return n.outputs[0]


def pigment(name, base, rim, gain=1, grain=20):
    """Stylized radiance, continuous rim gradient and two spatial frequencies of grain."""
    m = D.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    link = t.links.new
    out = node(t, 'OutputMaterial')
    glow = node(t, 'Emission')
    link(glow.outputs[0], out.inputs[0])
    glow.inputs[1].default_value = gain
    if rim is None:
        glow.inputs[0].default_value = (*base, 1)
        return m
    geo = node(t, 'NewGeometry')
    facing = node(t, 'LayerWeight')
    facing.inputs['Blend'].default_value = .5
    edge = ramp(t, facing.outputs[1], [(0, base), (.44, [x*.46 for x in base]),
                  (.76, [x*.14 for x in base]), (.94, rim), (1, [x*2.8 for x in rim])])
    dot = node(t, 'VectorMath', operation='DOT_PRODUCT')
    link(geo.outputs['Normal'], dot.inputs[0])
    dot.inputs[1].default_value = (-.46, .52, .72)
    light = node(t, 'MapRange')
    link(dot.outputs[1], light.inputs[0])
    for i, v in enumerate([-.65, 1, .16, 1.65], 1):
        light.inputs[i].default_value = v
    noise = node(t, 'TexNoise')
    noise.inputs['Scale'].default_value = grain
    noise.inputs['Detail'].default_value = 3.5
    link(geo.outputs['Position'], noise.inputs[0])
    fleck = ramp(t, noise.outputs[0], [(.18,(.2,.38,.55)),(.51,(.84,1,.94)),(.72,(1.7,1.65,1.25)),(.81,(4,3,2.5))])
    for src in [fleck, light.outputs[0]]:
        mix = node(t, 'MixRGB', blend_type='MULTIPLY')
        mix.inputs[0].default_value = 1
        link(edge, mix.inputs[1])
        link(src, mix.inputs[2])
        edge = mix.outputs[0]
    link(edge, glow.inputs[0])
    # A sharp glint offset from the pole makes the particle surfaces readable in motion.
    spec = node(t, 'Math', operation='POWER')
    link(light.outputs[0], spec.inputs[0])
    spec.inputs[1].default_value = 16
    add = node(t, 'MixRGB', blend_type='ADD')
    add.inputs[0].default_value = .000056
    link(edge, add.inputs[1])
    link(spec.outputs[0], add.inputs[2])
    link(add.outputs[0], glow.inputs[0])
    return m


def obj(name, data=None, loc=(0, 0, 0), parent=None):
    o = D.objects.new(name, data)
    b.context.scene.collection.objects.link(o)
    o.parent = parent
    o.location = loc
    return o


def grid(name, f, u, v, mat, rect=(0, 0, 1, 1), reverse=False):
    me = D.meshes.new(name)
    verts = [f(i/u, j/v) for j in range(v+1) for i in range(u+1)]
    faces = []
    for j in range(v):
        for i in range(u):
            k = j*(u+1) + i
            quad = (k, k+1, k+u+2, k+u+1)
            faces.append(quad[::-1] if reverse else quad)
    me.from_pydata(verts, [], faces)
    me.materials.append(mat)
    uv = me.uv_layers.new()
    x, y, w, h = rect
    for loop in me.loops:
        j, i = divmod(loop.vertex_index, u+1)
        uv.data[loop.index].uv = (x+w*i/u, y+h*j/v)
    for p in me.polygons:
        p.use_smooth = True
    return obj(name, me)


def envelope(mito, mats):
    a, b_, c, r1, r2, r3 = SIZE[mito]
    end = math.asin(.12/c)
    k = cos(end)

    def belly(u, v):
        phi = -pi/2 + (pi/2+end)*v
        r = cos(phi)*(1+.007*sin(19*tau*u+10*v)*sin(15*v)*(1-v))
        return a*cos(tau*u)*r, b_*sin(tau*u)*r, c*sin(phi)

    result = [grid('Envelope', belly, 144, 40, mats[0], (.005,.005,.99,.45))]
    for i, (lo, hi, y, h) in enumerate([(.00001,r1,.47,.31),(r1,r2,.795,.055),
                                         (r2,r3,.865,.055),(r3,1,.935,.06)]):
        def face(u, v):
            r = k*(lo+v*(hi-lo))
            z = .12 + (.002 if not i else (.006 if i==2 else .032)*sin(pi*v))
            return a*r*cos(tau*u), b_*r*sin(tau*u), z
        result.append(grid(['Matrix', 'Inner membrane', 'Intermembrane space', 'Outer membrane'][i],
                           face, 144, 28 if i==0 else 10, mats[i+1], (.005,y,.99,h), True))
    return result


def bead(loc, radius, m, parent=None, detail=12, flat=False):
    key = (m.name, detail, flat)
    if key not in cache:
        def sphere(u, v):
            h = (v-.5)*pi
            r = cos(h)
            if flat:
                r = r**.36
            return cos(tau*u)*r, sin(tau*u)*r, sin(h)
        o = grid(m.name, sphere, detail, max(5,detail//2), m)
        cache[key] = o.data
        o.parent, o.location = parent, loc
    else:
        o = obj(m.name, cache[key], loc, parent)
    o.scale = radius if isinstance(radius, tuple) else (radius,)*3
    return o


def wire(points, radius, m, closed=False, parent=None):
    path = D.curves.new(m.name, 'CURVE')
    path.dimensions = '3D'
    path.bevel_depth = radius
    path.bevel_resolution = 3
    path.materials.append(m)
    spline = path.splines.new('POLY')
    spline.points.add(len(points)-1)
    for p, pt in zip(spline.points, points):
        p.co = (*pt, 1)
    spline.use_cyclic_u = closed
    return obj(m.name, path, parent=parent)


def key(o, prop, f, val):
    setattr(o, prop, val)
    o.keyframe_insert(data_path=prop, frame=f)


def camera(pos, target, lens):
    cam = obj('Camera', D.cameras.new('Macro'), pos)
    b.context.scene.camera = cam
    cam.data.clip_start = .005
    cam.data.lens = lens
    cam.rotation_euler = (Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    return cam