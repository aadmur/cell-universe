import type { ProcessMeta, ProcessStep } from '../types';
import { photosynthesisMeta, photosynthesisSteps } from './photosynthesis';
import { respirationMeta, respirationSteps } from './respiration';
import { proteinMeta, proteinSteps } from './protein';
import { mitosisMeta, mitosisSteps } from './mitosis';
import { waterMeta, waterSteps } from './water';
import { plasmolysisMeta, plasmolysisSteps } from './plasmolysis';
import { photorespirationMeta, photorespirationSteps } from './photorespiration';
import { streamingMeta, streamingSteps } from './streaming';

export interface ProcessEntry {
  meta: ProcessMeta;
  steps: ProcessStep[];
}

export const processes: ProcessEntry[] = [
  { meta: photosynthesisMeta, steps: photosynthesisSteps },
  { meta: respirationMeta, steps: respirationSteps },
  { meta: proteinMeta, steps: proteinSteps },
  { meta: mitosisMeta, steps: mitosisSteps },
  { meta: waterMeta, steps: waterSteps },
  { meta: plasmolysisMeta, steps: plasmolysisSteps },
  { meta: photorespirationMeta, steps: photorespirationSteps },
  { meta: streamingMeta, steps: streamingSteps },
];

export const processById = (id: string): ProcessEntry =>
  processes.find((p) => p.meta.id === id) ?? processes[0];

export { photosynthesisExtra } from './photosynthesis';
export { respirationExtra } from './respiration';
export { proteinRouteEnds, proteinRoutes, type ProteinRoute } from './protein';
