// Dashboard → Before & after: doctors / clinic owners share results with written patient consent; Maqaar approves before they appear.
import React, { useEffect, useState } from 'react';
import { LuImagePlus, LuTrash2 } from 'react-icons/lu';
import { useDash, L, Card, Btn, F, inp, Err, Empty, rest } from './core';
import { useAuth } from '../lib/auth';
import { tx } from '../lib/i18n';
import { SPECIALTIES } from '../data/geo';
import { uploadImage } from '../pages/CompanyEditor';
import { Pill } from '../pages/Packages';

export default function Results() {
  const { org } = useDash(); const a = useAuth(); const uid = a.session!.user.id;
  const [owner, setOwner] = useState<{ doctor_id?: string; clinic_id?: string } | null>(null);
  const [rows, setRows] = useState<any[] | null>(null); const [err, setErr] = useState('');
  const [f, setF] = useState({ specialty_id: '', before: '', after: '', weeks: '', caption: '', consent: false, deid: false }); const [busy, setBusy] = useState('');
  const load = () => rest<any[]>(`results_gallery?uploaded_by=eq.${uid}&select=*&order=created_at.desc`).then(setRows).catch(x => setErr(x.message));
  useEffect(() => {
    rest<any[]>(`doctors?user_id=eq.${uid}&select=id&limit=1`).then(async d => { if (d[0]) return setOwner({ doctor_id: d[0].id });
      const c = await rest<any[]>(`clinics?or=(owner_id.eq.${uid},org_id.eq.${org.id})&select=id&limit=1`); setOwner(c[0] ? { clinic_id: c[0].id } : {}); }).catch(() => setOwner({}));
    load();
  }, [org.id]);
  const up = async (k: 'before' | 'after', file?: File) => { if (!file) return; setBusy(k); try { const url = await uploadImage(uid, file, 'results'); setF(x => ({ ...x, [k]: url })); } catch (x) { setErr((x as Error).message); } finally { setBusy(''); } };
  const save = async (e: React.FormEvent) => { e.preventDefault(); setErr('');
    if (!f.before || !f.after) return setErr(L('Add both photos', 'Ku dar labada sawir'));
    if (!f.consent || !f.deid) return setErr(L('Both confirmations are required', 'Labada xaqiijin waa khasab'));
    try { await rest('results_gallery', { method: 'POST', body: JSON.stringify({ ...owner, specialty_id: f.specialty_id, before_url: f.before, after_url: f.after, weeks: f.weeks ? +f.weeks : null, caption: f.caption || null, consent_confirmed: true }) });
      setF({ specialty_id: '', before: '', after: '', weeks: '', caption: '', consent: false, deid: false }); load(); } catch (x) { setErr((x as Error).message); } };
  const del = async (id: string) => { if (!window.confirm(L('Remove this result?', 'Ma ka saaraysaa natiijadan?'))) return; await rest(`results_gallery?id=eq.${id}`, { method: 'DELETE' }).catch(() => {}); load(); };
  if (owner && !owner.doctor_id && !owner.clinic_id) return <Card title={L('Before & after', 'Kahor & kadib')}><Empty>{L('Create your public doctor or clinic page first (My account).', 'Marka hore samee bogga dadweynaha ee dhakhtarka ama xarunta (Akoonkayga).')}</Empty></Card>;
  const pic = (k: 'before' | 'after', label: string) => <label className="grid aspect-square cursor-pointer place-items-center overflow-hidden rounded-2xl border border-dashed border-brand-200 bg-brand-50/40 text-sm text-brand-700 hover:bg-brand-50">
    {f[k] ? <img src={f[k]} alt={label} className="size-full object-cover" /> : <span className="grid place-items-center gap-1 text-center">{busy === k ? '…' : <LuImagePlus className="size-7" />}{label}</span>}
    <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={e => up(k, e.target.files?.[0])} /></label>;
  return <div className="grid gap-5">
    <Card title={L('Share a before & after result', 'La wadaag natiijo kahor & kadib')}>
      <form onSubmit={save} className="grid gap-4">
        <div className="grid grid-cols-2 gap-3 sm:max-w-md">{pic('before', L('Before', 'Kahor'))}{pic('after', L('After', 'Kadib'))}</div>
        <div className="grid gap-3 sm:grid-cols-3">
          <F label={L('Treatment / concern', 'Daaweynta / dhibaatada')}><select required className={inp} value={f.specialty_id} onChange={e => setF({ ...f, specialty_id: e.target.value })}><option value="">—</option>{SPECIALTIES.map(s => <option key={s.id} value={s.id}>{tx(s.name)}</option>)}</select></F>
          <F label={L('Weeks between photos', 'Toddobaadyada u dhexeeya')}><input type="number" min={0} max={520} className={inp} value={f.weeks} onChange={e => setF({ ...f, weeks: e.target.value })} /></F>
          <F label={L('Short note (optional)', 'Qoraal gaaban (ikhtiyaari)')}><input maxLength={300} className={inp} value={f.caption} onChange={e => setF({ ...f, caption: e.target.value })} /></F>
        </div>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-0.5 size-4 accent-brand-600" checked={f.consent} onChange={e => setF({ ...f, consent: e.target.checked })} />{L('I have the patient’s written consent to publish these photos on Maqaar.com.', 'Waxaan haystaa ogolaanshaha qoraalka ah ee bukaanka si sawiradan loogu daabaco Maqaar.com.')}</label>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-0.5 size-4 accent-brand-600" checked={f.deid} onChange={e => setF({ ...f, deid: e.target.checked })} />{L('The patient cannot be identified: no face, name, tattoo or other identifying detail is visible.', 'Bukaanka lama aqoonsan karo: weji, magac, tattoo ama calaamad kale oo lagu garto ma muuqato.')}</label>
        <Err e={err} />
        <div><Btn disabled={!!busy}>{L('Send for review', 'U dir si loo eego')}</Btn></div>
        <p className="text-xs text-navy-600">{L('Maqaar checks every result before it appears. Do not edit photos to exaggerate results.', 'Maqaar wuu hubiyaa natiijo kasta ka hor inta aysan soo bixin. Ha beddelin sawirrada si natiijada loo weyneeyo.')}</p>
      </form>
    </Card>
    <Card title={L('My shared results', 'Natiijooyinkayga')}>
      {rows?.length === 0 && <Empty>—</Empty>}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{rows?.map(r => <li key={r.id} className="rounded-2xl border border-brand-100 p-3 text-sm"><div className="grid grid-cols-2 gap-1"><img src={r.before_url} alt="" className="aspect-square rounded-lg object-cover" /><img src={r.after_url} alt="" className="aspect-square rounded-lg object-cover" /></div>
        <div className="mt-2 flex items-center gap-2"><span className="flex-1">{tx(SPECIALTIES.find(s => s.id === r.specialty_id)?.name)}</span><Pill s={r.status === 'published' ? 'published' : r.status === 'hidden' ? 'rejected' : 'pending'} /><button aria-label={L('Remove', 'Ka saar')} onClick={() => del(r.id)} className="text-rose-700"><LuTrash2 className="size-4" /></button></div>
        {r.admin_note && r.status === 'hidden' && <p className="mt-1 text-xs text-rose-700">Maqaar: {r.admin_note}</p>}</li>)}</ul>
    </Card>
  </div>;
}
