"""Build each double envelope as one Draco primitive with an animated shape key."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from studio import *
import numpy as np

DEST = ROOT/'src/three/theater'
N = 2048
PALETTES = [
    [( .037,.52,.30),(.37,.86,.58),(.12,.73,.39),(.68,.96,.83),(.03,.48,.34)],
    [(.98,.23,.14),(.96,.54,.39),(1,.69,.18),(1,.89,.61),(.92,.13,.084)],
]


def material(color, membrane):
    m = D.materials.new('Iridescent bilayer' if membrane else 'Hydrated interior')
    m.use_nodes = True
    t = m.node_tree
    bsdf = t.nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value = .24 if membrane else .52
    bsdf.inputs['Transmission Weight'].default_value = .6 if membrane else 0
    bsdf.inputs['IOR'].default_value = 1.33
    bsdf.inputs['Thin Film IOR'].default_value = 1.45
    noise = node(t, 'TexNoise')
    noise.location = (-1020,230)
    noise.inputs['Scale'].default_value = 9
    noise.inputs['Detail'].default_value = 5
    noise.inputs['Distortion'].default_value = .72
    height = node(t, 'MapRange')
    height.location = (-500,-380)
    height.inputs['From Min'].default_value = .25
    height.inputs['From Max'].default_value = .75
    height.inputs['To Min'].default_value = 300
    height.inputs['To Max'].default_value = 500
    t.links.new(noise.outputs[0], height.inputs[0])
    if membrane:
        t.links.new(height.outputs[0],bsdf.inputs['Thin Film Thickness'])
    col = ramp(t,noise.outputs[0],[(.12,[v*.38 for v in color]),(.52,color),
                                  (.75,[v*.56+.44 for v in color]),(.88,color)])
    col.node.location = (-760,270)
    t.links.new(col, bsdf.inputs['Base Color'])
    sheen = ramp(t,noise.outputs[0],[(.18,(.96,.23,.58)),(.42,(.36,.73,1)),
                                    (.58,(.39,1,.7)),(.79,(1,.74,.32))])
    sheen.node.location = (-760,-65)
    t.links.new(sheen if membrane else col, bsdf.inputs['Emission Color'])
    bsdf.inputs['Emission Strength'].default_value = .17 if membrane else .028
    return m


def bake(s, shell, name):
    pixels = {}
    targets = []
    for m in shell.data.materials:
        t = m.node_tree
        n = node(t,'TexImage')
        n.location = (420,280)
        t.nodes.active = n
        n.select = True
        targets.append(n)
    for layer in ['DIFFUSE','EMIT','AO']:
        im = D.images.new(name+'_'+layer, N, N, alpha=False, float_buffer=True)
        for target in targets:
            target.image = im
        s.cycles.samples = 12 if layer=='AO' else 1
        params = {'pass_filter':{'COLOR'}} if layer=='DIFFUSE' else {}
        b.ops.object.bake(type=layer, margin=8, margin_type='EXTEND', **params)
        data = np.empty(N*N*4, np.float32)
        im.pixels.foreach_get(data)
        rgb = data.reshape((-1,4))[:,:3].copy()
        print(layer, rgb.mean(axis=0),flush=True)
        assert rgb.max() > .001, layer
        pixels[layer] = rgb
        D.images.remove(im)
    for m, n in zip(shell.data.materials, targets):
        m.node_tree.nodes.remove(n)
    atlas = D.images.new(name+'-2k', N,N,alpha=False)
    # Compose in linear space. Convert to sRGB once, before writing byte-backed pixels.
    rgb = pixels['DIFFUSE']*(.26+.74*pixels['AO'])+pixels['EMIT']
    rgba = np.ones((N*N,4),np.float32)
    rgba[:,:3] = np.clip(np.where(rgb<.0031308,12.92*rgb,1.055*rgb**(1/2.4)-.055),0,1)
    atlas.pixels.foreach_set(rgba.ravel())
    atlas.filepath_raw = str(WORK/(name+'-atlas.png'))
    atlas.file_format = 'PNG'
    atlas.save()
    return atlas


def build(index):
    name = ['chloroplast','mitochondrion'][index]
    s = start()
    s.cycles.max_bounces = 4
    mats = [material(color,i in (0,2,4)) for i,color in enumerate(PALETTES[index])]
    meshes = envelope(index,mats)
    for o in meshes:
        o.select_set(True)
    b.context.view_layer.objects.active = shell = meshes[0]
    b.ops.object.join()
    shell.name = name
    atlas = bake(s,shell,name)
    shell.shape_key_add(name='Basis')
    wave = shell.shape_key_add(name='Membrane ripple')
    a,c,*_ = SIZE[index]
    for pt in wave.data:
        x,y,z = pt.co
        r = sqrt((x/a)**2+(y/c)**2)
        w = .012*sin(6*x+4*y)*cos(7*y-3*z)*min(1,max(0,(r-.85)*12))
        pt.co.x += w*x
        pt.co.y += w*y
        pt.co.z += w*(.12-z)
    s.frame_end = 97
    for frame, value in [(1,0),(49,1),(97,0)]:
        key(wave,'value',frame,value)
    camera((a*.52,-a*2.45,a*1.55),(0,0,.0),43)
    s.world.node_tree.nodes.get('Background').inputs[0].default_value = (.57,.78,.87,1)
    s.cycles.samples = 48
    s.cycles.use_denoising = True
    atlas.pack()
    atlas.use_fake_user = True
    b.ops.wm.save_as_mainfile(filepath=str(WORK/(name+'.blend')),compress=True)
    baked = D.materials.new('Diffuse + AO + emission')
    baked.use_nodes = True
    t = baked.node_tree
    source = node(t,'TexImage')
    source.image = atlas
    t.links.new(source.outputs[0],t.nodes.get('Principled BSDF').inputs['Base Color'])
    shell.data.materials.clear()
    shell.data.materials.append(baked)
    b.ops.export_scene.gltf(filepath=str(DEST/(name+'.glb')),export_format='GLB',
        use_selection=True,export_yup=True,export_materials='EXPORT',export_image_format='WEBP',
        export_image_quality=94,export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=7,export_draco_position_quantization=14,
        export_draco_texcoord_quantization=14,export_morph=True,export_morph_normal=True,
        export_animations=True,export_morph_animation=True,export_frame_range=True)


if __name__ == '__main__':
    for i in range(2):
        build(i)