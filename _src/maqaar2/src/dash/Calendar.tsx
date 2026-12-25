import React, { useEffect, useMemo, useState } from 'react';
import { LuChevronLeft, LuChevronRight, LuPlus } from 'react-icons/lu';
import { getLang } from '../lib/i18n';
import { href, navigate } from '../lib/router';
import { A, cx } from '../components/ui';
import { useDash, L, Card, Badge, Btn, F, inp, Err, Modal, Empty, tOnly, ymd, toIso, rest, rpc, dt , branchQ } from './core';
import { PatientPicker } from './Patients';
import Chat from '../components/Chat';
import { waLink, logMessage } from './CRM';
import { LuMessageSquare, LuVideo, LuMessageCircle } from 'react-icons/lu';

export interface Appt { id: string; org_id: string; patient_record_id: string | null; video_url: string | null; starts_at: string; ends_at: string | null; status: string; source: string; mode: string; patient_note: string | null; staff_note: string | null; doctor_user_id: string | null; service_id: string | null; patients: { id: string; full_name: string; phone: string | null } | null; doctor: { full_name: string | null } | null }
const SEL = 'id,org_id,patient_record_id,video_url,starts_at,ends_at,status,source,mode,patient_note,staff_note,doctor_user_id,service_id,patients:patient_record_id(id,full_name,phone),doctor:doctor_user_id(full_name)';

export function useClinicians(orgId: string) {
  const [list, setList] = useState<{ user_id: string; full_name: string; role: string }[]>([]);
  useEffect(() => { rpc<any[]>('org_staff', { p_org: orgId }).then(r => setList(r.filter(x => x.active && ['dermatologist', 'doctor', 'nurse', 'owner', 'therapist', 'laser', 'nutritionist'].includes(x.role)))).catch(() => setList([])); }, [orgId]);
  return list;
}

const NEXT: Record<string, [string, string][]> = {
  pending: [['confirmed', 'Confirm|Xaqiiji'], ['cancelled', 'Cancel|Baaji']],
  requested: [['confirmed', 'Confirm|Xaqiiji'], ['cancelled', 'Cancel|Baaji']],
  confirmed: [['checked_in', 'Check in|Wuu yimid'], ['no_show', 'No-show|Ma iman'], ['cancelled', 'Cancel|Baaji']],
  checked_in: [['in_consultation', 'Start consultation|Bilow la-tashiga'], ['cancelled', 'Cancel|Baaji']],
  in_consultation: [['completed', 'Complete|Dhammee']],
};

export default function Calendar() {
  const lang = getLang(); const { org, perms, branch } = useDash();
  const [day, setDay] = useState(() => ymd(new Date()));
  const [view, setView] = useState<'day' | 'week'>('day');
  const [rows, setRows] = useState<Appt[] | null>(null); const [e, setE] = useState('');
  const [doc, setDoc] = useState('');
  const [newOpen, setNewOpen] = useState(false);
  const [chat, setChat] = useState<Appt | null>(null);
  const clinicians = useClinicians(org.id);
  const range = useMemo(() => {
    const d0 = new Date(`${day}T00:00:00+03:00`);
    const start = view === 'week' ? new Date(d0.getTime() - ((d0.getUTCDay() + 6) % 7) * 86400000) : d0; // weeks start Monday
    const end = new Date(start.getTime() + (view === 'week' ? 7 : 1) * 86400000);
    return { start, end };
  }, [day, view]);
  const load = () => rest<Appt[]>(`appointments?org_id=eq.${org.id}&starts_at=gte.${range.start.toISOString()}&starts_at=lt.${range.end.toISOString()}${branch ? `&or=${branchQ('clinic_id', branch)}` : ''}&select=${SEL}&order=starts_at.asc`).then(setRows).catch(x => setE(x.message));
  useEffect(() => { load(); }, [range.start.getTime(), range.end.getTime(), org.id]);
  const shown = (rows || []).filter(r => !doc || r.doctor_user_id === doc);
  const setStatus = async (a: Appt, s: string) => {
    let reason: string | null = null;
    if (s === 'cancelled') { reason = window.prompt(L('Reason for cancelling (optional)', 'Sababta baajinta (ikhtiyaari)')); if (reason === null) return; }
    try { await rest(`appointments?id=eq.${a.id}`, { method: 'PATCH', body: JSON.stringify({ status: s, cancel_reason: reason, updated_at: new Date().toISOString() }) }); await load();
      if (s === 'in_consultation' && a.patients && perms.clinical) navigate(href(lang, 'dashboard', 'patients', { p: a.patients.id, enc: a.id }));
    } catch (x) { setE((x as Error).message); }
  };
  const shift = (n: number) => { const d = new Date(`${day}T12:00:00+03:00`); d.setUTCDate(d.getUTCDate() + n * (view === 'week' ? 7 : 1)); setDay(ymd(d)); };
  const days = view === 'week' ? Array.from({ length: 7 }, (_, i) => ymd(new Date(range.start.getTime() + i * 86400000 + 3600000 * 12))) : [day];
  const counts = shown.reduce<Record<string, number>>((m, r) => { m[r.status] = (m[r.status] || 0) + 1; return m; }, {});

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">{L('Appointments', 'Ballamaha')}</h1>
        <Btn onClick={() => setNewOpen(true)}><LuPlus className="size-4" />{L('New appointment', 'Ballan cusub')}</Btn>
      </div>
      <Card>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => shift(-1)} className="rounded-full p-2 hover:bg-brand-50" aria-label="Previous"><LuChevronLeft className="size-5 rtl:rotate-180" /></button>
          <input type="date" className={cx(inp, 'w-auto!')} value={day} onChange={e => e.target.value && setDay(e.target.value)} />
          <button onClick={() => shift(1)} className="rounded-full p-2 hover:bg-brand-50" aria-label="Next"><LuChevronRight className="size-5 rtl:rotate-180" /></button>
          <Btn kind="ghost" onClick={() => setDay(ymd(new Date()))}>{L('Today', 'Maanta')}</Btn>
          <div className="inline-flex rounded-full border border-brand-200 p-0.5 text-sm">{(['day', 'week'] as const).map(v => <button key={v} onClick={() => setView(v)} className={cx('rounded-full px-3 py-1', view === v ? 'bg-brand-600 text-white' : '')}>{v === 'day' ? L('Day', 'Maalin') : L('Week', 'Toddobaad')}</button>)}</div>
          <select aria-label={L('Doctor', 'Dhakhtar')} className={cx(inp, 'ms-auto w-auto!')} value={doc} onChange={e => setDoc(e.target.value)}><option value="">{L('All staff', 'Shaqaalaha oo dhan')}</option>{clinicians.map(c => <option key={c.user_id} value={c.user_id}>{c.full_name}</option>)}</select>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">{Object.entries(counts).map(([s, n]) => <span key={s} className="flex items-center gap-1"><Badge s={s} /> {n}</span>)}</div>
      </Card>
      <Err e={e} />
      {rows && <div className={cx('grid gap-3', view === 'week' && 'md:grid-cols-2 xl:grid-cols-4')}>
        {days.map(d => { const list = shown.filter(r => ymd(new Date(r.starts_at)) === d); return (
          <Card key={d} title={dt(`${d}T12:00:00+03:00`, { weekday: 'long', day: 'numeric', month: 'short' })}>
            {list.length === 0 && <Empty>{L('No appointments', 'Ballan ma jirto')}</Empty>}
            <ul className="grid gap-2">{list.map(a => (
              <li key={a.id} className="rounded-xl border border-brand-100 p-3">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-bold tabular-nums">{tOnly(a.starts_at)}</span>
                  <A to={href(lang, 'dashboard', 'patients', { p: a.patients?.id })} className="font-semibold hover:text-brand-700">{a.patients?.full_name || '—'}</A>
                  <Badge s={a.status} />
                  <span className="text-xs text-navy-600">{a.doctor?.full_name || ''}{a.mode === 'online' ? ' · online' : ''} · {a.source === 'walk_in' ? L('walk-in', 'si toos ah u yimid') : a.source}</span>
                </div>
                {a.patients?.phone && <div className="mt-1 text-xs text-navy-600" dir="ltr">{a.patients.phone}</div>}
                {a.patient_note && <p className="mt-1 text-xs text-navy-800">“{a.patient_note}”</p>}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(NEXT[a.status] || []).map(([s, lbl]) => { const [en, so] = lbl.split('|'); return <button key={s} onClick={() => setStatus(a, s)} className={cx('rounded-full px-2.5 py-1 text-xs font-semibold', s === 'cancelled' || s === 'no_show' ? 'border border-rose-200 text-rose-700' : 'bg-brand-50 text-brand-700 hover:bg-brand-100')}>{L(en, so)}</button>; })}
                  <button onClick={() => setChat(a)} className="inline-flex items-center gap-1 rounded-full border border-brand-200 px-2.5 py-1 text-xs font-semibold"><LuMessageSquare className="size-3.5" />{L('Messages', 'Fariimo')}</button>
                  {a.mode === 'online' && a.video_url && <a href={a.video_url} target="_blank" rel="noopener" className="inline-flex items-center gap-1 rounded-full bg-brand-600 px-2.5 py-1 text-xs font-semibold text-white"><LuVideo className="size-3.5" />{L('Video', 'Muuqaal')}</a>}
                  {a.patients?.phone && ['pending', 'confirmed'].includes(a.status) && <button onClick={() => { const t = L(`Hello ${a.patients!.full_name}, reminder of your appointment at ${org.name} on ${dt(a.starts_at)}.${a.video_url ? ' Video: ' + a.video_url : ''}`, `Salaan ${a.patients!.full_name}, xasuusin ballantaada ${org.name} ${dt(a.starts_at)}.${a.video_url ? ' Muuqaal: ' + a.video_url : ''}`); window.open(waLink(a.patients!.phone!, t), '_blank', 'noopener'); logMessage(org.id, a.patients!.id, 'reminder', t); }} className="inline-flex items-center gap-1 rounded-full border border-brand-200 px-2.5 py-1 text-xs font-semibold"><LuMessageCircle className="size-3.5" />WhatsApp</button>}
                  {perms.fin && ['checked_in', 'in_consultation', 'completed'].includes(a.status) && <A to={href(lang, 'dashboard', 'billing', { new: '1', appt: a.id, p: a.patients?.id })} className="rounded-full border border-brand-200 px-2.5 py-1 text-xs font-semibold">{L('Invoice', 'Biil')}</A>}
                </div>
              </li>))}</ul>
          </Card>
        ); })}
      </div>}
      {chat && <Chat appt={{ ...chat, title: `${chat.patients?.full_name || ''} · ${dt(chat.starts_at)}` }} onClose={() => setChat(null)} />}
      {newOpen && <NewAppointment day={day} clinicians={clinicians} onClose={() => setNewOpen(false)} onSaved={() => { setNewOpen(false); load(); }} />}
    </div>
  );
}

export function NewAppointment({ day, clinicians, onClose, onSaved, patientId }: { day: string; clinicians: { user_id: string; full_name: string }[]; onClose: () => void; onSaved: () => void; patientId?: string }) {
  const { org, branch } = useDash();
  const [p, setP] = useState<string>(patientId || '');
  const [f, setF] = useState({ date: day, time: '09:00', dur: '30', doctor: clinicians[0]?.user_id || '', source: 'walk_in', status: 'confirmed', note: '' });
  const [e, setE] = useState(''); const [busy, setBusy] = useState(false);
  const save = async (ev: React.FormEvent) => {
    ev.preventDefault(); if (!p) return setE(L('Choose a patient', 'Dooro bukaan')); setBusy(true); setE('');
    try {
      const s = toIso(f.date, f.time);
      await rest('appointments', { method: 'POST', body: JSON.stringify({ org_id: org.id, clinic_id: branch || null, patient_record_id: p, doctor_user_id: f.doctor || null, starts_at: s, ends_at: new Date(new Date(s).getTime() + +f.dur * 60000).toISOString(), mode: 'clinic', status: f.source === 'walk_in' ? 'checked_in' : f.status, source: f.source, staff_note: f.note || null }) });
      onSaved();
    } catch (x) { setE(/appt_no_double_booking|duplicate/.test((x as Error).message) ? L('This doctor already has an appointment at that time.', 'Dhakhtarkani waqtigaas ballan kale ayuu leeyahay.') : (x as Error).message); } finally { setBusy(false); }
  };
  return (
    <Modal title={L('New appointment', 'Ballan cusub')} onClose={onClose}>
      <form className="grid gap-3" onSubmit={save}>
        {!patientId && <PatientPicker value={p} onChange={setP} />}
        <div className="grid grid-cols-3 gap-3">
          <F label={L('Date', 'Taariikh')}><input type="date" required className={inp} value={f.date} onChange={e => setF({ ...f, date: e.target.value })} /></F>
          <F label={L('Time', 'Saacad')}><input type="time" required step={300} className={inp} value={f.time} onChange={e => setF({ ...f, time: e.target.value })} /></F>
          <F label={L('Minutes', 'Daqiiqo')}><select className={inp} value={f.dur} onChange={e => setF({ ...f, dur: e.target.value })}>{['15', '30', '45', '60', '90', '120'].map(x => <option key={x}>{x}</option>)}</select></F>
        </div>
        <F label={L('Doctor / specialist', 'Dhakhtar / khabiir')}><select className={inp} value={f.doctor} onChange={e => setF({ ...f, doctor: e.target.value })}><option value="">—</option>{clinicians.map(c => <option key={c.user_id} value={c.user_id}>{c.full_name}</option>)}</select></F>
        <F label={L('Type', 'Nooca')}><select className={inp} value={f.source} onChange={e => setF({ ...f, source: e.target.value })}>
          <option value="walk_in">{L('Walk-in (patient is here now)', 'Si toos ah u yimid (hadda wuu joogaa)')}</option><option value="phone">{L('Booked by phone', 'Telefoon lagu ballansaday')}</option><option value="follow_up">{L('Follow-up', 'Dib-u-eegis')}</option></select></F>
        <F label={L('Note for staff', 'Qoraal shaqaalaha')}><input className={inp} value={f.note} onChange={e => setF({ ...f, note: e.target.value })} /></F>
        <Err e={e} /><Btn disabled={busy}>{busy ? '…' : L('Save appointment', 'Kaydi ballanta')}</Btn>
      </form>
    </Modal>
  );
}
