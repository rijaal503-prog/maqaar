// Business dashboard → My Packages: create / edit / preview / submit packages, manage bookings, gift vouchers, payments and package finances.
import React, { useEffect, useState } from 'react';
import { LuPlus, LuImagePlus, LuX, LuEye, LuSend, LuSave, LuTrash2, LuArrowUp, LuArrowDown } from 'react-icons/lu';
import { useDash, L, Card, Stat, Btn, F, inp, Err, Empty, Modal, rest, rpc, useRows, ymd } from './core';
import { useAuth } from '../lib/auth';
import { tx, getLang } from '../lib/i18n';
import { href } from '../lib/router';
import { COUNTRIES, countryById } from '../data/geo';
import { A, cx } from '../components/ui';
import { uploadImage } from '../pages/CompanyEditor';
import { PackageCard, Pill } from '../pages/Packages';
import { type PkgCat, money, nowPrice, duration, WEEKDAYS, catLabel } from '../lib/packages';

const slugify = (x: string) => (x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'package') + '-' + Math.random().toString(36).slice(2, 6);
const when = (s: string) => new Date(s).toLocaleString('en-GB', { timeZone: 'Africa/Nairobi', dateStyle: 'medium', timeStyle: 'short' });

export default function Packages() {
  const [tab, setTab] = useState<'list' | 'bookings' | 'gifts' | 'finance'>('list');
  const tabs: [typeof tab, string][] = [['list', L('My packages', 'Xirmooyinkayga')], ['bookings', L('Bookings', 'Ballamaha')], ['gifts', L('Gift vouchers', 'Kaararka hadiyadda')], ['finance', L('Sales & earnings', 'Iibka & dakhliga')]];
  return <div className="grid gap-5">
    <div className="flex flex-wrap gap-1" role="tablist">{tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cx('rounded-full px-3 py-1.5 text-sm font-medium', tab === k ? 'bg-navy-900 text-white' : 'border border-brand-200 bg-white')}>{l}</button>)}</div>
    {tab === 'list' && <PackageList />}{tab === 'bookings' && <Bookings />}{tab === 'gifts' && <Gifts />}{tab === 'finance' && <Finance />}
  </div>;
}

/* ───────── list + editor ───────── */
function PackageList() {
  const { org, perms } = useDash(); const lang = getLang();
  const { rows, err, reload } = useRows<any>(`packages?org_id=eq.${org.id}&select=id,slug,name,category_id,price,promo_price,currency,status,admin_note,cover_url,duration_min,sessions,updated_at&order=updated_at.desc`);
  const [edit, setEdit] = useState<string | 'new' | null>(null);
  const { rows: list } = useRows<PkgCat>('package_categories?select=*&order=sort.asc');
  const { rows: stats } = useRows<any>(`package_bookings?org_id=eq.${org.id}&select=package_id,status`);
  const del = async (id: string) => { if (!window.confirm(L('Delete this package? This cannot be undone.', 'Ma tirtiraysaa xirmadan? Dib looma soo celin karo.'))) return; try { await rest(`packages?id=eq.${id}`, { method: 'DELETE', headers: { Prefer: 'return=representation' } }).then((r: any) => { if (Array.isArray(r) && !r.length) alert(L('Packages with bookings cannot be deleted. Unpublish it instead.', 'Xirmo ballamo leh lama tirtiri karo. Ka dhig qabyo.')); }); reload(); } catch (x) { alert((x as Error).message); } };
  if (edit) return <Editor id={edit === 'new' ? null : edit} cats={list || []} onClose={() => { setEdit(null); reload(); }} />;
  return <Card title={L('My packages', 'Xirmooyinkayga')} action={perms.mgmt && <Btn onClick={() => setEdit('new')}><LuPlus className="size-4" />{L('New package', 'Xirmo cusub')}</Btn>}>
    <Err e={err} />
    {rows?.length === 0 && <Empty>{L('No packages yet. Create one: bridal, facial, spa, dermatology or wellness. It goes live after Maqaar approves it.', 'Weli xirmo ma jirto. Samee mid: aroos, wejiga, spa, daaweyn maqaar ama caafimaad. Waxay soo baxaysaa marka Maqaar ansixiyo.')}</Empty>}
    <ul className="grid gap-3">{rows?.map(p => { const bs = (stats || []).filter(b => b.package_id === p.id);
      return <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-brand-100 p-3">
        {p.cover_url ? <img src={p.cover_url} alt="" className="size-16 rounded-xl object-cover" /> : <div className="size-16 rounded-xl bg-brand-50" />}
        <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><b>{p.name}</b><Pill s={p.status} /></div>
          <p className="text-sm text-navy-600">{catLabel(list || [], p.category_id)} · {money(nowPrice(p), p.currency)} · {duration(p.duration_min)} · {bs.length} {L('bookings', 'ballan')}, {bs.filter(b => b.status === 'completed').length} {L('completed', 'la dhammeeyay')}</p>
          {p.admin_note && ['rejected', 'suspended'].includes(p.status) && <p className="mt-1 text-sm text-rose-700">Maqaar: {p.admin_note}</p>}</div>
        <A to={href(lang, 'package', p.slug)} className="text-sm font-semibold text-brand-700 underline">{p.status === 'published' ? L('View', 'Eeg') : L('Preview', 'Horudhac')}</A>
        {perms.mgmt && <><Btn kind="ghost" onClick={() => setEdit(p.id)}>{L('Edit', 'Wax ka beddel')}</Btn><button aria-label={L('Delete', 'Tirtir')} onClick={() => del(p.id)} className="rounded-full p-2 text-rose-700 hover:bg-rose-50"><LuTrash2 className="size-4" /></button></>}
      </li>; })}</ul>
    <p className="mt-3 text-xs text-navy-600">{L('Every new package, and every change to a live package, is checked by Maqaar before it appears. Listing packages is free; Maqaar takes a commission only on payments you record.', 'Xirmo kasta oo cusub, iyo beddel kasta oo lagu sameeyo xirmo muuqata, Maqaar ayaa hubiya ka hor inta aysan soo bixin. Soo bandhigiddu waa bilaash; Maqaar wuxuu qaataa komishan oo keliya lacagaha aad diiwaangeliso.')}</p>
  </Card>;
}

interface Form { name: string; category_id: string; short_desc: string; description: string; images: string[]; services: string[]; price: string; promo_price: string; duration_min: string; sessions: string; available_from: string; available_to: string; avail: { weekday: number; start: string; end: string; cap: string; on: boolean }[]; country_id: string; city_id: string; address: string; clinic_id: string; terms: string; cancellation_policy: string; max_bookings: string; status: string; slug?: string }
const blank = (country: string): Form => ({ name: '', category_id: '', short_desc: '', description: '', images: [], services: [''], price: '', promo_price: '', duration_min: '60', sessions: '1', available_from: '', available_to: '', avail: [0, 1, 2, 3, 4, 5, 6].map(d => ({ weekday: d, start: '09:00', end: '17:00', cap: '1', on: d !== 5 })), country_id: country, city_id: '', address: '', clinic_id: '', terms: '', cancellation_policy: '', max_bookings: '', status: 'draft' });

function Editor({ id, cats, onClose }: { id: string | null; cats: PkgCat[]; onClose: () => void }) {
  const { org } = useDash(); const a = useAuth();
  const [f, setF] = useState<Form | null>(id ? null : blank(org.country_id || 'so')); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [prev, setPrev] = useState(false); const [up, setUp] = useState(false);
  const { rows: branches } = useRows<any>(`clinics?org_id=eq.${org.id}&select=id,name,city_id,address`);
  useEffect(() => { if (!id) return; rest<any[]>(`packages?id=eq.${id}&select=*,package_images(url,sort),package_services(name,sort),package_availability(weekday,start_time,end_time,capacity)`).then(r => { const p = r[0]; if (!p) return;
    const av = blank('').avail.map(d => { const x = p.package_availability.find((y: any) => y.weekday === d.weekday); return x ? { weekday: d.weekday, start: x.start_time.slice(0, 5), end: x.end_time.slice(0, 5), cap: String(x.capacity), on: true } : { ...d, on: false }; });
    setF({ name: p.name, category_id: p.category_id, short_desc: p.short_desc || '', description: p.description || '', images: [p.cover_url, ...p.package_images.sort((x: any, y: any) => x.sort - y.sort).map((x: any) => x.url)].filter(Boolean), services: p.package_services.length ? p.package_services.sort((x: any, y: any) => x.sort - y.sort).map((x: any) => x.name) : [''], price: String(p.price), promo_price: p.promo_price ? String(p.promo_price) : '', duration_min: String(p.duration_min), sessions: String(p.sessions), available_from: p.available_from || '', available_to: p.available_to || '', avail: av, country_id: p.country_id || org.country_id || 'so', city_id: p.city_id || '', address: p.address || '', clinic_id: p.clinic_id || '', terms: p.terms || '', cancellation_policy: p.cancellation_policy || '', max_bookings: p.max_bookings ? String(p.max_bookings) : '', status: p.status, slug: p.slug });
  }).catch(x => setErr(x.message)); }, [id]);
  if (!f) return <p className="text-navy-600">…</p>;
  const u = (p: Partial<Form>) => setF({ ...f, ...p });
  const cities = countryById(f.country_id)?.cities || [];
  const check = () => {
    if (f.name.trim().length < 3) return L('Add a package name', 'Ku dar magaca xirmada');
    if (!f.category_id) return L('Choose a category', 'Dooro nooca');
    if (!(+f.price > 0)) return L('Add the price', 'Ku dar qiimaha');
    if (f.promo_price && !(+f.promo_price < +f.price)) return L('The promotional price must be lower than the original price', 'Qiimaha dhimista waa inuu ka yar yahay qiimaha asalka');
    if (!f.city_id) return L('Choose the city', 'Dooro magaalada');
    if (f.available_from && f.available_to && f.available_to < f.available_from) return L('Check the dates', 'Hubi taariikhaha');
    if (!f.avail.some(d => d.on && d.end > d.start)) return L('Add at least one day with appointment times', 'Ku dar ugu yaraan hal maalin oo leh waqtiyo ballan');
    return '';
  };
  const save = async (submit: boolean) => {
    const c = check(); if (c) return setErr(c); setErr(''); setBusy(true);
    try {
      const row = { name: f.name.trim(), category_id: f.category_id, short_desc: f.short_desc.trim() || null, description: f.description.trim() || null, price: +f.price, promo_price: f.promo_price ? +f.promo_price : null, currency: org.currency || 'USD', duration_min: +f.duration_min, sessions: +f.sessions || 1, available_from: f.available_from || null, available_to: f.available_to || null, country_id: f.country_id, city_id: f.city_id, address: f.address.trim() || null, clinic_id: f.clinic_id || null, terms: f.terms.trim() || null, cancellation_policy: f.cancellation_policy.trim() || null, max_bookings: f.max_bookings ? +f.max_bookings : null, cover_url: f.images[0] || null, status: submit ? 'pending' : (f.status === 'published' ? 'published' : 'draft') };
      let pid = id;
      if (!pid) pid = (await rest<any[]>('packages', { method: 'POST', body: JSON.stringify({ ...row, org_id: org.id, slug: slugify(f.name) }), headers: { Prefer: 'return=representation' } }))[0].id;
      else await rest(`packages?id=eq.${pid}`, { method: 'PATCH', body: JSON.stringify(row) });
      await rest(`package_images?package_id=eq.${pid}`, { method: 'DELETE' });
      if (f.images.length > 1) await rest('package_images', { method: 'POST', body: JSON.stringify(f.images.slice(1).map((url, i) => ({ package_id: pid, url, sort: i }))) });
      await rest(`package_services?package_id=eq.${pid}`, { method: 'DELETE' });
      const sv = f.services.map(s => s.trim()).filter(Boolean); if (sv.length) await rest('package_services', { method: 'POST', body: JSON.stringify(sv.map((name, i) => ({ package_id: pid, name, sort: i }))) });
      await rest(`package_availability?package_id=eq.${pid}`, { method: 'DELETE' });
      const av = f.avail.filter(d => d.on && d.end > d.start); if (av.length) await rest('package_availability', { method: 'POST', body: JSON.stringify(av.map(d => ({ package_id: pid, weekday: d.weekday, start_time: d.start, end_time: d.end, capacity: +d.cap || 1 }))) });
      if (submit) await rest(`packages?id=eq.${pid}`, { method: 'PATCH', body: JSON.stringify({ status: 'pending' }) });   // children above may have changed status
      onClose();
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  const addImgs = async (files: FileList | null) => { if (!files) return; setUp(true); try { const urls: string[] = []; for (const file of Array.from(files).slice(0, 8 - f.images.length)) urls.push(await uploadImage(a.session!.user.id, file, 'pkg')); u({ images: [...f.images, ...urls] }); } catch (x) { setErr((x as Error).message); } finally { setUp(false); } };
  const move = (i: number, d: number) => { const im = [...f.images]; const j = i + d; if (j < 0 || j >= im.length) return; [im[i], im[j]] = [im[j], im[i]]; u({ images: im }); };
  const previewCard: any = { id: 'preview', slug: f.slug || 'preview', name: f.name || L('Package name', 'Magaca xirmada'), category_id: f.category_id, short_desc: f.short_desc, price: +f.price || 0, promo_price: f.promo_price ? +f.promo_price : null, currency: org.currency || 'USD', duration_min: +f.duration_min, sessions: +f.sessions || 1, country_id: f.country_id, city_id: f.city_id, address: f.address, cover_url: f.images[0] || null, is_sample: false, org_id: org.id, business_name: org.name, clinic_slug: null, verification: 'unverified', business_logo: null, rating: null, review_count: 0, bookings: 0, promos: null, published_at: null };
  const W = WEEKDAYS();
  return <Card title={id ? L('Edit package', 'Wax ka beddel xirmada') : L('New package', 'Xirmo cusub')} action={<button onClick={onClose} className="text-sm text-navy-600">{L('Back', 'Dib u noqo')}</button>}>
    {f.status === 'published' && <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{L('This package is live. Saving changes sends it back to Maqaar for review; it stays hidden until approved.', 'Xirmadan waa muuqataa. Haddii aad beddel kaydiso, waxay dib ugu noqonaysaa Maqaar si loo eego; way qarsoonaanaysaa ilaa la ansixiyo.')}</p>}
    <div className="grid gap-4 sm:grid-cols-2">
      <F label={`1. ${L('Package name', 'Magaca xirmada')} *`}><input className={inp} maxLength={120} value={f.name} onChange={e => u({ name: e.target.value })} /></F>
      <F label={`2. ${L('Category', 'Nooca')} *`}><select className={inp} value={f.category_id} onChange={e => u({ category_id: e.target.value })}><option value="">—</option>{cats.filter(c => c.active).map(c => <option key={c.id} value={c.id}>{tx(c.name as any)}</option>)}</select></F>
      <F label={`3. ${L('Short description', 'Sharraxaad gaaban')}`} className="sm:col-span-2"><input className={inp} maxLength={240} value={f.short_desc} onChange={e => u({ short_desc: e.target.value })} /></F>
      <F label={`4. ${L('Full description', 'Sharraxaad buuxda')}`} className="sm:col-span-2"><textarea rows={5} maxLength={6000} className={inp} value={f.description} onChange={e => u({ description: e.target.value })} /></F>
    </div>
    <fieldset className="mt-4"><legend className="mb-1 text-xs font-medium text-navy-800">5. {L('Package images (first one is the cover, up to 8, max 5 MB each)', 'Sawirrada xirmada (kan koowaad waa jaldiga, ilaa 8, mid walba ilaa 5 MB)')}</legend>
      <div className="flex flex-wrap gap-2">{f.images.map((url, i) => <div key={url} className="relative"><img src={url} alt="" className={cx('size-24 rounded-xl object-cover', i === 0 && 'ring-2 ring-brand-600')} />
        <div className="absolute -end-2 -top-2 flex gap-0.5"><button type="button" aria-label="Move left" onClick={() => move(i, -1)} className="rounded-full bg-white p-1 shadow"><LuArrowUp className="size-3 -rotate-90" /></button><button type="button" aria-label="Move right" onClick={() => move(i, 1)} className="rounded-full bg-white p-1 shadow"><LuArrowDown className="size-3 -rotate-90" /></button><button type="button" aria-label="Remove" onClick={() => u({ images: f.images.filter(x => x !== url) })} className="rounded-full bg-white p-1 shadow"><LuX className="size-3" /></button></div></div>)}
        {f.images.length < 8 && <label className="grid size-24 cursor-pointer place-items-center rounded-xl border border-dashed border-brand-200 text-brand-500 hover:bg-brand-50">{up ? '…' : <LuImagePlus className="size-6" />}<input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={e => addImgs(e.target.files)} /></label>}</div></fieldset>
    <fieldset className="mt-4"><legend className="mb-1 text-xs font-medium text-navy-800">6. {L('Included services', 'Adeegyada ku jira')}</legend>
      <div className="grid gap-2">{f.services.map((s, i) => <div key={i} className="flex gap-2"><input className={inp} maxLength={160} placeholder={L('e.g. Deep cleansing facial', 'tus. Nadiifinta wejiga')} value={s} onChange={e => { const sv = [...f.services]; sv[i] = e.target.value; u({ services: sv }); }} /><button type="button" aria-label="Remove" onClick={() => u({ services: f.services.filter((_, j) => j !== i) })} className="rounded-full p-2 text-navy-600 hover:bg-brand-50"><LuX className="size-4" /></button></div>)}</div>
      <button type="button" onClick={() => u({ services: [...f.services, ''] })} className="mt-2 text-sm font-semibold text-brand-700">+ {L('Add service', 'Ku dar adeeg')}</button></fieldset>
    <div className="mt-4 grid gap-4 sm:grid-cols-4">
      <F label={`7. ${L('Original price', 'Qiimaha asalka')} (${org.currency || 'USD'}) *`}><input type="number" min={0} step="0.01" className={inp} value={f.price} onChange={e => u({ price: e.target.value })} /></F>
      <F label={`8. ${L('Promotional price', 'Qiimaha dhimista')}`}><input type="number" min={0} step="0.01" className={inp} value={f.promo_price} onChange={e => u({ promo_price: e.target.value })} /></F>
      <F label={`9. ${L('Duration (minutes)', 'Muddada (daqiiqo)')}`}><select className={inp} value={f.duration_min} onChange={e => u({ duration_min: e.target.value })}>{[15, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300, 360, 480].map(n => <option key={n} value={n}>{duration(n)}</option>)}</select></F>
      <F label={`10. ${L('Number of sessions', 'Tirada fadhiyada')}`}><input type="number" min={1} max={100} className={inp} value={f.sessions} onChange={e => u({ sessions: e.target.value })} /></F>
      <F label={`11. ${L('Available from', 'Laga bilaabo')}`}><input type="date" className={inp} value={f.available_from} onChange={e => u({ available_from: e.target.value })} /></F>
      <F label={L('Available until', 'Ilaa')}><input type="date" className={inp} value={f.available_to} onChange={e => u({ available_to: e.target.value })} /></F>
      <F label={L('Maximum bookings (empty = no limit)', 'Ballamaha ugu badan (madhan = xad la’aan)')} className="sm:col-span-2"><input type="number" min={1} className={inp} value={f.max_bookings} onChange={e => u({ max_bookings: e.target.value })} /></F>
    </div>
    <fieldset className="mt-4"><legend className="mb-1 text-xs font-medium text-navy-800">12. {L('Appointment times (each slot = the package duration; capacity = customers per slot)', 'Waqtiyada ballamaha (waqti kasta = muddada xirmada; awoodda = macaamiisha waqti kasta)')}</legend>
      <div className="grid gap-1.5">{f.avail.map((d, i) => <div key={d.weekday} className="flex flex-wrap items-center gap-2 text-sm"><label className="flex w-20 items-center gap-2"><input type="checkbox" className="accent-brand-600" checked={d.on} onChange={e => { const av = [...f.avail]; av[i] = { ...d, on: e.target.checked }; u({ avail: av }); }} />{W[d.weekday]}</label>
        <input type="time" aria-label="Start" disabled={!d.on} className={cx(inp, 'w-auto!')} value={d.start} onChange={e => { const av = [...f.avail]; av[i] = { ...d, start: e.target.value }; u({ avail: av }); }} />–<input type="time" aria-label="End" disabled={!d.on} className={cx(inp, 'w-auto!')} value={d.end} onChange={e => { const av = [...f.avail]; av[i] = { ...d, end: e.target.value }; u({ avail: av }); }} />
        <label className="flex items-center gap-1 text-xs text-navy-600">{L('capacity', 'awood')}<input type="number" min={1} max={50} disabled={!d.on} className={cx(inp, 'w-16!')} value={d.cap} onChange={e => { const av = [...f.avail]; av[i] = { ...d, cap: e.target.value }; u({ avail: av }); }} /></label></div>)}</div></fieldset>
    <div className="mt-4 grid gap-4 sm:grid-cols-3">
      <F label={`13. ${L('Country', 'Waddanka')}`}><select className={inp} value={f.country_id} onChange={e => u({ country_id: e.target.value, city_id: '' })}>{COUNTRIES.map(c => <option key={c.id} value={c.id}>{tx(c.name)}</option>)}</select></F>
      <F label={`${L('City', 'Magaalada')} *`}><select className={inp} value={f.city_id} onChange={e => u({ city_id: e.target.value })}><option value="">—</option>{cities.map(c => <option key={c.id} value={c.id}>{tx(c.name)}</option>)}</select></F>
      {!!branches?.length && <F label={L('Branch (public profile)', 'Laanta (bogga dadweynaha)')}><select className={inp} value={f.clinic_id} onChange={e => { const b = branches.find((x: any) => x.id === e.target.value); u({ clinic_id: e.target.value, address: b?.address || f.address, city_id: b?.city_id || f.city_id }); }}><option value="">—</option>{branches.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></F>}
      <F label={`14. ${L('Business location / address', 'Goobta ganacsiga / cinwaanka')}`} className="sm:col-span-3"><input className={inp} value={f.address} onChange={e => u({ address: e.target.value })} /></F>
      <F label={`15. ${L('Terms & conditions', 'Shuruudaha')}`} className="sm:col-span-3"><textarea rows={3} maxLength={3000} className={inp} value={f.terms} onChange={e => u({ terms: e.target.value })} /></F>
      <F label={`16. ${L('Cancellation policy', 'Xeerka joojinta')}`} className="sm:col-span-3"><textarea rows={3} maxLength={2000} className={inp} placeholder={L('e.g. Free cancellation up to 24 hours before.', 'tus. Joojin bilaash ah ilaa 24 saac ka hor.')} value={f.cancellation_policy} onChange={e => u({ cancellation_policy: e.target.value })} /></F>
    </div>
    <div className="mt-5"><Err e={err} /></div>
    <div className="mt-3 flex flex-wrap gap-2">
      <Btn kind="ghost" disabled={busy} onClick={() => setPrev(true)}><LuEye className="size-4" />{L('Preview', 'Horudhac')}</Btn>
      <Btn kind="soft" disabled={busy} onClick={() => save(false)}><LuSave className="size-4" />{f.status === 'published' ? L('Save changes (sends for review)', 'Kaydi (dib ayaa loo eegayaa)') : L('Save draft', 'Kaydi qabyo')}</Btn>
      <Btn disabled={busy} onClick={() => save(true)}><LuSend className="size-4" />{L('Submit for approval', 'U dir ansixin')}</Btn>
    </div>
    {prev && <Modal title={L('Preview', 'Horudhac')} onClose={() => setPrev(false)} wide>
      <div className="grid gap-5 sm:grid-cols-[280px_1fr]"><div inert className="pointer-events-none"><PackageCard p={previewCard} list={cats} /></div>
        <div className="text-sm"><h3 className="text-xl font-bold">{previewCard.name}</h3>{f.short_desc && <p className="mt-2 text-navy-800">{f.short_desc}</p>}
          {f.services.some(s => s.trim()) && <><p className="mt-3 font-semibold">{L('What’s included', 'Waxa ku jira')}</p><ul className="mt-1 list-disc ps-5">{f.services.filter(s => s.trim()).map(s => <li key={s}>{s}</li>)}</ul></>}
          {f.description && <p className="mt-3 whitespace-pre-line text-navy-800">{f.description}</p>}
          <p className="mt-3 text-navy-600">{f.avail.filter(d => d.on).map(d => `${W[d.weekday]} ${d.start}–${d.end}`).join(' · ')}</p></div></div>
    </Modal>}
  </Card>;
}

/* ───────── bookings ───────── */
function PayForm({ target, onDone }: { target: { booking?: any; voucher?: any }; onDone: () => void }) {
  const { org } = useDash(); const a = useAuth(); const x = target.booking || target.voucher;
  const { rows: methods } = useRows<any>(`payment_methods?org_id=eq.${org.id}&active=eq.true&select=code,label`);
  const [f, setF] = useState({ amount: String(target.voucher ? x.amount : x.price), method: 'cash', kind: 'payment', note: '' }); const [err, setErr] = useState('');
  const save = async () => { if (f.kind === 'refund' && !window.confirm(L('Record a refund? The booking will be marked refunded.', 'Ma diiwaangelinaysaa lacag-celin? Ballanta waxaa loo calaamadinayaa lacag-celin.'))) return;
    try { await rest('package_payments', { method: 'POST', body: JSON.stringify({ org_id: org.id, booking_id: target.booking?.id || null, voucher_id: target.voucher?.id || null, amount: +f.amount, currency: x.currency, method: f.method, kind: f.kind, note: f.note || null, recorded_by: a.session!.user.id }) }); onDone(); } catch (e) { setErr((e as Error).message); } };
  return <Modal title={L('Record payment', 'Diiwaangeli lacag')} onClose={onDone}>
    <div className="grid gap-3">
      <F label={L('Type', 'Nooca')}><select className={inp} value={f.kind} onChange={e => setF({ ...f, kind: e.target.value })}><option value="payment">{L('Payment received', 'Lacag la helay')}</option><option value="refund">{L('Refund given', 'Lacag la celiyay')}</option></select></F>
      <F label={`${L('Amount', 'Lacagta')} (${x.currency})`}><input type="number" min={0} step="0.01" className={inp} value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} /></F>
      <F label={L('Method', 'Habka')}><select className={inp} value={f.method} onChange={e => setF({ ...f, method: e.target.value })}>{(methods?.length ? methods : [{ code: 'cash', label: 'Cash' }]).map((m: any) => <option key={m.code} value={m.code}>{m.label}</option>)}</select></F>
      <F label={L('Reference / note', 'Tixraac / qoraal')}><input className={inp} value={f.note} onChange={e => setF({ ...f, note: e.target.value })} /></F>
      <Err e={err} />
      <Btn onClick={save}>{L('Save', 'Kaydi')}</Btn>
      <p className="text-xs text-navy-600">{L('Only record money you have actually received or returned. Payments cannot be edited afterwards.', 'Kaliya diiwaangeli lacag aad dhab ahaan heshay ama celisay. Lacag-bixinta dib looma beddeli karo.')}</p>
    </div>
  </Modal>;
}
function Bookings() {
  const { org, perms } = useDash();
  const [st, setSt] = useState('upcoming');
  const now = new Date().toISOString();
  const filt = st === 'upcoming' ? `&starts_at=gte.${now}&status=in.(pending,confirmed)` : st === 'all' ? '' : `&status=eq.${st}`;
  const { rows, err, reload } = useRows<any>(`package_bookings?org_id=eq.${org.id}${filt}&select=*,packages:package_id(name),package_payments(amount,kind)&order=starts_at.${st === 'upcoming' ? 'asc' : 'desc'}&limit=200`, [st]);
  const [pay, setPay] = useState<any>(null);
  const set = async (b: any, status: string) => { if (status === 'cancelled' && !window.confirm(L('Cancel this booking? The customer is notified.', 'Ma joojinaysaa ballantan? Macmiilka waa la ogeysiinayaa.'))) return; try { await rest(`package_bookings?id=eq.${b.id}`, { method: 'PATCH', body: JSON.stringify({ status }) }); reload(); } catch (x) { alert((x as Error).message); } };
  return <Card title={L('Package bookings', 'Ballamaha xirmooyinka')} action={<select aria-label="Filter" className="rounded-full border border-brand-200 px-3 py-1.5 text-sm" value={st} onChange={e => setSt(e.target.value)}><option value="upcoming">{L('Upcoming', 'Soo socda')}</option><option value="pending">{L('Pending', 'Sugitaan')}</option><option value="confirmed">{L('Confirmed', 'La xaqiijiyay')}</option><option value="completed">{L('Completed', 'La dhammeeyay')}</option><option value="cancelled">{L('Cancelled', 'La joojiyay')}</option><option value="refunded">{L('Refunded', 'Lacag-celin')}</option><option value="all">{L('All', 'Dhammaan')}</option></select>}>
    <Err e={err} />{rows?.length === 0 && <Empty>—</Empty>}
    <ul className="divide-y divide-brand-50 text-sm">{rows?.map(b => { const paid = (b.package_payments || []).reduce((s: number, p: any) => s + (p.kind === 'payment' ? +p.amount : -p.amount), 0);
      return <li key={b.id} className="flex flex-wrap items-center gap-3 py-3">
        <span className="w-40 tabular-nums">{when(b.starts_at)}</span>
        <div className="min-w-0 flex-1"><b>{b.customer_name}</b> <a href={`tel:${b.customer_phone}`} dir="ltr" className="text-brand-700">{b.customer_phone}</a><div className="text-xs text-navy-600">{b.packages?.name}{b.voucher_id ? ` · ${L('Gift voucher (prepaid)', 'Kaar hadiyad (horay loo bixiyay)')}` : ` · ${money(+b.price, b.currency)} · ${L('paid', 'la bixiyay')} ${money(paid, b.currency)}`}{b.note ? ` · “${b.note}”` : ''}</div></div>
        <Pill s={b.status} />
        {perms.front && b.status === 'pending' && <Btn kind="soft" onClick={() => set(b, 'confirmed')}>{L('Confirm', 'Xaqiiji')}</Btn>}
        {perms.front && b.status === 'confirmed' && <Btn kind="soft" onClick={() => set(b, 'completed')}>{L('Mark completed', 'Waa la dhammeeyay')}</Btn>}
        {perms.front && ['pending', 'confirmed'].includes(b.status) && <Btn kind="danger" onClick={() => set(b, 'cancelled')}>{L('Cancel', 'Jooji')}</Btn>}
        {(perms.fin || perms.front) && !b.voucher_id && !['refunded'].includes(b.status) && <Btn kind="ghost" onClick={() => setPay(b)}>{L('Payment', 'Lacag')}</Btn>}
      </li>; })}</ul>
    {pay && <PayForm target={{ booking: pay }} onDone={() => { setPay(null); reload(); }} />}
  </Card>;
}
function Gifts() {
  const { org, perms } = useDash();
  const { rows, err, reload } = useRows<any>(`gift_vouchers?org_id=eq.${org.id}&select=*,packages:package_id(name)&order=created_at.desc&limit=200`);
  const [pay, setPay] = useState<any>(null);
  return <Card title={L('Gift vouchers', 'Kaararka hadiyadda')}>
    <Err e={err} />{rows?.length === 0 && <Empty>{L('Gift vouchers bought for your packages appear here. Record the payment to activate them.', 'Kaararka hadiyadda ee xirmooyinkaaga loo iibsado halkan ayay ka soo muuqdaan. Diiwaangeli lacagta si ay u firfircoonaadaan.')}</Empty>}
    <ul className="divide-y divide-brand-50 text-sm">{rows?.map(v => <li key={v.id} className="flex flex-wrap items-center gap-3 py-3"><b className="tracking-wider" dir="ltr">{v.code}</b><span className="min-w-0 flex-1">{v.packages?.name} → {v.recipient_name} <span className="text-navy-600">({v.recipient_contact})</span></span><span>{money(+v.amount, v.currency)}</span><Pill s={v.status} />
      {v.status === 'awaiting_payment' && (perms.fin || perms.front) && <Btn kind="soft" onClick={() => setPay(v)}>{L('Record payment', 'Diiwaangeli lacag')}</Btn>}
      {v.status === 'active' && (perms.fin || perms.front) && <Btn kind="ghost" onClick={() => setPay(v)}>{L('Refund', 'Lacag-celin')}</Btn>}</li>)}</ul>
    {pay && <PayForm target={{ voucher: pay }} onDone={() => { setPay(null); reload(); }} />}
  </Card>;
}
function Finance() {
  const { org } = useDash(); const [days, setDays] = useState(30); const [r, setR] = useState<any>(null); const [e, setE] = useState('');
  useEffect(() => { setR(null); rpc<any>('package_finance', { p_org: org.id, p_from: ymd(new Date(Date.now() - (days - 1) * 864e5)), p_to: ymd(new Date()) }).then(setR).catch(x => setE(x.message)); }, [days]);
  const cur = org.currency || 'USD'; const m = (n: number) => money(+n, cur);
  return <div className="grid gap-4">
    <div className="flex gap-2">{[7, 30, 90, 365].map(d => <button key={d} onClick={() => setDays(d)} aria-pressed={days === d} className={cx('rounded-full px-3 py-1.5 text-sm', days === d ? 'bg-navy-900 text-white' : 'border border-brand-200 bg-white')}>{d === 365 ? L('12 months', '12 bilood') : `${d} ${L('days', 'maalmood')}`}</button>)}</div>
    <Err e={e} />
    {r && <><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Stat label={L('Package sales (net of refunds)', 'Iibka xirmooyinka (lacag-celinta laga jaray)')} value={m(r.sales)} />
      <Stat label={L('Maqaar commission', 'Komishanka Maqaar')} value={m(r.commission)} />
      <Stat label={L('Your earnings', 'Dakhligaaga')} value={m(+r.sales - +r.commission)} />
      <Stat label={L('Refunds', 'Lacag-celinta')} value={m(r.refunds)} />
      <Stat label={L('Bookings', 'Ballamaha')} value={r.bookings} />
      <Stat label={L('Completed', 'La dhammeeyay')} value={r.completed} />
      <Stat label={L('Gift vouchers sold', 'Kaararka hadiyadda la iibiyay')} value={r.vouchers} />
      <Stat label={L('Commission to settle with Maqaar', 'Komishanka laga rabo')} value={m(r.outstanding)} hint={L('all time, not yet settled', 'weligeed, aan weli la bixin')} />
    </div>
    <Card title={L('By package', 'Xirmo kasta')}><table className="w-full text-sm"><thead><tr className="text-xs text-navy-600"><th className="py-1 text-start">{L('Package', 'Xirmo')}</th><th className="py-1 text-end">{L('Bookings', 'Ballamo')}</th><th className="py-1 text-end">{L('Sales', 'Iib')}</th></tr></thead>
      <tbody className="divide-y divide-brand-50">{(r.by_package || []).map((x: any) => <tr key={x.name}><td className="py-1.5">{x.name}</td><td className="py-1.5 text-end tabular-nums">{x.bookings}</td><td className="py-1.5 text-end tabular-nums">{m(x.sales)}</td></tr>)}</tbody></table>
      <p className="mt-3 text-xs text-navy-600">{L('Commission is charged only on payments you record (default 10%, set by Maqaar). No monthly fee.', 'Komishan waxaa laga qaadaa oo keliya lacagaha aad diiwaangeliso (caadi ahaan 10%, Maqaar ayaa dejiya). Lacag bille ah ma jirto.')}</p></Card></>}
  </div>;
}
