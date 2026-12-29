import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { sounds } from '../audio/SoundEngine.ts';

interface Settings {
  volume: number; muted: boolean; ambience: boolean; useMbti: boolean; useBirth: boolean;
  set(values: Partial<Omit<Settings, 'set'>>): void;
}

/** Device preferences. Stored locally only. */
export const useSettings = create<Settings>()(
  persist((set) => ({ volume: 0.6, muted: false, ambience: false, useMbti: true, useBirth: true, set }), {
    name: 'duangjai-settings',
    partialize: ({ set: _, ...rest }) => rest,
  }),
);
sounds.configure(useSettings.getState());
useSettings.subscribe((s) => sounds.configure(s));
