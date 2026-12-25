// Clinic dashboard: shared state (current workspace + role), permissions, small UI helpers.
import React, { createContext, useContext, useEffect, useState } from 'react';
import { tx, getLang, type Lang } from '../lib/i18n';
import { rest, rpc } from '../lib/supa';
import { cx } from '../components/ui';

export type Role = 'owner' | 'admin' | 'manager' | 'dermatologist' | 'doctor' | 'nurse' | 'receptionist' | 'pharmacist' | 'accountant' | 'therapist' | 'laser' | 'nutritionist';
export interface Org { id: string; name: string; kind: string; currency: string; country_id: string | null; phone: string | null; email: string | null; owner_id: string }
export interface Membership { org_id: string; role: Role; organizations: Org }

export const can = (role: Role | undefined, kind: string | undefined) => {
  const r = role || ('' as Role);
  const practiceOwner = kind === 'practice' && r === 'owner';
  return {
    clinical: ['dermatologist', 'doctor', 'nurse'].includes(r) || practiceOwner,
    front: ['owner', 'admin', 'manager', 'receptionist', 'dermatologist', 'doctor', 'nurse', 'therapist', 'laser', 'nutritionist'].includes(r),
    mgmt: ['owner', 'admin', 'manager'].includes(r),
    fin: ['owner', 'admin', 'manager', 'accountant', 'receptionist'].includes(r),
    expenses: ['owner', 'admin', 'manager', 'accountant'].includes(r),
    inv: ['owner', 'admin', 'manager', 'pharmacist', 'accountant'].includes(r),
  };
};

export interface Branch { id: string; name: string }
interface Ctx { org: Org; role: Role; perms: ReturnType<typeof can>; memberships: Membership[]; switchOrg: (id: string) => void; reload: () => void; branches: Branch[]; branch: string; setBranch: (id: string) => void }
const DashCtx = createContext<Ctx | null>(null);
export const useDash = () => useContext(DashCtx)!;

export function DashProvider({ children, empty }: { children: React.ReactNode; empty: (reload: () => void) => React.ReactNode }) {
  const [ms, setMs] = useState<Membership[] | null>(null); const [err, setErr] = useState('');
  const [cur, setCur] = useState<string>(() => { try { return localStorage.getItem('mq2_org') || ''; } catch { return ''; } });
  const load = () => rest<Membership[]>('org_members?active=eq.true&select=org_id,role,organizations(id,name,kind,currency,country_id,phone,email,owner_id)&order=created_at.asc')
    .then(r => setMs(r.filter(x => x.organizations))).catch(e => setErr(e.message));
  useEffect(() => { load(); }, []);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branch, setBr] = useState<string>(() => { try { return localStorage.getItem('mq2_branch') || ''; } catch { return ''; } });
  const orgId = ms && ms.length ? (ms.find(x => x.org_id === cur) || ms[0]).org_id : '';
  useEffect(() => { if (!orgId) return; rest<Branch[]>(`clinics?org_id=eq.${orgId}&select=id,name&order=created_at.asc`).then(r => { setBranches(r); if (branch && !r.some(b => b.id === branch)) setBr(''); }).catch(() => setBranches([])); }, [orgId]);
  const setBranch = (id: string) => { setBr(id); try { localStorage.setItem('mq2_branch', id); } catch { /* */ } };
  if (err) return <p className="p-6 text-rose-700">{err}</p>;
  if (!ms) return <p className="p-6 text-navy-600">…</p>;
  if (ms.length === 0) return <>{empty(load)}</>;
  const m = ms.find(x => x.org_id === cur) || ms[0];
  const switchOrg = (id: string) => { setCur(id); try { localStorage.setItem('mq2_org', id); } catch { /* */ } };
  return <DashCtx.Provider value={{ org: m.organizations, role: m.role, perms: can(m.role, m.organizations.kind), memberships: ms, switchOrg, reload: load, branches, branch: branches.some(b => b.id === branch) ? branch : '', setBranch }}>{children}</DashCtx.Provider>;
}

/* ───────── strings (EN / SO; other languages fall back to English) ───────── */
type M = Partial<Record<Lang, string>>;
export const L = (en: string, so: string, more: M = {}) => tx({ en, so, ...more });

export const ROLE_NAMES: Record<Role, M> = {
  owner: { en: 'Owner', so: 'Milkiile' }, admin: { en: 'Clinic administrator', so: 'Maamulaha xarunta' }, manager: { en: 'Clinic manager', so: 'Maareeyaha xarunta' },
  dermatologist: { en: 'Dermatologist', so: 'Dhakhtarka maqaarka' }, doctor: { en: 'General doctor', so: 'Dhakhtar guud' }, nurse: { en: 'Nurse', so: 'Kalkaaliye' },
  receptionist: { en: 'Receptionist', so: 'Soo-dhoweeye' }, pharmacist: { en: 'Pharmacist', so: 'Farmashiiste' }, accountant: { en: 'Accountant', so: 'Xisaabiye' },
  therapist: { en: 'Beauty therapist', so: 'Khabiirka quruxda' }, laser: { en: 'Laser specialist', so: 'Khabiirka laysarka' }, nutritionist: { en: 'Nutritionist', so: 'Khabiirka nafaqada' },
};
export const STATUS: Record<string, [M, string]> = {
  pending: [{ en: 'Pending', so: 'Sugaya' }, 'bg-warn-50 text-warn-700'],
  requested: [{ en: 'Pending', so: 'Sugaya' }, 'bg-warn-50 text-warn-700'],
  confirmed: [{ en: 'Confirmed', so: 'La xaqiijiyay' }, 'bg-brand-50 text-brand-700'],
  checked_in: [{ en: 'Checked in', so: 'Wuu yimid' }, 'bg-sky-50 text-sky-700'],
  in_consultation: [{ en: 'In consultation', so: 'La-tashi ku jira' }, 'bg-indigo-50 text-indigo-700'],
  completed: [{ en: 'Completed', so: 'La dhammeeyay' }, 'bg-ok-50 text-ok-600'],
  cancelled: [{ en: 'Cancelled', so: 'La baajiyay' }, 'bg-slate-100 text-slate-600'],
  no_show: [{ en: 'No-show', so: 'Ma iman' }, 'bg-rose-50 text-rose-700'],
  unpaid: [{ en: 'Unpaid', so: 'Lama bixin' }, 'bg-rose-50 text-rose-700'],
  partial: [{ en: 'Partly paid', so: 'Qayb la bixiyay' }, 'bg-warn-50 text-warn-700'],
  paid: [{ en: 'Paid', so: 'La bixiyay' }, 'bg-ok-50 text-ok-600'],
  void: [{ en: 'Void', so: 'La buriyay' }, 'bg-slate-100 text-slate-600'],
  refunded: [{ en: 'Refunded', so: 'Lacag la celiyay' }, 'bg-slate-100 text-slate-600'],
  open: [{ en: 'Draft', so: 'Qabyo' }, 'bg-warn-50 text-warn-700'],
  signed: [{ en: 'Signed', so: 'La saxiixay' }, 'bg-ok-50 text-ok-600'],
  active: [{ en: 'Active', so: 'Firfircoon' }, 'bg-ok-50 text-ok-600'],
};
export const Badge = ({ s }: { s: string }) => { const x = STATUS[s]; return <span className={cx('inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold', x?.[1] || 'bg-slate-100 text-slate-600')}>{x ? tx(x[0]) : s}</span>; };

/* ───────── formatting ───────── */
export const money = (n: number | string | null | undefined, cur = 'USD') => {
  const v = Number(n || 0);
  try { return new Intl.NumberFormat('en', { style: 'currency', currency: cur, maximumFractionDigits: cur === 'USD' || cur === 'EUR' ? 2 : 0 }).format(v); } catch { return `${cur} ${v.toFixed(2)}`; }
};
export const dt = (s: string | Date, o: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' }) => new Date(s).toLocaleString(getLang() === 'so' ? 'en-GB' : getLang(), { timeZone: 'Africa/Nairobi', ...o });
export const dOnly = (s: string | Date) => dt(s, { dateStyle: 'medium' });
export const tOnly = (s: string | Date) => dt(s, { hour: '2-digit', minute: '2-digit', hour12: false });
/** yyyy-mm-dd in East Africa time */
export const ymd = (d: Date) => new Date(d.getTime() + 3 * 3600_000).toISOString().slice(0, 10);
/** local (UTC+3) date + time inputs → ISO */
export const toIso = (date: string, time: string) => new Date(`${date}T${time}:00+03:00`).toISOString();

/* ───────── UI helpers ───────── */
export function Card({ title, action, children, className }: { title?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return <section className={cx('rounded-2xl border border-brand-100 bg-white p-4 sm:p-5', className)}>
    {(title || action) && <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="text-base font-bold">{title}</h2>{action}</div>}
    {children}</section>;
}
export function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return <div className="rounded-2xl border border-brand-100 bg-white p-4"><div className="text-xs text-navy-600">{label}</div><div className="mt-1 text-2xl font-extrabold tracking-tight">{value}</div>{hint && <div className="text-[11px] text-navy-600">{hint}</div>}</div>;
}
export const inp = 'w-full rounded-xl border border-brand-200 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100';
export function F({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return <label className={cx('block text-sm', className)}><span className="mb-1 block text-xs font-medium text-navy-800">{label}</span>{children}</label>;
}
export function Btn({ kind = 'primary', className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'primary' | 'ghost' | 'danger' | 'soft' }) {
  const k = kind === 'primary' ? 'bg-brand-600 text-white hover:bg-brand-700' : kind === 'danger' ? 'border border-rose-200 text-rose-700 hover:bg-rose-50' : kind === 'soft' ? 'bg-brand-50 text-brand-700 hover:bg-brand-100' : 'border border-brand-200 hover:bg-brand-50';
  return <button {...p} className={cx('inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50', k, className)} />;
}
export function Err({ e }: { e: string }) { return e ? <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{e}</p> : null; }
export function Empty({ children }: { children: React.ReactNode }) { return <p className="rounded-xl border border-dashed border-brand-200 p-6 text-center text-sm text-navy-600">{children}</p>; }
export function Table({ head, children }: { head: React.ReactNode[]; children: React.ReactNode }) {
  return <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-sm"><thead><tr className="border-b border-brand-100 text-start text-xs text-navy-600">{head.map((h, i) => <th key={i} className="px-2 py-2 text-start font-medium">{h}</th>)}</tr></thead><tbody className="divide-y divide-brand-50">{children}</tbody></table></div>;
}
export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  return <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy-950/40 p-4 sm:p-8" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <div role="dialog" aria-modal="true" aria-label={title} className={cx('w-full rounded-2xl bg-white p-5 shadow-2xl', wide ? 'max-w-3xl' : 'max-w-lg')}>
      <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-lg font-bold">{title}</h2><button onClick={onClose} className="rounded-full px-2 text-2xl leading-none text-navy-600 hover:bg-brand-50" aria-label="Close">×</button></div>
      {children}</div></div>;
}
/** Load + reload helper */
export function useRows<T>(path: string | null, deps: unknown[] = []) {
  const [rows, setRows] = useState<T[] | null>(null); const [err, setErr] = useState('');
  const load = () => { if (!path) return; setErr(''); rest<T[]>(path).then(setRows).catch(e => setErr(e.message)); };
  useEffect(load, [path, ...deps]);
  return { rows, err, reload: load, setRows };
}
/** PostgREST filter: the chosen branch plus records not yet assigned to any branch */
export const branchQ = (col: string, branch: string) => branch ? `(${col}.eq.${branch},${col}.is.null)` : '';
export { rest, rpc };
