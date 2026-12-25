import React, { useMemo, useState } from 'react';
import { LuPlus, LuTriangleAlert } from 'react-icons/lu';
import { cx } from '../components/ui';
import { useDash, L, Card, Btn, F, inp, Err, Modal, Empty, Table, Stat, dOnly, rest, money, useRows } from './core';

const CATS: [string, string, string][] = [['skincare', 'Skincare', 'Daryeel maqaar'], ['medicine', 'Medicines', 'Daawooyin'], ['cream', 'Creams & ointments', 'Kareemo & marmarsiinyo'], ['serum', 'Serums', 'Serum'], ['sunscreen', 'Sunscreens', 'Ka-hortag qorraxeed'], ['equipment', 'Medical equipment', 'Qalab caafimaad'], ['supplies', 'Medical supplies', 'Agab caafimaad'], ['beauty', 'Beauty products', 'Alaab qurxin']];
const MOVES: [string, string, string, number][] = [['purchase', 'Purchase / received', 'Iibsasho / la helay', 1], ['sale', 'Sold', 'La iibiyay', -1], ['use', 'Used in treatment', 'Daaweyn lagu isticmaalay', -1], ['expired', 'Expired / damaged', 'Dhacay / waxyeeloobay', -1], ['return', 'Returned', 'La soo celiyay', 1], ['adjust', 'Stock count correction', 'Sixitaanka tirada', 0]];

export default function Inventory() {
  const { org, perms } = useDash();
  const canManage = ['owner', 'admin', 'manager', 'pharmacist'].includes(useDash().role);
  const items = useRows<any>(`inventory_items?org_id=eq.${org.id}&select=*,suppliers(name)&order=name.asc`);
  const stock = useRows<any>(`inventory_stock?org_id=eq.${org.id}&select=*`);
  const sup = useRows<any>(`suppliers?org_id=eq.${org.id}&select=*&order=name.asc`);
  const [itemOpen, setItemOpen] = useState<any | null | undefined>(undefined); const [mv, setMv] = useState<any | null>(null); const [supOpen, setSupOpen] = useState(false);
  const [cat, setCat] = useState(''); const [s, setS] = useState('');
  const soon = new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
  const rows = useMemo(() => (items.rows || []).map(i => ({ ...i, st: stock.rows?.find(x => x.item_id === i.id) })).filter(i => (!cat || i.category === cat) && (!s || `${i.name} ${i.sku || ''} ${i.barcode || ''}`.toLowerCase().includes(s.toLowerCase()))), [items.rows, stock.rows, cat, s]);
  const low = rows.filter(i => i.active && Number(i.st?.qty || 0) <= Number(i.reorder_level));
  const exp = rows.filter(i => i.st?.next_expiry && i.st.next_expiry <= soon);
  const value = rows.reduce((t, i) => t + Number(i.st?.qty || 0) * Number(i.cost_price || 0), 0);
  const reload = () => { items.reload(); stock.reload(); };
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-extrabold tracking-tight">{L('Inventory', 'Bakhaarka')}</h1>
        {canManage && <div className="flex gap-2"><Btn kind="ghost" onClick={() => setSupOpen(true)}>{L('Suppliers', 'Alaab-keenayaasha')}</Btn><Btn onClick={() => setItemOpen(null)}><LuPlus className="size-4" />{L('New item', 'Alaab cusub')}</Btn></div>}</div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label={L('Items', 'Alaabta')} value={rows.length} />
        <Stat label={L('Low stock', 'Yaraatay')} value={low.length} />
        <Stat label={L('Expiring in 60 days', 'Dhacaya 60 maalmood gudahood')} value={exp.length} />
        {perms.inv && <Stat label={L('Stock value (cost)', 'Qiimaha bakhaarka')} value={money(value, org.currency)} />}
      </div>
      {(low.length > 0 || exp.length > 0) && <Card><ul className="grid gap-1 text-sm">{low.map(i => <li key={'l' + i.id} className="flex items-center gap-2 text-warn-700"><LuTriangleAlert className="size-4" />{i.name}: {Number(i.st?.qty || 0)} {i.unit} ({L('reorder at', 'dalbo marka')} {i.reorder_level})</li>)}{exp.map(i => <li key={'e' + i.id} className="flex items-center gap-2 text-rose-700"><LuTriangleAlert className="size-4" />{i.name}: {L('expires', 'wuxuu dhacayaa')} {dOnly(i.st.next_expiry)}</li>)}</ul></Card>}
      <Card>
        <div className="mb-3 flex flex-wrap gap-2"><input className={cx(inp, 'max-w-xs')} placeholder={L('Search name, SKU or barcode', 'Raadi magac, SKU ama barcode')} value={s} onChange={e => setS(e.target.value)} /><select aria-label="Category" className={cx(inp, 'w-auto!')} value={cat} onChange={e => setCat(e.target.value)}><option value="">{L('All categories', 'Dhammaan')}</option>{CATS.map(([k, en, so]) => <option key={k} value={k}>{L(en, so)}</option>)}</select></div>
        <Err e={items.err || stock.err} />
        {rows.length === 0 && <Empty>{L('No items yet.', 'Weli alaab ma jirto.')}</Empty>}
        {rows.length > 0 && <Table head={[L('Item', 'Alaab'), L('Category', 'Nooca'), L('In stock', 'Bakhaarka'), L('Next expiry', 'Dhicitaanka'), L('Sale price', 'Qiimaha iibka'), '']}>
          {rows.map(i => { const q = Number(i.st?.qty || 0); return <tr key={i.id} className={cx(!i.active && 'opacity-50')}>
            <td className="px-2 py-2"><b>{i.name}</b><div className="text-xs text-navy-600">{[i.sku, i.barcode, i.suppliers?.name].filter(Boolean).join(' · ')}</div></td>
            <td className="px-2 py-2">{L(CATS.find(c => c[0] === i.category)?.[1] || i.category, CATS.find(c => c[0] === i.category)?.[2] || i.category)}</td>
            <td className={cx('px-2 py-2 font-semibold tabular-nums', q <= Number(i.reorder_level) && 'text-warn-700')}>{q} {i.unit}</td>
            <td className={cx('px-2 py-2', i.st?.next_expiry && i.st.next_expiry <= soon && 'text-rose-700')}>{i.st?.next_expiry ? dOnly(i.st.next_expiry) : '—'}</td>
            <td className="px-2 py-2 tabular-nums">{i.sale_price != null ? money(i.sale_price, org.currency) : '—'}</td>
            <td className="px-2 py-2 text-end"><div className="flex justify-end gap-1"><Btn kind="soft" onClick={() => setMv(i)}>{L('Stock', 'Bakhaar')}</Btn>{canManage && <Btn kind="ghost" onClick={() => setItemOpen(i)}>{L('Edit', 'Beddel')}</Btn>}</div></td>
          </tr>; })}
        </Table>}
      </Card>
      {itemOpen !== undefined && <ItemForm item={itemOpen} suppliers={sup.rows || []} onClose={() => setItemOpen(undefined)} onSaved={() => { setItemOpen(undefined); reload(); }} />}
      {mv && <MoveForm item={mv} canManage={canManage} onClose={() => setMv(null)} onSaved={() => { setMv(null); reload(); }} />}
      {supOpen && <Suppliers rows={sup.rows || []} reload={sup.reload} onClose={() => setSupOpen(false)} />}
    </div>
  );
}

function ItemForm({ item, suppliers, onClose, onSaved }: { item: any | null; suppliers: any[]; onClose: () => void; onSaved: () => void }) {
  const { org } = useDash();
  const [f, setF] = useState({ name: item?.name || '', category: item?.category || 'skincare', sku: item?.sku || '', barcode: item?.barcode || '', unit: item?.unit || 'pcs', sale_price: item?.sale_price ?? '', cost_price: item?.cost_price ?? '', reorder_level: item?.reorder_level ?? 0, supplier_id: item?.supplier_id || '', active: item?.active ?? true });
  const [e, setE] = useState('');
  const save = async (ev: React.FormEvent) => { ev.preventDefault(); const row = { ...f, sku: f.sku || null, barcode: f.barcode || null, sale_price: f.sale_price === '' ? null : +f.sale_price, cost_price: f.cost_price === '' ? null : +f.cost_price, reorder_level: +f.reorder_level || 0, supplier_id: f.supplier_id || null };
    try { await rest(item ? `inventory_items?id=eq.${item.id}` : 'inventory_items', { method: item ? 'PATCH' : 'POST', body: JSON.stringify(item ? row : { ...row, org_id: org.id }) }); onSaved(); } catch (x) { setE((x as Error).message); } };
  return <Modal title={item ? L('Edit item', 'Beddel alaabta') : L('New item', 'Alaab cusub')} onClose={onClose}><form className="grid gap-3 sm:grid-cols-2" onSubmit={save}>
    <F label={L('Name', 'Magac')} className="sm:col-span-2"><input required className={inp} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></F>
    <F label={L('Category', 'Nooca')}><select className={inp} value={f.category} onChange={e => setF({ ...f, category: e.target.value })}>{CATS.map(([k, en, so]) => <option key={k} value={k}>{L(en, so)}</option>)}</select></F>
    <F label={L('Unit', 'Halbeeg')}><input className={inp} value={f.unit} onChange={e => setF({ ...f, unit: e.target.value })} /></F>
    <F label="SKU"><input className={inp} value={f.sku} onChange={e => setF({ ...f, sku: e.target.value })} /></F>
    <F label="Barcode"><input className={inp} inputMode="numeric" value={f.barcode} onChange={e => setF({ ...f, barcode: e.target.value })} /></F>
    <F label={L('Cost price', 'Qiimaha iibsiga')}><input type="number" min={0} step="0.01" className={inp} value={f.cost_price} onChange={e => setF({ ...f, cost_price: e.target.value })} /></F>
    <F label={L('Sale price', 'Qiimaha iibka')}><input type="number" min={0} step="0.01" className={inp} value={f.sale_price} onChange={e => setF({ ...f, sale_price: e.target.value })} /></F>
    <F label={L('Reorder when stock reaches', 'Dalbo marka tiradu gaarto')}><input type="number" min={0} className={inp} value={f.reorder_level} onChange={e => setF({ ...f, reorder_level: +e.target.value })} /></F>
    <F label={L('Supplier', 'Alaab-keene')}><select className={inp} value={f.supplier_id} onChange={e => setF({ ...f, supplier_id: e.target.value })}><option value="">—</option>{suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></F>
    <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" className="size-4 accent-brand-600" checked={f.active} onChange={e => setF({ ...f, active: e.target.checked })} />{L('Active', 'Firfircoon')}</label>
    <div className="sm:col-span-2"><Err e={e} /></div><Btn className="sm:col-span-2">{L('Save', 'Kaydi')}</Btn>
  </form></Modal>;
}

function MoveForm({ item, canManage, onClose, onSaved }: { item: any; canManage: boolean; onClose: () => void; onSaved: () => void }) {
  const { org } = useDash();
  const allowed = MOVES.filter(m => canManage || ['sale', 'use'].includes(m[0]));
  const [f, setF] = useState({ type: allowed[0][0], qty: '', batch: '', expires_on: '', unit_cost: item.cost_price ?? '', unit_price: item.sale_price ?? '', ref: '' });
  const hist = useRows<any>(`stock_movements?item_id=eq.${item.id}&select=*&order=created_at.desc&limit=20`);
  const [e, setE] = useState('');
  const sign = MOVES.find(m => m[0] === f.type)![3];
  const save = async (ev: React.FormEvent) => {
    ev.preventDefault(); let q = Number(f.qty); if (!q) return; if (sign === -1) q = -Math.abs(q); if (sign === 1) q = Math.abs(q);
    try { await rest('stock_movements', { method: 'POST', body: JSON.stringify({ org_id: org.id, item_id: item.id, qty: q, type: f.type, batch: f.batch || null, expires_on: f.expires_on || null, unit_cost: f.unit_cost === '' ? null : +f.unit_cost, unit_price: f.unit_price === '' ? null : +f.unit_price, ref: f.ref || null }) }); onSaved(); } catch (x) { setE((x as Error).message); } };
  return <Modal title={`${item.name}`} onClose={onClose}><form className="grid gap-3 sm:grid-cols-2" onSubmit={save}>
    <F label={L('Movement', 'Dhaqdhaqaaq')} className="sm:col-span-2"><select className={inp} value={f.type} onChange={e => setF({ ...f, type: e.target.value })}>{allowed.map(([k, en, so]) => <option key={k} value={k}>{L(en, so)}</option>)}</select></F>
    <F label={sign === 0 ? L('Change (+/−)', 'Isbeddel (+/−)') : L('Quantity', 'Tiro')}><input type="number" step="any" required className={inp} value={f.qty} onChange={e => setF({ ...f, qty: e.target.value })} /></F>
    {f.type === 'purchase' && <><F label={L('Batch', 'Dufcad')}><input className={inp} value={f.batch} onChange={e => setF({ ...f, batch: e.target.value })} /></F><F label={L('Expiry date', 'Taariikhda dhicitaanka')}><input type="date" className={inp} value={f.expires_on} onChange={e => setF({ ...f, expires_on: e.target.value })} /></F><F label={L('Unit cost', 'Qiimaha halkii')}><input type="number" step="0.01" className={inp} value={f.unit_cost} onChange={e => setF({ ...f, unit_cost: e.target.value })} /></F></>}
    {f.type === 'sale' && <F label={L('Unit price', 'Qiimaha halkii')}><input type="number" step="0.01" className={inp} value={f.unit_price} onChange={e => setF({ ...f, unit_price: e.target.value })} /></F>}
    <F label={L('Reference', 'Tixraac')} className="sm:col-span-2"><input className={inp} value={f.ref} onChange={e => setF({ ...f, ref: e.target.value })} /></F>
    <div className="sm:col-span-2"><Err e={e} /></div><Btn className="sm:col-span-2">{L('Save', 'Kaydi')}</Btn>
  </form>
  <h3 className="mt-5 text-sm font-bold">{L('History', 'Taariikhda')}</h3>
  <ul className="mt-1 max-h-48 divide-y divide-brand-50 overflow-y-auto text-xs">{hist.rows?.map(m => <li key={m.id} className="flex justify-between py-1.5"><span>{dOnly(m.created_at)} · {L(MOVES.find(x => x[0] === m.type)?.[1] || m.type, MOVES.find(x => x[0] === m.type)?.[2] || m.type)}{m.batch ? ` · ${m.batch}` : ''}</span><b className={Number(m.qty) < 0 ? 'text-rose-700' : 'text-ok-600'}>{Number(m.qty) > 0 ? '+' : ''}{m.qty}</b></li>)}</ul>
  </Modal>;
}

function Suppliers({ rows, reload, onClose }: { rows: any[]; reload: () => void; onClose: () => void }) {
  const { org } = useDash(); const [f, setF] = useState({ name: '', phone: '', email: '' }); const [e, setE] = useState('');
  const add = async (ev: React.FormEvent) => { ev.preventDefault(); try { await rest('suppliers', { method: 'POST', body: JSON.stringify({ ...f, org_id: org.id, phone: f.phone || null, email: f.email || null }) }); setF({ name: '', phone: '', email: '' }); reload(); } catch (x) { setE((x as Error).message); } };
  return <Modal title={L('Suppliers', 'Alaab-keenayaasha')} onClose={onClose}>
    <ul className="mb-4 divide-y divide-brand-50 text-sm">{rows.map(s => <li key={s.id} className="py-2"><b>{s.name}</b> <span className="text-navy-600" dir="ltr">{s.phone} {s.email}</span></li>)}{rows.length === 0 && <li className="py-2 text-navy-600">—</li>}</ul>
    <form className="grid gap-2 sm:grid-cols-4" onSubmit={add}><input required placeholder={L('Name', 'Magac')} className={inp} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /><input placeholder={L('Phone', 'Telefoon')} className={inp} value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /><input placeholder="Email" className={inp} value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /><Btn>{L('Add', 'Ku dar')}</Btn></form>
    <Err e={e} />
  </Modal>;
}
