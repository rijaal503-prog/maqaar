// Supabase connection (REST/PostgREST, no SDK needed). The publishable key is meant for browsers;
// Row Level Security in supabase/*.sql decides what it can read or write.
export const SUPABASE_URL = 'https://mfmnymsirlrndeggsptt.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_tcg1OPNFxJGJMCuDXymsdg_sEpeaGGA';

async function authHeader(): Promise<Record<string, string>> {
  const { token } = await import('./auth');
  const tk = await token();
  return tk ? { Authorization: `Bearer ${tk}` } : {};
}

export async function rest<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init, headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', ...(await authHeader()), ...(init.headers || {}) },
  });
  const txt = await r.text();
  if (!r.ok) { let m = txt; try { m = JSON.parse(txt).message || txt; } catch { /* keep text */ } throw new Error(m); }
  return (txt ? JSON.parse(txt) : null) as T;
}
/** Insert rows and return them. */
export const insert = <T = any>(table: string, rows: unknown) => rest<T[]>(table, { method: 'POST', body: JSON.stringify(rows), headers: { Prefer: 'return=representation' } });
export const patch = <T = any>(table: string, filter: string, values: unknown) => rest<T[]>(`${table}?${filter}`, { method: 'PATCH', body: JSON.stringify(values), headers: { Prefer: 'return=representation' } });
export const del = (table: string, filter: string) => rest(`${table}?${filter}`, { method: 'DELETE' });
export const rpc = <T = unknown>(fn: string, args: unknown) => rest<T>(`rpc/${fn}`, { method: 'POST', body: JSON.stringify(args) });

/** Upload a file to a private storage bucket. Returns the stored path. */
export async function upload(bucket: string, path: string, file: File) {
  const r = await fetch(`${SUPABASE_URL}/storage/v1/object/${bucket}/${path}`, {
    method: 'POST', headers: { apikey: SUPABASE_KEY, 'Content-Type': file.type || 'application/octet-stream', 'x-upsert': 'false', ...(await authHeader()) }, body: file,
  });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message || `Upload failed (${r.status})`);
  return path;
}
/** Short-lived link to a private file (admin document review). */
export async function signedUrl(bucket: string, path: string) {
  const r = await fetch(`${SUPABASE_URL}/storage/v1/object/sign/${bucket}/${path}`, { method: 'POST', headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', ...(await authHeader()) }, body: JSON.stringify({ expiresIn: 300 }) });
  const j = await r.json(); if (!r.ok) throw new Error(j.message || 'error');
  return `${SUPABASE_URL}/storage/v1${j.signedURL}`;
}

/** Row count without downloading rows. */
export async function count(table: string, filter = ''): Promise<number | null> {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}?select=id${filter ? '&' + filter : ''}`, { method: 'HEAD', headers: { apikey: SUPABASE_KEY, Prefer: 'count=exact', ...(await authHeader()) } });
    if (!r.ok) return null;
    const m = (r.headers.get('content-range') || '').match(/\/(\d+)/);
    return m ? +m[1] : null;
  } catch { return null; }
}
