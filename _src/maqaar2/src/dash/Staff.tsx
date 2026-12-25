import React, { useEffect, useState } from 'react';
import { LuUserPlus } from 'react-icons/lu';
import { tx } from '../lib/i18n';
import { cx } from '../components/ui';
import { useDash, L, Card, Btn, F, inp, Err, Table, Empty, ROLE_NAMES, dOnly, rest, rpc, type Role } from './core';

const ASSIGNABLE: Role[] = ['admin', 'manager', 'dermatologist', 'doctor', 'nurse', 'receptionist', 'pharmacist', 'accountant', 'therapist', 'laser', 'nutritionist'];
const ACCESS: Record<string, [string, string]> = {
  admin: ['Everything except medical records', 'Wax walba marka laga reebo diiwaanka caafimaadka'], manager: ['Schedule, billing, inventory, staff', 'Ballamo, lacag, bakhaar, shaqaale'],
  dermatologist: ['Patients, medical records, schedule', 'Bukaanno, diiwaan caafimaad, ballamo'], doctor: ['Patients, medical records, schedule', 'Bukaanno, diiwaan caafimaad, ballamo'], nurse: ['Patients, medical records, schedule', 'Bukaanno, diiwaan caafimaad, ballamo'],
  receptionist: ['Schedule, patient details, payments – no medical records', 'Ballamo, xogta bukaanka, lacag-qaadasho – diiwaan caafimaad ma arko'],
  pharmacist: ['Inventory, sales', 'Bakhaar, iib'], accountant: ['Invoices, payments, expenses, reports', 'Biilal, lacag-bixin, kharash, warbixinno'],
  therapist: ['Schedule, patient details', 'Ballamo, xogta bukaanka'], laser: ['Schedule, patient details', 'Ballamo, xogta bukaanka'], nutritionist: ['Schedule, patient details', 'Ballamo, xogta bukaanka'], owner: ['Full workspace control', 'Maamul buuxa'],
};

export default function Staff() {
  const { org, role: myRole } = useDash();
  const [rows, setRows] = useState<any[] | null>(null); const [e, setE] = useState('');
  const [f, setF] = useState({ email: '', role: 'receptionist' as Role, title: '' }); const [busy, setBusy] = useState(false); const [ok, setOk] = useState('');
  const load = () => rpc<any[]>('org_staff', { p_org: org.id }).then(setRows).catch(x => setE(x.message));
  useEffect(() => { load(); }, [org.id]);
  const add = async (ev: React.FormEvent) => { ev.preventDefault(); setBusy(true); setE(''); setOk('');
    try { await rpc('add_member', { p_org: org.id, p_email: f.email.trim(), p_role: f.role, p_title: f.title || null }); setOk(L('Added.', 'Waa lagu daray.')); setF({ ...f, email: '', title: '' }); load(); } catch (x) { setE((x as Error).message); } finally { setBusy(false); } };
  const patchM = async (id: string, v: Record<string, unknown>) => { try { await rest(`org_members?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(v) }); load(); } catch (x) { setE((x as Error).message); } };
  const roles = ASSIGNABLE.filter(r => r !== 'admin' || ['owner', 'admin'].includes(myRole));
  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-extrabold tracking-tight">{L('Staff & roles', 'Shaqaalaha & doorarka')}</h1>
      <Card title={L('Add a staff member', 'Ku dar shaqaale')}>
        <p className="mb-3 text-sm text-navy-600">{L('The person first creates a free Maqaar account, then you add them here with the email they used.', 'Qofku marka hore wuxuu samaynayaa akoon Maqaar oo bilaash ah, kadib halkan ku dar email-ka uu isticmaalay.')}</p>
        <form className="grid gap-2 sm:grid-cols-4" onSubmit={add}>
          <input type="email" required placeholder="Email" className={inp} value={f.email} onChange={e => setF({ ...f, email: e.target.value })} />
          <select aria-label="Role" className={inp} value={f.role} onChange={e => setF({ ...f, role: e.target.value as Role })}>{roles.map(r => <option key={r} value={r}>{tx(ROLE_NAMES[r])}</option>)}</select>
          <input placeholder={L('Job title (optional)', 'Magaca shaqada (ikhtiyaari)')} className={inp} value={f.title} onChange={e => setF({ ...f, title: e.target.value })} />
          <Btn disabled={busy}><LuUserPlus className="size-4" />{L('Add', 'Ku dar')}</Btn>
        </form>
        <p className="mt-2 text-xs text-navy-600">{L('Access', 'Awoodda')}: {L(...ACCESS[f.role])}</p>
        {ok && <p className="mt-2 text-sm text-ok-600">{ok}</p>}
      </Card>
      <Err e={e} />
      <Card title={L('Team', 'Kooxda')}>
        {rows?.length === 0 && <Empty>—</Empty>}
        {!!rows?.length && <Table head={[L('Name', 'Magac'), L('Role', 'Door'), L('Doctor share %', 'Qaybta dhakhtarka %'), L('Since', 'Laga bilaabo'), '']}>
          {rows.map(m => <tr key={m.member_id} className={cx(!m.active && 'opacity-50')}>
            <td className="px-2 py-2"><b>{m.full_name || '—'}</b><div className="text-xs text-navy-600">{m.email}{m.title ? ` · ${m.title}` : ''}</div></td>
            <td className="px-2 py-2">{m.role === 'owner' ? tx(ROLE_NAMES.owner) : <select aria-label="Role" className={cx(inp, 'w-auto! py-1')} value={m.role} onChange={e => patchM(m.member_id, { role: e.target.value })}>{roles.concat(roles.includes(m.role) ? [] : [m.role]).map(r => <option key={r} value={r}>{tx(ROLE_NAMES[r as Role])}</option>)}</select>}</td>
            <td className="px-2 py-2">{['dermatologist', 'doctor', 'nurse', 'therapist', 'laser', 'nutritionist'].includes(m.role) ? <input type="number" min={0} max={100} aria-label="share" className={cx(inp, 'w-20! py-1')} defaultValue={m.doctor_share_percent ?? ''} onBlur={e => patchM(m.member_id, { doctor_share_percent: e.target.value === '' ? null : +e.target.value })} /> : '—'}</td>
            <td className="px-2 py-2 text-navy-600">{dOnly(m.created_at)}</td>
            <td className="px-2 py-2 text-end">{m.role !== 'owner' && <Btn kind={m.active ? 'danger' : 'soft'} onClick={() => patchM(m.member_id, { active: !m.active })}>{m.active ? L('Deactivate', 'Jooji') : L('Reactivate', 'Dib u fur')}</Btn>}</td>
          </tr>)}
        </Table>}
        <p className="mt-3 text-xs text-navy-600">{L('Receptionists, accountants, pharmacists and managers never see medical records. Only dermatologists, doctors and nurses do.', 'Soo-dhoweeyayaasha, xisaabiyeyaasha, farmashiisteyaasha iyo maareeyayaashu marnaba ma arkaan diiwaanka caafimaadka. Dhakhaatiirta iyo kalkaaliyeyaasha oo keliya ayaa arka.')}</p>
      </Card>
    </div>
  );
}
