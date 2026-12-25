import React, { useState } from 'react';
import { useDash, L, Card, Btn, F, inp, Err, rest, useRows } from './core';

export default function Settings() {
  const { org, reload } = useDash();
  const [f, setF] = useState({ name: org.name, phone: org.phone || '', email: org.email || '', currency: org.currency });
  const [msg, setMsg] = useState<[boolean, string] | null>(null);
  const pm = useRows<any>(`payment_methods?org_id=eq.${org.id}&select=*&order=label.asc`);
  const [newPm, setNewPm] = useState('');
  const save = async (ev: React.FormEvent) => { ev.preventDefault(); setMsg(null); try { await rest(`organizations?id=eq.${org.id}`, { method: 'PATCH', body: JSON.stringify({ ...f, phone: f.phone || null, email: f.email || null }) }); setMsg([true, L('Saved', 'Waa la kaydiyay')]); reload(); } catch (x) { setMsg([false, (x as Error).message]); } };
  const toggle = async (p: any) => { await rest(`payment_methods?id=eq.${p.id}`, { method: 'PATCH', body: JSON.stringify({ active: !p.active }) }).catch(() => {}); pm.reload(); };
  const addPm = async () => { const label = newPm.trim(); if (!label) return; try { await rest('payment_methods', { method: 'POST', body: JSON.stringify({ org_id: org.id, code: label.toLowerCase().replace(/[^a-z0-9]+/g, '_'), label }) }); setNewPm(''); pm.reload(); } catch (x) { setMsg([false, (x as Error).message]); } };
  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-extrabold tracking-tight">{L('Settings', 'Dejinta')}</h1>
      <Card title={L('Workspace', 'Goobta shaqada')}><form className="grid gap-3 sm:grid-cols-2" onSubmit={save}>
        <F label={L('Name', 'Magac')}><input required className={inp} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></F>
        <F label={L('Currency', 'Lacagta')}><select className={inp} value={f.currency} onChange={e => setF({ ...f, currency: e.target.value })}>{['USD', 'SOS', 'KES', 'ETB', 'TZS', 'UGX', 'RWF', 'DJF', 'BIF', 'SSP'].map(c => <option key={c}>{c}</option>)}</select></F>
        <F label={L('Phone (on receipts)', 'Telefoon (rasiidka)')}><input className={inp} dir="ltr" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></F>
        <F label={L('Email (on receipts)', 'Email (rasiidka)')}><input type="email" className={inp} value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></F>
        <div className="flex items-center gap-3 sm:col-span-2"><Btn>{L('Save', 'Kaydi')}</Btn>{msg && <span className={msg[0] ? 'text-sm text-ok-600' : 'text-sm text-rose-700'}>{msg[1]}</span>}</div>
      </form></Card>
      <Card title={L('Payment methods', 'Hababka lacag-bixinta')}>
        <ul className="divide-y divide-brand-50 text-sm">{pm.rows?.map(p => <li key={p.id} className="flex items-center justify-between py-2"><span>{p.label}</span><label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-brand-600" checked={p.active} onChange={() => toggle(p)} />{L('Active', 'Firfircoon')}</label></li>)}</ul>
        <div className="mt-3 flex gap-2"><input className={inp} placeholder={L('Add method (e.g. Premier Wallet)', 'Ku dar hab (tusaale Premier Wallet)')} value={newPm} onChange={e => setNewPm(e.target.value)} /><Btn onClick={addPm}>{L('Add', 'Ku dar')}</Btn></div>
        <Err e={pm.err} />
      </Card>
    </div>
  );
}
