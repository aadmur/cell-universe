import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type Theme = 'riso' | 'theater';
export type Quality = 'cinema' | 'balanced' | 'eco';
export type QualitySetting = Quality | 'auto';

/** 根据设备粗略估计默认画质；运行时还会按帧率自动降档。 */
export function detectQuality(): Quality {
  if (typeof navigator === 'undefined') return 'balanced';
  const cores = navigator.hardwareConcurrency ?? 4;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  const small = typeof screen !== 'undefined' && Math.min(screen.width, screen.height) < 820;
  if (mobile || small) return cores >= 8 && mem >= 6 ? 'balanced' : 'eco';
  if (cores >= 8 && mem >= 8) return 'cinema';
  if (cores >= 4) return 'balanced';
  return 'eco';
}

interface AppState {
  theme: Theme;
  quality: QualitySetting;
  /** 自动画质当前落在哪一档（由运行时帧率监测更新）。 */
  autoQuality: Quality;
  /** 全局动画开关；关闭后与 prefers-reduced-motion 等效。 */
  motion: boolean;
  sound: boolean;
  teacher: boolean;
  freeExplore: boolean;
  /** 自由探索时的缩放深度。 */
  journeyDepth: number;
  visited: string[];
  pathId: string | null;
  pathDone: string[];
  introSeen: boolean;

  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setQuality: (quality: QualitySetting) => void;
  setAutoQuality: (quality: Quality) => void;
  setMotion: (motion: boolean) => void;
  setSound: (sound: boolean) => void;
  setTeacher: (teacher: boolean) => void;
  setFreeExplore: (free: boolean) => void;
  setJourneyDepth: (depth: number) => void;
  markVisited: (route: string) => void;
  setPath: (id: string | null) => void;
  togglePathStop: (id: string) => void;
  markIntroSeen: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'riso',
      quality: 'auto',
      autoQuality: detectQuality(),
      motion: true,
      sound: false,
      teacher: false,
      freeExplore: false,
      journeyDepth: 4.337,
      visited: [],
      pathId: null,
      pathDone: [],
      introSeen: false,

      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'riso' ? 'theater' : 'riso' })),
      setQuality: (quality) => set({ quality }),
      setAutoQuality: (autoQuality) => set({ autoQuality }),
      setMotion: (motion) => set({ motion }),
      setSound: (sound) => set({ sound }),
      setTeacher: (teacher) => set({ teacher }),
      setFreeExplore: (freeExplore) => set({ freeExplore }),
      setJourneyDepth: (journeyDepth) => set({ journeyDepth }),
      markVisited: (route) =>
        set((s) => (s.visited.includes(route) ? s : { visited: [...s.visited, route] })),
      setPath: (pathId) => set({ pathId, pathDone: [] }),
      togglePathStop: (id) =>
        set((s) => ({
          pathDone: s.pathDone.includes(id)
            ? s.pathDone.filter((x) => x !== id)
            : [...s.pathDone, id],
        })),
      markIntroSeen: () => set({ introSeen: true }),
    }),
    {
      name: 'pca-app',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        theme: s.theme,
        quality: s.quality,
        motion: s.motion,
        sound: s.sound,
        teacher: s.teacher,
        freeExplore: s.freeExplore,
        journeyDepth: s.journeyDepth,
        visited: s.visited,
        pathId: s.pathId,
        pathDone: s.pathDone,
        introSeen: s.introSeen,
      }),
    },
  ),
);

/** 当前实际使用的画质。 */
export const resolvedQuality = (s: AppState): Quality =>
  s.quality === 'auto' ? s.autoQuality : s.quality;

const motionQuery =
  typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

/** 系统是否要求减少动态效果。 */
export const systemReducedMotion = (): boolean => motionQuery?.matches ?? false;

/** 综合系统偏好与全局开关后的“减少动态效果”状态。 */
export const isReducedMotion = (): boolean => !useAppStore.getState().motion || systemReducedMotion();
