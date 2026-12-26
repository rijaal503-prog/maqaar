// Maqaar super-admin modules: review moderation, commissions, sponsored listings, ads, support tickets, workspaces.
import React, { useEffect, useState } from 'react';
import { tx } from '../lib/i18n';
import { COUNTRIES } from '../data/geo';
import { rest, rpc } from '../lib/supa';
import { cx } from '../components/ui';
import { L, Badge, Btn, inp, money, dt, dOnly, Empty } from '../dash/core';

function useQ<T>(path: string) { const [r, setR] = useState<T[] | null>(null); const [e, setE] = useState(''); const load = () => rest<T[]>(path).then(setR).catch(x => setE(x.message)); useEffect(() => { load(); }, [path]); return { rows: r, err: e, reload: load }; }
const Sec = ({ title, children }: { title: string; children: React.ReactNode }) => <section className="mt-10"><h2 className="text-xl font-bold">{title}</h2><div className="mt-3">{children}</div></section>;

export default function AdminMore() {
  const [tab, setTab] = useState<'reviews' | 'commissions' | 'sponsored' | 'ads' | 'tickets' | 'orgs' | 'announce' | 'results' | 'callbacks' | 'news'>('reviews');
  const tabs: [typeof tab, string][] = [['reviews', L('Reviews', 'Faallooyin')], ['commissions', L('Commissions', 'Komishan')], ['sponsored', L('Featured listings', 'Liisas la soo bandhigay')], ['ads', L('Ads', 'Xayeysiis')], ['tickets', L('Support', 'Taageero')], ['orgs', L('Workspaces', 'Goobaha shaqada')], ['announce', L('Announcements', 'Ogeysiisyo')], ['results', L('Before & after', 'Kahor & kadib')], ['callbacks', L('Call-back requests', 'Codsiyada wicitaanka')], ['news', L('Newsletter', 'Wargeyska')]];
  return <div className="mt-10">
    <div className="flex flex-wrap gap-1" role="tablist">{tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cx('rounded-full px-3 py-1.5 text-sm font-medium', tab === k ? 'bg-navy-900 text-white' : 'border border-brand-200 bg-white')}>{l}</button>)}</div>
    {tab === 'reviews' && <Reviews />}{tab === 'commissions' && <Commissions />}{tab === 'sponsored' && <Sponsored />}{tab === 'ads' && <Ads />}{tab === 'tickets' && <Tickets />}{tab === 'orgs' && <Orgs />}{tab === 'announce' && <Announce />}{tab === 'results' && <ResultsMod />}{tab === 'callbacks' && <Callbacks />}{tab === 'news' && <News />}
  </div>;
}

function Reviews() {
  const { rows, reload, err } = useQ<any>('reviews?select=id,rating,body,status,created_at,doctors:doctor_id(full_name),clinics:clinic_id(name)&order=created_at.desc&limit=200');
  const set = async (id: string, status: string) => { await rest(`reviews?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }).catch(() => {}); reload(); };
  return <Sec title={L('Review moderation', 'Eegidda faallooyinka')}>
    {err && <p className="text-sm text-rose-700">{err}</p>}{rows?.length === 0 && <Empty>—</Empty>}
    <ul className="divide-y divide-brand-100 rounded-2xl border border-brand-100 bg-white text-sm">{rows?.map(r => <li key={r.id} className="flex flex-wrap items-start gap-3 p-3">
      <span className="text-amber-400">{'★'.repeat(r.rating)}</span><div className="min-w-0 flex-1"><b>{r.doctors?.full_name || r.clinics?.name}</b> <span className="text-xs text-navy-600">{dOnly(r.created_at)}</span>{r.body && <p className="mt-1">{r.body}</p>}</div>
      <Badge s={r.status === 'published' ? 'confirmed' : r.status === 'hidden' ? 'cancelled' : 'pending'} />
      {r.status !== 'published' && <Btn kind="soft" onClick={() => set(r.id, 'published')}>{L('Publish', 'Daabac')}</Btn>}{r.status !== 'hidden' && <Btn kind="danger" onClick={() => set(r.id, 'hidden')}>{L('Hide', 'Qari')}</Btn>}
    </li>)}</ul>
    <p className="mt-2 text-xs text-navy-600">{L('Hide reviews that are fake, abusive or reveal private medical details.', 'Qari faallooyinka beenta ah, aflagaadada ah ama faahfaahin caafimaad oo qarsoon daaha ka qaada.')}</p>
  </Sec>;
}

function Commissions() {
  const rules = useQ<any>('commission_rules?select=*&order=created_at.desc');
  const led = useQ<any>('commissions?select=*,organizations:org_id(name)&order=created_at.desc&limit=300');
  const [f, setF] = useState({ applies_to: 'booking', scope: 'platform', scope_ref: '', percent: '5' }); const [e, setE] = useState('');
  const add = async (ev: React.FormEvent) => { ev.preventDefault(); try { await rest('commission_rules', { method: 'POST', body: JSON.stringify({ ...f, percent: +f.percent, scope_ref: f.scope === 'platform' ? null : f.scope_ref || null }) }); rules.reload(); } catch (x) { setE((x as Error).message); } };
  const toggle = async (r: any) => { await rest(`commission_rules?id=eq.${r.id}`, { method: 'PATCH', body: JSON.stringify({ active: !r.active }) }).catch(() => {}); rules.reload(); };
  const setLed = async (id: string, status: string) => { await rest(`commissions?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }).catch(() => {}); led.reload(); };
  const due = (led.rows || []).filter(x => x.status === 'due').reduce((s, x) => s + Number(x.amount), 0);
  return <Sec title={L('Commissions', 'Komishanka')}>
    <form className="grid gap-2 rounded-2xl border border-brand-100 bg-white p-3 sm:grid-cols-5" onSubmit={add}>
      <select aria-label="Applies to" className={inp} value={f.applies_to} onChange={ev => setF({ ...f, applies_to: ev.target.value })}><option value="booking">{L('Clinic booking', 'Ballan xarun')}</option><option value="consultation">{L('Online consultation', 'La-tashi online')}</option><option value="product">{L('Product sale', 'Iibka alaabta')}</option><option value="package">{L('Package booking', 'Xirmo')}</option></select>
      <select aria-label="Scope" className={inp} value={f.scope} onChange={ev => setF({ ...f, scope: ev.target.value })}><option value="platform">{L('All of Maqaar', 'Maqaar oo dhan')}</option><option value="country">{L('Country', 'Waddan')}</option><option value="organization">{L('Workspace (id)', 'Goob shaqo (id)')}</option><option value="doctor">{L('Doctor (id)', 'Dhakhtar (id)')}</option><option value="service_category">{L('Service category', 'Nooca adeegga')}</option></select>
      {f.scope === 'country' ? <select aria-label="Country" className={inp} value={f.scope_ref} onChange={ev => setF({ ...f, scope_ref: ev.target.value })}><option value="">—</option>{COUNTRIES.map(c => <option key={c.id} value={c.id}>{tx(c.name)}</option>)}</select>
        : <input aria-label="Reference" disabled={f.scope === 'platform'} placeholder="id" className={inp} value={f.scope_ref} onChange={ev => setF({ ...f, scope_ref: ev.target.value })} />}
      <input type="number" min={0} max={100} step="0.1" aria-label="%" className={inp} value={f.percent} onChange={ev => setF({ ...f, percent: ev.target.value })} />
      <Btn>{L('Add rule', 'Ku dar xeer')}</Btn>
    </form>
    {e && <p className="text-sm text-rose-700">{e}</p>}
    <ul className="mt-3 divide-y divide-brand-100 rounded-2xl border border-brand-100 bg-white text-sm">{rules.rows?.map(r => <li key={r.id} className={cx('flex items-center gap-3 p-3', !r.active && 'opacity-50')}><b>{r.percent}%</b><span>{r.applies_to}</span><span className="text-navy-600">{r.scope}{r.scope_ref ? ` · ${r.scope_ref}` : ''}</span><button onClick={() => toggle(r)} className="ms-auto text-xs font-semibold text-brand-700">{r.active ? L('Turn off', 'Dami') : L('Turn on', 'Shid')}</button></li>)}{rules.rows?.length === 0 && <li className="p-3 text-navy-600">{L('No rules: no commission is charged.', 'Xeer ma jiro: komishan lama qaado.')}</li>}</ul>
    <h3 className="mt-6 font-bold">{L('Ledger', 'Buugga')} · {L('due', 'la sugayo')}: {money(due)}</h3>
    <ul className="mt-2 divide-y divide-brand-100 rounded-2xl border border-brand-100 bg-white text-sm">{led.rows?.map(x => <li key={x.id} className="flex flex-wrap items-center gap-3 p-3"><span className="text-navy-600">{dOnly(x.created_at)}</span><span className="flex-1">{x.organizations?.name}</span><span>{x.percent}% × {money(x.base_amount, x.currency)} = <b>{money(x.amount, x.currency)}</b></span><select aria-label="Status" className="rounded-full border border-brand-200 px-2 py-1 text-xs" value={x.status} onChange={ev => setLed(x.id, ev.target.value)}>{['due', 'invoiced', 'paid', 'waived'].map(s => <option key={s}>{s}</option>)}</select></li>)}{led.rows?.length === 0 && <li className="p-3 text-navy-600">—</li>}</ul>
  </Sec>;
}

function Sponsored() {
  const { rows, reload } = useQ<any>('sponsored_listings?select=*,doctors:doctor_id(full_name),clinics:clinic_id(name)&order=starts_at.desc');
  const docs = useQ<any>('doctors?status=eq.published&select=id,full_name&order=full_name.asc');
  const cls = useQ<any>('clinics?status=eq.published&select=id,name&order=name.asc');
  const [f, setF] = useState({ target: '', placement: 'directory', starts_at: new Date().toISOString().slice(0, 10), ends_at: '' }); const [e, setE] = useState('');
  const add = async (ev: React.FormEvent) => { ev.preventDefault(); const [k, id] = f.target.split(':'); if (!id) return;
    try { await rest('sponsored_listings', { method: 'POST', body: JSON.stringify({ doctor_id: k === 'd' ? id : null, clinic_id: k === 'c' ? id : null, placement: f.placement, starts_at: f.starts_at, ends_at: f.ends_at || null, active: true }) }); reload(); } catch (x) { setE((x as Error).message); } };
  const toggle = async (r: any) => { await rest(`sponsored_listings?id=eq.${r.id}`, { method: 'PATCH', body: JSON.stringify({ active: !r.active }) }).catch(() => {}); reload(); };
  return <Sec title={L('Featured listings (shown with a “Sponsored” label)', 'Liisas la soo bandhigay (calaamad “Xayeysiis” ayay leeyihiin)')}>
    <form className="grid gap-2 rounded-2xl border border-brand-100 bg-white p-3 sm:grid-cols-5" onSubmit={add}>
      <select required aria-label="Listing" className={cx(inp, 'sm:col-span-2')} value={f.target} onChange={ev => setF({ ...f, target: ev.target.value })}><option value="">—</option><optgroup label={L('Doctors', 'Dhakhaatiir')}>{docs.rows?.map(d => <option key={d.id} value={`d:${d.id}`}>{d.full_name}</option>)}</optgroup><optgroup label={L('Clinics', 'Xarumo')}>{cls.rows?.map(c => <option key={c.id} value={`c:${c.id}`}>{c.name}</option>)}</optgroup></select>
      <input type="date" aria-label="From" className={inp} value={f.starts_at} onChange={ev => setF({ ...f, starts_at: ev.target.value })} />
      <input type="date" aria-label="To" className={inp} value={f.ends_at} onChange={ev => setF({ ...f, ends_at: ev.target.value })} />
      <Btn>{L('Add', 'Ku dar')}</Btn>
    </form>{e && <p className="text-sm text-rose-700">{e}</p>}
    <ul className="mt-3 divide-y divide-brand-100 rounded-2xl border border-brand-100 bg-white text-sm">{rows?.map(r => <li key={r.id} className={cx('flex items-center gap-3 p-3', !r.active && 'opacity-50')}><b>{r.doctors?.full_name || r.clinics?.name}</b><span className="text-navy-600">{r.starts_at} → {r.ends_at || '∞'}</span><button onClick={() => toggle(r)} className="ms-auto text-xs font-semibold text-brand-700">{r.active ? L('Stop', 'Jooji') : L('Resume', 'Sii wad')}</button></li>)}{rows?.length === 0 && <li className="p-3 text-navy-600">—</li>}</ul>
    <p className="mt-2 text-xs text-navy-600">{L('Featured placement never changes verification status or ratings.', 'Soo bandhiggu marnaba ma beddelo xaqiijinta ama qiimeynta.')}</p>
  </Sec>;
}

function Ads() {
  const { rows, reload } = useQ<any>('advertisements?select=*&order=created_at.desc');
  const [f, setF] = useState({ title: '', body: '', image_url: '', link_url: 'https://', placement: 'home', advertiser: '', ends_on: '' }); const [e, setE] = useState('');
  const add = async (ev: React.FormEvent) => { ev.preventDefault(); try { await rest('advertisements', { method: 'POST', body: JSON.stringify({ ...f, body: f.body || null, image_url: f.image_url || null, advertiser: f.advertiser || null, ends_on: f.ends_on || null }) }); setF({ ...f, title: '', body: '', image_url: '' }); reload(); } catch (x) { setE((x as Error).message); } };
  const toggle = async (r: any) => { await rest(`advertisements?id=eq.${r.id}`, { method: 'PATCH', body: JSON.stringify({ active: !r.active }) }).catch(() => {}); reload(); };
  return <Sec title={L('Advertisements', 'Xayeysiisyada')}>
    <form className="grid gap-2 rounded-2xl border border-brand-100 bg-white p-3 sm:grid-cols-3" onSubmit={add}>
      <input required placeholder={L('Title', 'Cinwaan')} className={inp} value={f.title} onChange={ev => setF({ ...f, title: ev.target.value })} />
      <input placeholder={L('Advertiser', 'Xayeysiiyaha')} className={inp} value={f.advertiser} onChange={ev => setF({ ...f, advertiser: ev.target.value })} />
      <select aria-label="Placement" className={inp} value={f.placement} onChange={ev => setF({ ...f, placement: ev.target.value })}><option value="home">{L('Home page', 'Bogga hore')}</option><option value="products">{L('Products', 'Alaabta')}</option><option value="directory">{L('Doctor list', 'Liiska dhakhaatiirta')}</option></select>
      <input placeholder={L('Short text', 'Qoraal gaaban')} className={cx(inp, 'sm:col-span-2')} value={f.body} onChange={ev => setF({ ...f, body: ev.target.value })} />
      <input type="date" aria-label="Ends" className={inp} value={f.ends_on} onChange={ev => setF({ ...f, ends_on: ev.target.value })} />
      <input required type="url" placeholder="https://" className={inp} value={f.link_url} onChange={ev => setF({ ...f, link_url: ev.target.value })} />
      <input type="url" placeholder={L('Image URL (optional)', 'URL sawir (ikhtiyaari)')} className={inp} value={f.image_url} onChange={ev => setF({ ...f, image_url: ev.target.value })} />
      <Btn>{L('Add ad', 'Ku dar xayeysiis')}</Btn>
    </form>{e && <p className="text-sm text-rose-700">{e}</p>}
    <ul className="mt-3 divide-y divide-brand-100 rounded-2xl border border-brand-100 bg-white text-sm">{rows?.map(r => <li key={r.id} className={cx('flex items-center gap-3 p-3', !r.active && 'opacity-50')}><b>{r.title}</b><span className="text-navy-600">{r.placement} · {r.advertiser}</span><button onClick={() => toggle(r)} className="ms-auto text-xs font-semibold text-brand-700">{r.active ? L('Stop', 'Jooji') : L('Resume', 'Sii wad')}</button></li>)}{rows?.length === 0 && <li className="p-3 text-navy-600">—</li>}</ul>
    <p className="mt-2 text-xs text-navy-600">{L('Ads are always labelled and never advertise prescription medicines or skin-lightening products.', 'Xayeysiisku had iyo jeer waa calaamadaysan yahay; lama xayeysiiyo daawooyin warqad u baahan ama alaab maqaarka cadeysa.')}</p>
  </Sec>;
}

function Tickets() {
  const { rows, reload } = useQ<any>('support_tickets?select=*&order=created_at.desc&limit=200');
  const [rep, setRep] = useState<Record<string, string>>({});
  const answer = async (id: string) => { await rest(`support_tickets?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ reply: rep[id], status: 'answered', replied_at: new Date().toISOString() }) }).catch(() => {}); reload(); };
  const close = async (id: string) => { await rest(`support_tickets?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'closed' }) }).catch(() => {}); reload(); };
  return <Sec title={L('Support tickets', 'Tigidhada taageerada')}>
    {rows?.length === 0 && <Empty>—</Empty>}
    <ul className="grid gap-3">{rows?.map(t => <li key={t.id} className="rounded-2xl border border-brand-100 bg-white p-3 text-sm"><div className="flex items-center gap-2"><b>{t.subject}</b><span className="text-xs text-navy-600">{dt(t.created_at)}</span><span className="ms-auto"><Badge s={t.status === 'answered' ? 'confirmed' : t.status === 'closed' ? 'completed' : 'pending'} /></span></div><p className="mt-1 whitespace-pre-line">{t.body}</p>
      {t.reply ? <p className="mt-2 rounded-lg bg-brand-50 p-2">{t.reply}</p> : <div className="mt-2 flex gap-2"><input className={inp} value={rep[t.id] || ''} onChange={e => setRep({ ...rep, [t.id]: e.target.value })} placeholder={L('Reply', 'Jawaab')} /><Btn onClick={() => answer(t.id)}>{L('Send', 'Dir')}</Btn></div>}
      {t.status !== 'closed' && <button onClick={() => close(t.id)} className="mt-2 text-xs font-semibold text-navy-600">{L('Close', 'Xir')}</button>}</li>)}</ul>
  </Sec>;
}

function Orgs() {
  const { rows, reload } = useQ<any>('organizations?select=id,name,kind,country_id,status,created_at&order=created_at.desc');
  const toggle = async (o: any) => { if (!window.confirm(o.status === 'active' ? L('Suspend this workspace? Its staff lose access until it is reactivated.', 'Ma joojinaysaa goobtan? Shaqaaluhu way waayayaan gelitaanka ilaa dib loo furo.') : L('Reactivate?', 'Dib ma u furaa?'))) return; await rest(`organizations?id=eq.${o.id}`, { method: 'PATCH', body: JSON.stringify({ status: o.status === 'active' ? 'suspended' : 'active' }) }).catch(() => {}); reload(); };
  return <Sec title={L('Workspaces (clinics, practices, centres)', 'Goobaha shaqada (xarumo, rugo)')}>
    <p className="mb-2 text-xs text-navy-600">{L('Maqaar admins manage workspaces but cannot see their patients or medical records.', 'Admin-ka Maqaar wuxuu maamulaa goobaha laakiin ma arki karo bukaannadooda iyo diiwaankooda caafimaad.')}</p>
    <ul className="divide-y divide-brand-100 rounded-2xl border border-brand-100 bg-white text-sm">{rows?.map(o => <li key={o.id} className="flex flex-wrap items-center gap-3 p-3"><b>{o.name}</b><span className="text-navy-600">{o.kind} · {o.country_id} · {dOnly(o.created_at)}</span><span className="ms-auto"><Badge s={o.status === 'active' ? 'active' : 'cancelled'} /></span><Btn kind={o.status === 'active' ? 'danger' : 'soft'} onClick={() => toggle(o)}>{o.status === 'active' ? L('Suspend', 'Jooji') : L('Reactivate', 'Dib u fur')}</Btn></li>)}{rows?.length === 0 && <li className="p-3 text-navy-600">—</li>}</ul>
  </Sec>;
}

function Announce() {
  const [f, setF] = useState({ title: '', body: '', role: '' }); const [msg, setMsg] = useState('');
  const send = async (ev: React.FormEvent) => { ev.preventDefault();
    if (!window.confirm(L('Send this to every selected user now? It cannot be unsent.', 'Ma u diraysaa dhammaan isticmaalayaasha la doortay hadda? Dib looma soo celin karo.'))) return;
    try { const n = await rpc<number>('announce', { p_title: f.title, p_body: f.body, p_role: f.role || null }); setMsg(`✓ ${n}`); setF({ title: '', body: '', role: f.role }); } catch (x) { setMsg((x as Error).message); } };
  return <Sec title={L('Platform announcement', 'Ogeysiis guud')}>
    <form className="grid gap-2 rounded-2xl border border-brand-100 bg-white p-3" onSubmit={send}>
      <div className="grid gap-2 sm:grid-cols-3"><input required maxLength={140} placeholder={L('Title', 'Cinwaan')} className={cx(inp, 'sm:col-span-2')} value={f.title} onChange={e => setF({ ...f, title: e.target.value })} />
        <select aria-label="Audience" className={inp} value={f.role} onChange={e => setF({ ...f, role: e.target.value })}><option value="">{L('Everyone', 'Dhammaan')}</option><option value="doctor">{L('Doctors', 'Dhakhaatiirta')}</option><option value="clinic">{L('Clinics', 'Xarumaha')}</option><option value="patient">{L('Patients', 'Bukaannada')}</option></select></div>
      <textarea maxLength={1000} rows={3} placeholder={L('Message', 'Fariin')} className={inp} value={f.body} onChange={e => setF({ ...f, body: e.target.value })} />
      <div className="flex items-center gap-3"><Btn>{L('Send', 'Dir')}</Btn><span className="text-sm text-navy-600">{msg}</span></div>
    </form>
    <p className="mt-2 text-xs text-navy-600">{L('Shows under the bell for each user (unless they turned announcements off).', 'Waxay ka soo muuqataa gambaleelka qof kasta (haddii uusan damin ogeysiisyada).')}</p>
  </Sec>;
}

function ResultsMod() {
  const { rows, reload } = useQ<any>('results_gallery?select=*,doctors:doctor_id(full_name),clinics:clinic_id(name)&order=created_at.desc&limit=200');
  const [note, setNote] = useState<Record<string, string>>({});
  const set = async (id: string, status: string) => { if (status === 'hidden' && !note[id]?.trim()) return alert(L('Write a short reason.', 'Qor sabab gaaban.')); await rest(`results_gallery?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ status, admin_note: status === 'hidden' ? note[id] : null }) }).catch(x => alert(x.message)); reload(); };
  return <Sec title={L('Before & after moderation', 'Eegidda kahor & kadib')}>
    <p className="mb-3 text-xs text-navy-600">{L('Approve only if no face, name or identifying mark is visible and the photos look unedited.', 'Ansixi oo keliya haddii weji, magac ama calaamad lagu garto aysan muuqan, sawiraduna aysan u ekayn kuwo la beddelay.')}</p>
    {rows?.length === 0 && <Empty>—</Empty>}
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{rows?.map(r => <li key={r.id} className="rounded-2xl border border-brand-100 bg-white p-3 text-sm">
      <div className="grid grid-cols-2 gap-1"><img src={r.before_url} alt="" className="aspect-square rounded-lg object-cover" /><img src={r.after_url} alt="" className="aspect-square rounded-lg object-cover" /></div>
      <p className="mt-2"><b>{r.doctors?.full_name || r.clinics?.name}</b> · {r.specialty_id}{r.weeks ? ` · ${r.weeks}w` : ''}</p>{r.caption && <p className="text-navy-600">{r.caption}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-2"><Badge s={r.status === 'published' ? 'confirmed' : r.status === 'hidden' ? 'cancelled' : 'pending'} />
        {r.status !== 'published' && <Btn kind="soft" onClick={() => set(r.id, 'published')}>{L('Approve', 'Ansixi')}</Btn>}
        {r.status !== 'hidden' && <><input className={inp} placeholder={L('Reason', 'Sabab')} value={note[r.id] || ''} onChange={e => setNote({ ...note, [r.id]: e.target.value })} /><Btn kind="danger" onClick={() => set(r.id, 'hidden')}>{L('Hide', 'Qari')}</Btn></>}</div>
    </li>)}</ul>
  </Sec>;
}
function Callbacks() {
  const { rows, reload } = useQ<any>('callback_requests?select=*&order=created_at.desc&limit=300');
  const set = async (id: string, status: string) => { await rest(`callback_requests?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }).catch(x => alert(x.message)); reload(); };
  return <Sec title={L('Call-back requests', 'Codsiyada wicitaanka')}>
    <p className="mb-3 text-xs text-navy-600">{L('Patients who asked Maqaar to call them. Call, help them choose a doctor, then mark the request.', 'Bukaanno codsaday in Maqaar soo waco. Wac, ka caawi inay doortaan dhakhtar, kadib calaamadee.')}</p>
    {rows?.length === 0 && <Empty>—</Empty>}
    <ul className="divide-y divide-brand-100 rounded-2xl border border-brand-100 bg-white text-sm">{rows?.map(r => <li key={r.id} className="flex flex-wrap items-center gap-3 p-3">
      <span className="w-32 text-navy-600">{dt(r.created_at)}</span><b>{r.name}</b><a href={`tel:${r.phone}`} dir="ltr" className="font-semibold text-brand-700">{r.phone}</a>
      <a href={`https://wa.me/${r.phone.replace(/[^\d]/g, '')}`} target="_blank" rel="noopener" className="text-xs font-semibold text-brand-700">WhatsApp</a>
      <span className="flex-1 text-navy-600">{[r.concern, r.city_id, r.note].filter(Boolean).join(' · ')}</span>
      <select aria-label="Status" className="rounded-full border border-brand-200 px-2 py-1 text-xs" value={r.status} onChange={e => set(r.id, e.target.value)}>{['new', 'called', 'matched', 'closed'].map(s => <option key={s}>{s}</option>)}</select></li>)}</ul>
  </Sec>;
}
function News() {
  const { rows } = useQ<any>('newsletter_subscribers?select=email,lang,created_at,unsubscribed_at&order=created_at.desc');
  const csv = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([['email,lang,created_at', ...(rows || []).filter(r => !r.unsubscribed_at).map(r => `${r.email},${r.lang || ''},${r.created_at}`)].join('\n')], { type: 'text/csv' })); a.download = 'maqaar-newsletter.csv'; a.click(); };
  return <Sec title={L('Newsletter subscribers', 'Isdiiwaangeliyeyaasha wargeyska')}>
    <div className="mb-3 flex items-center gap-3"><b>{(rows || []).filter(r => !r.unsubscribed_at).length}</b><button onClick={csv} className="text-sm font-semibold text-brand-700 underline">CSV</button></div>
    <ul className="divide-y divide-brand-100 rounded-2xl border border-brand-100 bg-white text-sm">{rows?.slice(0, 200).map(r => <li key={r.email} className="flex gap-3 p-2.5"><span className="flex-1">{r.email}</span><span className="text-navy-600">{r.lang}</span><span className="text-navy-600">{dOnly(r.created_at)}</span></li>)}</ul>
  </Sec>;
}
