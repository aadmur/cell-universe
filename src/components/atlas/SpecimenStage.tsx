import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {saveStage} from '../../lib/poster';
import { Download, Minus, Plus, RotateCcw, Tags } from 'lucide-react';
import { structureById, structures } from '../../content/atlas';
import type { StructureId } from '../../content/types';
import { StageView, useStage, type StageApi } from '../../lib/useStage';
import { COLORS } from '../../three/palette';
import { Stage } from '../../three/runtime';
import { buildSpecimen, type Specimen } from '../../three/specimen';
import { toon } from '../../three/materials';

interface SpecimenStageProps {
  activeId: StructureId;
  onSelect: (id: StructureId) => void;
}

interface SpecimenApi extends StageApi {
  focus(id: StructureId): void;
  zoom(factor: number): void;
  poster(): void;
  reset(): void;
}

export function SpecimenStage({ activeId, onSelect }: SpecimenStageProps) {
  const [labelsOn, setLabelsOn] = useState(true);
  const propsRef = useRef({ activeId, labelsOn, onSelect });
  propsRef.current = { activeId, labelsOn, onSelect };

  const stageElements = useStage<SpecimenApi>(({ canvas, container, labelLayer }) => {
    let specimen: Specimen | null = null;
    let stage: Stage | null = null;
    let focused: StructureId = propsRef.current.activeId;
    const marker = new THREE.Group();
    const markerMaterial = toon(COLORS.coral, {
      emissive: COLORS.coral,
      emissiveIntensity: 0.65,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.12, 8, 48), markerMaterial);
    const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.045, 6, 48), markerMaterial);
    marker.add(ring, ringOuter);
    marker.renderOrder = 20;

    const focus = (id: StructureId) => {
      focused = id;
      if (!specimen || !stage) return;
      specimen.dividing.group.visible = id === 'cellPlate';
      const target = id === 'overview' ? new THREE.Vector3(0, -1.2, 0) : specimen.anchors[id]().clone();
      const radiusById: Partial<Record<StructureId, number>> = {
        overview: 84,
        vacuole: 60,
        cellPlate: 40,
        wall: 36,
      };
      const radius = radiusById[id] ?? 28;
      const theta = id === 'overview' ? 0 : Math.atan2(target.x, target.z) + 0.18;
      stage.orbit.setGoal({ target, radius, theta, phi: 1.16 });
      stage.orbit.touch();
      if (stage.ctx.reduced()) stage.orbit.snap();
    };

    stage = new Stage({
      canvas,
      container,
      labelLayer,
      fov: 38,
      near: 0.5,
      far: 500,
      orbit: {
        minRadius: 18,
        maxRadius: 130,
        panLimit: 38,
        onReset: () => {focus('overview');propsRef.current.onSelect('overview')},
      },
      build(ctx) {
        specimen = buildSpecimen();
        ctx.scene.add(specimen.group, marker);
        for (const structure of structures) {
          ctx.labels?.add({
            id: structure.id,
            text: structure.short,
            index: structure.index,
            anchor: () => specimen?.anchors[structure.id]() ?? new THREE.Vector3(),
            onClick: () => propsRef.current.onSelect(structure.id),
          });
        }
      },
      frame(ctx, _dt, time) {
        specimen?.update(time);
        const current = propsRef.current;
        if (current.activeId !== focused) focus(current.activeId);
        const anchor = specimen && focused !== 'overview' ? specimen.anchors[focused]() : null;
        marker.visible = anchor !== null;
        if (anchor) {
          if ((focused==='chloroplast'||focused==='mitochondria')&&!ctx.orbit.dragging)ctx.orbit.goal.target.copy(anchor);
          marker.position.copy(anchor);
          marker.quaternion.copy(ctx.camera.quaternion);
          const pulse = ctx.reduced() ? 1 : 1 + Math.sin(time * 3.2) * 0.08;
          marker.scale.setScalar(pulse);
        }
        ctx.labels?.update(ctx.camera, ctx.width(), ctx.height(), {
          show: current.labelsOn,
          active: (id) => id === focused,
          dim: (id) => focused !== 'overview' && id !== focused,
        });
        if (stage) stage.drift = focused === 'overview' ? 'orbit' : 'sway';
      },
      resize(ctx, width, height) {
        ctx.camera.fov = width < 560 || height < 430 ? 48 : 38;
        ctx.camera.updateProjectionMatrix();
      },

    });
    stage.start();
    focus(propsRef.current.activeId);

    return {
      focus,
      zoom: (factor) => stage?.orbit.zoom(factor),
      poster: () => { if(stage)void saveStage(stage,'细胞全景图谱',structureById(focused).short,1000); },
      reset: () => {
        propsRef.current.onSelect('overview');
        focus('overview');
      },
      dispose: () => stage?.dispose(),
    };
  }, []);
  const { containerRef, canvasRef, labelRef, apiRef, failed } = stageElements;

  useEffect(() => {
    apiRef.current?.focus(activeId);
  }, [activeId, apiRef]);

  const active = structureById(activeId);

  return (
    <div className="atlas-stage">
      <div className="riso-card atlas-stage__viewport">
        <StageView
          containerRef={containerRef}
          canvasRef={canvasRef}
          labelRef={labelRef}
          failed={failed}
          ariaLabel={`可交互三维植物细胞标本，当前聚焦${active.name}`}
          fallbackText={`${active.name}：${active.summary} 观察提示：${active.watch}`}
        >
          <div className="stage-grain pointer-events-none absolute inset-0" />
          <div className="atlas-stage__plate">
            <span>PLATE {active.index}</span>
            <b>{active.short}</b>
          </div>
          <div className="atlas-stage__controls" aria-label="标本台镜头控制">
            <button
              type="button"
              className="riso-pill"
              onClick={() => apiRef.current?.zoom(0.84)}
              aria-label="放大标本"
            >
              <Plus aria-hidden="true" />
            </button>
            <button
              type="button"
              className="riso-pill"
              onClick={() => apiRef.current?.zoom(1.18)}
              aria-label="缩小标本"
            >
              <Minus aria-hidden="true" />
            </button>
            <button
              type="button"
              className="riso-pill"
              onClick={() => apiRef.current?.reset()}
              aria-label="复位到整细胞"
            >
              <RotateCcw aria-hidden="true" />
            </button>
          </div>
          <div className="atlas-stage__bottom">
            <button
              type="button"
              className="riso-pill"
              data-active={labelsOn}
              aria-pressed={labelsOn}
              onClick={() => setLabelsOn((value) => !value)}
            >
              <Tags aria-hidden="true" /> {labelsOn ? '隐藏标注' : '显示标注'}
            </button>
            {!failed && <button className="riso-pill" onClick={()=>apiRef.current?.poster()} aria-label="导出海报"><Download size={16}/>海报</button>}
          </div>
        </StageView>
      </div>
      <article className="riso-card atlas-stage__transcript" aria-live="polite" aria-atomic="true">
        <div>
          <p className="atlas-folio">TEXT EQUIVALENT / 文字等价</p>
          <h3><span>{active.index}</span>{active.name}</h3>
          <p className="atlas-stage__en">{active.en}</p>
        </div>
        <div>
          <p>{active.summary}</p>
          <p className="atlas-stage__observation"><b>此刻观察</b>{active.watch}</p>
        </div>
        <dl>
          <div><dt>{active.size.label}</dt><dd>{active.size.display}</dd></div>
          <div><dt>模型说明</dt><dd>{active.simplify}</dd></div>
        </dl>
      </article>
    </div>
  );
}
