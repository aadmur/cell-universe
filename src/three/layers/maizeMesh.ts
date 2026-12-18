import * as T from 'three';
import { inkMaterial, toon } from '../materials';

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

// Three shared fills. The ink follows the same UVs and wind morph as each blade.
export function plantMaterial(map: T.Texture | null, green: boolean, blades=false) {
  const m=toon(0xffffff,{
    side:T.DoubleSide, map,
    theater:green
      ? {color:0x57746f,emissive:0x59dab4,emissiveIntensity:.055}
      : {color:0x976451,emissive:0xffae74,emissiveIntensity:.36},
  });
  m.vertexColors=true;
  const ink=inkMaterial();
  if(blades)m.defines.USE_UV='';
  m.customProgramCacheKey=()=>blades?'maize-blade':'maize-tissue';
  m.onBeforeCompile=shader=>{
    shader.uniforms.uInk={value:ink.color};
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      totalEmissiveRadiance *= vColor.rgb;
    `);
    if(blades) shader.fragmentShader='uniform vec3 uInk;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float d = abs(vUv.y - .5);
      float px = max(.0001, length(vec2(dFdx(vUv.y), dFdy(vUv.y))));
      float rib = 1.0 - smoothstep(.014, .021 + .55*px, d);
      float vein = pow(abs(cos(d*44.0)), 12.0) * (1.0-smoothstep(.02,.06,px));
      outgoingLight *= 1.0 + .34*vein;
      outgoingLight += diffuseColor.rgb * vec3(1.6,.48,.32) * rib;
      float line = clamp(px*1.7,.026,.12);
      float aa = min(.05,.55*px);
      outgoingLight = mix(outgoingLight, uInk, smoothstep(.5-line-aa,.5-line+aa,d));
      #include <opaque_fragment>
    `);
  };
  return m;
}
