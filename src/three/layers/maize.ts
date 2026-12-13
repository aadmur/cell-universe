import * as T from 'three';
import {addOutline, toon} from '../materials';
import {mulberry32} from '../textures';

export function buildMaize(){
  const group=new T.Group(), plant=new T.Group();
  group.add(plant);
  const green=toon(0x46ad64,{side:T.DoubleSide});
  const gold=toon(0xffcb38);
  const rng=mulberry32(115);
  function stalk(parent:T.Group,from:T.Vector3,to:T.Vector3,r:number,mat:T.Material){
    const delta=to.clone().sub(from);
    const mesh=new T.Mesh(new T.CylinderGeometry(r*.68,r,delta.length(),10),mat);
    mesh.position.copy(from).lerp(to,.5);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
    parent.add(mesh);
    return mesh;
  }
  function blade(parent:T.Group,y:number,a:number,len:number,up:number,down:number,w:number,light:boolean){
    const part=new T.Group(),vs:number[]=[],faces:number[]=[];
    const mid:T.Vector3[]=[];
    for(let j=0;j<=32;j++){
      const u=j/32,x=u*len, h=u*up-down*u*u;
      const width=w*(.4+.6*Math.sin(u*2.7))*(1-u**4);
      mid.push(new T.Vector3(x,h,0));
      for(const k of [-1,0,1]){
        vs.push(x,h+(.24*k*Math.sin(5*u)-.16*Math.abs(k))*width,k*width);
      }
      const n=j*3;
      if(j>0)faces.push(n-3,n-2,n,n,n-2,n+1,n-2,n-1,n+1,n+1,n-1,n+2);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));
    geo.setIndex(faces);geo.computeVertexNormals();
    part.add(new T.Mesh(geo,light? toon(0x89ce59,{side:T.DoubleSide}):green));
    part.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(mid),32,w*.05,5),toon(0xc4df79)));
    part.position.y=y;part.rotation.y=a;parent.add(part);
  }
  addOutline(stalk(plant,new T.Vector3(0,-.99,0),new T.Vector3(0,.8,0),.025,green),.002);
  for(let i=0;i<10;i++){
    const l=.74-i*.04;
    blade(plant,-.85+i*.157,Math.PI*i+.43*Math.sin(i*1.52),l,.95,l*1.73,.073-i*.002,i%3===0);
  }
  for(let i=-4;i<=4;i++){
    const p=new T.Vector3(.052*i,1-.04*Math.abs(i),.04*Math.sin(i*2));
    stalk(plant,new T.Vector3(0,.67,0),p,.007,gold);
  }
  const ear=new T.Group();
  ear.position.set(0,-.22,.04);
  ear.rotation.z=-.41;
  plant.add(ear);
  // Enlarged kernels for viewing at the whole-plant scale.
  const kernels=new T.InstancedMesh(new T.SphereGeometry(.02,8,6),gold,14*14);
  for(let i=0;i<14;i++)for(let k=0;k<14;k++){
    const a=k*Math.PI/7;
    const r=.067-.032*(i/13)**5;
    kernels.setMatrixAt(i*14+k,new T.Matrix4().makeTranslation(r*Math.sin(a),i*.029,r*Math.cos(a)));
    kernels.setColorAt(i*14+k,new T.Color().setRGB(1,.6+rng()*.4,.55));
  }
  ear.add(kernels);
  for(let i=0;i<7;i++)blade(ear,0,i*.9,.145,.33,.12,.067,i%2===0);
  for(let i=0;i<12;i++){
    const u=rng()*.1-.05;
    const line=new T.CatmullRomCurve3([new T.Vector3(0,.37,0),new T.Vector3(u,.428,rng()*.04),new T.Vector3(.04+u,.46,.01)]);
    ear.add(new T.Mesh(new T.TubeGeometry(line,12,.003,6),toon(0xca7633)));
  }
  return {group,update(t:number){plant.rotation.z=.016*Math.sin(t)}};
}
