import React, { useState } from 'react';
import { LuPlus } from 'react-icons/lu';
import { cx } from '../components/ui';
import { useDash, L, Card, Btn, F, inp, Err, Modal, Empty, Table, Badge, rest, money, useRows } from './core';

export const SERVICE_CATS: [string, string, string][] = [
  ['consultation', 'Dermatology consultation', 'La-tashi maqaar'], ['medical', 'Medical treatment', 'Daaweyn caafimaad'], ['hair', 'Hair & scalp / restoration', 'Timaha & madaxa'],
  ['laser', 'Laser', 'Laysar'], ['peel', 'Chemical peel', 'Diirka kiimikada'], ['microneedling', 'Microneedling', 'Microneedling'], ['facial', 'Facial / cleansing', 'Nadiifinta wajiga'],
  ['scar', 'Scar & pigmentation', 'Nabarro & midab'], ['hair_removal', 'Hair removal', 'Ka saarista timaha'], ['tightening', 'Skin tightening / rejuvenation', 'Adkeynta / dib-u-cusboonaysiinta maqaarka'], ['cosmetic', 'Cosmetic dermatology', 'Maqaarka quruxda'], ['other', 'Other', 'Kale'],
];

export default function Services() {
  const { org, perms } = useDash();
  const { rows, err, reload } = useRows<any>(`services?org_id=eq.${org.id}&select=*&order=category.asc,name.asc`);
  const [open, setOpen] = useState<any | null | undefined>(undefined);
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-extrabold tracking-tight">{L('Services & packages', 'Adeegyada & xirmooyinka')}</h1>{perms.mgmt && <Btn onClick={() => setOpen(null)}><LuPlus className="size-4" />{L('New service', 'Adeeg cusub')}</Btn>}</div>
      <Card>
        <Err e={err} />
        {rows?.length === 0 && <Empty>{L('No services yet. Add your consultations and treatments with prices; they are used for invoices and packages.', 'Weli adeeg ma jiro. Ku dar la-tashiyadaada iyo daaweyntaada iyo qiimahooda; waxaa loo isticmaalaa biilasha iyo xirmooyinka.')}</Empty>}
        {!!rows?.length && <Table head={[L('Service', 'Adeeg'), L('Category', 'Nooca'), L('Price', 'Qiime'), L('Duration', 'Muddo'), L('Sessions', 'Fadhiyo'), '']}>
          {rows.map(s => <tr key={s.id} className={cx(!s.active && 'opacity-50')}><td className="px-2 py-2"><b>{s.name}</b>{s.description && <div className="text-xs text-navy-600">{s.description}</div>}</td><td className="px-2 py-2">{(() => { const c = SERVICE_CATS.find(x => x[0] === s.category); return c ? L(c[1], c[2]) : s.category || '—'; })()}</td><td className="px-2 py-2 tabular-nums">{money(s.price, s.currency || org.currency)}</td><td className="px-2 py-2">{s.duration_min} min</td><td className="px-2 py-2">{s.sessions > 1 ? `${s.sessions} (${L('package', 'xirmo')})` : 1}</td><td className="px-2 py-2 text-end">{!s.active && <Badge s="void" />}{perms.mgmt && <Btn kind="ghost" onClick={() => setOpen(s)}>{L('Edit', 'Beddel')}</Btn>}</td></tr>)}
        </Table>}
      </Card>
      {open !== undefined && <ServiceForm s={open} onClose={() => setOpen(undefined)} onSaved={() => { setOpen(undefined); reload(); }} />}
    </div>
  );
}

function ServiceForm({ s, onClose, onSaved }: { s: any | null; onClose: () => void; onSaved: () => void }) {
  const { org } = useDash();
  const [f, setF] = useState({ name: s?.name || '', category: s?.category || 'consultation', description: s?.description || '', price: s?.price ?? '', duration_min: s?.duration_min ?? 30, sessions: s?.sessions ?? 1, equipment: s?.equipment || '', active: s?.active ?? true, price_status: s?.price_status || 'confirmed' });
  const [e, setE] = useState('');
  const save = async (ev: React.FormEvent) => { ev.preventDefault();
    const row = { ...f, price: +f.price || 0, duration_min: +f.duration_min || 30, sessions: Math.max(1, +f.sessions || 1), description: f.description || null, equipment: f.equipment || null, kind: +f.sessions > 1 ? 'package' : 'service', currency: org.currency };
    try { await rest(s ? `services?id=eq.${s.id}` : 'services', { method: s ? 'PATCH' : 'POST', body: JSON.stringify(s ? row : { ...row, org_id: org.id }) }); onSaved(); } catch (x) { setE((x as Error).message); } };
  return <Modal title={s ? L('Edit service', 'Beddel adeegga') : L('New service', 'Adeeg cusub')} onClose={onClose}><form className="grid gap-3 sm:grid-cols-2" onSubmit={save}>
    <F label={L('Name', 'Magac')} className="sm:col-span-2"><input required className={inp} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></F>
    <F label={L('Category', 'Nooca')}><select className={inp} value={f.category} onChange={e => setF({ ...f, category: e.target.value })}>{SERVICE_CATS.map(([k, en, so]) => <option key={k} value={k}>{L(en, so)}</option>)}</select></F>
    <F label={`${L('Price', 'Qiime')} (${org.currency})`}><input type="number" min={0} step="0.01" required className={inp} value={f.price} onChange={e => setF({ ...f, price: e.target.value })} /></F>
    <F label={L('Duration (minutes)', 'Muddada (daqiiqo)')}><input type="number" min={5} step={5} className={inp} value={f.duration_min} onChange={e => setF({ ...f, duration_min: +e.target.value })} /></F>
    <F label={L('Sessions (more than 1 = package)', 'Fadhiyo (wax ka badan 1 = xirmo)')}><input type="number" min={1} className={inp} value={f.sessions} onChange={e => setF({ ...f, sessions: +e.target.value })} /></F>
    <F label={L('Description', 'Sharraxaad')} className="sm:col-span-2"><textarea rows={2} className={inp} value={f.description} onChange={e => setF({ ...f, description: e.target.value })} /></F>
    <F label={L('Required equipment', 'Qalabka loo baahan yahay')} className="sm:col-span-2"><input className={inp} value={f.equipment} onChange={e => setF({ ...f, equipment: e.target.value })} /></F>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-brand-600" checked={f.active} onChange={e => setF({ ...f, active: e.target.checked })} />{L('Active', 'Firfircoon')}</label>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-brand-600" checked={f.price_status === 'confirmed'} onChange={e => setF({ ...f, price_status: e.target.checked ? 'confirmed' : 'estimated' })} />{L('Price confirmed (shown on public profile)', 'Qiimaha waa la xaqiijiyay')}</label>
    <div className="sm:col-span-2"><Err e={e} /></div><Btn className="sm:col-span-2">{L('Save', 'Kaydi')}</Btn>
  </form></Modal>;
}
