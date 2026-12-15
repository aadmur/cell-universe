import {saveStage} from '../../lib/poster';
import * as THREE from 'three';
import type { StageElements, StageApi } from '../../lib/useStage';
import type { TheaterMeta } from '../../content/theaters';
import { Stage } from '../runtime';
import { buildChloroplastModel } from '../layers/chloroplast';
import { buildThylakoid } from '../layers/thylakoid';
import { addOutline, toon, prepareFade, setFade, withScope, releaseScope } from '../materials';
import { COLORS } from '../palette';
import { buildMitochondrionTheater } from './Mitochondrion';
import { buildMitochondrialMembrane } from './MitochondrialMembrane';
import type { MembraneModel } from './sceneHelpers';
import type { loadEnvelope } from './bakedEnvelope';

export interface TheaterSceneProps {
  meta: TheaterMeta;
  view: 'organelle' | 'membrane';
  activeStep: number;
  playing: boolean;
  time?:number;
  labelsOn: boolean;
  onSelectStep: (step: number) => void;
  focus?:string;
  onFocus?:(id:string)=>void;
  onLost: () => void;
}

export interface TheaterSceneHandle extends StageApi {
  zoom(factor: number): void;
  poster():Promise<void>;
  reset(): void;
}

export function createTheaterScene(
  elements: StageElements,
  getProps: () => TheaterSceneProps,
): TheaterSceneHandle {
  let localTime = 0;
  let overviewRadius = 65;
  let previousView: TheaterSceneProps['view'] | null = null;
  let previousStep = -1;
  let previousFocus:string|undefined;
  let disposed = false;
  let envelope: Awaited<ReturnType<typeof loadEnvelope>> | undefined;
  let membrane: MembraneModel;
  let organelle: { group: THREE.Group; update(time: number): void };
  let highlight: THREE.Mesh;
  let blend=getProps().view==='membrane'?1:0;
  let shellPaint:THREE.Material[]=[],machinePaint:THREE.Material[]=[];
  const labelViews = new Map<string, 'organelle' | 'membrane'>();
  const membraneLabelSteps = new Map<string, number[]>();

  const stage = new Stage({
    canvas: elements.canvas,
    container: elements.container,
    labelLayer: elements.labelLayer,
    fov: 36,
    near: 0.1,
    far: 500,
    orbit: { minRadius: .68, maxRadius: 160, panLimit: 28, onReset: reset },
    build(ctx) {
      const props = getProps();
      if (props.meta.id === 'chloroplast') {
        organelle = withScope('outer',buildChloroplastModel);
        membrane = withScope('inner',()=>buildThylakoid({calvin:true}));
      } else {
        organelle = withScope('outer',buildMitochondrionTheater);
        membrane = withScope('inner',buildMitochondrialMembrane);
      }
      shellPaint=prepareFade(organelle.group);
      machinePaint=prepareFade(membrane.group);
      ctx.scene.add(organelle.group, membrane.group);
      for (const label of props.meta.labels) {
        ctx.labels?.add({
          id: `organelle-${label.id}`,
          text: label.text,
          anchor: new THREE.Vector3(...label.pos),
          onClick:()=>getProps().onFocus?.(getProps().focus===label.id?'':label.id),
        });
        labelViews.set(`organelle-${label.id}`, 'organelle');
      }
      for (const label of membrane.labels) {
        const id = `membrane-${label.id}`;
        ctx.labels?.add({
          id,
          text: label.text,
          index: String(label.steps[0] ?? ''),
          anchor: new THREE.Vector3(...label.pos),
          onClick: () => getProps().onSelectStep(label.steps[0] ?? 0),
        });
        labelViews.set(id, 'membrane');
        membraneLabelSteps.set(id, label.steps);
      }
      highlight = new THREE.Mesh(
        new THREE.TorusGeometry(3, 0.13, 10, 48),
        toon(COLORS.butter, { emissive: COLORS.butter, emissiveIntensity: 0.6 }),
      );
      addOutline(highlight, 0.05);
      highlight.visible = false;
      ctx.scene.add(highlight);
    },
    frame(ctx, dt) {
      const props = getProps();
      if(props.time!==undefined) localTime=props.time;
      else if (props.playing && !ctx.reduced()) localTime += dt;
      const target=props.view==='organelle'?0:1;
      blend=ctx.reduced()?target:THREE.MathUtils.clamp(blend+(target?1:-1)*dt/.68,0,1);
      const amount=blend*blend*(3-2*blend);
      organelle.group.visible=amount<1;
      membrane.group.visible=amount>0;
      organelle.group.scale.setScalar(1+amount*10);
      membrane.group.scale.setScalar(.075+.925*amount);
      setFade(shellPaint,1-amount);
      setFade(machinePaint,amount);
      if (organelle.group.visible) {
        organelle.update(localTime);
        if (!ctx.reduced()) envelope?.animate(dt);
      }
      if(membrane.group.visible)membrane.update(localTime, props.activeStep);
      if (previousView !== props.view) {
        const initial=previousView===null;
        previousView = props.view;
        previousStep=props.activeStep;
        applyCamera(ctx.stage);
        if(initial)ctx.orbit.snap();
      }
      if (previousStep !== props.activeStep || previousFocus!==props.focus) {
        previousFocus=props.focus;
        previousStep = props.activeStep;
        applyCamera(ctx.stage);
      }
      const activeSpot = membrane.highlights[props.activeStep];
      highlight.visible = props.view === 'membrane' && Boolean(activeSpot);
      if (activeSpot) {
        highlight.position.set(activeSpot[0], activeSpot[1], 2.6);
        highlight.quaternion.copy(ctx.camera.quaternion);
        highlight.scale.setScalar(1 + Math.sin(localTime * 2) * 0.05);
      }
      for (const [id, view] of labelViews) ctx.labels?.setHidden(id, view !== props.view);
      ctx.labels?.update(ctx.camera, ctx.width(), ctx.height(), {
        show: props.labelsOn && target===blend,
        active: id => id==='organelle-'+props.focus || (membraneLabelSteps.get(id)?.includes(props.activeStep) ?? false),
        dim: id => props.activeStep > 0 && labelViews.get(id) === 'membrane' &&
          !(membraneLabelSteps.get(id)?.includes(props.activeStep) ?? false),
      });
      ctx.stage.drift = props.view === 'organelle' && props.playing ? 'sway' : 'none';
    },
    resize(ctx, width, height) {
      const aspect = width / Math.max(height, 1);
      ctx.camera.fov = width < 540 ? 44 : aspect < 1.2 ? 40 : 36;
      ctx.camera.updateProjectionMatrix();
      const halfFov = THREE.MathUtils.degToRad(ctx.camera.fov / 2);
      overviewRadius = Math.min(145, Math.max(
        26 / (Math.tan(halfFov) * aspect),
        22 / Math.tan(halfFov),
      ));
      if (previousView && ctx.width()===width) applyCamera(ctx.stage);
    },
    onContextLost: () => getProps().onLost(),
  });

  function reset(){
    if(getProps().focus)getProps().onFocus?.('');
    else applyCamera();
  }
  function applyCamera(rig:Stage=stage): void {
    const { view, activeStep, meta, focus } = getProps();
    if (view === 'organelle') {
      const detail=meta.labels.find(l=>l.id===focus);
      const radius=Math.max(7,(meta.id==='chloroplast'?3.25:5.65)/(Math.tan(rig.camera.fov*Math.PI/360)*rig.camera.aspect));
      const close=focus==='lumen'||focus==='ribo';
      rig.orbit.setGoal({
        theta:detail?-.15:.2, phi:focus==='lumen'?1.35:detail?1.02:.87,
        radius:detail?Math.max(.88,radius*(close?.105:.26)):radius,
        target:detail?new THREE.Vector3(...detail.pos):new THREE.Vector3()
      });
    } else {
      const point = membrane.highlights[activeStep];
      const narrow = elements.container.clientWidth < 540;
      const focus = activeStep > 0 && point;
      rig.orbit.setGoal({
        theta: 0.03,
        phi: 1.48,
        radius: focus ? narrow?38:26 : overviewRadius,
        target: new THREE.Vector3(...(focus ? point : [0, -2.5, 0] as [number, number, number])),
      });
    }
    rig.orbit.touch();
    if (rig.ctx.reduced()) rig.orbit.snap();
  }

  applyCamera();
  stage.orbit.snap();
  stage.start();
  // The original cutaway stays interactive throughout download and decoding.
  const id = getProps().meta.id;
  elements.canvas.dataset.envelope = 'procedural';
  void import('./bakedEnvelope').then(async ({ loadEnvelope }) => {
    if (disposed) return;
    const result = await loadEnvelope(id);
    if (disposed) return result.dispose();
    envelope = result;
    shellPaint.push(...prepareFade(result.root));
    for (const part of organelle.group.children) {
      if (part.userData.envelope) part.visible = false;
    }
    organelle.group.add(result.root);
    stage.scene.environment = result.environment;
    stage.refreshTheme();
    elements.canvas.dataset.envelope = result.environment ? 'draco-hdr' : 'draco';
  }).catch(() => {
    // Optional assets may be unavailable on the first offline visit.
    if (!disposed) elements.canvas.dataset.envelope = 'procedural';
  });
  return {
    zoom(factor) { stage.orbit.zoom(factor); },
    reset,
    poster(){
      const {meta,view}=getProps();
      const membraneView=view==='membrane';
      const subject=meta.labels.find(l=>l.id===getProps().focus)?.text??meta.short;
      return saveStage(stage,meta.title,membraneView?'膜上分子机器':subject,
        membraneView? 2.25:meta.id==='chloroplast'?1000:2000/9);
    },
    dispose() {
      disposed = true;
      stage.scene.environment = null;
      envelope?.dispose();
      stage.dispose();
      releaseScope('outer');
      releaseScope('inner');
    },
  };
}
