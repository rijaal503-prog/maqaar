// Supabase connection (REST/PostgREST, no SDK needed). The publishable key is meant for browsers;
// Row Level Security in supabase/schema.sql decides what it can read or write.
export const SUPABASE_URL = 'https://mfmnymsirlrndeggsptt.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_tcg1OPNFxJGJMCuDXymsdg_sEpeaGGA';

export async function rest<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init, headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', ...(init.headers || {}) },
  });
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return r.json() as Promise<T>;
}

/** Row count without downloading rows. */
export async function count(table: string, filter = ''): Promise<number | null> {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}?select=id${filter ? '&' + filter : ''}`, { method: 'HEAD', headers: { apikey: SUPABASE_KEY, Prefer: 'count=exact' } });
    if (!r.ok) return null;
    const m = (r.headers.get('content-range') || '').match(/\/(\d+)/);
    return m ? +m[1] : null;
  } catch { return null; }
}
