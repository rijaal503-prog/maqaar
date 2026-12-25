import React, { useEffect, useState } from 'react';
import { LuLogIn, LuLogOut } from 'react-icons/lu';
import { useAuth } from '../lib/auth';
import { tx } from '../lib/i18n';
import { cx } from '../components/ui';
import { useDash, L, Card, Btn, F, inp, Err, Empty, Table, Badge, ROLE_NAMES, dt, dOnly, tOnly, ymd, rest, rpc, money, useRows } from './core';

export default function HR() {
  const { org, role } = useDash(); const me = useAuth().session!.user.id;
  const mgmt = ['owner', 'admin', 'manager'].includes(role); const pay = ['owner', 'admin', 'accountant'].includes(role);
  const [tab, setTab] = useState<'attendance' | 'leave' | 'salaries'>('attendance');
  const [staff, setStaff] = useState<any[]>([]);
  useEffect(() => { rpc<any[]>('org_staff', { p_org: org.id }).then(r => setStaff(r.filter(x => x.active))).catch(() => {}); }, [org.id]);
  const name = (id: string) => staff.find(s => s.user_id === id)?.full_name || '—';
  const tabs: [typeof tab, string, boolean][] = [['attendance', L('Attendance', 'Imaanshaha'), true], ['leave', L('Leave', 'Fasaxa'), true], ['salaries', L('Salaries', 'Mushaarka'), true]];
  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-extrabold tracking-tight">HR</h1>
      <div className="flex gap-1" role="tablist">{tabs.filter(t => t[2]).map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cx('rounded-full px-3 py-1.5 text-sm font-medium', tab === k ? 'bg-navy-900 text-white' : 'border border-brand-200 bg-white')}>{l}</button>)}</div>
      {tab === 'attendance' && <Attendance me={me} mgmt={mgmt} name={name} />}
      {tab === 'leave' && <Leave me={me} mgmt={mgmt} name={name} />}
      {tab === 'salaries' && <Salaries me={me} pay={pay} staff={staff} name={name} />}
    </div>
  );
}

function Attendance({ me, mgmt, name }: { me: string; mgmt: boolean; name: (id: string) => string }) {
  const { org } = useDash();
  const today = ymd(new Date());
  const [day, setDay] = useState(today);
  const { rows, err, reload } = useRows<any>(`staff_attendance?org_id=eq.${org.id}&day=eq.${day}${mgmt ? '' : `&user_id=eq.${me}`}&select=*&order=check_in.asc`, []);
  const mine = rows?.find(r => r.user_id === me);
  const [e, setE] = useState('');
  const checkIn = async () => { try { await rest('staff_attendance', { method: 'POST', body: JSON.stringify({ org_id: org.id, user_id: me, day: today, check_in: new Date().toISOString() }) }); reload(); } catch (x) { setE((x as Error).message); } };
  const checkOut = async () => { try { await rest(`staff_attendance?id=eq.${mine.id}`, { method: 'PATCH', body: JSON.stringify({ check_out: new Date().toISOString() }) }); reload(); } catch (x) { setE((x as Error).message); } };
  const hrs = (a: any) => a.check_in && a.check_out ? ((new Date(a.check_out).getTime() - new Date(a.check_in).getTime()) / 3600000).toFixed(1) : '';
  return <div className="grid gap-4">
    {day === today && <Card title={L('My day', 'Maalintayda')}>
      <div className="flex flex-wrap items-center gap-3">
        {!mine && <Btn onClick={checkIn}><LuLogIn className="size-4" />{L('Check in', 'Diiwaangeli imaanshaha')}</Btn>}
        {mine && <span className="text-sm">{L('In', 'Yimid')}: <b>{tOnly(mine.check_in)}</b>{mine.check_out && <> · {L('Out', 'Baxay')}: <b>{tOnly(mine.check_out)}</b></>}</span>}
        {mine && !mine.check_out && <Btn kind="ghost" onClick={checkOut}><LuLogOut className="size-4" />{L('Check out', 'Diiwaangeli bixitaanka')}</Btn>}
      </div><Err e={e} />
    </Card>}
    <Card title={L('Attendance', 'Imaanshaha')} action={<input type="date" aria-label="Day" className={cx(inp, 'w-auto!')} value={day} onChange={e => setDay(e.target.value)} />}>
      <Err e={err} />
      {rows?.length === 0 && <Empty>—</Empty>}
      {!!rows?.length && <Table head={[L('Staff', 'Shaqaale'), L('In', 'Yimid'), L('Out', 'Baxay'), L('Hours', 'Saacado')]}>{rows.map(a => <tr key={a.id}><td className="px-2 py-2">{name(a.user_id)}</td><td className="px-2 py-2">{a.check_in ? tOnly(a.check_in) : '—'}</td><td className="px-2 py-2">{a.check_out ? tOnly(a.check_out) : '—'}</td><td className="px-2 py-2">{hrs(a)}</td></tr>)}</Table>}
    </Card>
  </div>;
}

function Leave({ me, mgmt, name }: { me: string; mgmt: boolean; name: (id: string) => string }) {
  const { org } = useDash();
  const { rows, err, reload } = useRows<any>(`staff_leave?org_id=eq.${org.id}${mgmt ? '' : `&user_id=eq.${me}`}&select=*&order=created_at.desc&limit=100`, []);
  const [f, setF] = useState({ kind: 'annual', starts_on: ymd(new Date()), ends_on: ymd(new Date()), note: '' }); const [e, setE] = useState('');
  const kinds: [string, string][] = [['annual', L('Annual leave', 'Fasax sanadeed')], ['sick', L('Sick leave', 'Fasax jirro')], ['unpaid', L('Unpaid leave', 'Fasax aan mushaar lahayn')], ['other', L('Other', 'Kale')]];
  const req = async (ev: React.FormEvent) => { ev.preventDefault(); try { await rest('staff_leave', { method: 'POST', body: JSON.stringify({ ...f, org_id: org.id, user_id: me, note: f.note || null }) }); setF({ ...f, note: '' }); reload(); } catch (x) { setE((x as Error).message); } };
  const decide = async (id: string, status: string) => { try { await rest(`staff_leave?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ status, decided_by: me }) }); reload(); } catch (x) { setE((x as Error).message); } };
  return <div className="grid gap-4">
    <Card title={L('Request leave', 'Codso fasax')}><form className="grid gap-2 sm:grid-cols-5" onSubmit={req}>
      <select aria-label="Type" className={inp} value={f.kind} onChange={e => setF({ ...f, kind: e.target.value })}>{kinds.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
      <input type="date" aria-label="From" className={inp} value={f.starts_on} onChange={e => setF({ ...f, starts_on: e.target.value })} />
      <input type="date" aria-label="To" className={inp} value={f.ends_on} onChange={e => setF({ ...f, ends_on: e.target.value })} />
      <input aria-label="Note" placeholder={L('Note', 'Qoraal')} className={inp} value={f.note} onChange={e => setF({ ...f, note: e.target.value })} />
      <Btn>{L('Send request', 'Dir codsiga')}</Btn></form><Err e={e} /></Card>
    <Card title={L('Leave requests', 'Codsiyada fasaxa')}>
      <Err e={err} />{rows?.length === 0 && <Empty>—</Empty>}
      <ul className="divide-y divide-brand-50 text-sm">{rows?.map(r => <li key={r.id} className="flex flex-wrap items-center gap-3 py-2">
        <b>{name(r.user_id)}</b><span>{kinds.find(k => k[0] === r.kind)?.[1]}</span><span className="text-navy-600">{dOnly(r.starts_on)} → {dOnly(r.ends_on)}</span><span className="text-navy-600">{r.note}</span>
        <span className="ms-auto"><Badge s={r.status === 'approved' ? 'confirmed' : r.status === 'rejected' ? 'cancelled' : 'pending'} /></span>
        {mgmt && r.status === 'pending' && <span className="flex gap-1"><Btn kind="soft" onClick={() => decide(r.id, 'approved')}>{L('Approve', 'Ansixi')}</Btn><Btn kind="danger" onClick={() => decide(r.id, 'rejected')}>{L('Reject', 'Diid')}</Btn></span>}
      </li>)}</ul>
    </Card>
  </div>;
}

function Salaries({ me, pay, staff, name }: { me: string; pay: boolean; staff: any[]; name: (id: string) => string }) {
  const { org } = useDash();
  const { rows, err, reload } = useRows<any>(`staff_salaries?org_id=eq.${org.id}${pay ? '' : `&user_id=eq.${me}`}&select=*&order=month.desc&limit=200`, []);
  const m0 = ymd(new Date()).slice(0, 8) + '01';
  const [f, setF] = useState({ user_id: '', month: m0, base: '', commission: '', deductions: '', paid_on: '', method: 'cash', note: '' }); const [e, setE] = useState('');
  const save = async (ev: React.FormEvent) => { ev.preventDefault(); if (!f.user_id) return;
    try { await rest('staff_salaries?on_conflict=org_id,user_id,month', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify({ org_id: org.id, user_id: f.user_id, month: f.month.slice(0, 8) + '01', base: +f.base || 0, commission: +f.commission || 0, deductions: +f.deductions || 0, currency: org.currency, paid_on: f.paid_on || null, method: f.method, note: f.note || null }) }); reload(); } catch (x) { setE((x as Error).message); } };
  return <div className="grid gap-4">
    {pay && <Card title={L('Record salary', 'Diiwaangeli mushaar')}><form className="grid gap-2 sm:grid-cols-4" onSubmit={save}>
      <select required aria-label="Staff" className={inp} value={f.user_id} onChange={e => setF({ ...f, user_id: e.target.value })}><option value="">{L('Staff member', 'Shaqaale')}</option>{staff.map(s => <option key={s.user_id} value={s.user_id}>{s.full_name} · {tx(ROLE_NAMES[s.role as keyof typeof ROLE_NAMES])}</option>)}</select>
      <F label={L('Month', 'Bisha')}><input type="month" className={inp} value={f.month.slice(0, 7)} onChange={e => setF({ ...f, month: e.target.value + '-01' })} /></F>
      <F label={L('Base', 'Mushaarka asaasiga')}><input type="number" min={0} step="0.01" className={inp} value={f.base} onChange={e => setF({ ...f, base: e.target.value })} /></F>
      <F label={L('Commission', 'Komishan')}><input type="number" min={0} step="0.01" className={inp} value={f.commission} onChange={e => setF({ ...f, commission: e.target.value })} /></F>
      <F label={L('Deductions', 'Goynta')}><input type="number" min={0} step="0.01" className={inp} value={f.deductions} onChange={e => setF({ ...f, deductions: e.target.value })} /></F>
      <F label={L('Paid on', 'La bixiyay')}><input type="date" className={inp} value={f.paid_on} onChange={e => setF({ ...f, paid_on: e.target.value })} /></F>
      <F label={L('Method', 'Habka')}><select className={inp} value={f.method} onChange={e => setF({ ...f, method: e.target.value })}>{['cash', 'evc_plus', 'zaad', 'sahal', 'bank'].map(x => <option key={x}>{x}</option>)}</select></F>
      <div className="flex items-end"><Btn className="w-full">{L('Save', 'Kaydi')}</Btn></div>
    </form><Err e={e} /></Card>}
    <Card title={L('Salary records', 'Diiwaanka mushaarka')}>
      <Err e={err} />{rows?.length === 0 && <Empty>—</Empty>}
      {!!rows?.length && <Table head={[L('Staff', 'Shaqaale'), L('Month', 'Bisha'), L('Base', 'Asaasi'), L('Commission', 'Komishan'), L('Deductions', 'Goyn'), L('Net', 'Saafi'), L('Paid', 'La bixiyay')]}>
        {rows.map(s => <tr key={s.id}><td className="px-2 py-2">{name(s.user_id)}</td><td className="px-2 py-2">{s.month.slice(0, 7)}</td><td className="px-2 py-2 tabular-nums">{money(s.base, s.currency)}</td><td className="px-2 py-2 tabular-nums">{money(s.commission, s.currency)}</td><td className="px-2 py-2 tabular-nums">{money(s.deductions, s.currency)}</td><td className="px-2 py-2 font-semibold tabular-nums">{money(s.base + s.commission - s.deductions, s.currency)}</td><td className="px-2 py-2">{s.paid_on ? `${dOnly(s.paid_on)} · ${s.method}` : <Badge s="unpaid" />}</td></tr>)}
      </Table>}
    </Card>
  </div>;
}
