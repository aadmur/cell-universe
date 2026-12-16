import type { Group, Material } from 'three';
import type { TheaterMeta } from '../../content/theaters';
import { prepareFade } from '../materials';
import type { StageContext } from '../runtime';
import type { loadEnvelope } from './bakedEnvelope';

/** Keep the synchronous cutaway until the visible layer has finished decoding. */
export function envelopeLayer(
  ctx: StageContext, id: TheaterMeta['id'], group: Group, paint: Material[],
) {
  const canvas = ctx.renderer.domElement;
  let envelope: Awaited<ReturnType<typeof loadEnvelope>> | undefined;
  let started = false;
  let disposed = false;
  async function load() {
    const {loadEnvelope} = await import('./bakedEnvelope');
    if (disposed) return;
    const result = await loadEnvelope(id);
    if (disposed) return result.dispose();
    envelope = result;
    paint.push(...prepareFade(result.root));
    for (const part of group.children) {
      if (part.userData.envelope) part.visible = false;
    }
    group.add(result.root);
    ctx.scene.environment = result.environment;
    ctx.stage.refreshTheme();
    canvas.dataset.envelope = result.environment ? 'draco-hdr' : 'draco';
  }
  return {
    update(dt: number) {
      if (!started) {
        started = true;
        canvas.dataset.envelope = 'loading';
        void load().catch(() => {
          if (!disposed) canvas.dataset.envelope = 'procedural';
        });
      }
      if (!ctx.reduced()) envelope?.animate(dt);
    },
    dispose() {
      disposed = true;
      ctx.scene.environment = null;
      envelope?.dispose();
      delete canvas.dataset.envelope;
    },
  };
}
