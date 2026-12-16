import * as THREE from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { RGBE } from 'three/examples/jsm/loaders/RGBELoader.js';
import wasm from 'three/examples/jsm/libs/draco/gltf/draco_decoder.wasm?url';
import wrapper from 'three/examples/jsm/libs/draco/gltf/draco_wasm_wrapper.js?url';
import chloroplast from './chloroplast.glb?url';
import mitochondrion from './mitochondrion.glb?url';
import interior from './interior.hdr?url';
import type { TheaterMeta } from '../../content/theaters';

const files = { chloroplast, mitochondrion };
const manager = new THREE.LoadingManager().setURLModifier(url =>
  url.endsWith('draco_decoder.wasm') ? wasm : url.endsWith('draco_wasm_wrapper.js') ? wrapper : url);

async function loadEnvironment() {
  const response = await fetch(interior);
  if (!response.ok) throw new Error('HDR ' + response.status);
  const buffer = await response.arrayBuffer();
  // Decode two million RGBE pixels off the render thread.
  const worker = new Worker(new URL('./environment.worker.ts', import.meta.url), {type: 'module'});
  try {
    const image = await new Promise<RGBE>((resolve, reject) => {
      worker.onmessage = e => e.data ? resolve(e.data) : reject(new Error('Invalid HDR'));
      worker.onerror = reject;
      worker.postMessage(buffer, [buffer]);
    });
    const texture = new THREE.DataTexture(image.data, image.width, image.height, THREE.RGBAFormat, image.type);
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.colorSpace = THREE.LinearSRGBColorSpace;
    texture.minFilter = texture.magFilter = THREE.LinearFilter;
    texture.flipY = true;
    texture.needsUpdate = true;
    return texture;
  } finally {
    worker.terminate();
  }
}

function filmMaterial(atlas: THREE.Texture, env: THREE.Texture | null, green: boolean) {
  const toon = new THREE.MeshToonMaterial({
    map: atlas, emissiveMap: atlas, fog: false, side: THREE.DoubleSide,
  });
  toon.userData.theme = {
    riso: { color: 0xfffae9, emissive: 0xfffce6, emissiveIntensity: .084 },
    theater: { color: green ? 0x598fa4 : 0xa76580, emissive: green ? 0x66f7ff : 0xff916b, emissiveIntensity: .39 },
  };
  // Toon materials do not sample scene.environment. Reflect the original radiance
  // map explicitly and reserve the top of the UV atlas for the two cut edges.
  const theme = {value: 0};
  toon.onBeforeRender = () => { theme.value = toon.userData.mix ?? 0 };
  toon.customProgramCacheKey = () => env ? 'bilayer-hdr' : 'bilayer';
  toon.onBeforeCompile = shader => {
    shader.uniforms.uStageMix = theme;
    if (env) shader.uniforms.uInterior = {value: env};
    shader.fragmentShader = 'uniform float uStageMix;\n' +
      (env ? 'uniform sampler2D uInterior;\n' : '') +
      shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 eye = normalize(vViewPosition);
        float cosine = clamp(dot(eye, normal), 0., 1.);
        float edge = pow(1. - cosine, 2.4);
        float glass = float(vMapUv.y > 0.54 || vMapUv.y < 0.21);
        float thickness = 400. + 100. * sin(62.83*vMapUv.x + 12.6*vMapUv.y);
        float optical = 2. * 1.33 * thickness * sqrt(1. - (1.-cosine*cosine)/1.7689);
        vec3 iridescence = .5 + .5*cos(6.2831853 * optical / vec3(650., 530., 460.));
        vec3 reflection = vec3(0.);
        ${env ? `
          vec3 direction = inverseTransformDirection(reflect(-eye,normal), viewMatrix);
          reflection = texture2D(uInterior, equirectUv(direction)).rgb;
          reflection /= 1. + reflection;
        ` : ''}
        float rim = glass * (.12 + .88*edge);
        outgoingLight *= 1. - .3*uStageMix*(1.-glass);
        outgoingLight += rim * mix(.26,1.24,uStageMix) * (iridescence + reflection);
        outgoingLight += glass * reflection * mix(.09,.38,uStageMix);
        #include <opaque_fragment>
      `);
  };
  return toon;
}

export async function loadEnvelope(id: TheaterMeta['id']) {
  const draco = new DRACOLoader(manager).setWorkerLimit(1);
  const loader = new GLTFLoader().setDRACOLoader(draco);
  const model = await loader.loadAsync(files[id]).finally(() => draco.dispose());
  const shell = model.scene.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  const atlas = shell.material.map!;
  const environment = await loadEnvironment().catch(() => null);
  const material = filmMaterial(atlas, environment, id === 'chloroplast');
  shell.material.dispose();
  (shell as THREE.Mesh).material = material;
  const mixer = new THREE.AnimationMixer(model.scene);
  mixer.clipAction(model.animations[0]).play();
  return {
    root: model.scene,
    environment,
    animate: (dt: number) => { mixer.update(dt) },
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(model.scene);
      model.scene.removeFromParent();
      shell.geometry.dispose();
      material.dispose();
      atlas.dispose();
      atlas.source.data?.close?.();
      environment?.dispose();
    },
  };
}
