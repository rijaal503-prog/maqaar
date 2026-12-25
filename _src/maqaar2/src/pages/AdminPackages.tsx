// Super admin → Packages: approval queue, all packages, categories, promotions, bookings, package commissions and platform finance.
import React, { useEffect, useState } from 'react';
import { tx, getLang } from '../lib/i18n';
import { rest, rpc } from '../lib/supa';
import { href } from '../lib/router';
import { A, cx } from '../components/ui';
import { L, Btn, inp, dOnly, Empty } from '../dash/core';
import { Pill } from './Packages';
import { money, nowPrice } from '../lib/packages';

function useQ<T>(path: string) { const [r, setR] = useState<T[] | null>(null); const [e, setE] = useState(''); const load = () => rest<T[]>(path).then(setR).catch(x => setE(x.message)); useEffect(() => { load(); }, [path]); return { rows: r, err: e, reload: load }; }
const ymd = (d: Date) => new Date(d.getTime() + 3 * 3600_000).toISOString().slice(0, 10);

export default function AdminPackages() {
  const [tab, setTab] = useState<'queue' | 'all' | 'cats' | 'promo' | 'bookings' | 'money'>('queue');
  const tabs: [typeof tab, string][] = [['queue', L('Approval queue', 'Sugaya ansixin')], ['all', L('All packages', 'Dhammaan')], ['cats', L('Categories', 'Noocyada')], ['promo', L('Featured & sponsored', 'La soo bandhigay & xayeysiis')], ['bookings', L('Bookings', 'Ballamaha')], ['money', L('Finance & commissions', 'Dhaqaalaha & komishanka')]];
  return <section className="mt-10"><h2 className="text-xl font-bold">{L('Packages & Experiences', 'Xirmooyin & Khibrado')}</h2>
    <div className="mt-3 flex flex-wrap gap-1" role="tablist">{tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cx('rounded-full px-3 py-1.5 text-sm font-medium', tab === k ? 'bg-brand-700 text-white' : 'border border-brand-200 bg-white')}>{l}</button>)}</div>
    <div className="mt-4">{tab === 'queue' && <List status="pending" />}{tab === 'all' && <List />}{tab === 'cats' && <Cats />}{tab === 'promo' && <Promos />}{tab === 'bookings' && <Bookings />}{tab === 'money' && <Money />}</div>
  </section>;
}

function List({ status }: { status?: string }) {
  const lang = getLang(); const [st, setSt] = useState(status || '');
  const { rows, err, reload } = useQ<any>(`packages?select=id,slug,name,status,price,promo_price,currency,category_id,admin_note,updated_at,organizations:org_id(name)&order=updated_at.desc&limit=300${st ? `&status=eq.${st}` : ''}`);
  const [note, setNote] = useState<Record<string, string>>({});
  const decide = async (p: any, s: string) => { if (s !== 'published' && !note[p.id]?.trim()) return alert(L('Write a short reason for the business.', 'Qor sabab gaaban oo ganacsiga loogu talagalay.'));
    await rest(`packages?id=eq.${p.id}`, { method: 'PATCH', body: JSON.stringify({ status: s, admin_note: s === 'published' ? null : note[p.id] }) }).catch(x => alert(x.message)); reload(); };
  return <div>
    {!status && <select aria-label="Status" className="mb-3 rounded-full border border-brand-200 px-3 py-1.5 text-sm" value={st} onChange={e => setSt(e.target.value)}><option value="">{L('All statuses', 'Dhammaan')}</option>{['draft', 'pending', 'published', 'rejected', 'suspended'].map(s => <option key={s} value={s}>{s}</option>)}</select>}
    {err && <p className="text-sm text-rose-700">{err}</p>}{rows?.length === 0 && <Empty>{status ? L('Nothing waiting for review.', 'Wax sugaya ma jiro.') : '—'}</Empty>}
    <ul className="grid gap-2">{rows?.map(p => <li key={p.id} className="rounded-2xl border border-brand-100 bg-white p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2"><b>{p.name}</b><Pill s={p.status} /><span className="text-navy-600">{p.organizations?.name} · {money(nowPrice(p), p.currency)} · {dOnly(p.updated_at)}</span>
        <A to={href(lang, 'package', p.slug)} className="ms-auto font-semibold text-brand-700 underline">{L('Open', 'Fur')}</A></div>
      {p.status !== 'draft' && <div className="mt-2 flex flex-wrap items-center gap-2"><input className={cx(inp, 'w-auto! min-w-[220px] flex-1')} placeholder={L('Reason (shown to the business when rejecting or suspending)', 'Sababta (ganacsiga ayaa arkaya)')} value={note[p.id] ?? p.admin_note ?? ''} onChange={e => setNote({ ...note, [p.id]: e.target.value })} />
        {p.status !== 'published' && <Btn kind="soft" onClick={() => decide(p, 'published')}>{L('Approve', 'Ansixi')}</Btn>}
        {p.status === 'pending' && <Btn kind="danger" onClick={() => decide(p, 'rejected')}>{L('Reject', 'Diid')}</Btn>}
        {p.status === 'published' && <Btn kind="danger" onClick={() => decide(p, 'suspended')}>{L('Suspend', 'Hakii')}</Btn>}</div>}
    </li>)}</ul>
  </div>;
}

function Cats() {
  const { rows, reload } = useQ<any>('package_categories?select=*&order=sort.asc');
  const [f, setF] = useState({ id: '', en: '', so: '', sort: '200' }); const [e, setE] = useState('');
  const add = async (ev: React.FormEvent) => { ev.preventDefault(); try { await rest('package_categories', { method: 'POST', body: JSON.stringify({ id: f.id.toLowerCase().replace(/[^a-z0-9-]/g, ''), name: { en: f.en, so: f.so || f.en }, sort: +f.sort }) }); setF({ id: '', en: '', so: '', sort: '200' }); reload(); } catch (x) { setE((x as Error).message); } };
  const upd = async (c: any, p: any) => { await rest(`package_categories?id=eq.${c.id}`, { method: 'PATCH', body: JSON.stringify(p) }).catch(x => alert(x.message)); reload(); };
  const del = async (c: any) => { if (!window.confirm(L('Delete this category? Packages using it block deletion; turn it off instead.', 'Ma tirtiraysaa noocan? Haddii xirmooyin isticmaalayaan lama tirtiri karo; dami.'))) return; await rest(`package_categories?id=eq.${c.id}`, { method: 'DELETE' }).catch(x => alert(x.message)); reload(); };
  return <div>
    <ul className="divide-y divide-brand-100 rounded-2xl border border-brand-100 bg-white text-sm">{rows?.map(c => <li key={c.id} className={cx('flex flex-wrap items-center gap-2 p-2', !c.active && 'opacity-50')}>
      <code className="w-28 text-xs">{c.id}</code>
      <input aria-label="English" className={cx(inp, 'w-auto! flex-1')} defaultValue={c.name.en} onBlur={e => e.target.value !== c.name.en && upd(c, { name: { ...c.name, en: e.target.value } })} />
      <input aria-label="Somali" className={cx(inp, 'w-auto! flex-1')} defaultValue={c.name.so} onBlur={e => e.target.value !== c.name.so && upd(c, { name: { ...c.name, so: e.target.value } })} />
      <input aria-label="Order" type="number" className={cx(inp, 'w-20!')} defaultValue={c.sort} onBlur={e => +e.target.value !== c.sort && upd(c, { sort: +e.target.value })} />
      <button onClick={() => upd(c, { active: !c.active })} className="text-xs font-semibold text-brand-700">{c.active ? L('Turn off', 'Dami') : L('Turn on', 'Shid')}</button>
      <button onClick={() => del(c)} className="text-xs font-semibold text-rose-700">{L('Delete', 'Tirtir')}</button></li>)}</ul>
    <form className="mt-3 grid gap-2 rounded-2xl border border-brand-100 bg-white p-3 sm:grid-cols-5" onSubmit={add}>
      <input required placeholder="id (e.g. laser)" className={inp} value={f.id} onChange={e => setF({ ...f, id: e.target.value })} />
      <input required placeholder="English" className={inp} value={f.en} onChange={e => setF({ ...f, en: e.target.value })} />
      <input placeholder="Soomaali" className={inp} value={f.so} onChange={e => setF({ ...f, so: e.target.value })} />
      <input type="number" aria-label="Order" className={inp} value={f.sort} onChange={e => setF({ ...f, sort: e.target.value })} />
      <Btn>{L('Add category', 'Ku dar nooc')}</Btn></form>{e && <p className="text-sm text-rose-700">{e}</p>}
  </div>;
}

function Promos() {
  const { rows, reload } = useQ<any>('package_promotions?select=*,packages:package_id(name)&order=created_at.desc');
  const pk = useQ<any>('packages?status=eq.published&select=id,name&order=name.asc');
  const [f, setF] = useState({ package_id: '', placement: 'featured', starts_on: ymd(new Date()), ends_on: '', price: '', paid: false }); const [e, setE] = useState('');
  const add = async (ev: React.FormEvent) => { ev.preventDefault(); try { await rest('package_promotions', { method: 'POST', body: JSON.stringify({ ...f, ends_on: f.ends_on || null, price: f.price ? +f.price : null }) }); reload(); } catch (x) { setE((x as Error).message); } };
  const upd = async (r: any, p: any) => { await rest(`package_promotions?id=eq.${r.id}`, { method: 'PATCH', body: JSON.stringify(p) }).catch(x => alert(x.message)); reload(); };
  const PL: Record<string, string> = { featured: L('Featured', 'La soo bandhigay'), sponsored: L('Sponsored', 'Xayeysiis'), homepage: L('Homepage promotion', 'Bogga hore'), category_top: L('Category top listing', 'Kowda noociisa') };
  return <div>
    <form className="grid gap-2 rounded-2xl border border-brand-100 bg-white p-3 sm:grid-cols-6" onSubmit={add}>
      <select required aria-label="Package" className={cx(inp, 'sm:col-span-2')} value={f.package_id} onChange={e => setF({ ...f, package_id: e.target.value })}><option value="">—</option>{pk.rows?.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
      <select aria-label="Placement" className={inp} value={f.placement} onChange={e => setF({ ...f, placement: e.target.value })}>{Object.entries(PL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      <input type="date" aria-label="From" className={inp} value={f.starts_on} onChange={e => setF({ ...f, starts_on: e.target.value })} />
      <input type="date" aria-label="To" className={inp} value={f.ends_on} onChange={e => setF({ ...f, ends_on: e.target.value })} />
      <input type="number" min={0} placeholder={L('Price (USD)', 'Qiimaha (USD)')} className={inp} value={f.price} onChange={e => setF({ ...f, price: e.target.value })} />
      <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" className="accent-brand-600" checked={f.paid} onChange={e => setF({ ...f, paid: e.target.checked })} />{L('Payment received', 'Lacagta waa la helay')}</label>
      <Btn>{L('Add promotion', 'Ku dar')}</Btn></form>{e && <p className="text-sm text-rose-700">{e}</p>}
    <ul className="mt-3 divide-y divide-brand-100 rounded-2xl border border-brand-100 bg-white text-sm">{rows?.map(r => <li key={r.id} className={cx('flex flex-wrap items-center gap-3 p-3', !r.active && 'opacity-50')}><b>{r.packages?.name}</b><span>{PL[r.placement]}</span><span className="text-navy-600">{r.starts_on} → {r.ends_on || '∞'}</span>{r.price && <span>${r.price} · {r.paid ? L('paid', 'la bixiyay') : L('unpaid', 'aan la bixin')}</span>}
      {!r.paid && <button onClick={() => upd(r, { paid: true })} className="text-xs font-semibold text-brand-700">{L('Mark paid', 'Waa la bixiyay')}</button>}
      <button onClick={() => upd(r, { active: !r.active })} className="ms-auto text-xs font-semibold text-brand-700">{r.active ? L('Stop', 'Jooji') : L('Resume', 'Sii wad')}</button></li>)}{rows?.length === 0 && <li className="p-3 text-navy-600">—</li>}</ul>
    <p className="mt-2 text-xs text-navy-600">{L('Promoted packages always show a “Featured” or “Sponsored” label. Promotion never changes approval or ratings.', 'Xirmooyinka kor loo qaaday had iyo jeer waxay leeyihiin calaamad “La soo bandhigay” ama “Xayeysiis”. Kor u qaadiddu ma beddesho ansixinta ama qiimeynta.')}</p>
  </div>;
}

function Bookings() {
  const { rows } = useQ<any>('package_bookings?select=id,starts_at,status,price,currency,customer_name,voucher_id,packages:package_id(name),organizations:org_id(name)&order=created_at.desc&limit=300');
  return <ul className="divide-y divide-brand-100 rounded-2xl border border-brand-100 bg-white text-sm">{rows?.map(b => <li key={b.id} className="flex flex-wrap items-center gap-3 p-3"><span className="w-36 text-navy-600">{new Date(b.starts_at).toLocaleString('en-GB', { timeZone: 'Africa/Nairobi', dateStyle: 'medium', timeStyle: 'short' })}</span><span className="min-w-0 flex-1"><b>{b.packages?.name}</b> · {b.organizations?.name} · {b.customer_name}</span><span>{b.voucher_id ? L('Gift', 'Hadiyad') : money(+b.price, b.currency)}</span><Pill s={b.status} /></li>)}{rows?.length === 0 && <li className="p-3 text-navy-600">—</li>}</ul>;
}

function Money() {
  const [days, setDays] = useState(30); const [r, setR] = useState<any>(null); const [e, setE] = useState('');
  const led = useQ<any>('package_commissions?select=*,organizations:org_id(name)&order=created_at.desc&limit=300');
  useEffect(() => { setR(null); rpc<any>('package_finance', { p_org: null, p_from: ymd(new Date(Date.now() - (days - 1) * 864e5)), p_to: ymd(new Date()) }).then(setR).catch(x => setE(x.message)); }, [days]);
  const setLed = async (id: string, status: string) => { await rest(`package_commissions?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }).catch(x => alert(x.message)); led.reload(); };
  const csv = () => { const rows = [['date', 'business', 'base', 'percent', 'commission', 'currency', 'status'], ...(led.rows || []).map(x => [x.created_at.slice(0, 10), x.organizations?.name, x.base_amount, x.percent, x.amount, x.currency, x.status])];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' })); a.download = 'maqaar-package-commissions.csv'; a.click(); };
  const m = (n: number) => money(+n, 'USD');
  return <div className="grid gap-4">
    <div className="flex flex-wrap items-center gap-2">{[7, 30, 90, 365].map(d => <button key={d} onClick={() => setDays(d)} className={cx('rounded-full px-3 py-1.5 text-sm', days === d ? 'bg-navy-900 text-white' : 'border border-brand-200 bg-white')}>{d === 365 ? L('12 months', '12 bilood') : `${d} ${L('days', 'maalmood')}`}</button>)}
      <button onClick={csv} className="ms-auto text-sm font-semibold text-brand-700 underline">CSV</button></div>
    {e && <p className="text-sm text-rose-700">{e}</p>}
    {r && <div className="grid gap-3 sm:grid-cols-4">{([[L('Package sales', 'Iibka xirmooyinka'), m(r.sales)], [L('Maqaar commissions', 'Komishanka Maqaar'), m(r.commission)], [L('Business earnings', 'Dakhliga ganacsiyada'), m(+r.sales - +r.commission)], [L('Refunds', 'Lacag-celin'), m(r.refunds)], [L('Bookings', 'Ballamo'), r.bookings], [L('Completed', 'La dhammeeyay'), r.completed], [L('Gift vouchers', 'Kaararka hadiyadda'), r.vouchers], [L('Outstanding settlements', 'Komishanka aan la bixin'), m(r.outstanding)]] as [string, any][]).map(([l, v]) => <div key={l} className="rounded-2xl border border-brand-100 bg-white p-4"><div className="text-xs text-navy-600">{l}</div><div className="mt-1 text-2xl font-extrabold">{v}</div></div>)}</div>}
    {r?.by_org?.length > 0 && <table className="w-full rounded-2xl bg-white text-sm"><thead><tr className="text-xs text-navy-600"><th className="p-2 text-start">{L('Business', 'Ganacsi')}</th><th className="p-2 text-end">{L('Sales', 'Iib')}</th><th className="p-2 text-end">{L('Commission', 'Komishan')}</th><th className="p-2 text-end">{L('Earnings', 'Dakhli')}</th></tr></thead><tbody className="divide-y divide-brand-50">{r.by_org.map((x: any) => <tr key={x.name}><td className="p-2">{x.name}</td><td className="p-2 text-end">{m(x.sales)}</td><td className="p-2 text-end">{m(x.commission)}</td><td className="p-2 text-end">{m(+x.sales - +x.commission)}</td></tr>)}</tbody></table>}
    <h3 className="font-bold">{L('Package commission ledger', 'Buugga komishanka xirmooyinka')}</h3>
    <ul className="divide-y divide-brand-100 rounded-2xl border border-brand-100 bg-white text-sm">{led.rows?.map(x => <li key={x.id} className="flex flex-wrap items-center gap-3 p-3"><span className="text-navy-600">{dOnly(x.created_at)}</span><span className="flex-1">{x.organizations?.name}</span><span>{x.percent}% × {money(+x.base_amount, x.currency)} = <b>{money(+x.amount, x.currency)}</b></span>
      <select aria-label="Status" className="rounded-full border border-brand-200 px-2 py-1 text-xs" value={x.status} onChange={ev => setLed(x.id, ev.target.value)}>{['due', 'invoiced', 'paid', 'waived'].map(s => <option key={s}>{s}</option>)}</select></li>)}{led.rows?.length === 0 && <li className="p-3 text-navy-600">—</li>}</ul>
    <p className="text-xs text-navy-600">{L('Rates are set in the Commissions tab (type “Package”). Default 10%; a workspace-specific rule overrides it.', 'Heerarka waxaa lagu dejiyaa tab-ka Komishan (nooca “Xirmo”). Caadi ahaan 10%; xeer goob gaar ah ayaa ka horreeya.')}</p>
  </div>;
}
