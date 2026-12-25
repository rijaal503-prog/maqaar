import React, { useEffect, useMemo, useState } from 'react';
import { LuMessageCircle, LuGift, LuBell, LuMegaphone, LuUsers } from 'react-icons/lu';
import { getLang } from '../lib/i18n';
import { href } from '../lib/router';
import { A, cx } from '../components/ui';
import { useDash, L, Card, Btn, F, inp, Err, Empty, Stat, dt, dOnly, tOnly, ymd, rest, useRows } from './core';

/** Open WhatsApp with a ready message (staff press send themselves) and log it in the patient's history. */
export function waLink(phone: string, text: string) {
  let p = phone.replace(/[^\d]/g, '');
  if (p.startsWith('0')) p = p.slice(1);
  if (p.length <= 9) p = '252' + p;                       // local Somali numbers → +252
  return `https://wa.me/${p}?text=${encodeURIComponent(text)}`;
}
export async function logMessage(orgId: string, patientId: string, purpose: string, body: string, channel = 'whatsapp') {
  await rest('patient_messages', { method: 'POST', body: JSON.stringify({ org_id: orgId, patient_id: patientId, channel, purpose, body }) }).catch(() => {});
}

export default function CRM() {
  const { org, perms } = useDash();
  const [tab, setTab] = useState<'reminders' | 'campaign' | 'birthdays' | 'retention' | 'loyalty'>('reminders');
  const tabs: [typeof tab, string, typeof LuBell][] = [['reminders', L('Reminders', 'Xasuusin'), LuBell], ['campaign', L('Messages to patients', 'Fariimo bukaannada'), LuMegaphone], ['birthdays', L('Birthdays', 'Dhalashada'), LuGift], ['retention', L('Patients to win back', 'Bukaanno dib loo soo celiyo'), LuUsers], ['loyalty', L('Loyalty points', 'Dhibcaha daacadnimada'), LuMessageCircle]];
  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-extrabold tracking-tight">{L('Patient relations', 'Xiriirka bukaannada')}</h1>
      <p className="text-sm text-navy-600">{L('Messages open in WhatsApp with the text ready; you press send. Only patients who agreed to be contacted are listed for campaigns.', 'Fariimuhu waxay ku furmaan WhatsApp iyagoo qoraalku diyaar yahay; adiga ayaa dira. Fariimaha guud waxaa loo diraa oo keliya bukaannada oggolaaday.')}</p>
      <div className="flex gap-1 overflow-x-auto" role="tablist">{tabs.map(([k, l, I]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cx('inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium', tab === k ? 'bg-navy-900 text-white' : 'border border-brand-200 bg-white')}><I className="size-4" />{l}</button>)}</div>
      {tab === 'reminders' && <Reminders />}
      {tab === 'campaign' && <Campaign />}
      {tab === 'birthdays' && <Birthdays />}
      {tab === 'retention' && <Retention />}
      {tab === 'loyalty' && <Loyalty />}
    </div>
  );
}

function Reminders() {
  const lang = getLang(); const { org, perms } = useDash();
  const t = new Date(Date.now() + 86400000); const d = ymd(t);
  const from = new Date(`${d}T00:00:00+03:00`).toISOString(), to = new Date(`${d}T23:59:59+03:00`).toISOString();
  const { rows } = useRows<any>(`appointments?org_id=eq.${org.id}&starts_at=gte.${from}&starts_at=lte.${to}&status=in.(pending,confirmed)&select=id,starts_at,mode,video_url,patients:patient_record_id(id,full_name,phone,contact_consent),doctor:doctor_user_id(full_name)&order=starts_at.asc`);
  const fu = useRows<any>(perms.clinical ? `encounters?org_id=eq.${org.id}&follow_up_date=gte.${ymd(new Date())}&follow_up_date=lte.${ymd(new Date(Date.now() + 7 * 86400000))}&select=id,follow_up_date,patients:patient_id(id,full_name,phone,contact_consent)&order=follow_up_date.asc` : null);
  const [sent, setSent] = useState<Set<string>>(new Set());
  const send = (p: any, key: string, text: string, purpose: string) => { window.open(waLink(p.phone, text), '_blank', 'noopener'); logMessage(org.id, p.id, purpose, text); setSent(new Set([...sent, key])); };
  return <div className="grid gap-4 lg:grid-cols-2">
    <Card title={`${L('Appointments tomorrow', 'Ballamaha berri')} · ${dOnly(t)}`}>
      {rows?.length === 0 && <Empty>—</Empty>}
      <ul className="divide-y divide-brand-50 text-sm">{rows?.map(a => { const p = a.patients; const msg = L(`Hello ${p?.full_name}, this is a reminder of your appointment at ${org.name} tomorrow at ${tOnly(a.starts_at)}${a.mode === 'online' && a.video_url ? ` (online: ${a.video_url})` : ''}. Reply to change it.`, `Salaan ${p?.full_name}, waa xasuusin ballantaada ${org.name} berri saacadda ${tOnly(a.starts_at)}${a.mode === 'online' && a.video_url ? ` (online: ${a.video_url})` : ''}. Haddii aad rabto inaad beddesho noogu soo jawaab.`); return (
        <li key={a.id} className="flex flex-wrap items-center gap-3 py-2"><b className="w-12 tabular-nums">{tOnly(a.starts_at)}</b><A to={href(lang, 'dashboard', 'patients', { p: p?.id })} className="flex-1 font-medium">{p?.full_name}</A>
          {p?.phone ? <Btn kind={sent.has(a.id) ? 'ghost' : 'soft'} onClick={() => send(p, a.id, msg, 'reminder')}><LuMessageCircle className="size-4" />{sent.has(a.id) ? L('Opened', 'La furay') : 'WhatsApp'}</Btn> : <span className="text-xs text-navy-600">{L('no phone', 'telefoon ma leh')}</span>}</li>); })}</ul>
    </Card>
    {perms.clinical && <Card title={L('Follow-ups due (7 days)', 'Dib-u-eegisyada (7 maalmood)')}>
      {fu.rows?.length === 0 && <Empty>—</Empty>}
      <ul className="divide-y divide-brand-50 text-sm">{fu.rows?.map(e => { const p = e.patients; const msg = L(`Hello ${p?.full_name}, your follow-up visit at ${org.name} is due on ${dOnly(e.follow_up_date)}. Reply to book a time.`, `Salaan ${p?.full_name}, dib-u-eegistaada ${org.name} waa ${dOnly(e.follow_up_date)}. Noogu soo jawaab si aan waqti kuu qabanno.`); return (
        <li key={e.id} className="flex flex-wrap items-center gap-3 py-2"><span className="w-28">{dOnly(e.follow_up_date)}</span><A to={href(lang, 'dashboard', 'patients', { p: p?.id })} className="flex-1 font-medium">{p?.full_name}</A>
          {p?.phone && p.contact_consent ? <Btn kind="soft" onClick={() => send(p, e.id, msg, 'follow_up')}><LuMessageCircle className="size-4" />WhatsApp</Btn> : <span className="text-xs text-navy-600">{L('no consent / phone', 'oggolaansho/telefoon ma jiro')}</span>}</li>); })}</ul>
    </Card>}
    <p className="text-xs text-navy-600 lg:col-span-2">{L('Automatic SMS reminders need an SMS provider account (for example Hormuud, Africa’s Talking or Twilio). Until it is connected, reminders are sent from here with one tap.', 'Xasuusinta SMS ee iskeed u baxda waxay u baahan tahay akoon adeeg SMS (tusaale Hormuud, Africa’s Talking ama Twilio). Inta laga xirayo, xasuusinta halkan ayaa hal riixid lagu diraa.')}</p>
  </div>;
}

function Campaign() {
  const { org } = useDash();
  const { rows } = useRows<any>(`patients?org_id=eq.${org.id}&contact_consent=eq.true&phone=not.is.null&select=id,full_name,phone,tags&order=full_name.asc&limit=1000`);
  const [text, setText] = useState(L('Hello {name}, ', 'Salaan {name}, '));
  const [done, setDone] = useState<Set<string>>(new Set());
  const send = (p: any) => { const t = text.replace(/\{name\}/g, p.full_name); window.open(waLink(p.phone, t), '_blank', 'noopener'); logMessage(org.id, p.id, 'campaign', t); setDone(new Set([...done, p.id])); };
  return <Card title={L('Message to patients who agreed to be contacted', 'Fariin loogu talagalay bukaannada oggolaaday')}>
    <F label={L('Message ({name} = patient name)', 'Fariinta ({name} = magaca bukaanka)')}><textarea rows={3} className={inp} value={text} onChange={e => setText(e.target.value)} /></F>
    <p className="mt-2 text-sm text-navy-600">{rows?.length ?? '…'} {L('patients', 'bukaan')} · {done.size} {L('opened', 'la furay')}</p>
    <ul className="mt-2 max-h-96 divide-y divide-brand-50 overflow-y-auto text-sm">{rows?.map(p => <li key={p.id} className="flex items-center gap-3 py-2"><span className="flex-1">{p.full_name} <span className="text-navy-600" dir="ltr">{p.phone}</span></span><Btn kind={done.has(p.id) ? 'ghost' : 'soft'} onClick={() => send(p)}><LuMessageCircle className="size-4" />{done.has(p.id) ? '✓' : 'WhatsApp'}</Btn></li>)}</ul>
  </Card>;
}

function Birthdays() {
  const lang = getLang(); const { org } = useDash();
  const { rows } = useRows<any>(`patients?org_id=eq.${org.id}&date_of_birth=not.is.null&select=id,full_name,phone,date_of_birth,contact_consent&limit=5000`);
  const soon = useMemo(() => { const n = new Date(); const out: any[] = []; for (const p of rows || []) { const b = new Date(p.date_of_birth); const next = new Date(n.getFullYear(), b.getMonth(), b.getDate()); if (next < new Date(n.getFullYear(), n.getMonth(), n.getDate())) next.setFullYear(n.getFullYear() + 1); const days = Math.round((next.getTime() - new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime()) / 86400000); if (days <= 7) out.push({ ...p, days }); } return out.sort((a, b) => a.days - b.days); }, [rows]);
  return <Card title={L('Birthdays in the next 7 days', 'Dhalashada 7-da maalmood ee soo socda')}>
    {soon.length === 0 && <Empty>—</Empty>}
    <ul className="divide-y divide-brand-50 text-sm">{soon.map(p => { const t = L(`Happy birthday ${p.full_name}! Best wishes from ${org.name}.`, `Dhalasho wanaagsan ${p.full_name}! Hambalyo ka timid ${org.name}.`); return <li key={p.id} className="flex items-center gap-3 py-2"><span className="w-20">{p.days === 0 ? L('Today', 'Maanta') : `+${p.days}`}</span><A to={href(lang, 'dashboard', 'patients', { p: p.id })} className="flex-1 font-medium">{p.full_name}</A>{p.phone && p.contact_consent && <Btn kind="soft" onClick={() => { window.open(waLink(p.phone, t), '_blank', 'noopener'); logMessage(org.id, p.id, 'birthday', t); }}><LuGift className="size-4" />WhatsApp</Btn>}</li>; })}</ul>
  </Card>;
}

function Retention() {
  const lang = getLang(); const { org } = useDash();
  const { rows } = useRows<any>(`appointments?org_id=eq.${org.id}&status=eq.completed&select=starts_at,patients:patient_record_id(id,full_name,phone,contact_consent)&order=starts_at.desc&limit=5000`);
  const { rows: all } = useRows<any>(`patients?org_id=eq.${org.id}&select=id&limit=10000`);
  const list = useMemo(() => { const last: Record<string, any> = {}; for (const a of rows || []) if (a.patients && !last[a.patients.id]) last[a.patients.id] = { ...a.patients, last: a.starts_at }; return Object.values(last); }, [rows]);
  const cut = Date.now() - 90 * 86400000;
  const lapsed = list.filter((p: any) => new Date(p.last).getTime() < cut);
  const returning = list.length;
  return <div className="grid gap-4">
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4"><Stat label={L('Patients', 'Bukaannada')} value={all?.length ?? '…'} /><Stat label={L('With a completed visit', 'Booqasho la dhammeeyay leh')} value={returning} /><Stat label={L('No visit for 90+ days', '90+ maalmood ma iman')} value={lapsed.length} /></div>
    <Card title={L('No visit for 90+ days', '90+ maalmood ma iman')}>{lapsed.length === 0 && <Empty>—</Empty>}
      <ul className="divide-y divide-brand-50 text-sm">{lapsed.map((p: any) => { const t = L(`Hello ${p.full_name}, it has been a while since your last visit to ${org.name}. Would you like to book a check-up?`, `Salaan ${p.full_name}, muddo ayaad ka maqnayd ${org.name}. Ma rabtaa inaan kuu qabanno ballan dib-u-eegis ah?`); return <li key={p.id} className="flex items-center gap-3 py-2"><span className="w-28 text-navy-600">{dOnly(p.last)}</span><A to={href(lang, 'dashboard', 'patients', { p: p.id })} className="flex-1 font-medium">{p.full_name}</A>{p.phone && p.contact_consent && <Btn kind="soft" onClick={() => { window.open(waLink(p.phone, t), '_blank', 'noopener'); logMessage(org.id, p.id, 'follow_up', t); }}><LuMessageCircle className="size-4" />WhatsApp</Btn>}</li>; })}</ul></Card>
  </div>;
}

function Loyalty() {
  const { org } = useDash();
  const [pid, setPid] = useState(''); const [pts, setPts] = useState('10'); const [reason, setReason] = useState(''); const [e, setE] = useState('');
  const { rows, reload } = useRows<any>(`loyalty_points?org_id=eq.${org.id}&select=patient_id,points,reason,created_at,patients:patient_id(full_name)&order=created_at.desc&limit=500`);
  const totals = useMemo(() => { const m: Record<string, { name: string; pts: number }> = {}; for (const r of rows || []) { m[r.patient_id] = m[r.patient_id] || { name: r.patients?.full_name, pts: 0 }; m[r.patient_id].pts += r.points; } return Object.entries(m).sort((a, b) => b[1].pts - a[1].pts); }, [rows]);
  const [q, setQ] = useState(''); const [found, setFound] = useState<any[]>([]);
  useEffect(() => { const s = q.trim().replace(/[,()*]/g, ''); if (!s) { setFound([]); return; } const t = setTimeout(() => rest<any[]>(`patients?org_id=eq.${org.id}&or=(full_name.ilike.*${encodeURIComponent(s)}*,phone.ilike.*${encodeURIComponent(s)}*)&select=id,full_name,phone&limit=6`).then(setFound).catch(() => {}), 250); return () => clearTimeout(t); }, [q]);
  const add = async () => { if (!pid || !+pts) return; try { await rest('loyalty_points', { method: 'POST', body: JSON.stringify({ org_id: org.id, patient_id: pid, points: +pts, reason: reason || null }) }); setReason(''); reload(); } catch (x) { setE((x as Error).message); } };
  return <div className="grid gap-4 lg:grid-cols-2">
    <Card title={L('Give or use points', 'Bixi ama isticmaal dhibco')}>
      <input className={inp} placeholder={L('Search patient', 'Raadi bukaan')} value={q} onChange={e => setQ(e.target.value)} />
      <ul className="mt-1 text-sm">{found.map(p => <li key={p.id}><button onClick={() => { setPid(p.id); setQ(p.full_name); setFound([]); }} className="w-full px-2 py-1 text-start hover:bg-brand-50">{p.full_name} <span className="text-navy-600">{p.phone}</span></button></li>)}</ul>
      <div className="mt-2 grid grid-cols-3 gap-2"><input type="number" aria-label="Points" className={inp} value={pts} onChange={e => setPts(e.target.value)} /><input aria-label="Reason" placeholder={L('Reason', 'Sabab')} className={cx(inp, 'col-span-2')} value={reason} onChange={e => setReason(e.target.value)} /></div>
      <p className="mt-1 text-xs text-navy-600">{L('Use a negative number to redeem points.', 'Lambar taban (−) u isticmaal marka dhibcaha la isticmaalayo.')}</p>
      <Btn className="mt-2" disabled={!pid} onClick={add}>{L('Save', 'Kaydi')}</Btn><Err e={e} />
    </Card>
    <Card title={L('Points balance', 'Haraaga dhibcaha')}>{totals.length === 0 && <Empty>—</Empty>}<ul className="divide-y divide-brand-50 text-sm">{totals.map(([id, v]) => <li key={id} className="flex justify-between py-2"><span>{v.name}</span><b>{v.pts}</b></li>)}</ul></Card>
  </div>;
}
