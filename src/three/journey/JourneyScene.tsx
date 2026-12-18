import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { structures } from '../../content/atlas';
import { journey, maizeParts, stopDepth, type MaizePart } from '../../content/journey';
import type { StructureId } from '../../content/types';
import { StageView, useStage, type StageElements } from '../../lib/useStage';
import { buildChloroplastModel, buildGranumNeighborhood } from '../layers/chloroplast';
import { buildLeaf } from '../layers/leaf';
import { buildThylakoid } from '../layers/thylakoid';
import { buildTissue, type TissueModel } from '../layers/tissue';
import { prepareFade, releaseScope, setFade, withScope } from '../materials';
import { COLORS } from '../palette';
import { Stage, type LeaderPositions, type StageContext } from '../runtime';
import {buildPlate,greenFocus} from '../layers/plate';
import {buildMaize} from '../layers/maize';
import { getGlowTexture, mulberry32 } from '../textures';
import { trackPulse } from '../theme';
import { envelopeLayer } from '../theater/envelopeLayer';

export const DEPTH_MIN = -0.5;
export const DEPTH_MAX = 7.62;

export interface JourneyHud {
  depth: number;
  /** 视野高度（纳米）。 */
  viewNm: number;
  /** 比例尺代表的真实长度（纳米）与屏幕像素长度。 */
  barNm: number;
  barPx: number;
}

export interface JourneySceneProps {
  /** 目标深度：由滚动或自由探索给出。 */
  getDepth: () => number;
  labelsOn: boolean;
  onHud?: (hud: JourneyHud) => void;
  onReset?: () => void;
  onZoom?: (factor: number) => void;
  onSelectStructure?: (id: StructureId) => void;
  onSelectPart?: (id: MaizePart) => void;
  /** 叶片与组织层构建完成（入场镜头可以开始）。 */
  onReady?: () => void;
}

export interface JourneyHandle {
  capture: (width: number, height: number) => HTMLCanvasElement;
  /** 海报比例尺：给定图版高度（像素），返回当前深度下的真实长度与像素长度。 */
  measure: (plateHeightPx: number) => { viewNm: number; barNm: number; barPx: number };
}

interface Layer {
  id: string;
  group: THREE.Group;
  /** 内容的一个单位等于多少米。 */
  metersPerUnit: number;
  /** 内容坐标中映射到层原点的点。 */
  focus: THREE.Vector3;
  /** [淡入起点, 完全可见起点, 完全可见终点, 淡出终点] */
  range: [number, number, number, number];
  materials: THREE.Material[];
  update(t: number): void;
  /** 停留时的注视点（内容坐标）与过渡区间。 */
  look?: THREE.Vector3;
  lookRange?: [number, number];
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** 主角叶绿体在细胞里的位置（微米）。 */
export const HERO_CHLOROPLAST = greenFocus;
/** 朝向相机倾斜，让剖面正对镜头。 */
const HERO_TILT = 0.22;

/** 每站的相机角度：theta 为方位角，phi 为与竖直方向的夹角。 */
const CAMERA_KEYS: Array<{ d: number; theta: number; phi: number }> = [
  [0.10,1.43],[0.3,.78],[0.25,1.15],[-.29,.69],[.1,.85],[.18,1.08],[.21,1.27]
].map(([theta,phi],i)=>({d:stopDepth(journey.stops[i]),theta,phi}));

/** 层与层之间的交接深度：在这里粒子最浓。 */
const HANDOFFS = [.58, 2.22, 3.97, 4.93, 6.12, 7.16];

function cameraAt(d: number): { theta: number; phi: number } {
  const keys = CAMERA_KEYS;
  if (d <= keys[0].d) return keys[0];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (d <= b.d) {
      const u = (d - a.d) / (b.d - a.d);
      return { theta: lerp(a.theta, b.theta, u), phi: lerp(a.phi, b.phi, u) };
    }
  }
  return keys[keys.length - 1];
}

function niceBar(viewNm: number, height: number, width=Infinity): { barNm: number; barPx: number } {
  const nmPerPx = viewNm / Math.max(1, height);
  const raw = (width<650?31:110) * nmPerPx;
  const base = Math.pow(10, Math.floor(Math.log10(raw)));
  for (const m of [5, 2, 1]) {
    const v = m * base;
    if (v <= raw * 1.35) return { barNm: v, barPx: v / nmPerPx };
  }
  return { barNm: base, barPx: base / nmPerPx };
}

export const CELL_DEPTH = stopDepth(journey.stops[3]);

const leaders = {
  cell: {
    wide:{wall:[.115,.22],chloroplast:[.85,.22],nucleus:[.095,.62],vacuole:[.89,.51],mitochondria:[.81,.81]},
    narrow:{wall:[.135,.18],chloroplast:[.84,.18],nucleus:[.115,.68],vacuole:[.88,.49],mitochondria:[.8,.78]},
  },
  maize: {
    wide:{
      'maize-tassel':[.705,.105],'maize-blade':[.185,.285],'maize-ear':[.817,.497],
      'maize-stem':[.14,.562],'maize-sheath':[.805,.666],'maize-roots':[.32,.905],
    },
    narrow:{
      'maize-tassel':[.79,.093],'maize-blade':[.135,.29],'maize-ear':[.875,.49],
      'maize-stem':[.103,.567],'maize-sheath':[.872,.661],'maize-roots':[.234,.91],
    },
  },
} as const satisfies Record<string,Record<'wide'|'narrow',LeaderPositions>>;

export function landmarkStop(depth:number){
  if(depth<.35)return 'maize';
  if(depth>4.2 && depth<4.52)return 'cell';
  return null;
}

function createJourney(els: StageElements, getProps: () => JourneySceneProps) {
  let depth = CELL_DEPTH;
  let first = true;
  let thetaOffset = 0;
  let phiOffset = 0;
  let lastBasePhi = CAMERA_KEYS[3].phi;
  let radius = 3.2;
  let tissue: TissueModel | null = null;
  let fx: JourneyFx | null = null;
  let cellOpacity = 0;
  let envelope: ReturnType<typeof envelopeLayer>;
  let lastHud = { depth: -1, barNm: -1, barPx: -1 };
  const layers: Layer[] = [];
  const pending = new Set<number>();
  let disposed = false;
  const later = (callback: () => void, delay: number) => {
    const timer = window.setTimeout(() => {
      pending.delete(timer);
      if (!disposed) callback();
    }, delay);
    pending.add(timer);
  };
  const lookTarget = new THREE.Vector3();
  const tmp = new THREE.Vector3();

  const addLayer = (ctx: StageContext, layer: Layer) => {
    layer.materials = prepareFade(layer.group);
    ctx.scene.add(layer.group);
    layers.push(layer);
  };

  const stage = new Stage({
    canvas: els.canvas,
    container: els.container,
    labelLayer: els.labelLayer,
    fov: 32,
    near: 0.05,
    far: 120,
    orbit: {
      minRadius: 1.55,
      maxRadius: 12,
      panLimit: 0.4,
      onThetaDelta: (delta) => {
        thetaOffset += delta;
      },
      onReset: () => {
        getProps().onReset?.();
        thetaOffset = 0;
        phiOffset = 0;
        stage.orbit.goal.phi=lastBasePhi;
        stage.orbit.touch();
      },
      onZoom: (factor) => getProps().onZoom?.(factor),
    },

    build(ctx) {
      // 首帧需要的两层：细胞与叶绿体，同步构建。
      const specimen = withScope('journey-cell', () => buildPlate());
      const cell: Layer = {
        id: 'cell',
        group: specimen.group,
        metersPerUnit: 1e-6,
        focus: HERO_CHLOROPLAST.clone(),
        range: [3.72, 4.12, 4.78, 5.04],
        materials: [],
        update: (t) => specimen.update(t),
        look: new THREE.Vector3(0, -1.9, 0),
        lookRange: [4.34, 4.91],
      };
      addLayer(ctx, cell);

      const chloroplast = withScope('journey-chloroplast', () => buildChloroplastModel());
      const holder = new THREE.Group();
      holder.add(chloroplast.group);
      chloroplast.group.rotation.x = HERO_TILT;
      chloroplast.group.updateMatrix();
      // 倾斜后的焦点：把主基粒顶面换算到层坐标。
      const focus = chloroplast.focus.clone().applyMatrix4(chloroplast.group.matrix);
      const look = new THREE.Vector3(0, 0.15, 0).applyMatrix4(chloroplast.group.matrix);
      const greenLayer: Layer = {
        id: 'chloroplast',
        group: holder,
        metersPerUnit: 1e-6,
        focus,
        range: [4.72, 5.02, 5.93, 6.26],
        materials: [],
        update: (t) => chloroplast.update(t),
        look,
        lookRange: [5.5, 5.9],
      };
      addLayer(ctx, greenLayer);
      envelope = envelopeLayer(ctx, 'chloroplast', chloroplast.group, greenLayer.materials);

      // Show only separated landmarks here. The full index lives in the atlas.
      const cellGroup = cell.group;
      for (const s of structures) {
        const anchor=specimen.anchors[s.id];
        if(!anchor)continue;
        ctx.labels?.add({
          id: s.id,
          text: s.short,
          index: s.index,
          anchor: () => cellGroup.localToWorld(anchor.clone()),
          onClick: () => getProps().onSelectStructure?.(s.id),
        });
      }

      // 交接粒子：孔版模式下是纸纤维，剧场模式下是发光微粒。
      const rand = mulberry32(2024);
      const count = 240;
      const dirs: THREE.Vector3[] = [];
      for (let i = 0; i < count; i++) {
        dirs.push(new THREE.Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).normalize());
      }
      const seeds = dirs.map(() => ({ r: 0.3 + rand() * 0.5, speed: 0.12 + rand() * 0.2, phase: rand() }));

      const moteGeo = new THREE.BufferGeometry();
      const motePos = new Float32Array(count * 3);
      moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
      const motes = new THREE.Points(
        moteGeo,
        trackPulse(
          new THREE.PointsMaterial({
            map: getGlowTexture(),
            size: 0.085,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            color: COLORS.butter,
          }),
        ),
      );
      motes.material.userData.theme = { riso: { opacity: 0 }, theater: { opacity: 0.9 } };
      motes.frustumCulled = false;
      ctx.scene.add(motes);

      const speckGeo = new THREE.BufferGeometry();
      const speckPos = new Float32Array(count * 3);
      speckGeo.setAttribute('position', new THREE.BufferAttribute(speckPos, 3));
      const specks = new THREE.Points(
        speckGeo,
        trackPulse(new THREE.PointsMaterial({ color: COLORS.ink, size: 0.016, transparent: true, depthWrite: false })),
      );
      specks.material.userData.theme = { riso: { opacity: 0.55 }, theater: { opacity: 0 } };
      specks.frustumCulled = false;
      ctx.scene.add(specks);

      const fibreCount = 90;
      const fibreGeo = new THREE.BufferGeometry();
      const fibrePos = new Float32Array(fibreCount * 6);
      fibreGeo.setAttribute('position', new THREE.BufferAttribute(fibrePos, 3));
      const fibres = new THREE.LineSegments(
        fibreGeo,
        trackPulse(new THREE.LineBasicMaterial({ color: COLORS.ink, transparent: true, depthWrite: false })),
      );
      fibres.material.userData.theme = { riso: { opacity: 0.5 }, theater: { opacity: 0 } };
      fibres.frustumCulled = false;
      ctx.scene.add(fibres);
      const fibreDirs = dirs.slice(0, fibreCount).map((d) => ({
        dir: d,
        spin: new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(),
        len: 0.05 + rand() * 0.1,
        r: 0.35 + rand() * 0.9,
      }));

      // 剧场模式下的体积光柱。
      const shaftTex = (() => {
        const c = document.createElement('canvas');
        c.width = 64;
        c.height = 256;
        const g = c.getContext('2d');
        if (g) {
          const grad = g.createLinearGradient(0, 0, 0, 256);
          grad.addColorStop(0, 'rgba(255,255,255,0)');
          grad.addColorStop(0.5, 'rgba(255,255,255,0.9)');
          grad.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = grad;
          g.fillRect(0, 0, 64, 256);
          const side = g.createLinearGradient(0, 0, 64, 0);
          side.addColorStop(0, 'rgba(0,0,0,1)');
          side.addColorStop(0.5, 'rgba(0,0,0,0)');
          side.addColorStop(1, 'rgba(0,0,0,1)');
          g.globalCompositeOperation = 'destination-out';
          g.fillStyle = side;
          g.fillRect(0, 0, 64, 256);
        }
        return new THREE.CanvasTexture(c);
      })();
      const shafts: THREE.Mesh[] = [];
      for (let i = 0; i < 3; i++) {
        const shaft = new THREE.Mesh(
          new THREE.PlaneGeometry(0.55, 3.4),
          trackPulse(
            new THREE.MeshBasicMaterial({
              map: shaftTex,
              transparent: true,
              depthWrite: false,
              blending: THREE.AdditiveBlending,
              color: i === 1 ? COLORS.mint : COLORS.butter,
            }),
          ),
        );
        shaft.material.userData.theme = { riso: { opacity: 0 }, theater: { opacity: 0.16 } };
        shaft.position.set((i - 1) * 0.9, 0.3, -0.9 - i * 0.2);
        shaft.rotation.z = (i - 1) * 0.32;
        ctx.scene.add(shaft);
        shafts.push(shaft);
      }

      fx = { dirs, seeds, motes, specks, fibres, fibreDirs, shafts, motePos, speckPos, fibrePos };

      // On a direct visit only the batch containing the destination must be
      // ready before Stage's first draw. The plain homepage still defers both.
      const initialDepth = getProps().getDepth();
      const batch = (eager:boolean, build:()=>void, delay:number) => {
        if(eager) build();
        else later(()=>{build();stage.refreshTheme()},delay);
      };
      batch(initialDepth < cell.range[1], () => {
        try {
          const maize = withScope('journey-maize',buildMaize);
          for(const key of Object.keys(maizeParts) as MaizePart[]){
            ctx.labels?.add({
              id:'maize-'+key, text:maizeParts[key].name, anchor:maize.anchors[key],
              onClick:()=>getProps().onSelectPart?.(key),
            });
          }
          addLayer(ctx,{id:'maize',group:maize.group,metersPerUnit:1,
            focus:maize.focus,look:new THREE.Vector3(),lookRange:[-.28,.33],
            range:[-9,-9,.34,.82],materials:[],update:maize.update});
          const leaf = withScope('journey-leaf', () => buildLeaf());
          addLayer(ctx, {
            id: 'leaf',
            group: leaf.group,
            metersPerUnit: 0.01,
            focus: new THREE.Vector3(),
            range: [.33,.8,1.98,2.45],
            materials: [],
            update: (t) => leaf.update(t),
            look: new THREE.Vector3(-0.5, 0, 0),
            lookRange: [1.6, 2.1],
          });
          tissue = withScope('journey-tissue', () => buildTissue(HERO_CHLOROPLAST));
          addLayer(ctx, {
            id: 'tissue',
            group: tissue.group,
            metersPerUnit: 1e-3,
            focus: tissue.focus.clone(),
            range: [1.96, 2.4, 3.74, 4.13],
            materials: [],
            update: (t) => tissue?.update(t),
            look: new THREE.Vector3(0, -0.08, 0.3),
            lookRange: [3.3, 3.8],
          });
        } catch (err) {
          console.warn('叶片或组织层构建失败', err);
        }
        getProps().onReady?.();
      }, 40);

      batch(initialDepth > greenLayer.range[2], () => {
        try {
          const granum = withScope('journey-granum', () => buildGranumNeighborhood());
          addLayer(ctx, {
            id: 'granum',
            group: granum.group,
            metersPerUnit: 1e-6,
            focus: new THREE.Vector3(),
            range: [5.88,6.2,6.94,7.25],
            materials: [],
            update: (t) => granum.update(t),
            look: new THREE.Vector3(0, -0.14, 0),
            lookRange: [6.8, 7.2],
          });
          const membrane = withScope('journey-molecule', () => buildThylakoid({ calvin: false }));
          const holder = new THREE.Group();
          holder.add(membrane.group);
          // 翻过来：基质在上，类囊体腔在下，与基粒顶面圆盘一致。
          membrane.group.rotation.z = Math.PI;
          // Same calibration as the theater: a 2.2-unit membrane is about 5 nm.
          addLayer(ctx, {
            id: 'molecule',
            group: holder,
            metersPerUnit: 2.25e-9,
            focus: new THREE.Vector3(),
            range: [6.92,7.26,99,100],
            materials: [],
            update: (t) => membrane.update(t, 4),
            look: new THREE.Vector3(-10.2,1,0),
          });
        } catch (err) {
          console.warn('基粒或分子层构建失败', err);
        }
      }, 400);
    },

    resize(ctx, w, h) {
      // 窄屏时把相机拉远，保证标本横向不被裁掉。
      radius = Math.max(1.8, 2.08*h/w);
      ctx.camera.clearViewOffset();
    },

    frame(ctx, dt, time) {
      const props = getProps();
      const reduced = ctx.reduced();
      const wanted = clamp(props.getDepth(), DEPTH_MIN, DEPTH_MAX);
      // Hold the last complete plate if a direct deep link beats a deferred layer.
      const target = layers.some(({range:[,b,c]})=>wanted>=b&&wanted<=c)||layers.length===7 ? wanted : CELL_DEPTH;
      if (first || reduced) depth = target;
      else depth += (target - depth) * (1 - Math.exp(-dt / 0.11));
      const viewMeters = Math.pow(10, -depth);
      const aspect = ctx.width()/ctx.height();
      const framing = Math.max(1, 1.34/aspect);
      // The upright plant needs less horizontal padding than the leaf section.
      const specimenWidth=lerp(1.62,2.08,smooth(-.3,.52,depth));
      radius= Math.max(1.8, specimenWidth/aspect) + smooth(7,7.42,depth)*(.51*framing) + smooth(5.95,6.33,depth)*(1-smooth(6.52,7.2,depth))*.62 + (1-smooth(3.72,4.24,depth))*smooth(1,1.3,depth)*.35;

      lookTarget.set(0, 0, 0);
      cellOpacity = 0;
      for (const layer of layers) {
        const [a, b, c, e] = layer.range;
        const opacity = smooth(a, b, depth) * (1 - smooth(c, e, depth));
        const visible = opacity > 0.003;
        layer.group.visible = visible;
        if (layer.id === 'cell') cellOpacity = opacity;
        if (!visible) continue;
        if (layer.id === 'chloroplast') envelope.update(dt);
        // An animated specimen may move the point the camera is approaching.
        layer.update(time);
        const scale = layer.metersPerUnit / viewMeters;
        layer.group.scale.setScalar(scale);
        layer.group.position.copy(layer.focus).multiplyScalar(-scale);
        setFade(layer.materials, opacity);
        if (layer.look && layer.lookRange) {
          const w = 1 - smooth(layer.lookRange[0], layer.lookRange[1], depth);
          if (w > 0) {
            tmp.copy(layer.look).sub(layer.focus).multiplyScalar(scale * w * opacity);
            lookTarget.add(tmp);
          }
        } else if (layer.look && layer.id === 'molecule') {
          tmp.copy(layer.look).multiplyScalar(scale*smooth(7.12,7.5,depth));
          lookTarget.add(tmp);
        }
      }
      tissue?.setHeroVisible(cellOpacity < 0.5);

      // 相机：按深度取关键帧，再叠加用户的拖动偏移。
      const key = cameraAt(depth);
      if (first) {
        lastBasePhi = key.phi;
        phiOffset = 0;
      } else {
        phiOffset += ctx.orbit.goal.phi - (lastBasePhi + phiOffset);
      }
      lastBasePhi = key.phi;
      ctx.orbit.setGoal({
        theta: key.theta + thetaOffset,
        phi: clamp(key.phi + phiOffset, 0.2, 2.95),
        radius,
        target: lookTarget,
      });
      if (first || reduced) ctx.orbit.snap();
      // The target is already eased in logarithmic space. Do not apply a
      // second delay that would pan beyond the next object on a fast zoom.
      ctx.orbit.cam.target.copy(lookTarget);
      ctx.stage.drift = 'sway';

      // 交接粒子。
      const particles = fx;
      if (particles) {
        let intensity = 0;
        for (const h of HANDOFFS) intensity = Math.max(intensity, Math.exp(-(((depth - h) / 0.24) ** 2)));
        const breathe = 0.22;
        const show = Math.max(intensity, breathe * ctx.themeMix());
        for (let i = 0; i < particles.dirs.length; i++) {
          const seed = particles.seeds[i];
          const k = (time * seed.speed + seed.phase) % 1;
          const r = seed.r + k * 1.1;
          const d = particles.dirs[i];
          particles.motePos[i * 3] = d.x * r;
          particles.motePos[i * 3 + 1] = d.y * r * 0.8;
          particles.motePos[i * 3 + 2] = d.z * r;
          particles.speckPos[i * 3] = d.x * r;
          particles.speckPos[i * 3 + 1] = d.y * r * 0.8;
          particles.speckPos[i * 3 + 2] = d.z * r;
        }
        particles.motes.geometry.getAttribute('position').needsUpdate = true;
        particles.specks.geometry.getAttribute('position').needsUpdate = true;
        (particles.motes.material as THREE.Material).userData.fade = show;
        (particles.specks.material as THREE.Material).userData.fade = intensity;
        (particles.fibres.material as THREE.Material).userData.fade = intensity;
        particles.fibres.rotation.y = time * 0.05;
        particles.fibreDirs.forEach((f, i) => {
          const k = (time * 0.1 + i * 0.137) % 1;
          const r = f.r + k * 0.5;
          const a = time * 0.4 + i;
          const ox = Math.cos(a) * f.len * 0.5;
          const oy = Math.sin(a) * f.len * 0.5;
          particles.fibrePos[i * 6] = f.dir.x * r + ox;
          particles.fibrePos[i * 6 + 1] = f.dir.y * r * 0.8 + oy;
          particles.fibrePos[i * 6 + 2] = f.dir.z * r;
          particles.fibrePos[i * 6 + 3] = f.dir.x * r - ox;
          particles.fibrePos[i * 6 + 4] = f.dir.y * r * 0.8 - oy;
          particles.fibrePos[i * 6 + 5] = f.dir.z * r;
        });
        particles.fibres.geometry.getAttribute('position').needsUpdate = true;
        particles.shafts.forEach((shaft, i) => {
          shaft.rotation.z = (i - 1) * 0.32 + Math.sin(time * 0.2 + i) * 0.06;
        });
      }

      const labelStop = props.labelsOn && landmarkStop(depth);
      ctx.labels?.update(ctx.camera, ctx.width(), ctx.height(), {
        show: !!labelStop,
        leaders: labelStop ? leaders[labelStop][ctx.width()>=560?'wide':'narrow'] : undefined,
      });

      // HUD：当前尺度与比例尺。
      if (props.onHud) {
        const cam = ctx.camera;
        const viewNm = 2 * ctx.orbit.cam.radius * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * viewMeters * 1e9;
        const bar = niceBar(viewNm, ctx.height(), ctx.width());
        if (Math.abs(depth - lastHud.depth) > 0.0005 || bar.barNm !== lastHud.barNm || Math.abs(lastHud.barPx-bar.barPx)>.1) {
          lastHud = { depth, barNm: bar.barNm, barPx:bar.barPx };
          props.onHud({ depth, viewNm, barNm: bar.barNm, barPx: bar.barPx });
        }
      }
      first = false;
    },
  });

  stage.start();

  return {
    handle: {
      capture: (width: number, height: number) => stage.capture(width, height),
      measure: (plateHeightPx: number) => {
        const viewNm = stage.viewHeightUnits() * Math.pow(10, -depth) * 1e9;
        return { viewNm, ...niceBar(viewNm, plateHeightPx) };
      },
    } satisfies JourneyHandle,
    dispose() {
      disposed = true;
      for (const timer of pending) window.clearTimeout(timer);
      pending.clear();
      envelope.dispose();
      stage.dispose();
      for (const name of ['journey-maize', 'journey-leaf', 'journey-tissue', 'journey-cell', 'journey-chloroplast', 'journey-granum', 'journey-molecule']) {
        releaseScope(name);
      }
    },
  };
}

interface JourneyFx {
  dirs: THREE.Vector3[];
  seeds: Array<{ r: number; speed: number; phase: number }>;
  motes: THREE.Points;
  specks: THREE.Points;
  fibres: THREE.LineSegments;
  fibreDirs: Array<{ dir: THREE.Vector3; spin: THREE.Vector3; len: number; r: number }>;
  shafts: THREE.Mesh[];
  motePos: Float32Array;
  speckPos: Float32Array;
  fibrePos: Float32Array;
}

export function JourneyScene({
  sceneRef,
  ...props
}: JourneySceneProps & { sceneRef?: React.MutableRefObject<JourneyHandle | null> }) {
  const propsRef = useRef(props);
  propsRef.current = props;
  const { containerRef, canvasRef, labelRef, apiRef, failed } = useStage(
    (els) => createJourney(els, () => propsRef.current),
    [],
  );
  useEffect(() => {
    if (sceneRef) sceneRef.current = failed?null:apiRef.current?.handle ?? null;
    return () => {
      if (sceneRef) sceneRef.current = null;
    };
  }, [sceneRef, apiRef, failed]);

  useEffect(()=>{
    if(!failed)return;
    const tick=()=>{
      const d=propsRef.current.getDepth();
      const viewNm=1e9*10**-d;
      propsRef.current.onHud?.({depth:d,viewNm,...niceBar(viewNm,canvasRef.current?.clientHeight||400,canvasRef.current?.clientWidth||320)});
    };
    tick();
    const timer=setInterval(tick,150);
    return ()=>clearInterval(timer);
  },[failed,canvasRef]);
  return (
    <StageView
      containerRef={containerRef}
      canvasRef={canvasRef}
      labelRef={labelRef}
      failed={failed}
      ariaLabel="十的次方之旅：从玉米连续缩放到分子机器的三维场景。方向键环绕，Ctrl 加滚轮或双指缩放，Esc 重置视角。"
      fallbackText="细胞层：细胞壁、质膜、液泡、细胞核、叶绿体、线粒体、内质网与高尔基体。"
    />
  );
}
