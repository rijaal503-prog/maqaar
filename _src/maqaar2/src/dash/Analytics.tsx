// Doctor / clinic analytics: profile views, calls, WhatsApp, bookings, ratings, gross → commission → net, with date filters and daily charts.
import React, { useEffect, useState } from 'react';
import { L, Card, Stat, Err, inp, money, rpc, ymd } from './core';
import { cx } from '../components/ui';

type Daily = { day: string; views: number; calls: number; whatsapp: number; bookings: number; revenue: number };
const PRESETS: [string, string, number][] = [['7', L('7 days', '7 maalmood'), 7], ['30', L('30 days', '30 maalmood'), 30], ['90', L('90 days', '90 maalmood'), 90], ['365', L('12 months', '12 bilood'), 365]];

function Bars({ data, k, label, fmt = (n: number) => String(n) }: { data: Daily[]; k: keyof Omit<Daily, 'day'>; label: string; fmt?: (n: number) => string }) {
  const [hov, setHov] = useState<number | null>(null);
  const W = 600, H = 140, P = 22; const max = Math.max(1, ...data.map(d => +d[k]));
  const bw = (W - 8) / Math.max(1, data.length); const total = data.reduce((s, d) => s + +d[k], 0);
  return <figure className="rounded-2xl border border-brand-100 bg-white p-4">
    <figcaption className="flex items-baseline justify-between"><span className="text-sm font-semibold">{label}</span><span className="text-sm tabular-nums text-navy-600">{fmt(total)}</span></figcaption>
    <div className="relative mt-2">
      <svg viewBox={`0 0 ${W} ${H + P}`} className="w-full" role="img" aria-label={`${label}: ${fmt(total)}`} onMouseLeave={() => setHov(null)}>
        <line x1="0" x2={W} y1={H} y2={H} stroke="#D3EFDF" />
        <text x="0" y="10" fontSize="10" fill="#545E66">{fmt(max)}</text>
        {data.map((d, i) => { const h = (+d[k] / max) * (H - 16); const x = 4 + i * bw; const w = Math.max(1, bw - 2);
          return <g key={d.day} onMouseEnter={() => setHov(i)}>
            <rect x={x - 1} y={0} width={bw} height={H} fill="transparent" />
            {h > 0 && <path d={`M${x},${H} v${-(h - Math.min(4, w / 2, h))} q0,${-Math.min(4, w / 2, h)} ${Math.min(4, w / 2)},${-Math.min(4, w / 2, h)} h${w - 2 * Math.min(4, w / 2)} q${Math.min(4, w / 2)},0 ${Math.min(4, w / 2)},${Math.min(4, w / 2, h)} V${H} z`} fill={hov === i ? '#175436' : '#2E8B57'} />}
          </g>; })}
        {data.length > 0 && <><text x="2" y={H + 16} fontSize="10" fill="#545E66">{data[0].day.slice(5)}</text><text x={W - 2} y={H + 16} fontSize="10" fill="#545E66" textAnchor="end">{data[data.length - 1].day.slice(5)}</text></>}
      </svg>
      {hov !== null && data[hov] && <div className="pointer-events-none absolute -top-2 rounded-lg bg-navy-900 px-2 py-1 text-xs text-white" style={{ left: `${Math.min(80, (hov / data.length) * 100)}%` }}>{data[hov].day} · <b>{fmt(+data[hov][k])}</b></div>}
    </div>
  </figure>;
}

export default function Analytics() {
  const [preset, setPreset] = useState('30'); const [from, setFrom] = useState(''); const [to, setTo] = useState('');
  const [r, setR] = useState<any>(null); const [e, setE] = useState(''); const [table, setTable] = useState(false);
  useEffect(() => {
    const today = ymd(new Date());
    const f = preset === 'custom' ? from : ymd(new Date(Date.now() - (+preset - 1) * 864e5)); const t = preset === 'custom' ? to : today;
    if (!f || !t) return; setR(null); setE('');
    rpc<any>('provider_analytics', { p_from: f, p_to: t }).then(setR).catch(x => setE(x.message));
  }, [preset, from, to]);
  const cur = r?.currency || 'USD'; const ap = r?.appointments || {};
  const req = Object.values(ap).reduce((s: number, n) => s + (n as number), 0) as number;
  const confirmed = ['confirmed', 'checked_in', 'in_consultation', 'completed'].reduce((s, k) => s + (ap[k] || 0), 0);
  const cancelled = (ap.cancelled || 0) + (ap.no_show || 0);
  const net = r ? +r.gross - +r.commission : 0; const daily: Daily[] = r?.daily || [];
  const m = (n: number) => money(n, cur);
  return <div className="grid gap-5">
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={L('Date range', 'Muddada')}>
      {PRESETS.map(([k, l]) => <button key={k} onClick={() => setPreset(k)} aria-pressed={preset === k} className={cx('rounded-full px-3 py-1.5 text-sm font-medium', preset === k ? 'bg-navy-900 text-white' : 'border border-brand-200 bg-white')}>{l}</button>)}
      <button onClick={() => setPreset('custom')} aria-pressed={preset === 'custom'} className={cx('rounded-full px-3 py-1.5 text-sm font-medium', preset === 'custom' ? 'bg-navy-900 text-white' : 'border border-brand-200 bg-white')}>{L('Custom', 'Gaar')}</button>
      {preset === 'custom' && <><input type="date" aria-label="From" className={cx(inp, 'w-auto!')} value={from} onChange={x => setFrom(x.target.value)} /><input type="date" aria-label="To" className={cx(inp, 'w-auto!')} value={to} onChange={x => setTo(x.target.value)} /></>}
    </div>
    <Err e={e} />
    {!r && !e && <p className="text-navy-600">…</p>}
    {r && <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={L('Profile views', 'Booqashooyinka bogga')} value={r.views} hint={L('unique visitors per day', 'qof kasta hal mar maalintii')} />
        <Stat label={L('Phone calls', 'Wicitaannada')} value={r.calls} hint={L('taps on “Call”', 'riixitaanka “Wac”')} />
        <Stat label="WhatsApp" value={r.whatsapp} hint={L('taps on “WhatsApp”', 'riixitaanka “WhatsApp”')} />
        <Stat label={L('Average rating', 'Celceliska qiimeynta')} value={r.rating?.avg ? `${r.rating.avg} ★` : '—'} hint={`${r.rating?.count || 0} ${L('published reviews', 'faallo la daabacay')}`} />
        <Stat label={L('Appointment requests', 'Codsiyada ballamaha')} value={req} />
        <Stat label={L('Confirmed bookings', 'Ballamaha la xaqiijiyay')} value={confirmed} />
        <Stat label={L('Completed', 'La dhammeeyay')} value={ap.completed || 0} />
        <Stat label={L('Cancellation rate', 'Heerka joojinta')} value={req ? `${Math.round((cancelled / req) * 100)}%` : '—'} hint={L('cancelled + no-show', 'la joojiyay + iman waayay')} />
      </div>
      <Card title={L('Earnings statement', 'Warbixinta dakhliga')}>
        <table className="w-full text-sm"><tbody className="divide-y divide-brand-50">
          <tr><td className="py-2">{L('Payments received (gross)', 'Lacagaha la helay (guud)')}</td><td className="py-2 text-end tabular-nums">{m(+r.gross)}</td><td className="py-2 text-end tabular-nums text-navy-600">{m(+r.gross_total)}</td></tr>
          <tr><td className="py-2">{L('Maqaar commission', 'Komishanka Maqaar')}</td><td className="py-2 text-end tabular-nums">− {m(+r.commission)}</td><td className="py-2 text-end tabular-nums text-navy-600">− {m(+r.commission_total)}</td></tr>
          <tr className="font-bold"><td className="py-2">{L('Net earnings', 'Dakhliga saafiga ah')}</td><td className="py-2 text-end tabular-nums">{m(net)}</td><td className="py-2 text-end tabular-nums text-navy-600">{m(+r.gross_total - +r.commission_total)}</td></tr>
        </tbody><tfoot><tr className="text-xs text-navy-600"><td /><td className="text-end">{L('selected period', 'muddada la doortay')}</td><td className="text-end">{L('all time', 'weligeed')}</td></tr></tfoot></table>
        <p className="mt-3 text-xs text-navy-600">{L('Commission is only charged on recorded payments. Calls and WhatsApp messages are never charged.', 'Komishan waxaa laga qaadaa oo keliya lacagaha la diiwaangeliyay. Wicitaannada iyo WhatsApp-ka marnaba lacag lagama qaado.')}</p>
      </Card>
      <div className="flex justify-end"><button onClick={() => setTable(!table)} className="text-sm font-semibold text-brand-700 underline">{table ? L('Show charts', 'Muuji garaafyada') : L('Show as table', 'Muuji shax ahaan')}</button></div>
      {!table ? <div className="grid gap-3 lg:grid-cols-2">
        <Bars data={daily} k="views" label={L('Profile views per day', 'Booqashooyinka maalintii')} />
        <Bars data={daily} k="calls" label={L('Calls per day', 'Wicitaannada maalintii')} />
        <Bars data={daily} k="whatsapp" label={L('WhatsApp per day', 'WhatsApp maalintii')} />
        <Bars data={daily} k="bookings" label={L('Booking requests per day', 'Codsiyada ballamaha maalintii')} />
        <Bars data={daily} k="revenue" label={L('Payments received per day', 'Lacagaha la helay maalintii')} fmt={m} />
      </div> : <div className="overflow-x-auto rounded-2xl border border-brand-100 bg-white"><table className="w-full text-sm">
        <thead><tr className="text-start text-xs text-navy-600">{[L('Day', 'Maalin'), L('Views', 'Booqasho'), L('Calls', 'Wicitaan'), 'WhatsApp', L('Bookings', 'Ballamo'), L('Payments', 'Lacag')].map(h => <th key={h} className="px-3 py-2 text-start font-semibold">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-brand-50">{[...daily].reverse().map(d => <tr key={d.day}><td className="px-3 py-1.5">{d.day}</td><td className="px-3 py-1.5 tabular-nums">{d.views}</td><td className="px-3 py-1.5 tabular-nums">{d.calls}</td><td className="px-3 py-1.5 tabular-nums">{d.whatsapp}</td><td className="px-3 py-1.5 tabular-nums">{d.bookings}</td><td className="px-3 py-1.5 tabular-nums">{m(d.revenue)}</td></tr>)}</tbody></table></div>}
    </>}
  </div>;
}
