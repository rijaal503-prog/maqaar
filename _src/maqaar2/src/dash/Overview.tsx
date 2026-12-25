import React, { useEffect, useState } from 'react';
import { getLang } from '../lib/i18n';
import { href } from '../lib/router';
import { A } from '../components/ui';
import { useDash, L, Stat, Card, Badge, money, tOnly, dOnly, ymd, rest, rpc, Empty, Err } from './core';

export default function Overview() {
  const lang = getLang(); const { org, perms } = useDash();
  const [today, setToday] = useState<any[] | null>(null); const [rep, setRep] = useState<any>(null); const [low, setLow] = useState<number | null>(null); const [e, setE] = useState('');
  useEffect(() => {
    const d = ymd(new Date()); const from = new Date(`${d}T00:00:00+03:00`).toISOString(), to = new Date(`${d}T23:59:59+03:00`).toISOString();
    if (perms.front) rest<any[]>(`appointments?org_id=eq.${org.id}&starts_at=gte.${from}&starts_at=lte.${to}&select=id,starts_at,status,source,patients:patient_record_id(id,full_name)&order=starts_at.asc`).then(setToday).catch(x => setE(x.message));
    const m0 = d.slice(0, 8) + '01';
    rpc('org_report', { p_org: org.id, p_from: m0, p_to: d }).then(setRep).catch(() => setRep(null));
    if (perms.inv) Promise.all([rest<any[]>(`inventory_items?org_id=eq.${org.id}&active=eq.true&select=id,reorder_level`), rest<any[]>(`inventory_stock?org_id=eq.${org.id}&select=item_id,qty`)])
      .then(([items, st]) => setLow(items.filter(i => (st.find(s => s.item_id === i.id)?.qty ?? 0) <= i.reorder_level).length)).catch(() => setLow(null));
  }, [org.id]);
  const a = rep?.appointments || {};
  const total = Object.values(a).reduce((s: number, n: any) => s + Number(n), 0);
  return (
    <div className="grid gap-5">
      <h1 className="text-2xl font-extrabold tracking-tight">{L('Overview', 'Guudmar')}</h1>
      <Err e={e} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {perms.front && <Stat label={L('Appointments today', 'Ballamaha maanta')} value={today?.length ?? '…'} />}
        {perms.front && <Stat label={L('Patients', 'Bukaannada')} value={rep?.total_patients ?? '—'} hint={rep ? `+${rep.new_patients} ${L('this month', 'bishan')}` : ''} />}
        <Stat label={L('Appointments this month', 'Ballamaha bishan')} value={rep ? total : '—'} hint={rep ? `${a.completed || 0} ${L('completed', 'la dhammeeyay')} · ${a.no_show || 0} ${L('no-show', 'ma iman')}` : ''} />
        {perms.fin && <Stat label={L('Revenue this month', 'Dakhliga bishan')} value={rep ? money(rep.revenue, org.currency) : '—'} hint={rep ? `${L('Unpaid', 'Aan la bixin')}: ${money(rep.unpaid, org.currency)}` : ''} />}
        {perms.expenses && <Stat label={L('Expenses this month', 'Kharashka bishan')} value={rep ? money(rep.expenses, org.currency) : '—'} hint={rep ? `${L('Profit', 'Faa’iido')}: ${money(rep.revenue - rep.expenses, org.currency)}` : ''} />}
        {perms.inv && <Stat label={L('Items low in stock', 'Alaab yaraatay')} value={low ?? '…'} />}
      </div>
      {perms.front && <Card title={L('Today', 'Maanta')} action={<A to={href(lang, 'dashboard', 'calendar')} className="text-sm font-semibold text-brand-700">{L('Open calendar', 'Fur kalandarka')}</A>}>
        {today?.length === 0 && <Empty>{L('No appointments today.', 'Maanta ballan ma jirto.')}</Empty>}
        <ul className="divide-y divide-brand-50">{today?.map(x => <li key={x.id} className="flex items-center gap-3 py-2 text-sm">
          <span className="w-12 font-semibold tabular-nums">{tOnly(x.starts_at)}</span>
          <A to={href(lang, 'dashboard', 'patients', { p: x.patients?.id })} className="min-w-0 flex-1 truncate font-medium hover:text-brand-700">{x.patients?.full_name || '—'}</A>
          <Badge s={x.status} /></li>)}</ul>
      </Card>}
      <p className="text-xs text-navy-600">{dOnly(new Date())} · {org.name}</p>
    </div>
  );
}
