import * as T from 'three';
import type { MaizePart } from '../../content/journey';
import { getGrainTexture, mulberry32 } from '../textures';
import { addOutline } from '../materials';
import { COLORS } from '../palette';
import { addEar } from './maizeEar';
import { plantMaterial, radial, Surfaces, TAU, vec } from './maizeMesh';

const {sin, cos, PI}=Math;
// Local metres. Leaves alternate between the two sides of the culm. The lower
// leaves hang, the ear leaves are the largest and the upper leaves stand erect.
// node, deviation from the row, reach, bend control, tip height, half-width, roll
const blades = [
  [-.828, .45, .371,.105,-.119,.039,-.46],
  [-.726,-.61, .453,.159,-.188,.05,  .97],
  [-.618,-.57, .675,.232,-.19, .055, .94],
  [-.489, .5, .68, .256,-.144,.064,-.91],
  [-.352, .11, .754,.347,-.238,.062,-.51],
  [-.185,-.44, .782,.115,-.208,.064, .70],
  [-.053, .92, .672,.355, .042,.067,1.06],
  [ .094, .21, .695,.442,-.032,.065,-.87],
  [ .213,-.54, .628,.345, .013,.061,-.46],
  [ .312,-.61, .582,.353, .106,.057, .96],
  [ .412, .28, .46, .43,  .126,.049, .76],
  [ .519, .65, .354,.343, .156,.042,-.69],
  [ .594,-.43, .237,.297, .221,.034,-.57],
  [ .656,-.37, .159, .204, .162,.024, .71],
];
const earNode=5;
const destination=7;

function stem(y:number){
  return vec(.013*sin(4*y)+.008*y, y, -.009*cos(5*y));
}
const stalkRadius=(y:number)=>.022-.006*(y+1)-.005*Math.max(0,y);

// Each leaf uses a curved local frame, so twisting the blade never separates
// the midrib or veins from the surface. The attachment starts at the sheath.
function blade(index:number, material:T.Material){
  const [height,offset,reach,bend,tip,width,roll]=blades[index];
  const a=index%2?offset:PI-offset;
  const outward=radial(a);
  const side=radial(a+PI/2);
  const collar=stalkRadius(height)+.0035;
  const origin=stem(height).addScaledVector(outward,collar);
  const control=(run:number,rise:number,z:number)=>origin.clone()
    .addScaledVector(outward,run*reach).addScaledVector(side,z*reach).add(vec(0,rise,0));
  const lean=.17+.10*sin(index*1.9);
  const curve=new T.CubicBezierCurve3(origin,control(lean,bend,0),
    control(.92-.12*cos(index*2),(.84+.27*cos(index*2))*bend+.15*tip,.132*sin(index*1.6)),
    control(1,tip,.194*cos(index*2.3)));
  const blade=new Surfaces();
  const inks=[0x24805e,0x36ac74,0x65cf8b].map(c=>new T.Color(c));
  const veins=[-1,-.963,-.82,-.65,-.46,-.28,-.14,-.063,-.039,0,.039,.063,.14,.28,.46,.65,.82,.963,1];
  const segments=44;
  const rows=curve.getPoints(segments).map((center,i)=>{
    const u=i/segments;
    const tangent=curve.getTangent(u);
    const twist=roll*(sin(PI*u*(.85+.4*sin(1.55*index)))+
      .65*sin(2.7*PI*u+index)*u)+.31*sin(PI*u*1.9)*cos(index*2.3);
    const normal=side.clone().cross(tangent).normalize().applyAxisAngle(tangent,twist);
    const across=tangent.clone().cross(normal).normalize();
    const size=width*(.23+.84*sin(u**.81*PI)**.67)*(1-u**6);
    return {center,normal,across,size};
  });
  // The sheath wraps the internode below the leaf and opens into the blade.
  const sheath=(t:number,k:number)=>{
    const y=height-(1-t)*.078;
    const r=stalkRadius(y)+.0035-.005*(1-t)**8;
    return stem(y).add(radial(a+k*(2.85-1.94*t),r));
  };
  blade.patch(10,veins.length-1,(t,v)=>{
    const k=veins[Math.round(v*(veins.length-1))];
    return [sheath(t,k),inks[t>.83?2:k<0?0:1]];
  });
  blade.patch(segments,veins.length-1,(u,v)=>{
    const {center,normal,across,size}=rows[Math.round(u*segments)];
    const k=veins[Math.round(v*(veins.length-1))], edge=Math.abs(k);
    const ripple=sin(12*PI*u+3*k+index)*.105*edge**3;
    const fold=(.26-.53*u)*edge**1.4 + .085*Math.exp(-Math.abs(k)*18);
    const point=center.clone().addScaledVector(across,k*size)
      .addScaledVector(normal,(fold+ripple)*size);
    if(u<.07){
      const arc=sheath(1,k).add(center.clone().sub(origin));
      point.lerp(arc,(1-u/.07)**2);
    }
    const lit=index>9 || (index%3===1 && u>.28);
    return [point,inks[Number(k>=0)+Number(lit)]];
  });
  // Flex only the unsupported outer part. The collar and camera target remain fixed.
  const geo=blade.geometry();
  const position=geo.getAttribute('position');
  const uv=geo.getAttribute('uv');
  const flex=new T.BufferAttribute(new Float32Array(position.count*3),3);
  const point=vec();
  for(let i=0;i<position.count;i++){
    // Rows are sampled more densely near the midrib and both margins.
    uv.setY(i,.5+.5*veins[i%veins.length]);
    const distance=point.fromBufferAttribute(position,i).sub(origin).dot(outward);
    const weight=T.MathUtils.smoothstep(distance/reach,.6,1);
    flex.setXYZ(i,weight*.009,weight*reach*.04,weight*.014);
  }
  geo.morphAttributes.position=[flex];
  geo.morphTargetsRelative=true;
  const mesh=new T.Mesh(geo,material);
  mesh.name='maize-leaf-'+index;
  return {mesh, focus:curve.getPoint(.52), sheath:sheath(.62,0)};
}

function culm(){
  const shaft=new Surfaces();
  const nodes=[-.986,...blades.map(row=>row[0]),.782];
  for(let n=0;n<nodes.length-1;n++){
    const start=nodes[n],distance=nodes[n+1]-start;
    shaft.patch(10,18,(u,v)=>{
      const y=start+distance*u;
      const r=stalkRadius(y)+.0028*Math.exp(-(((u-.88)*13)**2));
      const pigment=new T.Color(u>.95?COLORS.ink:cos(v*TAU*3)>.1?0x91d67d:COLORS.leaf);
      return [stem(y).add(radial(TAU*v,r)),pigment];
    });
  }
  // Brace roots spread outwards from the lowest nodes and meet the same ground plane.
  for(let j=0;j<13;j++){
    const a=j*TAU/13;
    const p=stem(-.922+.036*(j%2));
    const tip=radial(a,.075+.026*sin(5*a),-.998);
    const curve=new T.CubicBezierCurve3(p,p.clone().add(radial(a,.046)),
      tip.clone().add(vec(0,.038,0)),tip);
    shaft.tube(curve,12,6,u=>.0085*(1-.74*u),u=>
      new T.Color(0x738936).lerp(new T.Color(0xad7140),u));
  }
  return shaft;
}

function tassel(random:()=>number){
  const rachis=new Surfaces();
  const florets=new Surfaces();
  for(let i=0;i<18;i++){
    const a=i*2.4;
    const y=i===0?.751:.717+.059*random();
    const spread=i===0?.008:.068+.099*random();
    const p=stem(y);
    const tip=p.clone().add(radial(a,spread,i===0?1-y:.19-.55*spread+.059*random()));
    const curve=new T.CubicBezierCurve3(p,p.clone().add(radial(a,.018,.05)),
      tip.clone().sub(radial(a,.042,.025)),tip);
    rachis.tube(curve,15,5,u=>(i ? .003 : .006)*(1-.9*u),u=>
      new T.Color(u<.4?0xf19043:COLORS.butter));
    for(let k=0;k<(i?18:33);k++){
      const u=.16+.82*k/(i?18:33);
      const center=curve.getPoint(u);
      const forward=curve.getTangent(u);
      const shift=radial(k*2.4+a,.006+.004*random());
      const point=center.clone().addScaledVector(forward,.014+.009*random()).add(shift);
      const warm=new T.Color(random()>.28?COLORS.butter:COLORS.coral);
      florets.tube(new T.LineCurve3(center,point),3,4,t=>.0033*sin(PI*t),
        t=>warm.clone().multiplyScalar(.61+.54*t));
    }
  }
  return {rachis,florets};
}

export function buildMaize(grain: T.Texture | null = getGrainTexture()){
  const group=new T.Group();
  const plant=new T.Group();
  group.name='maize';
  group.add(plant);
  const green=plantMaterial(grain,true), gold=plantMaterial(grain,false), foliage=plantMaterial(grain,true,true);
  const random=mulberry32(115);
  const stalk=culm().mesh('maize-culm',green);
  addOutline(stalk,.006);
  plant.add(stalk);
  const leaves=blades.map((_,i)=>blade(i,foliage));
  leaves.forEach(({mesh})=>plant.add(mesh));
  const ear=addEar(plant,stem(blades[earNode][0]),green,gold,random);
  const {rachis,florets}=tassel(random);
  const crown=rachis.mesh('maize-tassel',gold);
  addOutline(crown,.002);
  plant.add(crown,florets.mesh('maize-spikelets',gold));
  // Pivot at the brace roots. The landing point follows the same rigid transform.
  const focus=leaves[destination].focus.clone();
  const pin=(local:T.Vector3)=>{
    const world=vec();
    return ()=>plant.localToWorld(world.copy(local));
  };
  const anchors:Record<MaizePart,()=>T.Vector3>={
    tassel:pin(stem(.85)), blade:pin(leaves[8].focus), ear:pin(ear),
    stem:pin(stem(-.014)), sheath:pin(leaves[4].sheath),
    roots:pin(radial(1.45,.06,-.955)),
  };
  return {group,focus,anchors, update(t:number){
    const angle=.01*sin(t*.92);
    for(const [i,{mesh}] of leaves.entries()){
      mesh.morphTargetInfluences![0]=.68*sin(1.34*t-i*.58)+.32*sin(2.31*t+i*.63);
    }
    plant.rotation.z=angle;
    plant.position.set(-sin(angle),cos(angle)-1,0);
    focus.copy(leaves[destination].focus).applyQuaternion(plant.quaternion).add(plant.position);
  }};
}
