// Notification bell: unread counter, list, mark read / all read. Polls every 30 s and on tab focus; history is stored server-side.
import React, { useEffect, useRef, useState } from 'react';
import { LuBell, LuCheckCheck } from 'react-icons/lu';
import { tx, getLang } from '../lib/i18n';
import { rest } from '../lib/supa';
import { href, navigate } from '../lib/router';

export interface N { id: string; kind: string; payload: any; read: boolean; created_at: string }
const T = (en: string, so: string) => tx({ en, so });
const when = (s?: string) => s ? new Date(s).toLocaleString('en-GB', { timeZone: 'Africa/Nairobi', dateStyle: 'medium', timeStyle: 'short' }) : '';
const money = (p: any) => `${p?.currency || ''} ${(+p?.amount || 0).toFixed(2)}`;

export const KINDS: [string, string, string][] = [
  ['new_booking', 'New appointment', 'Ballan cusub'],
  ['appointment_cancelled', 'Appointment cancelled', 'Ballan la joojiyay'],
  ['appointment_confirmed', 'Appointment confirmed', 'Ballan la xaqiijiyay'],
  ['inquiry', 'New patient inquiry (call / WhatsApp)', 'Bukaan kula soo xiriiray (wicitaan / WhatsApp)'],
  ['new_review', 'New review', 'Faallo cusub'],
  ['review_published', 'Review published', 'Faallo la daabacay'],
  ['views_milestone', 'Profile views milestone', 'Heerka booqashooyinka'],
  ['payment_received', 'Payment received', 'Lacag la helay'],
  ['commission_recorded', 'Commission recorded', 'Komishan la diiwaangeliyay'],
  ['verification_approved', 'Verification approved', 'Xaqiijinta waa la ansixiyay'],
  ['verification_rejected', 'Verification not approved', 'Xaqiijinta lama ansixin'],
  ['package_booking', 'New package booking', 'Ballan xirmo oo cusub'],
  ['package_booking_cancelled', 'Package booking cancelled', 'Ballan xirmo la joojiyay'],
  ['package_booking_confirmed', 'Your package booking is confirmed', 'Ballantaada xirmada waa la xaqiijiyay'],
  ['package_booking_completed', 'Package completed', 'Xirmada waa la dhammeeyay'],
  ['voucher_ordered', 'New gift voucher order', 'Dalab kaar hadiyad oo cusub'],
  ['voucher_active', 'Your gift voucher is active', 'Kaarkaaga hadiyadda waa firfircoon yahay'],
  ['refund_recorded', 'Refund recorded', 'Lacag-celin la diiwaangeliyay'],
  ['package_pending', 'Package waiting for approval', 'Xirmo sugaysa ansixin'],
  ['package_published', 'Your package is live', 'Xirmadaadu waa muuqataa'],
  ['package_rejected', 'Package not approved', 'Xirmada lama ansixin'],
  ['package_suspended', 'Package suspended', 'Xirmada waa la hakiyay'],
  ['result_pending', 'Before & after waiting for review', 'Kahor & kadib sugaya eegid'],
  ['result_published', 'Your before & after result is live', 'Natiijadaada kahor & kadib waa muuqataa'],
  ['result_hidden', 'Before & after result not approved', 'Natiijada kahor & kadib lama ansixin'],
  ['callback_request', 'New call-back request', 'Codsi wicitaan oo cusub'],
  ['announcement', 'Maqaar announcements', 'Ogeysiisyada Maqaar'],
];

export function text(n: N): [string, string] {
  const p = n.payload || {}; const k = KINDS.find(x => x[0] === n.kind); const title = k ? T(k[1], k[2]) : n.kind;
  switch (n.kind) {
    case 'new_booking': case 'appointment_cancelled': case 'appointment_confirmed': return [title, when(p.starts_at)];
    case 'inquiry': return [title, p.via === 'whatsapp' ? 'WhatsApp' : T('Phone call', 'Wicitaan')];
    case 'new_review': return [title, `${'★'.repeat(p.rating || 0)} · ${T('awaiting moderation', 'waa la eegayaa')}`];
    case 'review_published': return [title, '★'.repeat(p.rating || 0)];
    case 'views_milestone': return [title, `${p.views} ${T('profile views', 'booqasho')}`];
    case 'payment_received': return [title, money(p)];
    case 'commission_recorded': return [title, `${p.percent}% · ${money(p)}`];
    case 'verification_approved': return [title, T('Your profile is now public with a verified badge.', 'Boggaagu hadda waa dadweyne, calaamadda xaqiijinta ayuu leeyahay.')];
    case 'verification_rejected': return [title, p.note || ''];
    case 'announcement': return [p.title || title, p.body || ''];
    case 'package_booking': case 'package_pending': case 'package_published': return [title, [p.name, p.starts_at ? when(p.starts_at) : ''].filter(Boolean).join(' · ')];
    case 'package_rejected': case 'package_suspended': return [title, [p.name, p.note].filter(Boolean).join(' · ')];
    case 'package_booking_cancelled': case 'package_booking_confirmed': case 'package_booking_completed': return [title, when(p.starts_at)];
    case 'voucher_ordered': return [title, `${p.code} · ${p.name}`];
    case 'voucher_active': return [title, p.code];
    case 'refund_recorded': return [title, money(p)];
    default: return [title, ''];
  }
}
export function target(n: N) {
  const lang = getLang();
  if (['new_booking', 'appointment_cancelled'].includes(n.kind)) return href(lang, 'dashboard', 'calendar');
  if (['package_booking', 'package_booking_cancelled', 'voucher_ordered', 'package_published', 'package_rejected', 'package_suspended', 'refund_recorded'].includes(n.kind)) return href(lang, 'dashboard', 'packages');
  if (['package_pending', 'result_pending', 'callback_request'].includes(n.kind)) return href(lang, 'admin');
  if (['result_published', 'result_hidden'].includes(n.kind)) return href(lang, 'dashboard', 'results');
  if (['payment_received', 'commission_recorded'].includes(n.kind)) return href(lang, 'dashboard', 'analytics');
  if (['inquiry', 'views_milestone'].includes(n.kind)) return href(lang, 'dashboard', 'analytics');
  return href(lang, 'account');
}

export default function Bell() {
  const [rows, setRows] = useState<N[]>([]); const [open, setOpen] = useState(false); const box = useRef<HTMLDivElement>(null);
  const load = () => rest<N[]>('notifications?select=id,kind,payload,read,created_at&order=created_at.desc&limit=40').then(setRows).catch(() => {});
  useEffect(() => { load(); const t = setInterval(() => { if (!document.hidden) load(); }, 30000); const f = () => load(); window.addEventListener('focus', f);
    const c = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); }; document.addEventListener('mousedown', c);
    return () => { clearInterval(t); window.removeEventListener('focus', f); document.removeEventListener('mousedown', c); }; }, []);
  const unread = rows.filter(r => !r.read).length;
  const mark = async (ids: string[] | 'all') => { setRows(rows.map(r => ids === 'all' || ids.includes(r.id) ? { ...r, read: true } : r));
    await rest(`notifications?${ids === 'all' ? 'read=eq.false' : `id=in.(${ids.join(',')})`}`, { method: 'PATCH', body: JSON.stringify({ read: true }) }).catch(() => {}); };
  return (
    <div className="relative" ref={box}>
      <button onClick={() => { setOpen(!open); if (!open) load(); }} aria-label={`${T('Notifications', 'Ogeysiisyada')}${unread ? ` (${unread})` : ''}`} aria-expanded={open} className="relative grid size-9 place-items-center rounded-full hover:bg-brand-50">
        <LuBell className="size-5 text-navy-800" />
        {unread > 0 && <span className="absolute -end-0.5 -top-0.5 min-w-4.5 rounded-full bg-rose-600 px-1 text-center text-[10px] font-bold leading-4.5 text-white">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && <div className="absolute end-0 top-11 z-50 w-[min(92vw,380px)] overflow-hidden rounded-2xl border border-brand-100 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-brand-50 px-4 py-3"><b>{T('Notifications', 'Ogeysiisyada')}</b>
          {unread > 0 && <button onClick={() => mark('all')} className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700"><LuCheckCheck className="size-4" />{T('Mark all as read', 'Dhammaan akhriyay')}</button>}</div>
        <ul className="max-h-[60vh] overflow-y-auto">{rows.map(n => { const [a, b] = text(n); return <li key={n.id}>
          <button onClick={() => { mark([n.id]); setOpen(false); navigate(target(n)); }} className={'flex w-full gap-3 px-4 py-3 text-start hover:bg-brand-50 ' + (n.read ? '' : 'bg-brand-50/60')}>
            <span className={'mt-1.5 size-2 shrink-0 rounded-full ' + (n.read ? 'bg-transparent' : 'bg-brand-600')} aria-hidden />
            <span className="min-w-0"><span className="block text-sm font-semibold">{a}</span>{b && <span className="block text-sm text-navy-600">{b}</span>}<span className="block text-[11px] text-navy-600">{when(n.created_at)}</span></span>
          </button></li>; })}
          {rows.length === 0 && <li className="px-4 py-8 text-center text-sm text-navy-600">{T('No notifications yet.', 'Weli ogeysiis ma jiro.')}</li>}</ul>
        <button onClick={() => { setOpen(false); navigate(href(getLang(), 'account') + '#notify'); }} className="block w-full border-t border-brand-50 px-4 py-2.5 text-center text-xs font-semibold text-navy-600 hover:bg-brand-50">{T('Notification settings', 'Dejinta ogeysiisyada')}</button>
      </div>}
    </div>
  );
}

/** Per-kind on/off switches, stored in profiles.notify_off */
export function NotifyPrefs({ userId }: { userId: string }) {
  const [off, setOff] = useState<string[] | null>(null); const [saved, setSaved] = useState(false);
  useEffect(() => { rest<any[]>(`profiles?id=eq.${userId}&select=notify_off`).then(r => setOff(r[0]?.notify_off || [])).catch(() => setOff([])); }, [userId]);
  if (!off) return null;
  const toggle = async (k: string) => { const n = off.includes(k) ? off.filter(x => x !== k) : [...off, k]; setOff(n); setSaved(false);
    await rest(`profiles?id=eq.${userId}`, { method: 'PATCH', body: JSON.stringify({ notify_off: n }) }).then(() => setSaved(true)).catch(() => {}); };
  return <section id="notify" className="mt-10 rounded-2xl border border-brand-100 bg-white p-5">
    <h2 className="text-lg font-bold">{T('Notifications', 'Ogeysiisyada')}</h2>
    <p className="text-sm text-navy-600">{T('Choose what appears under the bell.', 'Dooro waxa ka soo muuqda gambaleelka.')} {saved && <span className="text-brand-700">✓</span>}</p>
    <div className="mt-3 grid gap-2 sm:grid-cols-2">{KINDS.map(([k, en, so]) => <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-brand-600" checked={!off.includes(k)} onChange={() => toggle(k)} />{T(en, so)}</label>)}</div>
  </section>;
}
