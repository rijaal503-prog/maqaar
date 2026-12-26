import React, { useEffect, useState } from 'react';
import { LuLayoutDashboard, LuCalendarDays, LuUsers, LuReceipt, LuPackage, LuStethoscope, LuUserCog, LuSettings, LuBuilding2, LuMessageCircle, LuIdCard, LuChartColumn, LuGift, LuImages } from 'react-icons/lu';
import { getLang } from '../lib/i18n';
import { href, navigate } from '../lib/router';
import { useAuth } from '../lib/auth';
import { COUNTRIES } from '../data/geo';
import { tx } from '../lib/i18n';
import { A, cx } from '../components/ui';
import { DashProvider, useDash, L, ROLE_NAMES, Card, F, inp, Btn, Err, rpc } from './core';
import Overview from './Overview';
import Calendar from './Calendar';
import Patients from './Patients';
import Billing from './Billing';
import Inventory from './Inventory';
import Services from './Services';
import Staff from './Staff';
import Settings from './Settings';
import CRM from './CRM';
import HR from './HR';
import Analytics from './Analytics';
import PackagesDash from './Packages';
import ResultsDash from './Results';

export default function Dashboard({ section, q }: { section?: string; q: URLSearchParams }) {
  const lang = getLang(); const a = useAuth();
  const [m, setM] = useState(false); useEffect(() => setM(true), []);
  useEffect(() => { if (a.ready && !a.session) navigate(href(lang, 'login'), true); }, [a.ready, a.session]);
  if (!m || !a.ready || !a.session) return <p className="p-8 text-navy-600">…</p>;
  return <DashProvider empty={reload => <CreateWorkspace onDone={reload} />}><Shell section={section || 'overview'} q={q} /></DashProvider>;
}

function CreateWorkspace({ onDone }: { onDone: () => void }) {
  const [f, setF] = useState({ name: '', kind: 'clinic', country: 'so', currency: 'USD' }); const [e, setE] = useState(''); const [busy, setBusy] = useState(false);
  const kinds: [string, string][] = [['practice', L('My own practice (doctor)', 'Rugtayda (dhakhtar)')], ['clinic', L('Skin clinic', 'Xarun caafimaad oo maqaar')], ['hospital', L('Hospital', 'Isbitaal')], ['beauty_center', L('Beauty / skin-care center', 'Xarun quruxeed / daryeel maqaar')], ['laser_center', L('Laser center', 'Xarun laysar')], ['pharmacy', L('Pharmacy', 'Farmashiye')], ['spa', L('Spa / massage', 'Spa / duugis')], ['wellness', L('Wellness centre', 'Xarun caafimaad guud')], ['nutrition', L('Nutrition provider', 'Bixiye nafaqo')], ['company', L('Skin-care company', 'Shirkad daryeel maqaar')]];
  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <Card title={L('Create your workspace', 'Samee goobta shaqadaada')}>
        <p className="mb-4 text-sm text-navy-600">{L('Free clinic tools: appointments, patient records, billing, inventory and staff. Only people you add can see your data.', 'Qalab bilaash ah: ballamo, diiwaanka bukaannada, lacagaha, bakhaarka iyo shaqaalaha. Xogtaada waxaa arki kara oo keliya dadka aad ku darto.')}</p>
        <form className="grid gap-3" onSubmit={async ev => { ev.preventDefault(); setBusy(true); setE(''); try { await rpc('create_organization', { p_name: f.name.trim(), p_kind: f.kind, p_country: f.country, p_currency: f.currency }); onDone(); } catch (x) { setE((x as Error).message); } finally { setBusy(false); } }}>
          <F label={L('Name', 'Magaca')}><input required className={inp} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></F>
          <F label={L('Type', 'Nooca')}><select className={inp} value={f.kind} onChange={e => setF({ ...f, kind: e.target.value })}>{kinds.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></F>
          <div className="grid grid-cols-2 gap-3">
            <F label={L('Country', 'Waddanka')}><select className={inp} value={f.country} onChange={e => setF({ ...f, country: e.target.value })}>{COUNTRIES.map(c => <option key={c.id} value={c.id}>{tx(c.name)}</option>)}</select></F>
            <F label={L('Currency', 'Lacagta')}><select className={inp} value={f.currency} onChange={e => setF({ ...f, currency: e.target.value })}>{['USD', 'SOS', 'KES', 'ETB', 'TZS', 'UGX', 'RWF', 'DJF', 'BIF', 'SSP'].map(c => <option key={c}>{c}</option>)}</select></F>
          </div>
          <Err e={e} /><Btn disabled={busy}>{busy ? '…' : L('Create workspace', 'Samee')}</Btn>
        </form>
      </Card>
    </div>
  );
}

function Shell({ section, q }: { section: string; q: URLSearchParams }) {
  const lang = getLang(); const { org, role, perms, memberships, switchOrg, branches, branch, setBranch } = useDash(); const auth = useAuth();
  const NAV: [string, string, typeof LuUsers, boolean][] = [
    ['overview', L('Today', 'Maanta'), LuLayoutDashboard, true],
    ['analytics', L('Analytics & earnings', 'Falanqayn & dakhli'), LuChartColumn, role === 'owner'],
    ['calendar', L('Appointments', 'Ballamaha'), LuCalendarDays, perms.front],
    ['patients', L('Patients', 'Bukaannada'), LuUsers, perms.front],
    ['crm', L('Patient relations', 'Xiriirka bukaannada'), LuMessageCircle, perms.front],
    ['packages', L('My packages', 'Xirmooyinkayga'), LuGift, perms.front || perms.mgmt || perms.fin],
    ['results', L('Before & after', 'Kahor & kadib'), LuImages, perms.mgmt || role === 'doctor'],
    ['billing', L('Billing', 'Lacagaha'), LuReceipt, perms.fin || perms.expenses],
    ['inventory', L('Inventory', 'Bakhaarka'), LuPackage, perms.inv],
    ['services', L('Services', 'Adeegyada'), LuStethoscope, true],
    ['staff', L('Staff', 'Shaqaalaha'), LuUserCog, perms.mgmt],
    ['hr', 'HR', LuIdCard, true],
    ['settings', L('Settings', 'Dejinta'), LuSettings, perms.mgmt],
  ];
  const nav = NAV.filter(n => n[3]);
  // four doors up front; everything else folds under "More"
  const money = role === 'owner' ? 'analytics' : 'billing';
  const MAIN = ['overview', 'calendar', 'patients', money];
  const main = MAIN.map(k => nav.find(n => n[0] === k)).filter(Boolean).map(n => n![0] === money ? [n![0], L('Money', 'Lacagta'), n![2], true] as typeof n : n!);
  const more = nav.filter(n => !MAIN.includes(n[0]));
  const cur = nav.find(n => n[0] === section) ? section : 'overview';
  const Page = { overview: Overview, calendar: Calendar, patients: Patients, billing: Billing, inventory: Inventory, services: Services, staff: Staff, settings: Settings, crm: CRM, hr: HR, analytics: Analytics, packages: PackagesDash, results: ResultsDash }[cur]!;
  return (
    <div className="mx-auto grid max-w-[1400px] gap-6 px-3 py-5 sm:px-6 lg:grid-cols-[220px_1fr]">
      <aside className="lg:sticky lg:top-20 lg:self-start">
        <div className="mb-3 rounded-2xl border border-brand-100 bg-white p-3">
          <div className="flex items-center gap-2 text-sm font-bold"><LuBuilding2 className="size-4 text-brand-600" />{memberships.length > 1
            ? <select aria-label="Workspace" className="min-w-0 flex-1 bg-transparent font-bold" value={org.id} onChange={e => switchOrg(e.target.value)}>{memberships.map(x => <option key={x.org_id} value={x.org_id}>{x.organizations.name}</option>)}</select>
            : <span className="truncate">{org.name}</span>}</div>
          <div className="mt-1 text-xs text-navy-600">{tx(ROLE_NAMES[role])}</div>
          {branches.length > 0 && <select aria-label={L('Branch', 'Laanta')} className="mt-2 w-full rounded-lg border border-brand-200 bg-white px-2 py-1 text-xs" value={branch} onChange={e => setBranch(e.target.value)}><option value="">{L('All branches', 'Laamaha oo dhan')}</option>{branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select>}
        </div>
        <nav className="flex gap-1 overflow-x-auto lg:flex-col" aria-label="Dashboard">
          {main.map(([k, label, I]) => <A key={k} to={href(lang, 'dashboard', k)} aria-current={cur === k ? 'page' : undefined}
            className={cx('flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-[15px] font-semibold', cur === k ? 'bg-brand-600 text-white' : 'text-navy-800 hover:bg-brand-50')}><I className="size-5" />{label}</A>)}
          {['doctor', 'clinic'].includes(auth.profile?.role || '') && <A to={href(lang, 'account') + '#editor'} className="flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-[15px] font-semibold text-navy-800 hover:bg-brand-50"><LuUserCog className="size-5" />{L('My page', 'Boggayga')}</A>}
        </nav>
        {more.length > 0 && <details className="mt-2 rounded-xl" open={more.some(n => n[0] === cur)}>
          <summary className="cursor-pointer list-none rounded-xl px-3 py-2 text-sm font-semibold text-navy-600 hover:bg-brand-50">{L('More', 'Wax kale')} ▾</summary>
          <nav className="mt-1 flex flex-wrap gap-1 lg:flex-col" aria-label={L('More', 'Wax kale')}>
            {more.map(([k, label, I]) => <A key={k} to={href(lang, 'dashboard', k)} aria-current={cur === k ? 'page' : undefined}
              className={cx('flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium', cur === k ? 'bg-brand-600 text-white' : 'text-navy-800 hover:bg-brand-50')}><I className="size-4" />{label}</A>)}
          </nav></details>}
      </aside>
      <main className="min-w-0"><Page q={q} key={org.id + branch} /></main>
    </div>
  );
}
