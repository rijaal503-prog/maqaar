// Supabase Auth over plain HTTP (GoTrue). Session lives in localStorage of this browser only.
import { useSyncExternalStore } from 'react';
import { SUPABASE_URL, SUPABASE_KEY } from './supa';

export interface Session { access_token: string; refresh_token: string; expires_at: number; user: { id: string; email: string; user_metadata?: Record<string, string> } }
export interface Profile { id: string; role: 'patient' | 'doctor' | 'clinic' | 'admin'; full_name: string | null; preferred_lang: string | null }
interface AuthState { session: Session | null; profile: Profile | null; ready: boolean; recovery: boolean }

const KEY = 'mq2_session';
let st: AuthState = { session: null, profile: null, ready: false, recovery: false };
const subs = new Set<() => void>();
const set = (p: Partial<AuthState>) => { st = { ...st, ...p }; subs.forEach(f => f()); };
export const useAuth = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => st, () => st);
export const authState = () => st;

const save = (s: Session | null) => { try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY); } catch { /* storage blocked */ } };

async function gotrue<T>(path: string, body?: unknown, token?: string, method = 'POST'): Promise<T> {
  const r = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, {
    method, headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.msg || j.error_description || j.message || j.error || `HTTP ${r.status}`);
  return j as T;
}

async function loadProfile(s: Session) {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${s.user.id}&select=id,role,full_name,preferred_lang`, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${s.access_token}` } });
    const rows = r.ok ? await r.json() : [];
    set({ profile: rows[0] || null });
  } catch { set({ profile: null }); }
}

function adopt(s: Session) { save(s); set({ session: s }); return loadProfile(s); }

/** A valid access token, refreshing it first if it is about to expire. */
export async function token(): Promise<string | null> {
  const s = st.session; if (!s) return null;
  if (s.expires_at * 1000 - Date.now() > 60_000) return s.access_token;
  try {
    const n = await gotrue<Session>('token?grant_type=refresh_token', { refresh_token: s.refresh_token });
    save(n); set({ session: n }); return n.access_token;
  } catch { signOutLocal(); return null; }
}

export async function initAuth() {
  // Returning from an email link: #access_token=…&refresh_token=…&type=signup|recovery|magiclink
  const h = new URLSearchParams(location.hash.slice(1));
  if (h.get('access_token') && h.get('refresh_token')) {
    const at = h.get('access_token')!;
    try {
      const user = await gotrue<Session['user']>('user', undefined, at, 'GET');
      await adopt({ access_token: at, refresh_token: h.get('refresh_token')!, expires_at: Math.floor(Date.now() / 1000) + +(h.get('expires_in') || 3600), user });
      if (h.get('type') === 'recovery') set({ recovery: true });
    } catch { /* bad or expired link */ }
    history.replaceState(null, '', location.pathname + location.search);
  } else {
    try { const s = localStorage.getItem(KEY); if (s) { set({ session: JSON.parse(s) }); if (await token()) await loadProfile(st.session!); } } catch { /* ignore */ }
  }
  set({ ready: true });
}

export async function signUp(email: string, password: string, meta: { full_name: string; role: string; lang: string }, redirectTo: string) {
  const r = await gotrue<Session | { id: string }>(`signup?redirect_to=${encodeURIComponent(redirectTo)}`, { email, password, data: meta });
  if ('access_token' in r) { await adopt(r); return 'signed-in' as const; }
  return 'check-email' as const;
}
export async function signIn(email: string, password: string) { await adopt(await gotrue<Session>('token?grant_type=password', { email, password })); }
export async function sendReset(email: string, redirectTo: string) { await gotrue(`recover?redirect_to=${encodeURIComponent(redirectTo)}`, { email }); }
export async function setPassword(password: string) { const tk = await token(); if (!tk) throw new Error('Not signed in'); await gotrue('user', { password }, tk, 'PUT'); set({ recovery: false }); }
function signOutLocal() { save(null); set({ session: null, profile: null }); }
export async function signOut() { const tk = st.session?.access_token; signOutLocal(); if (tk) { try { await gotrue('logout', {}, tk); } catch { /* already gone */ } } }
export const refreshProfile = () => (st.session ? loadProfile(st.session) : Promise.resolve());
