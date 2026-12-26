// Floating chat-style button → "Call me back" form. Maqaar's team calls the patient and helps them find the right doctor.
import React, { useEffect, useState } from 'react';
import { LuMessageCircle, LuX, LuCheck, LuPhoneCall } from 'react-icons/lu';
import { tx, getLang } from '../lib/i18n';
import { insert } from '../lib/supa';
import { COUNTRIES, SPECIALTIES } from '../data/geo';

const T = (en: string, so: string) => tx({ en, so });
const inp = 'w-full rounded-xl border border-brand-200 bg-white px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100';
export default function Callback() {
  const [hideMobile, setHideMobile] = useState(false);
  useEffect(() => { const f = () => setHideMobile(/\/(doctor|clinic|package|dashboard)\//.test(location.pathname)); f(); window.addEventListener('popstate', f); const id = setInterval(f, 1500); return () => { window.removeEventListener('popstate', f); clearInterval(id); }; }, []);
  const [open, setOpen] = useState(false); const [f, setF] = useState({ name: '', phone: '', concern: '', city: '', note: '' }); const [st, setSt] = useState<'' | 'busy' | 'done'>(''); const [err, setErr] = useState('');
  const send = async (e: React.FormEvent) => { e.preventDefault(); setErr(''); setSt('busy');
    try { await insert('callback_requests', { name: f.name.trim(), phone: f.phone.trim(), concern: f.concern || null, city_id: f.city || null, note: f.note.trim() || null, lang: getLang(), page: location.pathname.slice(0, 200) }); setSt('done'); }
    catch (x) { setErr((x as Error).message); setSt(''); } };
  return <>
    <button onClick={() => setOpen(o => !o)} aria-expanded={open} aria-label={T('Ask Maqaar to call you', 'Maqaar ha ku soo waco')} className={(hideMobile ? "hidden lg:grid " : "grid ") + "fixed bottom-4 end-4 z-40 size-14 place-items-center rounded-full bg-brand-600 text-white shadow-xl ring-4 ring-white hover:bg-brand-700 lg:bottom-6 lg:end-6"}>
      {open ? <LuX className="size-6" /> : <LuMessageCircle className="size-6" />}<span className="absolute end-1 top-1 size-3 rounded-full bg-emerald-400 ring-2 ring-white" aria-hidden />
    </button>
    {open && <div role="dialog" aria-label={T('Call me back', 'Wac ii soo celi')} className="fixed inset-x-3 bottom-22 z-40 max-h-[75vh] overflow-y-auto rounded-3xl border border-brand-100 bg-white p-5 shadow-2xl sm:inset-x-auto sm:end-6 sm:w-[360px] lg:bottom-24">
      {st === 'done' ? <div className="py-6 text-center"><span className="mx-auto grid size-12 place-items-center rounded-full bg-brand-50 text-brand-600"><LuCheck className="size-6" /></span>
        <p className="mt-3 font-bold">{T('Thank you! We’ll call you soon.', 'Mahadsanid! Dhowaan ayaan ku soo wacaynaa.')}</p><p className="mt-1 text-sm text-navy-600">{T('Our team will help you find the right skin doctor.', 'Kooxdayadu waxay kaa caawin doontaa inaad hesho dhakhtarka maqaarka ee kugu habboon.')}</p></div> :
      <form onSubmit={send} className="grid gap-2.5">
        <p className="flex items-center gap-2 text-lg font-bold"><LuPhoneCall className="size-5 text-brand-600" />{T('Call me back', 'Wac ii soo celi')}</p>
        <p className="-mt-1 text-sm text-navy-600">{T('Not sure which doctor? Leave your number and Maqaar will call you, free.', 'Ma hubtid dhakhtarka? Lambarkaaga ka tag, Maqaar ayaa ku soo wacaya, bilaash.')}</p>
        <input required minLength={2} placeholder={T('Your name', 'Magacaaga')} className={inp} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
        <input required type="tel" dir="ltr" minLength={6} placeholder={T('Phone / WhatsApp', 'Telefoon / WhatsApp')} className={inp} value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} />
        <select aria-label={T('Concern', 'Dhibaatada')} className={inp} value={f.concern} onChange={e => setF({ ...f, concern: e.target.value })}><option value="">{T('Skin concern (optional)', 'Dhibaatada (ikhtiyaari)')}</option>{SPECIALTIES.map(s => <option key={s.id} value={s.id}>{tx(s.name)}</option>)}</select>
        <select aria-label={T('City', 'Magaalada')} className={inp} value={f.city} onChange={e => setF({ ...f, city: e.target.value })}><option value="">{T('City (optional)', 'Magaalada (ikhtiyaari)')}</option>{COUNTRIES.map(c => <optgroup key={c.id} label={tx(c.name)}>{c.cities.map(ci => <option key={ci.id} value={ci.id}>{tx(ci.name)}</option>)}</optgroup>)}</select>
        {err && <p role="alert" className="rounded-lg bg-rose-50 p-2 text-sm text-rose-700">{err}</p>}
        <button disabled={st === 'busy'} className="rounded-full bg-brand-600 py-3 font-bold text-white hover:bg-brand-700 disabled:opacity-60">{st === 'busy' ? '…' : T('Request a call', 'Codso wicitaan')}</button>
        <p className="text-[11px] text-navy-600">{T('We only use your number to help you with this request. In an emergency, go to the nearest hospital.', 'Lambarkaaga waxaan u isticmaalnaa oo keliya codsigan. Xaalad degdeg ah, tag isbitaalka kuugu dhow.')}</p>
      </form>}
    </div>}
  </>;
}

export function Newsletter() {
  const [email, setEmail] = useState(''); const [st, setSt] = useState<'' | 'busy' | 'done' | 'err'>('');
  const sub = async (e: React.FormEvent) => { e.preventDefault(); setSt('busy');
    try { const { rpc } = await import('../lib/supa'); await rpc('subscribe_newsletter', { p_email: email, p_lang: getLang() }); setSt('done'); } catch { setSt('err'); } };
  return <form onSubmit={sub} className="max-w-sm">
    <p className="font-bold text-navy-900">{T('Skin tips in your inbox', 'Talooyin maqaar oo email ah')}</p>
    <p className="mt-1 text-sm text-navy-600">{T('Occasional, doctor-checked advice. Unsubscribe any time.', 'Talooyin dhakhtar hubiyay, waqti ka waqti. Mar kasta waad ka bixi kartaa.')}</p>
    {st === 'done' ? <p className="mt-3 text-sm font-semibold text-brand-700">✓ {T('Subscribed', 'Waa lagu daray')}</p> :
      <div className="mt-3 flex gap-2"><input required type="email" aria-label="Email" placeholder="email@example.com" className={inp} value={email} onChange={e => setEmail(e.target.value)} /><button disabled={st === 'busy'} className="shrink-0 rounded-xl bg-navy-900 px-4 text-sm font-semibold text-white">{T('Subscribe', 'Ku biir')}</button></div>}
    {st === 'err' && <p className="mt-2 text-sm text-rose-700">{T('Check the email address.', 'Hubi emailka.')}</p>}
  </form>;
}
