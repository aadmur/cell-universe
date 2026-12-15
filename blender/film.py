"""blender -b -t 8 -P blender/film.py -- preview | all | 1 2 3 4 5 | panorama"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from studio import *


def palette(mito):
    global jade, mint, honey, ice, red, sun, deep, pearl
    jade = pigment('Chlorophyll', (.022,.39,.16), (.36,1,.54), 1.24, 55)
    mint = pigment('Light harvest', (.16,.76,.41), (.85,1.65,.63), 1.55, 36)
    red = pigment('Coral', (.93,.14,.072), (1.7,.62,.32), 1.3, 28)
    honey = pigment('Amber', (1,.46,.075), (1.4,1,.5), 1.6, 42)
    ice = pigment('Phosphate', (.023,.46,.68), (.39,1.4,1.5), 1.24, 28)
    pearl = pigment('Opal', (.64,.84,.78), (1.2,1.6,1.8), 1, 21)
    sun = pigment('Light', (1,.66,.23), None, 6)
    deep = pigment('Interior', (.094,.015,.04) if mito else (.005,.089,.124),
                   (.85,.12,.1) if mito else (.012,.35,.37), .72, 9)
    t = b.context.scene.world.node_tree
    coord = node(t,'TexCoord')
    noise = node(t,'TexNoise')
    noise.inputs['Scale'].default_value = 3.5
    t.links.new(coord.outputs['Normal'],noise.inputs[0])
    back = ramp(t,noise.outputs[0],[(.27,(.001,.004,.02)),(.49,(.006,.026,.058)),
                (.73,(.33,.035,.035) if mito else (.02,.23,.24))])
    t.links.new(back, t.nodes.get('Background').inputs[0])


def soup(mito, size):
    field = obj('Suspension')
    for i in range(1350):
        x,y,z = [rng.uniform(-1,1)*size for j in range(3)]
        if abs(y)<size*.32 and abs(z)<.61 and abs(x)<size*.6:
            continue
        bead((x,y,z),size*rng.uniform(.00038,.0026),[honey if mito else ice,pearl,sun,deep,deep][i%5],field,6)
    for i in range(27):
        bead((size*rng.uniform(-2,2),size*rng.uniform(.8,2),size*rng.uniform(-2,.8)),
             size*rng.uniform(.009,.035),deep,detail=24)
    key(field,'location',1,(0,0,0))
    key(field,'location',144,(.14,0,.19))


def inside(mito):
    a, c, _, r, *_ = SIZE[mito]
    skin = pigment('Envelope film', (.56,.048,.025) if mito else (.014,.28,.23),
                   (1,.26,.11) if mito else (.06,.92,.88), 1, 13)
    envelope(mito,[skin,deep,honey if mito else mint,deep,red if mito else ice])
    for i in range(1750):
        angle = rng.random()*tau
        k = sqrt(rng.random())*(r-.018)
        rad = rng.uniform(.003,.013)
        bead((a*cos(angle)*k,c*sin(angle)*k,.123+rad),rad,
             rng.choice([honey if mito else mint,pearl,deep,deep,deep,ice]),detail=8)
    for i in range(2):
        x,y = [(2.7,-.7),(-3.25,.65)][i] if mito else [(1.55,-.8),(-1.9,.2)][i]
        for j in range(2):
            pts = []
            for n in range(240):
                t = n*tau/240
                w = .157 + .013*cos(13*t+pi*j)+.016*sin(5*t)
                pts.append((x+w*cos(t),y+w*sin(t),.186+.024*sin(3*t)+.013*sin(13*t+pi*j)))
            wire(pts,.007,ice if mito else red,True)
    if mito:
        for n in range(6):
            x, side = n-2.5, (-1)**n
            edge = c*sqrt(.9**2-(x/a)**2)*side
            tip = -side*(.36+.2*sin(n*.96))
            pts = []
            for j in range(101):
                t = j/100
                bend = sin(pi*t)**.48
                pts.append((x-.22*math.copysign(abs(cos(pi*t))**.42,cos(pi*t))+.03*sin(3*pi*t),
                            edge+(tip-edge)*bend,.135+(.31+.09*cos(4*pi*t))*bend))
            for j in range(5):
                wire([(x,y,.12+(z-.12)*(.2+j*.2)) for x,y,z in pts], .082, honey if j==4 else red)
            for x,y,z in pts[4:-4:3]:
                bead((x,y,z+.078),.04,pearl)
    else:
        spots = [(-1.75,.38,8),(-1.1,-.36,9),(-.5,.4,8),(.1,-.34,14),(.72,.36,9),(1.32,-.38,8),(1.85,.3,7)]
        for i,(x,y,h) in enumerate(spots):
            if i:
                X,Y,_ = spots[i-1]
                for j in [1,3,6]:
                    o = bead(((x+X)/2,(y+Y)/2,.136+j*.023),(.51,.057,.006),jade,detail=32,flat=True)
                    o.rotation_euler.z = math.atan2(y-Y,x-X)
            for j in range(h):
                z = .133+j*.023
                bead((x,y,z),(.2,.2,.0095),jade,detail=64,flat=True)
                wire([(x+.195*cos(t*tau/72),y+.195*sin(t*tau/72),z+.006) for t in range(72)],.0027,mint,True)
                for k in range(24):
                    t = rng.random()*tau
                    bead((x+.199*cos(t),y+.199*sin(t),z),.0044,honey if k%7==0 else mint,detail=6)
            for j in range(160):
                t = rng.random()*tau
                r = .185*sqrt(rng.random())
                bead((x+r*cos(t),y+r*sin(t),z+.009),rng.uniform(.003,.008),rng.choice([jade,jade,mint,ice]))
        for x,y in [(-1.3,-.78),(.9,.85)]:
            bead((x,y,.184),(.236,.14,.098),pearl,detail=44)


def membrane(atp):
    tails = {}
    for mat in (jade,mint):
        path = D.curves.new('Hydrophobic tails', 'CURVE')
        path.dimensions = '3D'
        path.bevel_depth = .014
        path.bevel_resolution = 1
        path.materials.append(mat)
        tails[mat] = obj('Hydrophobic tails', path)
    for i in range(-34,35):
        for j in range(-11 if atp else -2,16):
            x,y = i*.13,j*.114
            if j%2:
                x += .065
            if atp and x*x+y*y<.36:
                continue
            if not atp and min((x-c)**2+(y-.2)**2 for c in [-1.8,0,1.8])<.19:
                continue
            z = .069*sin(3*x+2*y)
            for d in (-1,1):
                p = (x,y,z+d*(.28+rng.uniform(-.018,.018)))
                bead(p,.062,rng.choice([jade,ice,ice]) if d==1 else ice,detail=12)
                for t in (-1,1):
                    spline = tails[jade if d>0 else mint].data.splines.new('POLY')
                    spline.points.add(2)
                    spline.points[0].co = (x+.024*t,y,p[2],1)
                    spline.points[1].co = (x+.034*t,y+.019,z+d*.12,1)
                    spline.points[2].co = (x+.024*t,y-.01,z+d*.023,1)
    if not atp:
        for x in [-1.8,0,1.8]:
            for i in range(19):
                t = i*2.4
                r = .086*sqrt(i)
                o = bead((x+r*cos(t),.2+r*sin(t),.04),(.115,.11,rng.uniform(.46,.63)),
                         [red,honey,pearl][i%3],detail=24,flat=True)
                o.rotation_euler.y = .12*sin(t)
            for i in range(3):
                o = bead((x-.13+.13*i,.17,.64),.062,sun)
                key(o,'location',1,o.location.copy())
                key(o,'location',144,(x-.13+.13*i,.17,1.8+.29*i))
        return
    rotor = obj('c ring and central stalk')
    for f in (1,144):
        key(rotor,'rotation_euler',f,(0,0,(f-1)*tau*1.75/143))
    for i in range(14):
        t = i*tau/14
        bead((.425*cos(t),.425*sin(t),0),(.103,.103,.407),honey if i%4 else red,rotor,24,True)
    bead((0,0,.54),(.135,.125,.74),honey,rotor,32,True)
    for k in (0,pi):
        wire([(.13*cos(t*.14+k),.13*sin(t*.14+k),.24+.017*t) for t in range(59)],.039,red,parent=rotor)
    for i in range(6):
        a = i*tau/6
        o = bead((.455*cos(a),.455*sin(a),1.5),(.334,.28,.51),red if i%2 else honey,detail=44)
        o.rotation_euler.z = a
        for n in range(55):
            t = rng.random()*tau
            v = rng.uniform(-1.3,1.3)
            bead((.455*cos(a)+.316*cos(t)*cos(v),.455*sin(a)+.286*sin(t)*cos(v),1.5+.49*sin(v)),
                 rng.uniform(.023,.065),red if i%2 else honey,detail=10)
    bead((-.59,0,.02),(.22,.23,.42),pearl,detail=32,flat=True)
    wire([(-.64,0,.28),(-.81,0,.95),(-.84,0,1.69),(-.55,0,2),(-.16,0,2.03)],.069,pearl)
    for i in range(8):
        p = bead((0,0,0),.048,sun,detail=18)
        for j,size in [(0,0),(6,.048),(36,.048),(44,0)]:
            key(p,'scale',i*21+j-24,(size,)*3)
        for j,(x,y,z) in enumerate([(-.69,-.3,-1.72),(-.63,-.28,-.36),(-.52,-.21,.06),(-.5,-.3,.48),(-.98,-.34,.93)]):
            key(p,'location',i*21+j*11-24,(x,y,z))
        p = bead((0,0,0),.04,mint,detail=18)
        for j,size in [(0,0),(6,.077),(22,.067),(32,0)]:
            key(p,'scale',i*21+j-8,(size,)*3)
        for j in range(3):
            key(p,'location',i*21+j*16-8,(.48+.55*j,-.38-.11*j,1.57+j*.23))


SHOTS = [
    ((1.9,-8.1,4.1),(-1.04,-4.55,4.64),(0,0,.01),(0,0,.1),46),
    ((-.67,-1.55,.69),(.62,-1.01,.55),(.08,-.33,.255),(.1,-.34,.296),46),
    ((-3.94,-12,9.4),(2.69,-9.4,6),(0,0,.06),(0,0,.13),44),
    ((-2,-3.36,.28),(1.56,-3.1,1.42),(-1,.15,0),(.86,.13,.14),51),
    ((3.17,-6.19,2.68),(-1.93,-5.1,1.18),(0,0,.85),(0,0,.94),43),
]


def compose(index):
    s = start()
    palette(index==2)
    if index<3:
        inside(index==2)
    else:
        membrane(index==4)
    soup(index==2, [4,1.46,7.5,3,4][index])
    p,q,t,u,lens = SHOTS[index]
    cam = camera(p,t,lens)
    for i in range(13):
        f = round(1+143*i/12)
        a = (f-1)/143
        pos = Vector(p).lerp(Vector(q),a)
        pos.y -= .26*sin(pi*a) if index!=1 else .075*sin(pi*a)
        key(cam,'location',f,pos)
        key(cam,'rotation_euler',f,(Vector(t).lerp(Vector(u),a)-pos).to_track_quat('-Z','Y').to_euler())
    for fc in cam.animation_data.action.fcurves:
        for pt in fc.keyframe_points:
            pt.interpolation='LINEAR'
    s.frame_set(1)
    return s


def render(n, preview):
    s = compose(n-1)
    path = WORK / f'shot-{n}'
    if preview:
        s.render.resolution_percentage = 24
        s.frame_set(72)
        s.render.image_settings.file_format = 'JPEG'
        s.render.filepath = str(path)+'.jpg'
        b.ops.render.render(write_still=True)
    else:
        s.render.image_settings.file_format = 'FFMPEG'
        ff = s.render.ffmpeg
        ff.format, ff.codec = 'MPEG4','H264'
        ff.constant_rate_factor, ff.ffmpeg_preset = 'PERC_LOSSLESS','REALTIME'
        s.render.filepath = str(path)+'.mp4'
        b.ops.wm.save_as_mainfile(filepath=str(path)+'.blend', compress=True)
        b.ops.render.render(animation=True)


def panorama():
    s = compose(1)
    cam = camera((0,.016,.285),(.1,-.34,.285),34)
    cam.data.type,cam.data.panorama_type = 'PANO','EQUIRECTANGULAR'
    s.cycles.samples = 8
    s.render.resolution_x,s.render.resolution_y = 2048,1024
    s.render.image_settings.file_format = 'HDR'
    s.render.filepath = str(ROOT/'src/three/theater/interior.hdr')
    b.ops.render.render(write_still=True)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--')+1:]
    if 'panorama' in args:
        panorama()
    else:
        for n in (range(1,6) if args[0] in ('all','preview') else map(int,args)):
            render(n, 'preview' in args)