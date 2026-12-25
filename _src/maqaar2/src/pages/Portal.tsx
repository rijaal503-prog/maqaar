// Patient portal: the signed-in person's own appointments, visit summaries, prescriptions, shared files and invoices.
// Row Level Security returns only rows linked to this account (and only what the clinic chose to share).
import React, { useEffect, useState } from 'react';
import { LuCalendarDays, LuPill, LuStethoscope, LuReceipt, LuFileText } from 'react-icons/lu';
import { getLang } from '../lib/i18n';
import { href } from '../lib/router';
import { rest, rpc, signedUrl } from '../lib/supa';
import { A, cx } from '../components/ui';
import { L, Badge, money, dt, dOnly, Empty, Modal } from '../dash/core';
import Chat from '../components/Chat';
import { LuMessageSquare, LuVideo, LuStar, LuShoppingCart, LuTicket } from 'react-icons/lu';

function useQ<T>(path: string) { const [r, setR] = useState<T[] | null>(null); const load = () => rest<T[]>(path).then(setR).catch(() => setR([])); useEffect(() => { load(); }, [path]); return [r, load] as const; }

function Sec({ icon: I, title, children }: { icon: typeof LuPill; title: string; children: React.ReactNode }) {
  return <section className="rounded-2xl border border-brand-100 bg-white p-5"><h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><I className="size-5 text-brand-600" />{title}</h2>{children}</section>;
}

export default function Portal() {
  const lang = getLang();
  const [appts, reloadA] = useQ<any>('appointments?select=id,org_id,patient_record_id,video_url,starts_at,status,mode,patient_note,cancel_reason,organizations:org_id(name),doctor:doctor_id(full_name,slug)&order=starts_at.desc&limit=50');
  const [enc] = useQ<any>('encounters?select=id,encounter_date,diagnosis,treatment_plan,follow_up_date,organizations:org_id(name)&order=encounter_date.desc');
  const [rx] = useQ<any>('prescriptions?select=id,issued_at,items,notes,organizations:org_id(name)&order=issued_at.desc');
  const [files] = useQ<any>('clinical_files?select=id,kind,storage_path,caption,taken_at,body_area&order=taken_at.desc');
  const [inv] = useQ<any>('invoices?select=id,number,total,paid,status,currency,issued_at,items,organizations:org_id(name)&order=issued_at.desc');
  const [err, setErr] = useState('');
  const [chat, setChat] = useState<any>(null); const [rev, setRev] = useState<any>(null);
  const [myReviews, reloadR] = useQ<any>('reviews?select=appointment_id,rating,status');
  const [orders] = useQ<any>('product_orders?select=id,qty,status,created_at,products:product_id(name,slug),companies:company_id(name,phone)&order=created_at.desc');
  const now = Date.now();
  const cancel = async (id: string) => { const r = window.prompt(L('Reason for cancelling (optional)', 'Sababta baajinta (ikhtiyaari)')); if (r === null) return; try { await rpc('cancel_my_appointment', { p_id: id, p_reason: r || null }); reloadA(); } catch (x) { setErr((x as Error).message); } };
  const open = async (path: string) => { try { window.open(await signedUrl('clinical', path), '_blank', 'noopener'); } catch (x) { setErr((x as Error).message); } };
  const up = (appts || []).filter(a => new Date(a.starts_at).getTime() >= now && !['cancelled', 'no_show', 'completed'].includes(a.status));
  const past = (appts || []).filter(a => !up.includes(a));
  return (
    <div className="mt-8 grid gap-5">
      {err && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{err}</p>}
      <Sec icon={LuCalendarDays} title={L('My appointments', 'Ballamahayga')}>
        {appts?.length === 0 && <Empty>{L('No appointments yet.', 'Weli ballan ma lihid.')} <A to={href(lang, 'doctors')} className="font-semibold text-brand-700">{L('Find a dermatologist', 'Hel dhakhtar maqaar')}</A></Empty>}
        <ul className="divide-y divide-brand-50">{[...up, ...past].map(a => <li key={a.id} className={cx('flex flex-wrap items-center gap-3 py-3 text-sm', !up.includes(a) && 'opacity-70')}>
          <span className="w-44 font-semibold">{dt(a.starts_at)}</span>
          <span className="min-w-0 flex-1">{a.doctor?.slug ? <A to={href(lang, 'doctor', a.doctor.slug)} className="font-medium hover:text-brand-700">{a.doctor.full_name}</A> : a.doctor?.full_name}<span className="text-navy-600"> · {a.organizations?.name}{a.mode === 'online' ? ' · online' : ''}</span></span>
          <Badge s={a.status} />
          {a.mode === 'online' && a.video_url && up.includes(a) && <a href={a.video_url} target="_blank" rel="noopener" className="inline-flex items-center gap-1 rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white"><LuVideo className="size-3.5" />{L('Join video', 'Ku biir muuqaalka')}</a>}
          {a.org_id && <button onClick={() => setChat(a)} className="inline-flex items-center gap-1 rounded-full border border-brand-200 px-3 py-1 text-xs font-semibold"><LuMessageSquare className="size-3.5" />{L('Messages', 'Fariimo')}</button>}
          {a.status === 'completed' && (() => { const r = myReviews?.find((x: any) => x.appointment_id === a.id); return r ? <span className="text-xs text-navy-600">★ {r.rating} · {r.status === 'published' ? L('published', 'la daabacay') : L('awaiting review', 'sugaya eegis')}</span> : <button onClick={() => setRev(a)} className="inline-flex items-center gap-1 rounded-full border border-amber-300 px-3 py-1 text-xs font-semibold text-amber-700"><LuStar className="size-3.5" />{L('Write a review', 'Qor faallo')}</button>; })()}
          {up.includes(a) && <button onClick={() => cancel(a.id)} className="rounded-full border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-700">{L('Cancel', 'Baaji')}</button>}
        </li>)}</ul>
      </Sec>
      <div className="grid gap-5 lg:grid-cols-2">
        <Sec icon={LuStethoscope} title={L('Visit summaries', 'Soo koobidda booqashooyinka')}>
          {enc?.length === 0 && <Empty>—</Empty>}
          <ul className="grid gap-3">{enc?.map(e => <li key={e.id} className="rounded-xl border border-brand-100 p-3 text-sm"><div className="text-xs text-navy-600">{dOnly(e.encounter_date)} · {e.organizations?.name}</div>{e.diagnosis && <b>{e.diagnosis}</b>}{e.treatment_plan && <p className="mt-1 whitespace-pre-line">{e.treatment_plan}</p>}{e.follow_up_date && <p className="mt-1 text-xs">{L('Follow-up', 'Dib-u-eegis')}: <b>{dOnly(e.follow_up_date)}</b></p>}</li>)}</ul>
        </Sec>
        <Sec icon={LuPill} title={L('Prescriptions', 'Daawooyinka')}>
          {rx?.length === 0 && <Empty>—</Empty>}
          <ul className="grid gap-3">{rx?.map(r => <li key={r.id} className="rounded-xl border border-brand-100 p-3 text-sm"><div className="text-xs text-navy-600">{dOnly(r.issued_at)} · {r.organizations?.name}</div><ul className="mt-1 list-disc ps-5">{r.items.map((i: any, k: number) => <li key={k}><b>{i.drug}</b> {i.strength} — {[i.dose, i.frequency, i.duration].filter(Boolean).join(' · ')}{i.instructions && <span className="text-navy-600"> ({i.instructions})</span>}</li>)}</ul></li>)}</ul>
          <p className="mt-3 text-xs text-navy-600">{L('Take medicines only as your doctor advised. Ask your pharmacist if anything is unclear.', 'Daawada u qaado sida dhakhtarku kuu sheegay oo keliya. Farmashiistaha weydii haddii wax kuu caddayn waayaan.')}</p>
        </Sec>
        {!!files?.length && <Sec icon={LuFileText} title={L('Files shared with you', 'Faylasha laguu soo wadaagay')}>
          <ul className="divide-y divide-brand-50 text-sm">{files.map(f => <li key={f.id} className="flex items-center gap-3 py-2"><span className="w-28 text-navy-600">{dOnly(f.taken_at)}</span><span className="flex-1">{f.caption || f.kind}{f.body_area ? ` · ${f.body_area}` : ''}</span><button onClick={() => open(f.storage_path)} className="font-semibold text-brand-700">{L('Open', 'Fur')}</button></li>)}</ul>
        </Sec>}
        <Sec icon={LuReceipt} title={L('Invoices & payments', 'Biilal & lacag-bixin')}>
          {inv?.length === 0 && <Empty>—</Empty>}
          <ul className="divide-y divide-brand-50 text-sm">{inv?.map(i => <li key={i.id} className="flex flex-wrap items-center gap-3 py-2"><span className="font-semibold">{i.number}</span><span className="text-navy-600">{dOnly(i.issued_at)} · {i.organizations?.name}</span><span className="ms-auto tabular-nums">{money(i.paid, i.currency)} / {money(i.total, i.currency)}</span><Badge s={i.status} /></li>)}</ul>
        </Sec>
        {!!orders?.length && <Sec icon={LuShoppingCart} title={L('My product orders', 'Dalabyadayda alaabta')}>
          <ul className="divide-y divide-brand-50 text-sm">{orders.map((o: any) => <li key={o.id} className="flex flex-wrap items-center gap-3 py-2"><span className="w-28 text-navy-600">{dOnly(o.created_at)}</span><span className="flex-1">{o.products?.name} ×{o.qty} <span className="text-navy-600">· {o.companies?.name}</span></span><Badge s={o.status === 'delivered' ? 'completed' : o.status === 'new' ? 'pending' : o.status} /></li>)}</ul>
        </Sec>}
        <Support />
      </div>
      {chat && <Chat patientSide appt={{ ...chat, title: `${chat.doctor?.full_name || chat.organizations?.name || ''} · ${dt(chat.starts_at)}` }} onClose={() => setChat(null)} />}
      {rev && <ReviewForm appt={rev} onClose={() => setRev(null)} onSaved={() => { setRev(null); reloadR(); }} />}
    </div>
  );
}

function ReviewForm({ appt, onClose, onSaved }: { appt: any; onClose: () => void; onSaved: () => void }) {
  const [r, setR] = useState(5); const [body, setBody] = useState(''); const [e, setE] = useState('');
  const save = async () => { try { await rpc('submit_review', { p_appointment: appt.id, p_rating: r, p_body: body }); onSaved(); } catch (x) { setE((x as Error).message); } };
  return <Modal title={L('Write a review', 'Qor faallo')} onClose={onClose}>
    <p className="text-sm text-navy-600">{appt.doctor?.full_name} · {dOnly(appt.starts_at)}</p>
    <div className="my-3 flex gap-1" role="radiogroup" aria-label="Rating">{[1, 2, 3, 4, 5].map(n => <button key={n} role="radio" aria-checked={r === n} onClick={() => setR(n)} className="text-3xl" aria-label={`${n}`}><span className={n <= r ? 'text-amber-400' : 'text-slate-300'}>★</span></button>)}</div>
    <textarea rows={4} className="w-full rounded-xl border border-brand-200 p-3 text-sm" placeholder={L('How was your visit? Do not include private medical details.', 'Sidee ahayd booqashadaadu? Ha ku qorin faahfaahin caafimaad oo qarsoon.')} value={body} onChange={ev => setBody(ev.target.value)} />
    {e && <p className="mt-2 text-sm text-rose-700">{e}</p>}
    <p className="mt-2 text-xs text-navy-600">{L('Reviews are checked by Maqaar before they are published.', 'Faallooyinka Maqaar ayaa eega ka hor inta aan la daabicin.')}</p>
    <button onClick={save} className="mt-3 w-full rounded-full bg-brand-600 py-2.5 font-semibold text-white">{L('Send review', 'Dir faallada')}</button>
  </Modal>;
}

function Support() {
  const [rows, reload] = useQ<any>('support_tickets?select=*&order=created_at.desc');
  const [f, setF] = useState({ subject: '', body: '' }); const [e, setE] = useState(''); const [open, setOpen] = useState(false);
  const send = async (ev: React.FormEvent) => { ev.preventDefault(); try { await rest('support_tickets', { method: 'POST', body: JSON.stringify(f) }); setF({ subject: '', body: '' }); setOpen(false); reload(); } catch (x) { setE((x as Error).message); } };
  return <Sec icon={LuTicket} title={L('Help & support', 'Caawimaad & taageero')}>
    <ul className="divide-y divide-brand-50 text-sm">{rows?.map((t: any) => <li key={t.id} className="py-2"><div className="flex items-center gap-2"><b>{t.subject}</b><Badge s={t.status === 'answered' ? 'confirmed' : t.status === 'closed' ? 'completed' : 'pending'} /></div>{t.reply && <p className="mt-1 rounded-lg bg-brand-50 p-2">{t.reply}</p>}</li>)}</ul>
    {!open ? <button onClick={() => setOpen(true)} className="mt-2 text-sm font-semibold text-brand-700">+ {L('Contact Maqaar support', 'La xiriir taageerada Maqaar')}</button>
      : <form className="mt-2 grid gap-2" onSubmit={send}><input required placeholder={L('Subject', 'Mawduuc')} className="rounded-xl border border-brand-200 px-3 py-2 text-sm" value={f.subject} onChange={ev => setF({ ...f, subject: ev.target.value })} /><textarea required rows={3} placeholder={L('How can we help?', 'Sideen kuu caawin karnaa?')} className="rounded-xl border border-brand-200 px-3 py-2 text-sm" value={f.body} onChange={ev => setF({ ...f, body: ev.target.value })} /><button className="rounded-full bg-brand-600 py-2 text-sm font-semibold text-white">{L('Send', 'Dir')}</button>{e && <p className="text-sm text-rose-700">{e}</p>}</form>}
  </Sec>;
}
