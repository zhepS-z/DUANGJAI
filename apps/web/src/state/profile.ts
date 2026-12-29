import { create } from 'zustand';
import { api } from '../services/api.ts';
import { emptyPerson, useReading, type PersonDraft } from './reading.ts';
import { useTakeaway } from './takeaway.ts';

interface Remote { displayName: string | null; birthDate: string; birthTime: string | null; mbti: string | null }
interface ProfileState {
  status: 'loading' | 'ready' | 'offline';
  profile: PersonDraft | null;
  load(): Promise<void>;
  save(draft: PersonDraft): Promise<void>;
  removeAll(): Promise<void>;
}

const fromRemote = (p: Remote): PersonDraft => ({ name: p.displayName ?? '', birthDate: p.birthDate, birthTime: p.birthTime ?? '', mbti: p.mbti ?? '' });

export const useProfile = create<ProfileState>()((set) => ({
  status: 'loading',
  profile: null,
  async load() {
    const read = () => api<{ profile: Remote | null }>('GET', '/profile');
    try {
      // One retry covers a server that is still starting
      const { profile } = await read().catch(async () => { await new Promise((r) => setTimeout(r, 1500)); return read(); });
      set({ profile: profile && fromRemote(profile), status: 'ready' });
    } catch {
      set({ status: 'offline' });
    }
  },
  async save(d) {
    const { profile } = await api<{ profile: Remote }>('PUT', '/profile', { displayName: d.name.trim() || null, birthDate: d.birthDate, birthTime: d.birthTime || null, mbti: d.mbti || null });
    set({ profile: fromRemote(profile), status: 'ready' });
  },
  async removeAll() {
    await api('DELETE', '/profile');
    useReading.getState().reset();
    useTakeaway.getState().reset();
    set({ profile: null });
  },
}));
export const profileOrEmpty = () => useProfile.getState().profile ?? emptyPerson;
