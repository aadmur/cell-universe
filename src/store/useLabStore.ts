import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export interface PigmentLabState {
  /** 0 未开始，1 研磨，2 过滤，3 画线，4 层析，5 完成。 */
  stage: number;
  /** 做错的操作 id 列表。 */
  mistakes: string[];
  /** 层析液是否没过了滤液细线。 */
  flooded: boolean;
  /** 细线是否画得太粗。 */
  thick: boolean;
  /** 是否加了碳酸钙。 */
  calcium: boolean;
  /** 是否加了二氧化硅。 */
  silica: boolean;
  /** 溶剂是否为无水乙醇。 */
  ethanol: boolean;
}

export interface PhotosynthesisLabState {
  /** 光照强度（相对值 0–100）。 */
  light: number;
  /** CO₂ 浓度（相对值 0–100）。 */
  co2: number;
  /** 温度（℃）。 */
  temp: number;
  view: 'net' | 'gross';
}

export interface PlasmolysisLabState {
  /** 蔗糖溶液浓度（g/mL）。 */
  sucrose: number;
  /** 0 清水，1 加蔗糖，2 加清水复原。 */
  stage: number;
}

export interface MitosisLabState {
  score: number;
  rounds: number;
  best: number;
}

interface LabState {
  pigment: PigmentLabState;
  photosynthesis: PhotosynthesisLabState;
  plasmolysis: PlasmolysisLabState;
  mitosis: MitosisLabState;
  setPigment: (patch: Partial<PigmentLabState>) => void;
  setPhotosynthesis: (patch: Partial<PhotosynthesisLabState>) => void;
  setPlasmolysis: (patch: Partial<PlasmolysisLabState>) => void;
  setMitosis: (patch: Partial<MitosisLabState>) => void;
  resetLab: (id: 'pigment' | 'photosynthesis' | 'plasmolysis' | 'mitosis') => void;
}

const defaultPigment: PigmentLabState = {
  stage: 0,
  mistakes: [],
  flooded: false,
  thick: false,
  calcium: true,
  silica: true,
  ethanol: true,
};
const defaultPhotosynthesis: PhotosynthesisLabState = { light: 40, co2: 60, temp: 25, view: 'net' };
const defaultPlasmolysis: PlasmolysisLabState = { sucrose: 0.3, stage: 0 };
const defaultMitosis: MitosisLabState = { score: 0, rounds: 0, best: 0 };

export const useLabStore = create<LabState>()(
  persist(
    (set) => ({
      pigment: defaultPigment,
      photosynthesis: defaultPhotosynthesis,
      plasmolysis: defaultPlasmolysis,
      mitosis: defaultMitosis,
      setPigment: (patch) => set((s) => ({ pigment: { ...s.pigment, ...patch } })),
      setPhotosynthesis: (patch) =>
        set((s) => ({ photosynthesis: { ...s.photosynthesis, ...patch } })),
      setPlasmolysis: (patch) => set((s) => ({ plasmolysis: { ...s.plasmolysis, ...patch } })),
      setMitosis: (patch) => set((s) => ({ mitosis: { ...s.mitosis, ...patch } })),
      resetLab: (id) =>
        set(() =>
          id === 'pigment'
            ? { pigment: defaultPigment }
            : id === 'photosynthesis'
              ? { photosynthesis: defaultPhotosynthesis }
              : id === 'plasmolysis'
                ? { plasmolysis: defaultPlasmolysis }
                : { mitosis: defaultMitosis },
        ),
    }),
    {
      name: 'pca-lab',
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
