import * as T from 'three';
import type { MatTheme } from '../theme';

type V = T.Vector3;
const {sin, cos, PI} = Math;
export const TAU = 2 * PI;
export const vec = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
export const radial = (a: number, r=1, h=0) => vec(r*cos(a),h,r*sin(a));

// Batch the small, differently coloured surfaces into a handful of draw calls.
export class Surfaces {
  private positions: number[] = [];
  private colors: number[] = [];
  private uvs: number[] = [];
  private indices: number[] = [];

  patch(rows: number, cols: number,
    sample: (u: number, v: number) => [V, T.Color]) {
    for (let i=0;i<=rows;i++) for (let j=0;j<=cols;j++) {
      const u=i/rows, v=j/cols;
      const [p,c]=sample(u,v);
      const n=this.positions.length/3;
      this.positions.push(p.x,p.y,p.z);
      this.colors.push(c.r,c.g,c.b);
      this.uvs.push(u,v);
      if(i && j) this.indices.push(n-cols-2,n-1,n, n-cols-2,n,n-cols-1);
    }
  }

  // A transported frame keeps thin curved roots, spikelets and silks from flipping.
  tube(curve: T.Curve<V>, steps: number, sides: number,
    radius: (u: number)=>number, pigment: (u: number,v: number)=>T.Color) {
    const centers=curve.getPoints(steps);
    let axis=vec(0,0,1);
    const frames=centers.map((_,i)=>{
      const t=curve.getTangent(i/steps);
      if(Math.abs(axis.dot(t))>.995) axis=vec(1,0,0);
      const x=t.clone().cross(axis).normalize();
      axis=x.clone().cross(t).normalize();
      return {x,y:axis};
    });
    this.patch(steps,sides,(u,v)=>{
      const i=Math.round(u*steps);
      const {x,y}=frames[i];
      const p=centers[i].clone().addScaledVector(x,radius(u)*cos(TAU*v))
        .addScaledVector(y,radius(u)*sin(TAU*v));
      return [p,pigment(u,v)];
    });
  }

  geometry() {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uvs,2));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    return g;
  }

  mesh(name: string, material: T.Material) {
    const mesh=new T.Mesh(this.geometry(),material);
    mesh.name=name;
    return mesh;
  }
}

// Vertex pigments preserve the light midrib, dark folds and warm silk in both themes.
export function plantMaterial(map: T.Texture | null, green: boolean, blades=false) {
  const m=new T.MeshPhongMaterial({
    side:T.DoubleSide, vertexColors:true, map,
    specular:green?0x263418:0x382911, shininess:green?24:13,
  });
  m.userData.theme={
    riso:{color:0xfffef8,emissive:0xfff7dc,emissiveIntensity:.18},
    theater:{color:0xc5f7f1,emissive:green?0x72ffec:0xffdf95,emissiveIntensity:green ? .86 : 1.16},
  } satisfies MatTheme;
  m.customProgramCacheKey=()=>blades?'maize-blade':'maize-tissue';
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      ${blades?`
        // Longitudinal veins become finer towards the tip. Suppress them below pixel scale.
        float rib = vMapUv.y * 28.0;
        float resolved = 1.0 - smoothstep(.18, .62, fwidth(rib));
        diffuseColor.rgb *= 1.0 + .18 * resolved * pow(abs(cos(3.14159*rib)), 7.0);
      `:''}
      totalEmissiveRadiance *= diffuseColor.rgb;
    `);
  };
  return m;
}