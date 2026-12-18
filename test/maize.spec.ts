import {test, expect} from '@playwright/test';
import * as T from 'three';
import {buildMaize} from '../src/three/layers/maize';

function triangles(mesh: T.Mesh, world=mesh.matrixWorld) {
  const geometry = mesh.geometry;
  const positions = geometry.getAttribute('position');
  const index = geometry.index!;
  const points = Array.from({length:positions.count}, (_,i) =>
    mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(world));
  const faces = [];
  for(let i=0;i<index.count;i+=3) {
    const face = new T.Triangle(...[i,i+1,i+2].map(k=>points[index.getX(k)]));
    faces.push({face, box:new T.Box3().setFromPoints([face.a,face.b,face.c])});
  }
  return {name:mesh.name, faces, box:new T.Box3().setFromPoints(points)};
}

const dir=new T.Vector3(), hit=new T.Vector3(), ray=new T.Ray();
function crosses(a:T.Triangle,b:T.Triangle) {
  const segment=(x:T.Vector3,y:T.Vector3)=>{
    const length=dir.subVectors(y,x).length();
    ray.set(x,dir.normalize());
    return !!ray.intersectTriangle(b.a,b.b,b.c,false,hit) && hit.distanceTo(x)<length-1e-7;
  };
  return segment(a.a,a.b) || segment(a.b,a.c) || segment(a.c,a.a);
}

function checkSeparated(a:ReturnType<typeof triangles>, b:ReturnType<typeof triangles>) {
  if (!a.box.intersectsBox(b.box)) return;
  const candidates=b.faces.filter(t=>t.box.intersectsBox(a.box));
  for(const x of a.faces) {
    if(!x.box.intersectsBox(b.box))continue;
    for(const y of candidates) {
      if(x.box.intersectsBox(y.box) && (crosses(x.face,y.face)||crosses(y.face,x.face))) {
        throw new Error(a.name+' intersects '+b.name+' near '+x.face.a.toArray().join(','));
      }
    }
  }
}

test('玉米果穗与苞叶不穿过主茎和叶片，各层叶片不相交',()=>{
  const {group}=buildMaize(null);
  group.updateMatrixWorld(true);
  const part=(name:string)=>triangles(group.getObjectByName('maize-'+name) as T.Mesh);
  const culm=part('culm');
  const ear=['husk','cob','silk'].map(part);
  const leaves=group.children[0].children.filter(c=>c.name.startsWith('maize-leaf-')) as T.Mesh[];
  expect(leaves.length).toBeGreaterThan(10);
  for(const mesh of ear)checkSeparated(mesh,culm);
  const kernels=group.getObjectByName('maize-kernels') as T.InstancedMesh;
  const matrix=new T.Matrix4();
  for(let i=0;i<kernels.count;i++){
    kernels.getMatrixAt(i,matrix);
    const grain=triangles(kernels,matrix.premultiply(kernels.matrixWorld));
    checkSeparated(grain,culm);
    checkSeparated(grain,ear[0]);
  }
  // Sample both ends of the breeze as well as the resting geometry.
  for(const flex of [-1,0,1]){
    const faces=leaves.map(leaf=>{
      leaf.morphTargetInfluences![0]=flex;
      return triangles(leaf);
    });
    for(const [i,leaf] of faces.entries()){
      for(const mesh of ear)checkSeparated(mesh,leaf);
      for(const other of faces.slice(i+1))checkSeparated(leaf,other);
    }
  }
});

test('整株约两米，摇摆时保持穗柄连接，过渡焦点落在叶面',()=>{
  const {group,focus,update}=buildMaize(null);
  const plant=group.children[0];
  const shank=group.getObjectByName('maize-shank') as T.Mesh;
  const ear=group.getObjectByName('maize-ear')!;
  const leaf=group.getObjectByName('maize-leaf-7') as T.Mesh;
  const tip=new T.Vector3();
  const stalk=shank.geometry.getAttribute('position');
  for(const t of [0,1.7,5.1]){
    update(t);
    group.updateMatrixWorld(true);
    const box=new T.Box3().setFromObject(plant);
    expect(box.max.y-box.min.y).toBeCloseTo(2,1);
    expect(plant.localToWorld(new T.Vector3(0,-1,0)).distanceTo(new T.Vector3(0,-1,0))).toBeLessThan(1e-5);
    tip.fromBufferAttribute(stalk,stalk.count-1).applyMatrix4(shank.matrixWorld);
    expect(tip.distanceTo(ear.getWorldPosition(new T.Vector3()))).toBeLessThan(.02);
    const nearest=Math.min(...triangles(leaf).faces.map(t=>t.face.closestPointToPoint(focus,tip).distanceTo(focus)));
    expect(nearest).toBeLessThan(.006);
  }
});