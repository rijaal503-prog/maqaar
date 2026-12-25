import React, { useEffect, useMemo, useState } from 'react';
import { LuPlus, LuPrinter, LuDownload, LuTrash2 } from 'react-icons/lu';
import { getLang } from '../lib/i18n';
import { href, navigate } from '../lib/router';
import { useAuth } from '../lib/auth';
import { A, cx } from '../components/ui';
import { useDash, L, Card, Badge, Btn, F, inp, Err, Modal, Empty, Table, Stat, dt, dOnly, ymd, rest, rpc, money, useRows , branchQ } from './core';
import { PatientPicker } from './Patients';

interface Item { description: string; qty: number; unit_price: number; service_id?: string | null }
interface Invoice { id: string; number: string; patient_id: string | null; appointment_id: string | null; items: Item[]; subtotal: number; discount: number; total: number; paid: number; currency: string; status: string; issued_at: string; note: string | null; patients?: { full_name: string; phone: string | null } | null }

export default function Billing({ q }: { q: URLSearchParams }) {
  const { perms, branch } = useDash();
  const [tab, setTab] = useState<'invoices' | 'expenses' | 'reports'>(perms.fin ? 'invoices' : 'expenses');
  const invId = q.get('inv'); const isNew = q.get('new') === '1';
  if (invId) return <InvoiceView id={invId} />;
  if (isNew && perms.fin) return <InvoiceForm patientId={q.get('p') || ''} appointmentId={q.get('appt') || ''} />;
  const tabs: [typeof tab, string, boolean][] = [['invoices', L('Invoices & payments', 'Biilal & lacag-bixin'), perms.fin], ['expenses', L('Expenses', 'Kharashka'), perms.expenses], ['reports', L('Reports', 'Warbixinno'), perms.fin || perms.expenses]];
  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-extrabold tracking-tight">{L('Billing', 'Lacagaha')}</h1>
      <div className="flex gap-1" role="tablist">{tabs.filter(t => t[2]).map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cx('rounded-full px-3 py-1.5 text-sm font-medium', tab === k ? 'bg-navy-900 text-white' : 'border border-brand-200 bg-white')}>{l}</button>)}</div>
      {tab === 'invoices' && <Invoices />}
      {tab === 'expenses' && <Expenses />}
      {tab === 'reports' && <Reports />}
    </div>
  );
}

function Invoices() {
  const lang = getLang(); const { org, branch } = useDash();
  const [st, setSt] = useState('');
  const { rows, err } = useRows<Invoice>(`invoices?org_id=eq.${org.id}&select=id,number,total,paid,status,issued_at,currency,patients:patient_id(full_name)&order=issued_at.desc&limit=100${st ? `&status=eq.${st}` : ''}${branch ? `&or=${branchQ('branch_id', branch)}` : ''}`, []);
  return <Card title={L('Invoices', 'Biilasha')} action={<div className="flex gap-2"><select aria-label="Status" className={cx(inp, 'w-auto!')} value={st} onChange={e => setSt(e.target.value)}><option value="">{L('All', 'Dhammaan')}</option>{['unpaid', 'partial', 'paid', 'void', 'refunded'].map(s => <option key={s} value={s}>{s}</option>)}</select><Btn onClick={() => navigate(href(lang, 'dashboard', 'billing', { new: '1' }))}><LuPlus className="size-4" />{L('New invoice', 'Biil cusub')}</Btn></div>}>
    <Err e={err} />
    {rows?.length === 0 && <Empty>{L('No invoices yet.', 'Weli biil ma jiro.')}</Empty>}
    {!!rows?.length && <Table head={[L('Number', 'Lambar'), L('Patient', 'Bukaan'), L('Date', 'Taariikh'), L('Total', 'Wadarta'), L('Paid', 'La bixiyay'), '']}>
      {rows.map(i => <tr key={i.id} className="hover:bg-brand-50/50"><td className="px-2 py-2"><A to={href(lang, 'dashboard', 'billing', { inv: i.id })} className="font-semibold hover:text-brand-700">{i.number}</A></td><td className="px-2 py-2">{i.patients?.full_name || '—'}</td><td className="px-2 py-2 text-navy-600">{dOnly(i.issued_at)}</td><td className="px-2 py-2 tabular-nums">{money(i.total, i.currency)}</td><td className="px-2 py-2 tabular-nums">{money(i.paid, i.currency)}</td><td className="px-2 py-2"><Badge s={i.status} /></td></tr>)}
    </Table>}
  </Card>;
}

function InvoiceForm({ patientId, appointmentId }: { patientId: string; appointmentId: string }) {
  const lang = getLang(); const { org, branch } = useDash();
  const services = useRows<any>(`services?org_id=eq.${org.id}&active=eq.true&select=id,name,price&order=name.asc`);
  const [p, setP] = useState(patientId); const [items, setItems] = useState<Item[]>([{ description: '', qty: 1, unit_price: 0 }]);
  const [discount, setDiscount] = useState(0); const [note, setNote] = useState(''); const [e, setE] = useState(''); const [busy, setBusy] = useState(false);
  const subtotal = items.reduce((s, i) => s + (Number(i.qty) || 0) * (Number(i.unit_price) || 0), 0);
  const total = Math.max(0, subtotal - (Number(discount) || 0));
  const up = (k: number, patch: Partial<Item>) => setItems(items.map((x, j) => j === k ? { ...x, ...patch } : x));
  const save = async (ev: React.FormEvent) => {
    ev.preventDefault(); const it = items.filter(i => i.description.trim() && i.qty > 0); if (!it.length) return setE(L('Add at least one line', 'Ku dar ugu yaraan hal sadar'));
    setBusy(true); setE('');
    try { const r = await rest<Invoice[]>('invoices', { method: 'POST', body: JSON.stringify({ org_id: org.id, branch_id: branch || null, patient_id: p || null, appointment_id: appointmentId || null, items: it.map(i => ({ ...i, qty: +i.qty, unit_price: +i.unit_price })), subtotal, discount: +discount || 0, total, currency: org.currency, note: note || null }), headers: { Prefer: 'return=representation' } });
      navigate(href(lang, 'dashboard', 'billing', { inv: r[0].id }), true); } catch (x) { setE((x as Error).message); } finally { setBusy(false); }
  };
  return <Card title={L('New invoice', 'Biil cusub')}><form className="grid gap-3" onSubmit={save}>
    <PatientPicker value={p} onChange={setP} />
    <div className="grid gap-2">{items.map((it, k) => <div key={k} className="grid grid-cols-12 gap-2">
      <div className="col-span-12 sm:col-span-6"><input list="svc" className={inp} placeholder={L('Service or item', 'Adeeg ama alaab')} value={it.description} onChange={e => { const s = services.rows?.find(x => x.name === e.target.value); up(k, { description: e.target.value, ...(s ? { unit_price: Number(s.price), service_id: s.id } : {}) }); }} /></div>
      <input type="number" min={1} step="1" aria-label="Qty" className={cx(inp, 'col-span-3 sm:col-span-2')} value={it.qty} onChange={e => up(k, { qty: +e.target.value })} />
      <input type="number" min={0} step="0.01" aria-label="Price" className={cx(inp, 'col-span-6 sm:col-span-3')} value={it.unit_price} onChange={e => up(k, { unit_price: +e.target.value })} />
      <button type="button" onClick={() => setItems(items.filter((_, j) => j !== k))} className="col-span-3 rounded-full text-rose-600 sm:col-span-1" aria-label="Remove"><LuTrash2 className="mx-auto size-4" /></button>
    </div>)}</div>
    <datalist id="svc">{services.rows?.map(s => <option key={s.id} value={s.name} />)}</datalist>
    <button type="button" onClick={() => setItems([...items, { description: '', qty: 1, unit_price: 0 }])} className="justify-self-start text-sm font-semibold text-brand-700">+ {L('Add line', 'Ku dar sadar')}</button>
    <div className="grid gap-2 sm:grid-cols-3">
      <F label={L('Discount', 'Dhimis')}><input type="number" min={0} step="0.01" className={inp} value={discount} onChange={e => setDiscount(+e.target.value)} /></F>
      <F label={L('Note', 'Qoraal')} className="sm:col-span-2"><input className={inp} value={note} onChange={e => setNote(e.target.value)} /></F>
    </div>
    <p className="text-end text-lg">{L('Total', 'Wadarta')}: <b>{money(total, org.currency)}</b></p>
    <Err e={e} /><Btn disabled={busy}>{L('Create invoice', 'Samee biilka')}</Btn>
  </form></Card>;
}

function InvoiceView({ id }: { id: string }) {
  const lang = getLang(); const { org, branch } = useDash(); const auth = useAuth();
  const [inv, setInv] = useState<Invoice | null>(null); const [e, setE] = useState('');
  const pays = useRows<any>(`payments?invoice_id=eq.${id}&select=id,amount,currency,method,kind,note,created_at&order=created_at.asc`);
  const methods = useRows<any>(`payment_methods?org_id=eq.${org.id}&active=eq.true&select=code,label`);
  const [f, setF] = useState({ amount: '', method: 'cash', note: '', kind: 'payment' }); const [busy, setBusy] = useState(false);
  const load = () => rest<Invoice[]>(`invoices?id=eq.${id}&select=*,patients:patient_id(full_name,phone)`).then(r => { setInv(r[0] || null); if (r[0]) setF(x => ({ ...x, amount: String(Math.max(0, r[0].total - r[0].paid)) })); }).catch(x => setE(x.message));
  useEffect(() => { load(); }, [id]);
  if (e) return <Err e={e} />; if (!inv) return <p>…</p>;
  const due = Math.max(0, inv.total - inv.paid);
  const record = async (ev: React.FormEvent) => {
    ev.preventDefault(); const amt = Number(f.amount); if (!(amt > 0)) return;
    if (f.kind === 'refund' && amt > inv.paid) return setE(L('Refund is larger than what was paid.', 'Lacagta la celinayo way ka badan tahay tii la bixiyay.'));
    setBusy(true); setE('');
    try { await rest('payments', { method: 'POST', body: JSON.stringify({ org_id: org.id, invoice_id: inv.id, appointment_id: inv.appointment_id, patient_record_id: inv.patient_id, amount: amt, currency: inv.currency, method: f.method, kind: f.kind, status: 'paid', received_by: auth.session!.user.id, note: f.note || null }) });
      await load(); pays.reload(); setF(x => ({ ...x, note: '' })); } catch (x) { setE((x as Error).message); } finally { setBusy(false); }
  };
  const voidIt = async () => { if (!window.confirm(L('Void this invoice?', 'Ma burinaysaa biilkan?'))) return; try { await rest(`invoices?id=eq.${inv.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'void' }) }); load(); } catch (x) { setE((x as Error).message); } };
  const print = () => {
    const w = window.open('', '_blank', 'width=720,height=900'); if (!w) return;
    const esc = (s: unknown) => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!));
    w.document.write(`<!doctype html><title>${esc(inv.number)}</title><body style="font-family:system-ui;padding:32px;color:#1F2428;max-width:640px"><h2 style="margin:0">${esc(org.name)}</h2><p style="color:#545E66;margin:4px 0 24px">${esc(org.phone || '')} ${esc(org.email || '')}</p><p><b>${esc(inv.number)}</b> · ${new Date(inv.issued_at).toLocaleDateString()}<br>${esc(inv.patients?.full_name || '')}</p><table style="width:100%;border-collapse:collapse"><tr style="text-align:left;border-bottom:1px solid #ccc"><th>Item</th><th>Qty</th><th style="text-align:right">Amount</th></tr>${inv.items.map(i => `<tr><td>${esc(i.description)}</td><td>${esc(i.qty)}</td><td style="text-align:right">${esc(money(i.qty * i.unit_price, inv.currency))}</td></tr>`).join('')}</table><p style="text-align:right">Discount: ${esc(money(inv.discount, inv.currency))}<br><b>Total: ${esc(money(inv.total, inv.currency))}</b><br>Paid: ${esc(money(inv.paid, inv.currency))}<br>Balance: ${esc(money(due, inv.currency))}</p>${(pays.rows || []).map((p: any) => `<div style="font-size:12px;color:#545E66">${new Date(p.created_at).toLocaleString()} · ${esc(p.kind)} · ${esc(p.method)} · ${esc(money(p.amount, p.currency))}</div>`).join('')}<p style="margin-top:32px;font-size:12px;color:#545E66">Thank you · Maqaar.com</p><script>print()</script></body>`);
    w.document.close();
  };
  return <div className="grid gap-4">
    <A to={href(lang, 'dashboard', 'billing')} className="text-sm text-navy-600 hover:underline">← {L('Invoices', 'Biilasha')}</A>
    <Card title={<span className="flex items-center gap-2">{inv.number} <Badge s={inv.status} /></span>} action={<div className="flex gap-2"><Btn kind="ghost" onClick={print}><LuPrinter className="size-4" />{L('Print receipt', 'Daabac rasiidka')}</Btn>{inv.status === 'unpaid' && <Btn kind="danger" onClick={voidIt}>{L('Void', 'Buri')}</Btn>}</div>}>
      <p className="text-sm">{inv.patients?.full_name} <span className="text-navy-600">· {dt(inv.issued_at)}</span></p>
      <Table head={[L('Item', 'Shay'), L('Qty', 'Tiro'), L('Price', 'Qiime'), L('Amount', 'Lacag')]}>{inv.items.map((i, k) => <tr key={k}><td className="px-2 py-2">{i.description}</td><td className="px-2 py-2">{i.qty}</td><td className="px-2 py-2 tabular-nums">{money(i.unit_price, inv.currency)}</td><td className="px-2 py-2 tabular-nums">{money(i.qty * i.unit_price, inv.currency)}</td></tr>)}</Table>
      <div className="mt-3 grid justify-end gap-1 text-end text-sm"><span>{L('Discount', 'Dhimis')}: {money(inv.discount, inv.currency)}</span><span className="text-lg">{L('Total', 'Wadarta')}: <b>{money(inv.total, inv.currency)}</b></span><span>{L('Paid', 'La bixiyay')}: {money(inv.paid, inv.currency)}</span><span className={due > 0 ? 'font-bold text-rose-700' : 'text-ok-600'}>{L('Balance', 'Haraaga')}: {money(due, inv.currency)}</span></div>
    </Card>
    <Card title={L('Payments', 'Lacag-bixinnada')}>
      {pays.rows?.length === 0 && <Empty>—</Empty>}
      <ul className="divide-y divide-brand-50 text-sm">{pays.rows?.map((p: any) => <li key={p.id} className="flex gap-3 py-2"><span className="text-navy-600">{dt(p.created_at)}</span><span>{methods.rows?.find(m => m.code === p.method)?.label || p.method}</span>{p.kind === 'refund' && <Badge s="refunded" />}<span className="ms-auto tabular-nums">{p.kind === 'refund' ? '−' : ''}{money(p.amount, p.currency)}</span></li>)}</ul>
      {inv.status !== 'void' && <form className="mt-4 grid gap-2 sm:grid-cols-5" onSubmit={record}>
        <select aria-label="Type" className={inp} value={f.kind} onChange={e => setF({ ...f, kind: e.target.value })}><option value="payment">{L('Payment', 'Lacag-bixin')}</option><option value="refund">{L('Refund', 'Celin')}</option></select>
        <input type="number" min={0.01} step="0.01" required aria-label="Amount" className={inp} value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} />
        <select aria-label="Method" className={inp} value={f.method} onChange={e => setF({ ...f, method: e.target.value })}>{methods.rows?.map(m => <option key={m.code} value={m.code}>{m.label}</option>)}</select>
        <input aria-label="Note" placeholder={L('Reference / note', 'Tixraac / qoraal')} className={inp} value={f.note} onChange={e => setF({ ...f, note: e.target.value })} />
        <Btn disabled={busy}>{L('Record', 'Diiwaangeli')}</Btn>
      </form>}
      <p className="mt-2 text-xs text-navy-600">{L('Record a payment only after you have received it (cash in hand or EVC/ZAAD/Sahal confirmation). Payments cannot be edited; use a refund to correct.', 'Diiwaangeli lacag-bixinta oo keliya marka aad hesho (lacag gacanta ah ama xaqiijinta EVC/ZAAD/Sahal). Lacag-bixinta lama beddeli karo; sixitaan ahaan isticmaal celin.')}</p>
      <Err e={e} />
    </Card>
  </div>;
}

function Expenses() {
  const { org, branch } = useDash();
  const { rows, err, reload } = useRows<any>(`expenses?org_id=eq.${org.id}&select=*&order=spent_on.desc&limit=200`);
  const [f, setF] = useState({ category: 'supplies', amount: '', spent_on: ymd(new Date()), vendor: '', note: '' }); const [e, setE] = useState('');
  const cats: [string, string][] = [['rent', L('Rent', 'Kiro')], ['salaries', L('Salaries', 'Mushaar')], ['supplies', L('Supplies', 'Agab')], ['equipment', L('Equipment', 'Qalab')], ['utilities', L('Utilities', 'Koronto / biyo / internet')], ['marketing', L('Marketing', 'Xayeysiis')], ['other', L('Other', 'Kale')]];
  const add = async (ev: React.FormEvent) => { ev.preventDefault(); try { await rest('expenses', { method: 'POST', body: JSON.stringify({ ...f, amount: +f.amount, org_id: org.id, currency: org.currency, vendor: f.vendor || null, note: f.note || null }) }); setF({ ...f, amount: '', vendor: '', note: '' }); reload(); } catch (x) { setE((x as Error).message); } };
  return <Card title={L('Expenses', 'Kharashka')}>
    <form className="mb-4 grid gap-2 sm:grid-cols-6" onSubmit={add}>
      <select aria-label="Category" className={inp} value={f.category} onChange={e => setF({ ...f, category: e.target.value })}>{cats.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
      <input type="number" min={0.01} step="0.01" required aria-label="Amount" placeholder={L('Amount', 'Lacag')} className={inp} value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} />
      <input type="date" aria-label="Date" className={inp} value={f.spent_on} onChange={e => setF({ ...f, spent_on: e.target.value })} />
      <input aria-label="Vendor" placeholder={L('Paid to', 'Loo bixiyay')} className={inp} value={f.vendor} onChange={e => setF({ ...f, vendor: e.target.value })} />
      <input aria-label="Note" placeholder={L('Note', 'Qoraal')} className={inp} value={f.note} onChange={e => setF({ ...f, note: e.target.value })} />
      <Btn>{L('Add', 'Ku dar')}</Btn>
    </form>
    <Err e={err || e} />
    {rows?.length === 0 && <Empty>—</Empty>}
    {!!rows?.length && <Table head={[L('Date', 'Taariikh'), L('Category', 'Nooca'), L('Paid to', 'Loo bixiyay'), L('Amount', 'Lacag')]}>{rows.map(x => <tr key={x.id}><td className="px-2 py-2">{dOnly(x.spent_on)}</td><td className="px-2 py-2">{cats.find(c => c[0] === x.category)?.[1] || x.category}</td><td className="px-2 py-2">{x.vendor} <span className="text-navy-600">{x.note}</span></td><td className="px-2 py-2 tabular-nums">{money(x.amount, x.currency)}</td></tr>)}</Table>}
  </Card>;
}

function Reports() {
  const { org, perms, branch } = useDash();
  const today = ymd(new Date());
  const [from, setFrom] = useState(today.slice(0, 8) + '01'); const [to, setTo] = useState(today);
  const [r, setR] = useState<any>(null); const [e, setE] = useState('');
  useEffect(() => { setR(null); rpc('org_report', { p_org: org.id, p_from: from, p_to: to }).then(setR).catch(x => setE(x.message)); }, [from, to, org.id]);
  const days: { day: string; amount: number }[] = r?.revenue_by_day || [];
  const max = Math.max(1, ...days.map(d => Number(d.amount)));
  const appts = r?.appointments || {}; const tot = Object.values(appts).reduce((s: number, n: any) => s + Number(n), 0) as number;
  const csv = () => {
    const lines = [['Metric', 'Value'], ['From', from], ['To', to], ['Revenue', r.revenue], ['Expenses', r.expenses], ['Profit', r.revenue - r.expenses], ['Unpaid invoices', r.unpaid], ['New patients', r.new_patients],
      ...Object.entries(appts).map(([k, v]) => [`Appointments ${k}`, v]), ...Object.entries(r.revenue_by_method || {}).map(([k, v]) => [`Revenue ${k}`, v]), ...days.map(d => [`Revenue ${d.day}`, d.amount]), ...(r.top_services || []).map((s: any) => [`Service ${s.name}`, s.amount])];
    const blob = new Blob([lines.map(l => l.map(x => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `maqaar-report-${from}-${to}.csv`; a.click();
  };
  return <div className="grid gap-4">
    <Card><div className="flex flex-wrap items-end gap-2"><F label={L('From', 'Laga bilaabo')}><input type="date" className={inp} value={from} onChange={e => setFrom(e.target.value)} /></F><F label={L('To', 'Ilaa')}><input type="date" className={inp} value={to} onChange={e => setTo(e.target.value)} /></F>{r && <Btn kind="ghost" onClick={csv}><LuDownload className="size-4" />CSV</Btn>}</div></Card>
    <Err e={e} />
    {r && <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {perms.fin && <Stat label={L('Revenue', 'Dakhli')} value={money(r.revenue, org.currency)} />}
        {perms.expenses && <Stat label={L('Expenses', 'Kharash')} value={money(r.expenses, org.currency)} />}
        {perms.expenses && <Stat label={L('Profit', 'Faa’iido')} value={money(r.revenue - r.expenses, org.currency)} />}
        {perms.fin && <Stat label={L('Unpaid invoices', 'Biilal aan la bixin')} value={money(r.unpaid, org.currency)} />}
        <Stat label={L('Appointments', 'Ballamo')} value={tot} hint={`${appts.completed || 0} ${L('completed', 'la dhammeeyay')}`} />
        <Stat label={L('No-show rate', 'Heerka aan iman')} value={tot ? `${Math.round(100 * (appts.no_show || 0) / tot)}%` : '—'} />
        <Stat label={L('Cancelled', 'La baajiyay')} value={appts.cancelled || 0} />
        <Stat label={L('New patients', 'Bukaanno cusub')} value={r.new_patients} />
      </div>
      {perms.fin && <Card title={L('Revenue per day', 'Dakhliga maalin kasta')}>
        {days.length === 0 ? <Empty>—</Empty> : <div className="flex h-40 items-end gap-1" role="img" aria-label="Revenue per day">{days.map(d => <div key={d.day} className="group relative flex-1"><div className="w-full rounded-t bg-brand-500" style={{ height: `${(Number(d.amount) / max) * 150}px` }} /><span className="pointer-events-none absolute -top-6 start-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-navy-900 px-1.5 py-0.5 text-[10px] text-white group-hover:block">{d.day.slice(5)} · {money(d.amount, org.currency)}</span></div>)}</div>}
      </Card>}
      <div className="grid gap-4 md:grid-cols-2">
        {perms.fin && <Card title={L('By payment method', 'Habka lacag-bixinta')}><ul className="text-sm">{Object.entries(r.revenue_by_method || {}).map(([k, v]) => <li key={k} className="flex justify-between py-1"><span>{k}</span><b className="tabular-nums">{money(v as number, org.currency)}</b></li>)}</ul></Card>}
        {perms.fin && <Card title={L('Top services', 'Adeegyada ugu badan')}><ul className="text-sm">{(r.top_services || []).map((s: any) => <li key={s.name} className="flex justify-between py-1"><span>{s.name} <span className="text-navy-600">×{s.qty}</span></span><b className="tabular-nums">{money(s.amount, org.currency)}</b></li>)}</ul></Card>}
        <Card title={L('By doctor', 'Dhakhtar kasta')}><ul className="text-sm">{(r.by_doctor || []).map((s: any) => <li key={s.name} className="flex justify-between py-1"><span>{s.name}</span><span>{s.completed}/{s.total}</span></li>)}</ul></Card>
      </div>
    </>}
  </div>;
}
