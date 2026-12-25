import React, { useEffect, useMemo, useState } from 'react';
import { LuPlus, LuSearch, LuCamera, LuFileText, LuPill, LuStethoscope, LuLock, LuPrinter, LuColumns2 } from 'react-icons/lu';
import { getLang, tx } from '../lib/i18n';
import { href, navigate } from '../lib/router';
import { SPECIALTIES } from '../data/geo';
import { upload, signedUrl } from '../lib/supa';
import { A, cx } from '../components/ui';
import { useDash, L, Card, Badge, Btn, F, inp, Err, Modal, Empty, Table, dt, dOnly, ymd, rest, money, useRows , branchQ } from './core';
import { NewAppointment, useClinicians } from './Calendar';

export interface Patient { id: string; full_name: string; date_of_birth: string | null; gender: string | null; phone: string | null; email: string | null; address: string | null; emergency_contact: string | null; file_number: string | null; contact_consent: boolean; user_id: string | null; created_at: string }
const age = (d: string | null) => { if (!d) return ''; const b = new Date(d), n = new Date(); let a = n.getFullYear() - b.getFullYear(); if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) a--; return `${a}`; };
const AREAS = ['face', 'scalp', 'neck', 'chest', 'back', 'abdomen', 'arms', 'hands', 'legs', 'feet', 'nails', 'genital', 'whole body'];
const AREA_SO: Record<string, string> = { face: 'wajiga', scalp: 'madaxa', neck: 'qoorta', chest: 'laabta', back: 'dhabarka', abdomen: 'caloosha', arms: 'gacmaha', hands: 'calaacalaha', legs: 'lugaha', feet: 'cagaha', nails: 'ciddiyaha', genital: 'xubnaha taranka', 'whole body': 'jirka oo dhan' };
const conditions = () => [...SPECIALTIES.filter(s => !['general-dermatology', 'cosmetic-dermatology', 'laser-treatment', 'hair-transplant'].includes(s.id)).map(s => [s.id, tx(s.name)]), ['rosacea', 'Rosacea'], ['infection', L('Skin infection', 'Caabuq maqaar')], ['melasma', 'Melasma'], ['vitiligo', L('Vitiligo', 'Baras')], ['lesion', L('Skin lesion', 'Nabar maqaar')], ['nail', L('Nail disorder', 'Cudur ciddiyaha')]];

/* ───────── picker used by appointments and invoices ───────── */
export function PatientPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { org, branch } = useDash();
  const [q, setQ] = useState(''); const [list, setList] = useState<Patient[]>([]); const [sel, setSel] = useState<Patient | null>(null); const [adding, setAdding] = useState(false);
  useEffect(() => { if (value && !sel) rest<Patient[]>(`patients?id=eq.${value}&select=*`).then(r => setSel(r[0] || null)).catch(() => {}); }, [value]);
  useEffect(() => { const t = setTimeout(() => { const s = q.trim().replace(/[,()*]/g, ''); rest<Patient[]>(`patients?org_id=eq.${org.id}&select=*&order=full_name.asc&limit=8${s ? `&or=(full_name.ilike.*${encodeURIComponent(s)}*,phone.ilike.*${encodeURIComponent(s)}*,file_number.ilike.*${encodeURIComponent(s)}*)` : ''}`).then(setList).catch(() => setList([])); }, 250); return () => clearTimeout(t); }, [q, org.id]);
  if (sel) return <div className="flex items-center justify-between rounded-xl border border-brand-200 bg-brand-50/50 px-3 py-2 text-sm"><span><b>{sel.full_name}</b> <span className="text-navy-600">{sel.phone}</span></span><button type="button" onClick={() => { setSel(null); onChange(''); }} className="text-xs font-semibold text-brand-700">{L('Change', 'Beddel')}</button></div>;
  return (
    <div className="grid gap-2">
      <F label={L('Patient', 'Bukaan')}><input className={inp} placeholder={L('Search name, phone or file number', 'Raadi magac, telefoon ama lambarka faylka')} value={q} onChange={e => setQ(e.target.value)} /></F>
      <ul className="max-h-48 overflow-y-auto rounded-xl border border-brand-100">{list.map(p => <li key={p.id}><button type="button" onClick={() => { setSel(p); onChange(p.id); }} className="w-full px-3 py-2 text-start text-sm hover:bg-brand-50"><b>{p.full_name}</b> <span className="text-navy-600">{p.phone}</span></button></li>)}
        {list.length === 0 && <li className="px-3 py-2 text-xs text-navy-600">—</li>}</ul>
      <button type="button" onClick={() => setAdding(true)} className="justify-self-start text-sm font-semibold text-brand-700">+ {L('New patient', 'Bukaan cusub')}</button>
      {adding && <PatientForm initialName={q} onClose={() => setAdding(false)} onSaved={p => { setAdding(false); setSel(p); onChange(p.id); }} />}
    </div>
  );
}

function PatientForm({ patient, initialName = '', onClose, onSaved }: { patient?: Patient; initialName?: string; onClose: () => void; onSaved: (p: Patient) => void }) {
  const { org, branch } = useDash();
  const [f, setF] = useState({ full_name: patient?.full_name || initialName, date_of_birth: patient?.date_of_birth || '', gender: patient?.gender || '', phone: patient?.phone || '', email: patient?.email || '', address: patient?.address || '', emergency_contact: patient?.emergency_contact || '', file_number: patient?.file_number || '', contact_consent: patient?.contact_consent ?? false });
  const [e, setE] = useState(''); const [busy, setBusy] = useState(false);
  const save = async (ev: React.FormEvent) => {
    ev.preventDefault(); setBusy(true); setE('');
    const row = { ...f, full_name: f.full_name.trim(), date_of_birth: f.date_of_birth || null, gender: f.gender || null, phone: f.phone || null, email: f.email || null, address: f.address || null, emergency_contact: f.emergency_contact || null, file_number: f.file_number || null };
    try {
      const r = patient ? await rest<Patient[]>(`patients?id=eq.${patient.id}`, { method: 'PATCH', body: JSON.stringify(row), headers: { Prefer: 'return=representation' } })
        : await rest<Patient[]>('patients', { method: 'POST', body: JSON.stringify({ ...row, org_id: org.id, branch_id: branch || null }), headers: { Prefer: 'return=representation' } });
      onSaved(r[0]);
    } catch (x) { setE((x as Error).message); } finally { setBusy(false); }
  };
  return (
    <Modal title={patient ? L('Edit patient', 'Wax ka beddel bukaanka') : L('New patient', 'Bukaan cusub')} onClose={onClose}>
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={save}>
        <F label={L('Full name', 'Magaca oo buuxa')} className="sm:col-span-2"><input required className={inp} value={f.full_name} onChange={e => setF({ ...f, full_name: e.target.value })} /></F>
        <F label={L('Date of birth', 'Taariikhda dhalashada')}><input type="date" className={inp} value={f.date_of_birth} onChange={e => setF({ ...f, date_of_birth: e.target.value })} /></F>
        <F label={L('Gender', 'Jinsiga')}><select className={inp} value={f.gender} onChange={e => setF({ ...f, gender: e.target.value })}><option value="">—</option><option value="female">{L('Female', 'Dheddig')}</option><option value="male">{L('Male', 'Lab')}</option><option value="other">{L('Other', 'Kale')}</option></select></F>
        <F label={L('Phone', 'Telefoon')}><input type="tel" dir="ltr" className={inp} value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></F>
        <F label="Email"><input type="email" className={inp} value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></F>
        <F label={L('Address', 'Cinwaanka')}><input className={inp} value={f.address} onChange={e => setF({ ...f, address: e.target.value })} /></F>
        <F label={L('Emergency contact', 'Qofka degdegga')}><input className={inp} value={f.emergency_contact} onChange={e => setF({ ...f, emergency_contact: e.target.value })} /></F>
        <F label={L('File number', 'Lambarka faylka')}><input className={inp} value={f.file_number} onChange={e => setF({ ...f, file_number: e.target.value })} /></F>
        <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" className="size-4 accent-brand-600" checked={f.contact_consent} onChange={e => setF({ ...f, contact_consent: e.target.checked })} />{L('Patient agrees to receive reminders and messages', 'Bukaanku wuu oggol yahay xasuusin iyo fariimo')}</label>
        <div className="sm:col-span-2"><Err e={e} /></div>
        <Btn disabled={busy} className="sm:col-span-2">{busy ? '…' : L('Save', 'Kaydi')}</Btn>
      </form>
    </Modal>
  );
}

/* ───────── list + detail ───────── */
export default function Patients({ q }: { q: URLSearchParams }) {
  const pid = q.get('p');
  return pid ? <PatientDetail id={pid} openEnc={q.get('enc')} /> : <PatientList />;
}

function PatientList() {
  const lang = getLang(); const { org, branch } = useDash();
  const [s, setS] = useState(''); const [adding, setAdding] = useState(false); const [page, setPage] = useState(0);
  const term = s.trim().replace(/[,()*]/g, '');
  const { rows, err, reload } = useRows<Patient>(`patients?org_id=eq.${org.id}&select=*&order=created_at.desc&limit=50&offset=${page * 50}${(() => { const t = term ? `or(full_name.ilike.*${encodeURIComponent(term)}*,phone.ilike.*${encodeURIComponent(term)}*,file_number.ilike.*${encodeURIComponent(term)}*)` : ''; const b = branch ? `or${branchQ('branch_id', branch)}` : ''; const all = [t, b].filter(Boolean); return all.length ? `&and=(${all.join(',')})` : ''; })()}`, []);
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-extrabold tracking-tight">{L('Patients', 'Bukaannada')}</h1><Btn onClick={() => setAdding(true)}><LuPlus className="size-4" />{L('New patient', 'Bukaan cusub')}</Btn></div>
      <label className="relative"><LuSearch className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-brand-600" /><input className={cx(inp, 'ps-9!')} placeholder={L('Search name, phone or file number', 'Raadi magac, telefoon ama lambarka faylka')} value={s} onChange={e => { setS(e.target.value); setPage(0); }} /></label>
      <Err e={err} />
      <Card>
        {rows?.length === 0 && <Empty>{L('No patients yet. Add your first patient or wait for online bookings.', 'Weli bukaan ma jiro. Ku dar bukaankaaga koowaad ama sug ballamaha online.')}</Empty>}
        {!!rows?.length && <Table head={[L('Name', 'Magac'), L('Phone', 'Telefoon'), L('Age', 'Da’'), L('File', 'Fayl'), L('Added', 'La diiwaangeliyay')]}>
          {rows.map(p => <tr key={p.id} className="hover:bg-brand-50/50"><td className="px-2 py-2"><A to={href(lang, 'dashboard', 'patients', { p: p.id })} className="font-semibold hover:text-brand-700">{p.full_name}</A>{p.user_id && <span className="ms-2 rounded bg-brand-50 px-1.5 text-[10px] text-brand-700">Maqaar</span>}</td><td className="px-2 py-2" dir="ltr">{p.phone}</td><td className="px-2 py-2">{age(p.date_of_birth)}</td><td className="px-2 py-2">{p.file_number}</td><td className="px-2 py-2 text-navy-600">{dOnly(p.created_at)}</td></tr>)}
        </Table>}
        <div className="mt-3 flex justify-between text-sm">{page > 0 ? <button onClick={() => setPage(page - 1)} className="font-semibold text-brand-700">← {L('Previous', 'Hore')}</button> : <span />}{rows?.length === 50 && <button onClick={() => setPage(page + 1)} className="font-semibold text-brand-700">{L('Next', 'Xiga')} →</button>}</div>
      </Card>
      {adding && <PatientForm onClose={() => setAdding(false)} onSaved={p => { setAdding(false); reload(); navigate(href(lang, 'dashboard', 'patients', { p: p.id })); }} />}
    </div>
  );
}

interface Enc { id: string; encounter_date: string; chief_complaint: string | null; symptoms: string | null; affected_areas: string[]; severity: string | null; examination: string | null; diagnosis: string | null; conditions: string[]; treatment_plan: string | null; follow_up_date: string | null; shared_with_patient: boolean; status: string; appointment_id: string | null; doctor: { full_name: string | null } | null }
interface Rx { id: string; issued_at: string; items: { drug: string; strength?: string; dose?: string; frequency?: string; duration?: string; instructions?: string }[]; notes: string | null; status: string; encounter_id: string | null }
interface FileRow { id: string; kind: string; storage_path: string; body_area: string | null; caption: string | null; taken_at: string; shared_with_patient: boolean; encounter_id: string | null }

function PatientDetail({ id, openEnc }: { id: string; openEnc: string | null }) {
  const lang = getLang(); const { org, perms, branch } = useDash();
  const [p, setP] = useState<Patient | null>(null); const [e, setE] = useState('');
  const [tab, setTab] = useState<'timeline' | 'medical' | 'appointments' | 'billing' | 'photos'>(perms.clinical ? 'timeline' : 'appointments');
  const [edit, setEdit] = useState(false); const [encOpen, setEncOpen] = useState<Enc | 'new' | null>(openEnc ? 'new' : null);
  const [rxOpen, setRxOpen] = useState<string | null | undefined>(undefined); const [upOpen, setUpOpen] = useState(false); const [apptOpen, setApptOpen] = useState(false);
  const clinicians = useClinicians(org.id);
  const load = () => rest<Patient[]>(`patients?id=eq.${id}&select=*`).then(r => setP(r[0] || null)).catch(x => setE(x.message));
  useEffect(() => { load(); }, [id]);
  const enc = useRows<Enc>(perms.clinical ? `encounters?patient_id=eq.${id}&select=*,doctor:doctor_user_id(full_name)&order=encounter_date.desc` : null);
  const rx = useRows<Rx>(perms.clinical ? `prescriptions?patient_id=eq.${id}&select=*&order=issued_at.desc` : null);
  const files = useRows<FileRow>(perms.clinical ? `clinical_files?patient_id=eq.${id}&select=*&order=taken_at.desc` : null);
  const appts = useRows<any>(`appointments?patient_record_id=eq.${id}&select=id,starts_at,status,source,mode,doctor:doctor_user_id(full_name)&order=starts_at.desc&limit=50`);
  const inv = useRows<any>(perms.fin ? `invoices?patient_id=eq.${id}&select=id,number,total,paid,status,issued_at,currency&order=issued_at.desc` : null);
  const pk = useRows<any>(`patient_packages?patient_id=eq.${id}&select=*&order=created_at.desc`);
  if (e) return <Err e={e} />;
  if (!p) return <p className="text-navy-600">…</p>;
  const tabs: [typeof tab, string, boolean][] = [['timeline', L('Medical timeline', 'Taariikhda caafimaadka'), perms.clinical], ['medical', L('Medical history', 'Taariikh caafimaad'), perms.clinical], ['photos', L('Skin photos', 'Sawirrada maqaarka'), perms.clinical], ['appointments', L('Appointments', 'Ballamaha'), true], ['billing', L('Billing & packages', 'Lacag & xirmooyin'), perms.fin]];
  const timeline = [
    ...(enc.rows || []).map(x => ({ t: x.encounter_date, k: 'enc' as const, x })),
    ...(rx.rows || []).map(x => ({ t: x.issued_at, k: 'rx' as const, x })),
    ...(files.rows || []).map(x => ({ t: x.taken_at, k: 'file' as const, x })),
  ].sort((a, b) => b.t.localeCompare(a.t));
  return (
    <div className="grid gap-4">
      <A to={href(lang, 'dashboard', 'patients')} className="text-sm text-navy-600 hover:underline">← {L('Patients', 'Bukaannada')}</A>
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h1 className="text-2xl font-extrabold tracking-tight">{p.full_name}</h1>
            <p className="text-sm text-navy-600">{[p.gender && L(p.gender === 'female' ? 'Female' : p.gender === 'male' ? 'Male' : 'Other', p.gender === 'female' ? 'Dheddig' : p.gender === 'male' ? 'Lab' : 'Kale'), p.date_of_birth && `${age(p.date_of_birth)} ${L('years', 'sano')}`, p.file_number && `#${p.file_number}`].filter(Boolean).join(' · ')}</p>
            <p className="mt-1 text-sm" dir="ltr">{p.phone} {p.email && `· ${p.email}`}</p>
            {p.emergency_contact && <p className="text-xs text-navy-600">{L('Emergency', 'Degdeg')}: {p.emergency_contact}</p>}</div>
          <div className="flex flex-wrap gap-2">
            <Btn kind="ghost" onClick={() => setEdit(true)}>{L('Edit', 'Wax ka beddel')}</Btn>
            <Btn kind="ghost" onClick={() => setApptOpen(true)}>{L('Book appointment', 'Ballan u qabso')}</Btn>
            {perms.clinical && <Btn onClick={() => setEncOpen('new')}><LuStethoscope className="size-4" />{L('New consultation', 'La-tashi cusub')}</Btn>}
          </div>
        </div>
      </Card>
      <div className="flex gap-1 overflow-x-auto" role="tablist">{tabs.filter(t => t[2]).map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cx('shrink-0 rounded-full px-3 py-1.5 text-sm font-medium', tab === k ? 'bg-navy-900 text-white' : 'border border-brand-200 bg-white')}>{l}</button>)}</div>

      {tab === 'timeline' && <Card title={L('Medical timeline', 'Taariikhda caafimaadka')} action={<div className="flex gap-2"><Btn kind="soft" onClick={() => setRxOpen(null)}><LuPill className="size-4" />{L('Prescription', 'Daawo')}</Btn><Btn kind="soft" onClick={() => setUpOpen(true)}><LuCamera className="size-4" />{L('Photo / file', 'Sawir / fayl')}</Btn></div>}>
        {timeline.length === 0 && <Empty>{L('No medical records yet.', 'Weli diiwaan caafimaad ma jiro.')}</Empty>}
        <ol className="relative grid gap-3 border-s-2 border-brand-100 ps-4">
          {timeline.map(item => <li key={item.k + item.x.id} className="relative">
            <span className="absolute -start-[23px] top-1.5 size-3 rounded-full border-2 border-white bg-brand-500" />
            <div className="text-xs text-navy-600">{dt(item.t)}</div>
            {item.k === 'enc' && <EncCard e={item.x} onOpen={() => setEncOpen(item.x)} onRx={() => setRxOpen(item.x.id)} />}
            {item.k === 'rx' && <RxCard r={item.x} patient={p} />}
            {item.k === 'file' && <FileCard f={item.x} />}
          </li>)}
        </ol>
      </Card>}
      {tab === 'medical' && <MedicalHistory patientId={p.id} />}
      {tab === 'photos' && <PhotoCompare files={(files.rows || []).filter(f => f.kind === 'photo')} onUpload={() => setUpOpen(true)} />}
      {tab === 'appointments' && <Card title={L('Appointments', 'Ballamaha')}>
        {appts.rows?.length === 0 && <Empty>—</Empty>}
        <ul className="divide-y divide-brand-50">{appts.rows?.map((a: any) => <li key={a.id} className="flex flex-wrap items-center gap-3 py-2 text-sm"><span className="w-40">{dt(a.starts_at)}</span><Badge s={a.status} /><span className="text-navy-600">{a.doctor?.full_name} · {a.source}{a.mode === 'online' ? ' · online' : ''}</span></li>)}</ul>
      </Card>}
      {tab === 'billing' && <div className="grid gap-4 lg:grid-cols-2">
        <Card title={L('Invoices', 'Biilasha')} action={<A to={href(lang, 'dashboard', 'billing', { new: '1', p: p.id })} className="text-sm font-semibold text-brand-700">+ {L('New invoice', 'Biil cusub')}</A>}>
          {inv.rows?.length === 0 && <Empty>—</Empty>}
          <ul className="divide-y divide-brand-50">{inv.rows?.map((i: any) => <li key={i.id} className="flex items-center gap-3 py-2 text-sm"><A to={href(lang, 'dashboard', 'billing', { inv: i.id })} className="font-semibold hover:text-brand-700">{i.number}</A><span className="text-navy-600">{dOnly(i.issued_at)}</span><span className="ms-auto">{money(i.total, i.currency)}</span><Badge s={i.status} /></li>)}</ul>
        </Card>
        <Packages patientId={p.id} rows={pk.rows} reload={pk.reload} />
      </div>}

      {edit && <PatientForm patient={p} onClose={() => setEdit(false)} onSaved={x => { setEdit(false); setP(x); }} />}
      {apptOpen && <NewAppointment day={ymd(new Date())} clinicians={clinicians} patientId={p.id} onClose={() => setApptOpen(false)} onSaved={() => { setApptOpen(false); appts.reload(); }} />}
      {encOpen && <EncounterForm patient={p} enc={encOpen === 'new' ? null : encOpen} appointmentId={openEnc} onClose={() => setEncOpen(null)} onSaved={() => { setEncOpen(null); enc.reload(); }} />}
      {rxOpen !== undefined && <RxForm patient={p} encounterId={rxOpen} onClose={() => setRxOpen(undefined)} onSaved={() => { setRxOpen(undefined); rx.reload(); }} />}
      {upOpen && <UploadFile patient={p} encounters={enc.rows || []} onClose={() => setUpOpen(false)} onSaved={() => { setUpOpen(false); files.reload(); }} />}
    </div>
  );
}

function EncCard({ e, onOpen, onRx }: { e: Enc; onOpen: () => void; onRx: () => void }) {
  return <div className="mt-1 rounded-xl border border-brand-100 p-3 text-sm">
    <div className="flex flex-wrap items-center gap-2"><LuStethoscope className="size-4 text-brand-600" /><b>{e.diagnosis || e.chief_complaint || L('Consultation', 'La-tashi')}</b><Badge s={e.status} />{e.severity && <span className="text-xs text-navy-600">{e.severity}</span>}<span className="text-xs text-navy-600">{e.doctor?.full_name}</span>{!e.shared_with_patient && <span className="inline-flex items-center gap-1 text-xs text-navy-600"><LuLock className="size-3" />{L('not shared', 'lama wadaagin')}</span>}</div>
    {e.affected_areas.length > 0 && <p className="mt-1 text-xs text-navy-600">{e.affected_areas.map(a => L(a, AREA_SO[a] || a)).join(', ')}</p>}
    {e.treatment_plan && <p className="mt-1 whitespace-pre-line">{e.treatment_plan}</p>}
    {e.follow_up_date && <p className="mt-1 text-xs">{L('Follow-up', 'Dib-u-eegis')}: <b>{dOnly(e.follow_up_date)}</b></p>}
    <div className="mt-2 flex gap-2"><button onClick={onOpen} className="text-xs font-semibold text-brand-700">{e.status === 'open' ? L('Continue / sign', 'Sii wad / saxiix') : L('View', 'Eeg')}</button><button onClick={onRx} className="text-xs font-semibold text-brand-700">+ {L('Prescription', 'Daawo')}</button></div>
  </div>;
}

function RxCard({ r, patient }: { r: Rx; patient: Patient }) {
  const { org, branch } = useDash();
  const print = () => {
    const w = window.open('', '_blank', 'width=720,height=900'); if (!w) return;
    const esc = (s: string) => String(s || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!));
    w.document.write(`<!doctype html><title>Prescription</title><body style="font-family:system-ui;padding:32px;color:#1F2428"><h2 style="margin:0">${esc(org.name)}</h2><p style="color:#545E66;margin:4px 0 24px">${esc(org.phone || '')}</p><p><b>${esc(patient.full_name)}</b> · ${new Date(r.issued_at).toLocaleDateString()}</p><h3>℞</h3><ol>${r.items.map(i => `<li style="margin-bottom:8px"><b>${esc(i.drug)}</b> ${esc(i.strength || '')}<br>${esc([i.dose, i.frequency, i.duration].filter(Boolean).join(' · '))}<br><i>${esc(i.instructions || '')}</i></li>`).join('')}</ol>${r.notes ? `<p>${esc(r.notes)}</p>` : ''}<p style="margin-top:48px;border-top:1px solid #ccc;padding-top:8px;width:240px">Signature</p><script>print()</script></body>`);
    w.document.close();
  };
  return <div className={cx('mt-1 rounded-xl border p-3 text-sm', r.status === 'cancelled' ? 'border-slate-200 opacity-60' : 'border-brand-100')}>
    <div className="flex items-center gap-2"><LuPill className="size-4 text-brand-600" /><b>{L('Prescription', 'Daawo')}</b>{r.status === 'cancelled' && <Badge s="cancelled" />}<button onClick={print} className="ms-auto inline-flex items-center gap-1 text-xs font-semibold text-brand-700"><LuPrinter className="size-3.5" />{L('Print', 'Daabac')}</button></div>
    <ul className="mt-1 list-disc ps-5">{r.items.map((i, k) => <li key={k}><b>{i.drug}</b> {i.strength} — {[i.dose, i.frequency, i.duration].filter(Boolean).join(' · ')}{i.instructions && <span className="text-navy-600"> ({i.instructions})</span>}</li>)}</ul>
  </div>;
}

function useSigned(path: string) { const [u, setU] = useState(''); useEffect(() => { signedUrl('clinical', path).then(setU).catch(() => setU('')); }, [path]); return u; }
function FileCard({ f }: { f: FileRow }) {
  const u = useSigned(f.storage_path);
  return <div className="mt-1 flex items-center gap-3 rounded-xl border border-brand-100 p-3 text-sm">
    {f.kind === 'photo' ? (u ? <a href={u} target="_blank" rel="noopener"><img src={u} alt="" className="size-16 rounded-lg object-cover" /></a> : <div className="size-16 rounded-lg bg-brand-50" />) : <LuFileText className="size-8 text-brand-600" />}
    <div><b>{f.kind === 'photo' ? L('Skin photo', 'Sawir maqaar') : f.kind === 'lab' ? L('Lab result', 'Natiijada shaybaarka') : L('Document', 'Dukumenti')}</b>{f.body_area && <span className="text-navy-600"> · {L(f.body_area, AREA_SO[f.body_area] || f.body_area)}</span>}
      {f.caption && <p className="text-xs text-navy-600">{f.caption}</p>}{f.kind !== 'photo' && u && <a href={u} target="_blank" rel="noopener" className="text-xs font-semibold text-brand-700">{L('Open', 'Fur')}</a>}</div>
  </div>;
}

function PhotoCompare({ files, onUpload }: { files: FileRow[]; onUpload: () => void }) {
  const [a, setA] = useState(''); const [b, setB] = useState('');
  useEffect(() => { if (files.length >= 2 && !a) { setA(files[files.length - 1].id); setB(files[0].id); } }, [files.length]);
  const fa = files.find(f => f.id === a), fb = files.find(f => f.id === b);
  return <Card title={<span className="inline-flex items-center gap-2"><LuColumns2 className="size-4" />{L('Treatment progress', 'Horumarka daaweynta')}</span>} action={<Btn kind="soft" onClick={onUpload}><LuCamera className="size-4" />{L('Add photo', 'Ku dar sawir')}</Btn>}>
    {files.length === 0 && <Empty>{L('No skin photos yet. Photos are private to clinical staff unless you share them with the patient.', 'Weli sawir ma jiro. Sawirrada waxaa arka shaqaalaha caafimaadka oo keliya, ilaa aad la wadaagto bukaanka.')}</Empty>}
    {files.length > 0 && <div className="grid gap-4 md:grid-cols-2">{[[a, setA, fa], [b, setB, fb]].map(([v, set, f], i) => <div key={i}>
      <select className={inp} value={v as string} onChange={e => (set as (s: string) => void)(e.target.value)}>{files.map(x => <option key={x.id} value={x.id}>{dOnly(x.taken_at)}{x.body_area ? ` · ${x.body_area}` : ''}</option>)}</select>
      {f && <Photo f={f as FileRow} />}</div>)}</div>}
  </Card>;
}
function Photo({ f }: { f: FileRow }) { const u = useSigned(f.storage_path); return u ? <img src={u} alt="" className="mt-2 aspect-square w-full rounded-xl bg-brand-50 object-contain" /> : <div className="mt-2 aspect-square w-full rounded-xl bg-brand-50" />; }

function MedicalHistory({ patientId }: { patientId: string }) {
  const { org, branch } = useDash();
  const [f, setF] = useState({ allergies: '', current_medications: '', medical_history: '', skin_history: '', skin_type: '' }); const [exists, setExists] = useState(false);
  const [msg, setMsg] = useState<[boolean, string] | null>(null); const [busy, setBusy] = useState(false);
  useEffect(() => { rest<any[]>(`patient_medical?patient_id=eq.${patientId}&select=*`).then(r => { if (r[0]) { setExists(true); setF({ allergies: r[0].allergies || '', current_medications: r[0].current_medications || '', medical_history: r[0].medical_history || '', skin_history: r[0].skin_history || '', skin_type: r[0].skin_type || '' }); } }).catch(x => setMsg([false, x.message])); }, [patientId]);
  const save = async (ev: React.FormEvent) => {
    ev.preventDefault(); setBusy(true); setMsg(null);
    try { await rest(`patient_medical${exists ? `?patient_id=eq.${patientId}` : ''}`, { method: exists ? 'PATCH' : 'POST', body: JSON.stringify({ ...f, patient_id: patientId, org_id: org.id, updated_at: new Date().toISOString() }) }); setExists(true); setMsg([true, L('Saved', 'Waa la kaydiyay')]); }
    catch (x) { setMsg([false, (x as Error).message]); } finally { setBusy(false); }
  };
  return <Card title={L('Medical history', 'Taariikh caafimaad')}><form className="grid gap-3 sm:grid-cols-2" onSubmit={save}>
    <F label={L('Allergies', 'Xasaasiyadaha')} className="sm:col-span-2"><textarea rows={2} className={cx(inp, f.allergies && 'border-rose-300 bg-rose-50/40')} value={f.allergies} onChange={e => setF({ ...f, allergies: e.target.value })} /></F>
    <F label={L('Current medications', 'Daawooyinka hadda')}><textarea rows={3} className={inp} value={f.current_medications} onChange={e => setF({ ...f, current_medications: e.target.value })} /></F>
    <F label={L('Medical history', 'Taariikh caafimaad')}><textarea rows={3} className={inp} value={f.medical_history} onChange={e => setF({ ...f, medical_history: e.target.value })} /></F>
    <F label={L('Previous skin conditions', 'Cudurrada maqaarka ee hore')}><textarea rows={3} className={inp} value={f.skin_history} onChange={e => setF({ ...f, skin_history: e.target.value })} /></F>
    <F label={L('Skin type', 'Nooca maqaarka')}><input className={inp} placeholder="Fitzpatrick I–VI" value={f.skin_type} onChange={e => setF({ ...f, skin_type: e.target.value })} /></F>
    <div className="flex items-center gap-3 sm:col-span-2"><Btn disabled={busy}>{L('Save', 'Kaydi')}</Btn>{msg && <span className={cx('text-sm', msg[0] ? 'text-ok-600' : 'text-rose-700')}>{msg[1]}</span>}</div>
  </form></Card>;
}

function EncounterForm({ patient, enc, appointmentId, onClose, onSaved }: { patient: Patient; enc: Enc | null; appointmentId: string | null; onClose: () => void; onSaved: () => void }) {
  const { org, branch } = useDash();
  const locked = enc?.status === 'signed';
  const [f, setF] = useState({ chief_complaint: enc?.chief_complaint || '', symptoms: enc?.symptoms || '', affected_areas: enc?.affected_areas || [], severity: enc?.severity || '', examination: enc?.examination || '', diagnosis: enc?.diagnosis || '', conditions: enc?.conditions || [], treatment_plan: enc?.treatment_plan || '', follow_up_date: enc?.follow_up_date || '', shared_with_patient: enc?.shared_with_patient ?? true });
  const [note, setNote] = useState(''); const [notes, setNotes] = useState<any[]>([]);
  const [e, setE] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { if (enc) rest<any[]>(`clinical_notes?encounter_id=eq.${enc.id}&select=body,created_at&order=created_at.asc`).then(setNotes).catch(() => {}); }, [enc?.id]);
  const tog = (k: 'affected_areas' | 'conditions', v: string) => setF({ ...f, [k]: f[k].includes(v) ? f[k].filter(x => x !== v) : [...f[k], v] });
  const save = async (sign: boolean) => {
    setBusy(true); setE('');
    try {
      let id = enc?.id;
      if (!locked) {
        const row = { ...f, severity: f.severity || null, follow_up_date: f.follow_up_date || null, status: sign ? 'signed' : 'open' };
        if (id) await rest(`encounters?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(row) });
        else id = (await rest<any[]>('encounters', { method: 'POST', body: JSON.stringify({ ...row, org_id: org.id, patient_id: patient.id, appointment_id: appointmentId || null }), headers: { Prefer: 'return=representation' } }))[0].id;
      }
      if (note.trim()) await rest('clinical_notes', { method: 'POST', body: JSON.stringify({ org_id: org.id, patient_id: patient.id, encounter_id: id, body: note.trim() }) });
      if (sign && appointmentId) await rest(`appointments?id=eq.${appointmentId}&status=eq.in_consultation`, { method: 'PATCH', body: JSON.stringify({ status: 'completed' }) }).catch(() => {});
      onSaved();
    } catch (x) { setE((x as Error).message); } finally { setBusy(false); }
  };
  const chip = (on: boolean) => cx('rounded-full border px-2.5 py-1 text-xs', on ? 'border-brand-500 bg-brand-50 font-semibold text-brand-700' : 'border-brand-200', locked && 'pointer-events-none');
  return (
    <Modal wide title={`${L('Consultation', 'La-tashi')} · ${patient.full_name}`} onClose={onClose}>
      <fieldset disabled={locked} className="grid gap-3 sm:grid-cols-2">
        {locked && <p className="flex items-center gap-2 rounded-xl bg-ok-50 p-3 text-sm text-ok-600 sm:col-span-2"><LuLock className="size-4" />{L('Signed – the record is locked. You can still add a private note.', 'La saxiixay – diiwaanka waa xiran yahay. Weli qoraal qarsoon ayaad ku dari kartaa.')}</p>}
        <F label={L('Chief complaint', 'Cabashada ugu weyn')}><input className={inp} value={f.chief_complaint} onChange={e => setF({ ...f, chief_complaint: e.target.value })} /></F>
        <F label={L('Severity', 'Heerka')}><select className={inp} value={f.severity} onChange={e => setF({ ...f, severity: e.target.value })}><option value="">—</option><option value="mild">{L('Mild', 'Fudud')}</option><option value="moderate">{L('Moderate', 'Dhexdhexaad')}</option><option value="severe">{L('Severe', 'Daran')}</option></select></F>
        <F label={L('Symptoms', 'Calaamadaha')} className="sm:col-span-2"><textarea rows={2} className={inp} value={f.symptoms} onChange={e => setF({ ...f, symptoms: e.target.value })} /></F>
        <div className="sm:col-span-2"><span className="mb-1 block text-xs font-medium">{L('Affected areas', 'Meelaha ay saameysay')}</span><div className="flex flex-wrap gap-1.5">{AREAS.map(a => <button type="button" key={a} onClick={() => tog('affected_areas', a)} className={chip(f.affected_areas.includes(a))}>{L(a, AREA_SO[a])}</button>)}</div></div>
        <F label={L('Clinical examination', 'Baaritaanka')} className="sm:col-span-2"><textarea rows={3} className={inp} value={f.examination} onChange={e => setF({ ...f, examination: e.target.value })} /></F>
        <F label={L('Diagnosis', 'Ogaanshaha')} className="sm:col-span-2"><input className={inp} value={f.diagnosis} onChange={e => setF({ ...f, diagnosis: e.target.value })} /></F>
        <div className="sm:col-span-2"><span className="mb-1 block text-xs font-medium">{L('Condition', 'Xaaladda')}</span><div className="flex flex-wrap gap-1.5">{conditions().map(([k, n]) => <button type="button" key={k} onClick={() => tog('conditions', k)} className={chip(f.conditions.includes(k))}>{n}</button>)}</div></div>
        <F label={L('Treatment plan', 'Qorshaha daaweynta')} className="sm:col-span-2"><textarea rows={3} className={inp} value={f.treatment_plan} onChange={e => setF({ ...f, treatment_plan: e.target.value })} /></F>
        <F label={L('Follow-up date', 'Taariikhda dib-u-eegista')}><input type="date" className={inp} value={f.follow_up_date} onChange={e => setF({ ...f, follow_up_date: e.target.value })} /></F>
        <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" className="size-4 accent-brand-600" checked={f.shared_with_patient} onChange={e => setF({ ...f, shared_with_patient: e.target.checked })} />{L('Patient can see diagnosis and plan in their portal', 'Bukaanku boggiisa wuu ka arki karaa ogaanshaha iyo qorshaha')}</label>
      </fieldset>
      <div className="mt-4 rounded-xl bg-brand-50/60 p-3">
        <span className="mb-1 flex items-center gap-1 text-xs font-medium"><LuLock className="size-3" />{L('Private clinical note (never shown to the patient)', 'Qoraal caafimaad oo qarsoon (bukaanka looma muujiyo)')}</span>
        {notes.map((n, i) => <p key={i} className="mb-1 text-sm"><span className="text-xs text-navy-600">{dt(n.created_at)}: </span>{n.body}</p>)}
        <textarea rows={2} className={inp} value={note} onChange={e => setNote(e.target.value)} />
      </div>
      <Err e={e} />
      <div className="mt-4 flex flex-wrap gap-2">
        {!locked && <Btn kind="ghost" disabled={busy} onClick={() => save(false)}>{L('Save draft', 'Kaydi qabyo')}</Btn>}
        {!locked && <Btn disabled={busy} onClick={() => { if (window.confirm(L('Sign and lock this record? It cannot be edited afterwards.', 'Ma saxiixaa oo xiraa diiwaankan? Kadib lama beddeli karo.'))) save(true); }}>{L('Sign & complete', 'Saxiix & dhammee')}</Btn>}
        {locked && <Btn disabled={busy || !note.trim()} onClick={() => save(false)}>{L('Add note', 'Ku dar qoraal')}</Btn>}
      </div>
    </Modal>
  );
}

function RxForm({ patient, encounterId, onClose, onSaved }: { patient: Patient; encounterId: string | null; onClose: () => void; onSaved: () => void }) {
  const { org, branch } = useDash();
  const blank = { drug: '', strength: '', dose: '', frequency: '', duration: '', instructions: '' };
  const [items, setItems] = useState([{ ...blank }]); const [notes, setNotes] = useState(''); const [e, setE] = useState(''); const [busy, setBusy] = useState(false);
  const up = (i: number, k: keyof typeof blank, v: string) => setItems(items.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const save = async (ev: React.FormEvent) => {
    ev.preventDefault(); const it = items.filter(x => x.drug.trim()); if (!it.length) return setE(L('Add at least one medicine', 'Ku dar ugu yaraan hal daawo'));
    setBusy(true); try { await rest('prescriptions', { method: 'POST', body: JSON.stringify({ org_id: org.id, patient_id: patient.id, encounter_id: encounterId, items: it, notes: notes || null }) }); onSaved(); } catch (x) { setE((x as Error).message); } finally { setBusy(false); }
  };
  return <Modal wide title={`${L('Prescription', 'Daawo-qoris')} · ${patient.full_name}`} onClose={onClose}><form className="grid gap-3" onSubmit={save}>
    {items.map((x, i) => <div key={i} className="grid gap-2 rounded-xl border border-brand-100 p-3 sm:grid-cols-6">
      <F label={L('Medicine', 'Daawo')} className="sm:col-span-2"><input className={inp} value={x.drug} onChange={e => up(i, 'drug', e.target.value)} /></F>
      <F label={L('Strength', 'Xoogga')}><input className={inp} value={x.strength} onChange={e => up(i, 'strength', e.target.value)} /></F>
      <F label={L('Dose', 'Qiyaasta')}><input className={inp} value={x.dose} onChange={e => up(i, 'dose', e.target.value)} /></F>
      <F label={L('How often', 'Inta jeer')}><input className={inp} value={x.frequency} onChange={e => up(i, 'frequency', e.target.value)} /></F>
      <F label={L('For how long', 'Muddo')}><input className={inp} value={x.duration} onChange={e => up(i, 'duration', e.target.value)} /></F>
      <F label={L('Instructions', 'Tilmaamo')} className="sm:col-span-6"><input className={inp} value={x.instructions} onChange={e => up(i, 'instructions', e.target.value)} /></F>
    </div>)}
    <button type="button" onClick={() => setItems([...items, { ...blank }])} className="justify-self-start text-sm font-semibold text-brand-700">+ {L('Add medicine', 'Ku dar daawo')}</button>
    <F label={L('Notes', 'Qoraal')}><textarea rows={2} className={inp} value={notes} onChange={e => setNotes(e.target.value)} /></F>
    <Err e={e} /><Btn disabled={busy}>{L('Save prescription', 'Kaydi daawada')}</Btn>
  </form></Modal>;
}

function UploadFile({ patient, encounters, onClose, onSaved }: { patient: Patient; encounters: Enc[]; onClose: () => void; onSaved: () => void }) {
  const { org, branch } = useDash();
  const [file, setFile] = useState<File | null>(null); const [f, setF] = useState({ kind: 'photo', body_area: '', caption: '', taken: ymd(new Date()), encounter_id: encounters[0]?.status === 'open' ? encounters[0].id : '', shared: false });
  const [e, setE] = useState(''); const [busy, setBusy] = useState(false);
  const save = async (ev: React.FormEvent) => {
    ev.preventDefault(); if (!file) return; if (file.size > 15 * 1024 * 1024) return setE('> 15 MB');
    setBusy(true); setE('');
    try {
      const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
      const path = await upload('clinical', `${org.id}/${patient.id}/${Date.now()}.${ext}`, file);
      await rest('clinical_files', { method: 'POST', body: JSON.stringify({ org_id: org.id, patient_id: patient.id, encounter_id: f.encounter_id || null, kind: f.kind, storage_path: path, body_area: f.body_area || null, caption: f.caption || null, taken_at: new Date(`${f.taken}T12:00:00+03:00`).toISOString(), shared_with_patient: f.shared }) });
      onSaved();
    } catch (x) { setE((x as Error).message); } finally { setBusy(false); }
  };
  return <Modal title={L('Add photo or file', 'Ku dar sawir ama fayl')} onClose={onClose}><form className="grid gap-3" onSubmit={save}>
    <input required type="file" accept="image/jpeg,image/png,image/webp,application/pdf" capture="environment" onChange={e => setFile(e.target.files?.[0] || null)} className="text-sm" />
    <div className="grid grid-cols-2 gap-3">
      <F label={L('Type', 'Nooca')}><select className={inp} value={f.kind} onChange={e => setF({ ...f, kind: e.target.value })}><option value="photo">{L('Skin photo', 'Sawir maqaar')}</option><option value="lab">{L('Lab result', 'Natiijada shaybaarka')}</option><option value="report">{L('Report', 'Warbixin')}</option><option value="other">{L('Other', 'Kale')}</option></select></F>
      <F label={L('Date taken', 'Taariikhda')}><input type="date" className={inp} value={f.taken} onChange={e => setF({ ...f, taken: e.target.value })} /></F>
      <F label={L('Body area', 'Meesha jirka')}><select className={inp} value={f.body_area} onChange={e => setF({ ...f, body_area: e.target.value })}><option value="">—</option>{AREAS.map(a => <option key={a} value={a}>{L(a, AREA_SO[a])}</option>)}</select></F>
      <F label={L('Consultation', 'La-tashiga')}><select className={inp} value={f.encounter_id} onChange={e => setF({ ...f, encounter_id: e.target.value })}><option value="">—</option>{encounters.map(x => <option key={x.id} value={x.id}>{dOnly(x.encounter_date)} {x.diagnosis || ''}</option>)}</select></F>
    </div>
    <F label={L('Caption', 'Sharraxaad')}><input className={inp} value={f.caption} onChange={e => setF({ ...f, caption: e.target.value })} /></F>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-brand-600" checked={f.shared} onChange={e => setF({ ...f, shared: e.target.checked })} />{L('Share with the patient in their portal', 'La wadaag bukaanka boggiisa')}</label>
    <Err e={e} /><Btn disabled={busy || !file}>{busy ? '…' : L('Upload', 'Soo geli')}</Btn>
  </form></Modal>;
}

function Packages({ patientId, rows, reload }: { patientId: string; rows: any[] | null; reload: () => void }) {
  const { org, branch } = useDash();
  const services = useRows<any>(`services?org_id=eq.${org.id}&active=eq.true&sessions=gt.1&select=id,name,sessions,price`);
  const [svc, setSvc] = useState(''); const [e, setE] = useState('');
  const add = async () => { const s = services.rows?.find(x => x.id === svc); if (!s) return; try { await rest('patient_packages', { method: 'POST', body: JSON.stringify({ org_id: org.id, patient_id: patientId, service_id: s.id, name: s.name, total_sessions: s.sessions, price: s.price }) }); setSvc(''); reload(); } catch (x) { setE((x as Error).message); } };
  const use = async (p: any) => { try { await rest(`patient_packages?id=eq.${p.id}`, { method: 'PATCH', body: JSON.stringify({ used_sessions: p.used_sessions + 1, status: p.used_sessions + 1 >= p.total_sessions ? 'completed' : 'active' }) }); reload(); } catch (x) { setE((x as Error).message); } };
  return <Card title={L('Treatment packages', 'Xirmooyinka daaweynta')}>
    <Err e={e} />
    {rows?.length === 0 && <Empty>—</Empty>}
    <ul className="divide-y divide-brand-50">{rows?.map(p => <li key={p.id} className="flex flex-wrap items-center gap-2 py-2 text-sm"><b>{p.name}</b><span className="text-navy-600">{p.used_sessions}/{p.total_sessions} {L('sessions', 'fadhi')}</span><Badge s={p.status} /><span className="ms-auto">{money(p.price, org.currency)}</span>{p.status === 'active' && <Btn kind="soft" onClick={() => use(p)}>+1 {L('session done', 'fadhi la qabtay')}</Btn>}</li>)}</ul>
    {!!services.rows?.length && <div className="mt-3 flex gap-2"><select className={inp} value={svc} onChange={e => setSvc(e.target.value)}><option value="">{L('Assign a package…', 'Ku dar xirmo…')}</option>{services.rows.map(s => <option key={s.id} value={s.id}>{s.name} ({s.sessions})</option>)}</select><Btn disabled={!svc} onClick={add}>{L('Add', 'Ku dar')}</Btn></div>}
  </Card>;
}
