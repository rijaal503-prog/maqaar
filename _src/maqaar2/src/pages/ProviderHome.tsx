// What a doctor / clinic owner sees first after signing in: is my page live, today's patients, this month's money, how many people tried to reach me.
import React, { useEffect, useState } from 'react';
import { LuBadgeCheck, LuClock, LuCalendarDays, LuWallet, LuPhone, LuExternalLink, LuReceipt } from 'react-icons/lu';
import { tx, getLang } from '../lib/i18n';
import { rest, rpc } from '../lib/supa';
import { href } from '../lib/router';
import { A } from '../components/ui';

const T = (en: string, so: string) => tx({ en, so });
const nbo = (d = new Date()) => new Date(d.getTime() + 3 * 3600_000).toISOString().slice(0, 10);
const fmt = (n: number, cur: string) => { try { return new Intl.NumberFormat('en', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(n); } catch { return `${cur} ${Math.round(n)}`; } };

export default function ProviderHome({ kind, userId }: { kind: 'doctor' | 'clinic'; userId: string }) {
  const lang = getLang();
  const [me, setMe] = useState<any>(null); const [org, setOrg] = useState<any>(null);
  const [today, setToday] = useState<number | null>(null); const [rep, setRep] = useState<any>(null); const [clicks, setClicks] = useState<{ call: number; whatsapp: number } | null>(null);
  useEffect(() => {
    const tbl = kind === 'doctor' ? `doctors?user_id=eq.${userId}` : `clinics?owner_id=eq.${userId}`;
    rest<any[]>(`${tbl}&select=id,slug,status,verification&limit=1`).then(r => { const x = r[0] || null; setMe(x);
      if (x) rest<any[]>(`contact_clicks?${kind}_id=eq.${x.id}&at=gte.${new Date(Date.now() - 30 * 864e5).toISOString()}&select=kind`).then(c => setClicks({ call: c.filter(y => y.kind === 'call').length, whatsapp: c.filter(y => y.kind === 'whatsapp').length })).catch(() => setClicks(null));
    }).catch(() => setMe(null));
    rest<any[]>('org_members?active=eq.true&select=org_id,role,organizations(id,currency)&order=created_at.asc&limit=1').then(async r => { const o = r[0]?.organizations; if (!o) return; setOrg(o);
      const d = nbo(); const start = new Date(`${d}T00:00:00+03:00`).toISOString(), end = new Date(`${d}T23:59:59+03:00`).toISOString();
      rest<any[]>(`appointments?org_id=eq.${o.id}&starts_at=gte.${start}&starts_at=lte.${end}&status=not.in.(cancelled,no_show)&select=id`).then(a => setToday(a.length)).catch(() => {});
      rpc<any>('org_report', { p_org: o.id, p_from: d.slice(0, 8) + '01', p_to: d }).then(setRep).catch(() => {});
    }).catch(() => {});
  }, [kind, userId]);

  const live = me?.status === 'published';
  const cur = org?.currency || 'USD';
  const tile = 'rounded-2xl border border-brand-100 bg-white p-4';
  return (
    <section className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label={T('Your overview', 'Kooban')}>
      <div className={tile}>
        <p className="flex items-center gap-2 text-sm font-semibold">{live ? <LuBadgeCheck className="size-4 text-brand-600" /> : <LuClock className="size-4 text-amber-600" />}{T('Your public page', 'Boggaaga dadweynaha')}</p>
        {!me ? <p className="mt-2 text-sm text-navy-600">{T('Fill in your profile below, then save.', 'Hoos ka buuxi xogtaada, kadib kaydi.')}</p>
          : live ? <><p className="mt-1 text-lg font-bold text-brand-700">{T('Live', 'Waa muuqdaa')}</p><A to={href(lang, kind, me.slug)} className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 underline">{T('View my page', 'Eeg boggayga')}<LuExternalLink className="size-3.5" /></A></>
          : <><p className="mt-1 text-lg font-bold text-amber-700">{T('Under review', 'Dib-u-eegis ayuu ku jiraa')}</p><p className="text-xs text-navy-600">{T('Maqaar checks every profile before it appears. Upload your licence below to speed this up.', 'Maqaar wuu hubiyaa bog kasta ka hor inta uusan soo bixin. Hoos ka soo geli shatigaaga si ay u dhaqso.')}</p></>}
      </div>
      <div className={tile}>
        <p className="flex items-center gap-2 text-sm font-semibold"><LuCalendarDays className="size-4 text-brand-600" />{T('Appointments today', 'Ballamaha maanta')}</p>
        <p className="mt-1 text-3xl font-bold tabular-nums">{today ?? '—'}</p>
        <A to={href(lang, 'dashboard', 'calendar')} className="text-sm font-semibold text-brand-700 underline">{T('Open calendar', 'Fur kalandarka')}</A>
      </div>
      <div className={tile}>
        <p className="flex items-center gap-2 text-sm font-semibold"><LuWallet className="size-4 text-brand-600" />{T('Income this month', 'Dakhliga bishan')}</p>
        <p className="mt-1 text-3xl font-bold tabular-nums">{rep ? fmt(+rep.revenue, cur) : '—'}</p>
        {rep && <p className="text-xs text-navy-600">{T('Expenses', 'Kharash')}: {fmt(+rep.expenses, cur)} · {T('Unpaid', 'Lagu leeyahay')}: {fmt(+rep.unpaid, cur)}</p>}
        <A to={href(lang, 'dashboard', 'billing')} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 underline"><LuReceipt className="size-3.5" />{T('Money & invoices', 'Lacagaha & biilasha')}</A>
      </div>
      <div className={tile}>
        <p className="flex items-center gap-2 text-sm font-semibold"><LuPhone className="size-4 text-brand-600" />{T('People who contacted you', 'Dadka kula soo xiriiray')}</p>
        <p className="mt-1 text-3xl font-bold tabular-nums">{clicks ? clicks.call + clicks.whatsapp : '—'}</p>
        <p className="text-xs text-navy-600">{clicks ? `${T('Calls', 'Wicitaan')}: ${clicks.call} · WhatsApp: ${clicks.whatsapp} · ${T('last 30 days', '30-kii maalmood ee la soo dhaafay')}` : T('Add your phone number below so patients can call you.', 'Hoos ku dar lambarkaaga si bukaanku kuu wacaan.')}</p>
      </div>
    </section>
  );
}
