import * as T from 'three';
import { Surfaces, radial, TAU, vec } from './maizeMesh';
import { addOutline, inkMaterial } from '../materials';
import { COLORS } from '../palette';

const {sin,cos,PI}=Math;
const end=.281;
const radius=(u:number)=>.038*(1-.16*u-.54*u**7);
const height=(u:number)=>.024+(end-.024)*u;

function grainRows(material:T.Material, random:()=>number) {
  const rows=23, count=14;
  // Round the edges of the closely packed kernels, flattening their exposed faces.
  const geo=new T.SphereGeometry(1,10,8);
  const pos=geo.getAttribute('position');
  const square=(x:number)=>Math.sign(x)*Math.pow(Math.abs(x),.7);
  const color=new T.Color();
  const colors=[];
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    pos.setXYZ(i,square(x)*(.88+.12*z),square(y),square(z));
    const light=.80+.24*z+.08*y;
    colors.push(light,light,light);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const grains=new T.InstancedMesh(geo,material,rows*count);
  grains.name='maize-kernels';
  const item=new T.Object3D();
  for(let i=0;i<rows;i++){
    const u=(i+.5)/rows;
    const r=radius(u);
    for(let j=0;j<count;j++){
      const a=j*TAU/count+.12*u+.012*(random()-.5);
      item.position.set(sin(a)*r,height(u)+(random()-.5)*.0006,cos(a)*r);
      item.scale.set(r*.239,(end-.024)/rows*.50,.0066*(1-.36*u**5));
      item.rotation.set(.04+.54*u**7,a,0,'YXZ');
      item.updateMatrix();
      grains.setMatrixAt(i*count+j,item.matrix);
      grains.setColorAt(i*count+j,color.setHex(random()>.33?COLORS.butter:0xffa733));
    }
  }
  return grains;
}

/** The shank leaves the node first. The whole ear is built in a separate axial frame. */
export function addEar(plant:T.Group, node:T.Vector3, green:T.Material, gold:T.Material, random:()=>number){
  const dir=radial(.69);
  const axis=dir.clone().multiplyScalar(sin(.49)).add(vec(0,cos(.49),0));
  const base=node.clone().addScaledVector(dir,.082).add(vec(0,.07,0));
  const shank=new T.CubicBezierCurve3(node,node.clone().addScaledVector(dir,.04),
    base.clone().addScaledVector(axis,-.034),base);
  const stalk=new Surfaces();
  stalk.tube(shank,12,12,u=>.012+.006*u,(_,v)=>
    new T.Color(0x658e21).lerp(new T.Color(0xa3bd42),.45+.38*cos(8*PI*v)));
  const shankMesh=stalk.mesh('maize-shank',green);
  addOutline(shankMesh,.006);
  plant.add(shankMesh);
  const ear=new T.Group();
  ear.name='maize-ear';
  const x=axis.clone().cross(vec(.1,0,1)).normalize();
  ear.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,axis,x.clone().cross(axis)));
  ear.position.copy(base);
  plant.add(ear);

  const cob=new Surfaces();
  cob.patch(32,28,(u,v)=>{
    const r=radius(u)*.93;
    return [radial(TAU*v,r,height(u)),new T.Color(0xbd6411)];
  });
  cob.patch(5,28,(u,v)=>[radial(TAU*v,radius(1)*.93*cos(PI*u/2),end+.007*sin(PI*u/2)),new T.Color(0xe39f2a)]);
  const cobMesh=cob.mesh('maize-cob',gold);
  addOutline(cobMesh,.012);
  ear.add(cobMesh,grainRows(gold,random));

  // A continuous green jacket covers the base and the back. The cutaway exposes
  // kernels on one side only. All overlapping outer bracts stay outside that jacket.
  const husk=new Surfaces();
  // Trace the cut and both outer bracts in a single batch.
  const seams=new Surfaces();
  const trace=(points:T.Vector3[])=>{
    const curve=new T.CatmullRomCurve3(points);
    seams.tube(curve,points.length-1,6,()=>.0034,()=>new T.Color(COLORS.ink));
  };
  const cut:T.Vector3[]=[];
  const jacket=(y:number)=>{
    const u=T.MathUtils.clamp((y-.024)/(end-.024),0,1);
    return y < .024 ? .017+.032*sin(y/.024*PI/2) : radius(u)+.011;
  };
  const rind=(a:number,y:number,r:number)=>vec(sin(a)*r,y,cos(a)*r);
  husk.patch(32,76,(u,v)=>{
    const a=TAU*(v-.5);
    const top=.108+.166*(1-Math.exp(-1.28*a*a))+.013*sin(3*a);
    const y=u*top;
    const r=jacket(y)+.0013*cos(11*a+u)*u+.003*u**6;
    const point=rind(a,y,r);
    if(u===1)cut.push(point);
    return [point,new T.Color(u>.68?0xa5e282:0x64c88c)];
  });
  trace(cut);
  for(const side of [-1,1]){
    const left:T.Vector3[]=[],right:T.Vector3[]=[];
    husk.patch(30,20,(u,v)=>{
      const k=v*2-1;
      const y=.004+u*(side>0 ? .225 : .198);
      const a=side*(1.13-.86*sin(u*PI)+k*(1.17*(1-u**3)+.008));
      const r=jacket(y)+.007+side*.003+.028*u**5+.002*Math.abs(k);
      const point=rind(a,y,r);
      if(v===0)left.push(point);
      if(v===1)right.push(point);
      return [point,new T.Color(k<0?COLORS.leaf:side>0?0x92db80:COLORS.mint)];
    });
    trace(left);trace(right);
  }
  ear.add(husk.mesh('maize-husk',green),seams.mesh('maize-seams',inkMaterial()));

  const silks=new Surfaces();
  for(let j=0;j<29;j++){
    const a=TAU*j/29;
    const reach=.026+.028*random(), fall=.025+.045*random();
    const p=radial(a,.009,end);
    const curve=new T.CubicBezierCurve3(p,
      p.clone().add(vec(.008*cos(a),.046+.048*random(),.019*sin(a))),
      p.clone().add(vec(reach*1.4,.057,.03*sin(a))),
      p.clone().add(vec(reach,.045-fall,.03*sin(a))));
    const warm=new T.Color(random()>.4?COLORS.coral:0xde6a32);
    silks.tube(curve,14,4,u=>.002*(1-.92*u),()=>warm);
  }
  ear.add(silks.mesh('maize-silk',gold));
  // The exposed face of the ear, in the moving plant's coordinates.
  return vec(0,.195,.039).applyQuaternion(ear.quaternion).add(base);
}
