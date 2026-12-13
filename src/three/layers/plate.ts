import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {mulberry32} from '../textures';
import {toon, inkMaterial} from '../materials';
import {COLORS} from '../palette';
import type {StructureId} from '../../content/types';

type Point = [number,number,number];
const V = (a:Point) => new T.Vector3(...a);
const tau = Math.PI*2;
const ink = COLORS.ink;

// The horizontal section uses µm. A curved contour is shared by the wall,
// membrane and sap so the cut edges still meet when seen from below.
export const greenFocus = V([10.7,2,-8.8]);
export function buildPlate(){
  const group = new T.Group();
  const base = new T.Group();
  group.add(base);
  const anchors:Partial<Record<StructureId,T.Vector3>> = {
    nucleus:V([-9.6,5,3.8]), chloroplast:greenFocus,
    wall:V([-17.3,1,-6.2]), vacuole:V([5,2,3]), mitochondria:V([12.5,2,8])
  };
  const random=mulberry32(1236);
  const outlineInk=inkMaterial().clone();
  outlineInk.side=T.BackSide;
  const palette=new Map<number,T.Material>();
  function paint(color:number){
    if(!palette.has(color)){
      const m=toon(color,{map:null,side:T.DoubleSide,
        theater:color===0xa1ebd7?{color:0x0a3d57,emissive:0x1885a8,emissiveIntensity:.43}:
          color===0xf5b442?{color:0x363552,emissive:0x6952ae,emissiveIntensity:.28}:
          color===0xfff1b5?{color:0x0e3058,emissive:0x15527a,emissiveIntensity:.18}:
          color===0x22af9d||color===0x7ae1cd?{color:0x169fab,emissive:0x16ffd1,emissiveIntensity:.76}:undefined});
      m.onBeforeCompile=(program)=>{
        // Stipple grows denser on the unlit side, like a second pass of ink.
        program.fragmentShader=program.fragmentShader.replace('#include <opaque_fragment>',`
          vec2 pt = gl_FragCoord.xy;
          float shade = smoothstep(-0.5,0.95,dot(normal,normalize(vec3(-.4,.7,.65))));
          vec2 screen = mat2(.866,.5,-.5,.866)*pt / 4.5;
          float dotSize = .11+.22*(1.-shade);
          float dots = 1.-smoothstep(dotSize-.065,dotSize+.04,length(fract(screen)-.5));
          float noise = fract(52.982*fract(dot(pt,vec2(.06711056,.00583715))));
          outgoingLight *= (.76+.27*shade)*(1.-dots*(.11+.34*(1.-shade)) + .18*(noise-.5));
          outgoingLight += pow(shade,15.) * .027;
          float rim = pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
          outgoingLight += rim * totalEmissiveRadiance * 3.5;
          #include <opaque_fragment>
        `);
      };
      palette.set(color,m);
    }
    return palette.get(color)!;
  }
  function mesh(parent:T.Group,g:T.BufferGeometry,c:number){
    const item=new T.Mesh(g,c===ink?inkMaterial():paint(c));
    parent.add(item);
    return item;
  }
  function ball(p:T.Group,x:number,y:number,z:number,a:number,b:number,d:number,c:number){
    const g=new T.SphereGeometry(1,a>1?32:10,a>1?20:7);
    const sphere=mesh(p,g.scale(a,b,d).translate(x,y,z),c);
    if(c===ink && a>.4) sphere.material=outlineInk;
    return sphere;
  }
  function line(p:T.Group,points:Point[],r:number,c:number=ink,closed=false){
    const path=new T.CatmullRomCurve3(points.map(V),closed);
    return mesh(p,new T.TubeGeometry(path,Math.max(12,points.length*3),r,6,closed),c);
  }
  function oval(p:T.Group,x:number,y:number,z:number,a:number,b:number,r:number,c:number=ink){
    line(p,Array.from({length:24},(_,i):Point=>[x+a*Math.cos(i*tau/24),y,z+b*Math.sin(i*tau/24)]),r,c,true);
  }
  function bead(p:T.Group,x:number,y:number,z:number,r:number,c:number){
    ball(p,x,y,z,r,r,r,ink);
    ball(p,x-.03*r,y+.13*r,z+.04*r,r*.92,r*.93,r*.92,c);
    ball(p,x-.26*r,y+.92*r,z+.35*r,r*.24,r*.14,r*.21,0xfff9e6);
  }
  // Batch static ink marks per pigment instead of issuing a draw per mark.
  function print(p:T.Group){
    const byPaint=new Map<T.Material,T.BufferGeometry[]>();
    for (const part of p.children as T.Mesh[]){
      const material=part.material as T.Material;
      if(!byPaint.has(material)) byPaint.set(material,[]);
      part.updateMatrix();
      byPaint.get(material)!.push(part.geometry.applyMatrix4(part.matrix));
    }
    p.clear();
    for(const [m,parts] of byPaint){
      const merged=mergeGeometries(parts);
      p.add(new T.Mesh(merged,m));
      parts.forEach(g=>g.dispose());
    }
  }
  const corners=[[-21,-1],[-20,-4],[-14,-12],[-10,-14.6],[6,-15],[12,-14],[20,-5],[21,0],[17,9],[13,13],[6,15],[-8,15],[-14,13],[-20,5]];
  const outline=new T.CatmullRomCurve3(corners.map(([x,z])=>new T.Vector3(x,0,z)),true);
  const ring=(s:number,y:number)=>outline.getSpacedPoints(88).slice(0,-1).map(({x,z}):Point=>[x*s,y,z*s]);
  function slab(p:T.Group,pts:Point[],top:number,bottom:number,c:number,r:number){
    const shape=new T.Shape(pts.map(([x,,z])=>new T.Vector2(x,-z)));
    const geo=new T.ExtrudeGeometry(shape,{depth:top-bottom,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,bottom,0);
    mesh(p,geo,c);
    if(r>0) line(p,pts.map(([x,,z])=>[x,top,z]),r,ink,true);
  }
  slab(base,ring(1,0),1.15,-10,0xf5b442,.155);
  line(base,ring(1,-10),.17,ink,true);
  for(const y of [-8.9,-8.65,-2.1,-.3]){
    line(base,ring(1.002,y),.052,0x91491f,true);
  }
  // Fibre bundles and small pits through the side wall.
  for(let i=0;i<160;i++){
    const u=random(),h=random()*9.7-9.3,span=random()*.032+.004;
    const pts=Array.from({length:4},(_,j):Point=>{
      const v=outline.getPoint((u+span*j/3)%1);
      return [v.x*1.004,h+Math.sin(j+i)*.055,v.z*1.004];
    });
    line(base,pts,.033,i%3?0xd57a32:0xffe1a9);
  }
  for(let i=0;i<21;i++){
    const t=(i+.35)/21;
    const v=outline.getPoint(t);
    const yaw=Math.atan2(-outline.getTangent(t).z,outline.getTangent(t).x);
    const y=-4.8+Math.sin(i*2)*.66;
    for(const [r,c,l] of [[.62,ink,.55],[.5,0xf47c55,.61],[.32,ink,.65],[.18,0x7bcac1,.68]]){
      mesh(base,new T.CylinderGeometry(r,r,l,14).rotateX(Math.PI/2).rotateY(yaw).translate(v.x,y,v.z),c);
    }
  }
  slab(base,ring(.996,0),1.19,1,0xffd75e,0);
  line(base,ring(.952,1.23),.045,0xbd6731,true);
  slab(base,ring(.917,0),1.25,1,0xff7767,.105);
  slab(base,ring(.881,0),1.27,1,0xfff1b5,.105);
  for(let i=0;i<60;i++){
    const v=outline.getPointAt((i+.5)/60);
    ball(base,v.x*.902,1.33,v.z*.902,.094,.08,.1,ink);
  }
  // A single lobed vacuole fills most of the prism below the exposed face.
  const sap=new T.Group();
  const track=new T.CatmullRomCurve3([[-12,-3],[-10,-8],[-4,-11.8],[3,-11],[8,-8],[13,-5],[14,0],[11,5],[6,9],[1,10.7],[-3,8.8],[-4,3],[-6,0]].map(([x,z])=>new T.Vector3(x,0,z)),true);
  const lake=(s:number,y:number)=>track.getSpacedPoints(70).slice(0,-1).map(({x,z}):Point=>[x*s,y,z*s]);
  // The exposed face is scooped around the nucleus. Below that cut the
  // uninterrupted reservoir widens to fill the rounded prism.
  slab(sap,ring(.86,0),-.8,-8.7,0x22af9d,0);
  slab(sap,lake(1,0),1.6,-.81,0x22af9d,.13);
  slab(sap,lake(.963,0),1.68,1.61,0x7ae1cd,.075);
  slab(sap,lake(.92,0).map(([x,y,z])=>[x+.15,y,z-.25]),1.72,1.68,0xa1ebd7,0);
  line(sap,[[-10,1.8,-4],[-9,1.8,-6.8],[-6.4,1.8,-8.3],[-4.2,1.8,-8.9]],.22,0xffffe4);
  line(sap,[[-3.6,1.8,-9.1],[-2.4,1.8,-9.35]],.15,0xffffe4);
  line(sap,[[5,1.8,7.4],[8,1.8,5.6],[10,1.8,3.1]],.105,0x38a999);
  for(let i=0;i<48;i++){
    const v=track.getPoint(random()).multiplyScalar(Math.sqrt(random())*.84);
    const r=.04+random()**4*.24;
    ball(sap,v.x,1.76,v.z,r,r*.24,r,i%4===0?0xfffbe6:0x43bcaf);
  }
  print(sap); group.add(sap);
  // Nucleus, nuclear envelope, pores, chromatin and nucleolus.
  const nuc=new T.Group();
  ball(nuc,0,0,0,5.08,3.68,5.08,ink);
  ball(nuc,0,.22,0,4.98,3.66,4.98,0xeb535e);
  oval(nuc,0,1.3,0,4.8,4.8,.095);
  ball(nuc,0,2.05,0,4.34,2.08,4.34,ink);
  ball(nuc,0,2.23,0,4.23,2.02,4.23,0xff9987);
  for(let i=0;i<12;i++){
    const a=tau*i/12;
    const x=3.74*Math.cos(a),z=3.74*Math.sin(a);
    oval(nuc,x,3.17,z,.24,.24,.082);
    ball(nuc,x,3.16,z,.16,.13,.16,0x8b4359);
  }
  for(let i=0;i<5;i++){
    const pts=Array.from({length:15},(_,j):Point=>{
      const a=tau*(i+j/17)/5,r=2.6+.37*Math.sin(j*1.3);
      return [r*Math.cos(a),4.42-.095*r*r,r*Math.sin(a)];
    });
    line(nuc,pts,.09,0xa33458);
  }
  bead(nuc,-.5,4,.12,1.65,0xa34172);
  line(nuc,[[-3.2,3.67,-.6],[-2.7,3.78,-1.7],[-1.9,3.86,-2.3]],.15,0xffebcb);
  print(nuc); nuc.position.set(-9.6,2.05,4);group.add(nuc);
  // Stacked curved cisternae with ribosomes and budding vesicles.
  function ribbon(x:number,z:number,angle:number,count:number,col:number,rough:boolean){
    const part=new T.Group();
    for(let j=0;j<count;j++){
      const pts:Point[]=[];
      const len=rough?4.5-j*.46:3.1-Math.abs(2-j)*.32;
      for(let i=0;i<=12;i++){
        const u=i/6-1;
        const y=1.8+j*.14+.12*Math.sin(i+j);
        const v=(j-(count-1)*.5)*.82+Math.cos(u*3)*.6+Math.sin(i*1.1)*.16;
        pts.push([u*len,y,v]);
        if(rough&&i%2===0) ball(part,u*len,y+.38,v,.145,.145,.145,ink);
      }
      line(part,pts,.46).material=outlineInk;
      line(part,pts.map(([a,b,d])=>[a,b+.08,d]),.358,col);
    }
    print(part);part.position.set(x,0,z);part.rotation.y=angle;group.add(part);
  }
  ribbon(-10,-3,.38,4,0xc795e4,true);
  ribbon(-3,5.4,1.22,4,0xb697e8,true);
  ribbon(15.1,.8,1.62,5,0xff9654,false);
  ribbon(-3.8,-11.65,-.12,3,0xe4bcff,false);
  const chloros:T.Group[]=[];
  function organelle(x:number,z:number,angle:number,green:boolean,scale=1){
    const p=new T.Group();
    const r=green?3.65:2.55, w=green?1.92:1.28;
    ball(p,0,0,0,r,1.38,w,ink);
    ball(p,0,.16,0,r-.08,1.33,w-.09,green?0x23a464:0xff674e);
    ball(p,0,1,0,r*.89,.56,w*.84,ink);
    ball(p,0,1.1,0,r*.86,.54,w*.78,green?0x88df86:0xffae70);
    if(green){
      line(p,[[-2.6,1.65,0],[0,1.68,0],[2.6,1.65,0]],.1,0x165f50);
      for (let j=-2;j<=2;j++){
        const px=j*1.07,pz=.26*Math.sin(j*2);
        for(let k=0;k<4;k++){
          const y=1.56+k*.19-.05*j*j;
          ball(p,px,y,pz,.48,.15,.51,ink);
          ball(p,px,y+.07,pz,.429,.141,.485,k===3?0x51bf59:0x1d9356);
        }
      }
    }else{
      const wave=Array.from({length:16},(_,i):Point=>[(i-7.5)*.215,1.61-.04*(i-7.5)**2/10,.52*Math.sin(i*1.64)]);
      line(p,wave,.12,ink);
    }
    print(p);p.rotation.y=angle;p.position.set(x,1.86,z);p.scale.setScalar(scale);group.add(p);
    chloros.push(p);
  }
  organelle(10.7,-8.8,-.55,true);
  organelle(-14.2,-5.6,.99,true,.86);
  organelle(4.8,10.8,.2,true,.98);
  organelle(-15.3,1.6,-1.12,true,.75);
  organelle(11.4,7.9,.68,false,1.12);
  organelle(-6.2,11.15,-.15,false,.88);
  organelle(3.25,-11.6,-.12,false);
  organelle(16,-4.65,-.97,false,.77);
  for(let i=0;i<145;i++){
    const pt=outline.getPointAt(random()).multiplyScalar(.65+random()*.213);
    const r=.065+random()**3*.23;
    ball(base,pt.x,1.4,pt.z,r,r,r,i%4?ink:0xb95c40);
  }
  for (const [x,z,r] of [[-1,11.6,.62],[.35,11.5,.41],[14,5.1,.55],[12.8,4.1,.32],[12.5,3,.44],[-9.5,-10,.52],[7,-10.8,.42],[-13,8.4,.47],[16,-2.3,.42],[-.5,-10.9,.68]]){
    bead(base,x,2,z,r,0xffc844);
  }
  print(base);
  const motes=Array.from({length:22},(_,i)=>{
    const p=new T.Group();
    bead(p,0,0,0,.13+(i%3)*.055,i%2?0xffcf52:0xff7766);
    group.add(p);
    return p;
  });
  return {group,anchors,update(t:number){
    sap.scale.y=1+.04*Math.sin(t*1.5);
    nuc.rotation.y=.08*Math.sin(.65*t);
    chloros.forEach((p,i)=>{p.position.y=1.86+.18*Math.sin(t*1.35+i);p.rotation.x=.1*Math.sin(i+t*.7)});
    motes.forEach((p,i)=>{
      const v=outline.getPointAt((i/22+t*.016)%1).multiplyScalar(.79+.045*Math.sin(t+i));
      p.position.set(v.x,3.75+.32*Math.cos(i+t),v.z);
    });
  }};
}
