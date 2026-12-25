import React, { useState } from 'react';
import { useDash, L, Card, Btn, F, inp, Err, rest, useRows } from './core';
import { COUNTRIES, countryById } from '../data/geo';
import { tx } from '../lib/i18n';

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
      <Branches />
      <Card title={L('Payment methods', 'Hababka lacag-bixinta')}>
        <ul className="divide-y divide-brand-50 text-sm">{pm.rows?.map(p => <li key={p.id} className="flex items-center justify-between py-2"><span>{p.label}</span><label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-brand-600" checked={p.active} onChange={() => toggle(p)} />{L('Active', 'Firfircoon')}</label></li>)}</ul>
        <div className="mt-3 flex gap-2"><input className={inp} placeholder={L('Add method (e.g. Premier Wallet)', 'Ku dar hab (tusaale Premier Wallet)')} value={newPm} onChange={e => setNewPm(e.target.value)} /><Btn onClick={addPm}>{L('Add', 'Ku dar')}</Btn></div>
        <Err e={pm.err} />
      </Card>
    </div>
  );
}

function Branches() {
  const { org } = useDash();
  const { rows, err, reload } = useRows<any>(`clinics?org_id=eq.${org.id}&select=id,name,city_id,address,phone,status&order=created_at.asc`);
  const [f, setF] = useState({ name: '', country: org.country_id || 'so', city: '', address: '', phone: '' }); const [e, setE] = useState('');
  const add = async (ev: React.FormEvent) => { ev.preventDefault(); if (!f.city) return setE(L('Choose a city', 'Dooro magaalo'));
    try { await rest('clinics', { method: 'POST', body: JSON.stringify({ org_id: org.id, owner_id: org.owner_id, slug: f.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) + '-' + Math.random().toString(36).slice(2, 6), name: f.name.trim(), country_id: f.country, city_id: f.city, address: f.address || null, phone: f.phone || null }) }); setF({ ...f, name: '', address: '', phone: '' }); reload(); } catch (x) { setE((x as Error).message); } };
  const cities = countryById(f.country)?.cities || [];
  return <Card title={L('Branches', 'Laamaha')}>
    <ul className="mb-3 divide-y divide-brand-50 text-sm">{rows?.map(b => <li key={b.id} className="flex flex-wrap justify-between gap-2 py-2"><span><b>{b.name}</b> <span className="text-navy-600">{b.address} {b.phone}</span></span><span className="text-xs text-navy-600">{b.status === 'published' ? L('Public listing', 'Bog dadweyne') : L('Not public yet', 'Weli dadweyne ma aha')}</span></li>)}{rows?.length === 0 && <li className="py-2 text-navy-600">—</li>}</ul>
    <form className="grid gap-2 sm:grid-cols-5" onSubmit={add}>
      <input required placeholder={L('Branch name', 'Magaca laanta')} className={inp} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
      <select aria-label="Country" className={inp} value={f.country} onChange={e => setF({ ...f, country: e.target.value, city: '' })}>{COUNTRIES.map(c => <option key={c.id} value={c.id}>{tx(c.name)}</option>)}</select>
      <select aria-label="City" className={inp} value={f.city} onChange={e => setF({ ...f, city: e.target.value })}><option value="">{L('City', 'Magaalo')}</option>{cities.map(c => <option key={c.id} value={c.id}>{tx(c.name)}</option>)}</select>
      <input placeholder={L('Address', 'Cinwaan')} className={inp} value={f.address} onChange={e => setF({ ...f, address: e.target.value })} />
      <Btn>{L('Add branch', 'Ku dar laan')}</Btn>
    </form>
    <p className="mt-2 text-xs text-navy-600">{L('Branches can be shown in appointments, invoices and reports. To list a branch publicly, its owner submits documents for verification.', 'Laamaha waxaa lagu muujin karaa ballamaha, biilasha iyo warbixinnada. Si laan loo soo bandhigo, milkiiluhu wuxuu soo dirayaa dukumentiyada xaqiijinta.')}</p>
    <Err e={err || e} />
  </Card>;
}
