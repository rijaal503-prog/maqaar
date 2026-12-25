// Patient portal: the signed-in person's own appointments, visit summaries, prescriptions, shared files and invoices.
// Row Level Security returns only rows linked to this account (and only what the clinic chose to share).
import React, { useEffect, useState } from 'react';
import { LuCalendarDays, LuPill, LuStethoscope, LuReceipt, LuFileText } from 'react-icons/lu';
import { getLang } from '../lib/i18n';
import { href } from '../lib/router';
import { rest, rpc, signedUrl } from '../lib/supa';
import { A, cx } from '../components/ui';
import { L, Badge, money, dt, dOnly, Empty } from '../dash/core';

function useQ<T>(path: string) { const [r, setR] = useState<T[] | null>(null); const load = () => rest<T[]>(path).then(setR).catch(() => setR([])); useEffect(() => { load(); }, [path]); return [r, load] as const; }

function Sec({ icon: I, title, children }: { icon: typeof LuPill; title: string; children: React.ReactNode }) {
  return <section className="rounded-2xl border border-brand-100 bg-white p-5"><h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><I className="size-5 text-brand-600" />{title}</h2>{children}</section>;
}

export default function Portal() {
  const lang = getLang();
  const [appts, reloadA] = useQ<any>('appointments?select=id,starts_at,status,mode,patient_note,cancel_reason,organizations:org_id(name),doctor:doctor_id(full_name,slug)&order=starts_at.desc&limit=50');
  const [enc] = useQ<any>('encounters?select=id,encounter_date,diagnosis,treatment_plan,follow_up_date,organizations:org_id(name)&order=encounter_date.desc');
  const [rx] = useQ<any>('prescriptions?select=id,issued_at,items,notes,organizations:org_id(name)&order=issued_at.desc');
  const [files] = useQ<any>('clinical_files?select=id,kind,storage_path,caption,taken_at,body_area&order=taken_at.desc');
  const [inv] = useQ<any>('invoices?select=id,number,total,paid,status,currency,issued_at,items,organizations:org_id(name)&order=issued_at.desc');
  const [err, setErr] = useState('');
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
      </div>
    </div>
  );
}
