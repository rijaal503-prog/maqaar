// Small persisted client state: compare list, saved providers, display currency.
import { useSyncExternalStore } from 'react';

export interface CmpItem { kind: 'doctor' | 'clinic'; id: string }
interface State { compare: CmpItem[]; saved: string[]; currency: string }

const KEY = 'mq2_state';
let state: State = { compare: [], saved: [], currency: 'USD' };
try { const s = typeof localStorage !== 'undefined' && localStorage.getItem(KEY); if (s) state = { ...state, ...JSON.parse(s) }; } catch { /* storage blocked */ }
const subs = new Set<() => void>();
const set = (p: Partial<State>) => {
  state = { ...state, ...p };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked */ }
  subs.forEach(f => f());
};
export const useStore = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => state, () => state);

export const toggleCompare = (it: CmpItem) => {
  const has = state.compare.some(x => x.id === it.id);
  if (has) set({ compare: state.compare.filter(x => x.id !== it.id) });
  else set({ compare: [...state.compare.filter(x => x.kind === it.kind), it].slice(-3) }); // compare one kind at a time, max 3
};
export const clearCompare = () => set({ compare: [] });
export const toggleSaved = (id: string) => set({ saved: state.saved.includes(id) ? state.saved.filter(x => x !== id) : [...state.saved, id] });
export const setCurrency = (currency: string) => set({ currency });
