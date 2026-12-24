import React, { useEffect, useState } from 'react';
import { LuEye, LuEyeOff, LuPencil, LuPlus } from 'react-icons/lu';
import { tx, getLang, LANGS, type Lang } from '../lib/i18n';
import { href } from '../lib/router';
import { SPECIALTIES } from '../data/geo';
import { catName } from '../data/catalog';
import { rest, insert, patch } from '../lib/supa';
import { A, Btn, Field, inputCls, cx } from '../components/ui';

const pick = (m: Record<string, string> | null | undefined) => (m ? m[getLang()] || m.en || Object.values(m)[0] || '' : '');

/** Admin: every product (any status), with hide / show. */
export function ProductsAdmin() {
  const lang = getLang();
  const [rows, setRows] = useState<any[] | null>(null); const [err, setErr] = useState('');
  const load = () => rest<any[]>('products?select=id,slug,name,brand,category,status,prescription_only,companies(name,slug,status)&order=created_at.desc&limit=300').then(setRows).catch(x => setErr(x.message));
  useEffect(() => { load(); }, []);
  const setStatus = async (id: string, status: string) => { try { await patch('products', `id=eq.${id}`, { status }); load(); } catch (x) { setErr((x as Error).message); } };
  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold">{tx({ en: 'Products', so: 'Alaabta' })} <span className="text-navy-600">({rows?.length ?? '…'})</span></h2>
      {err && <p className="mt-2 text-sm text-rose-700">{err}</p>}
      <ul className="mt-3 divide-y divide-brand-100 rounded-2xl border border-brand-100 text-sm">
        {rows?.length === 0 && <li className="px-4 py-3 text-navy-600">—</li>}
        {rows?.map(p => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
            <span><A to={href(lang, 'product', undefined, { s: p.slug })} className="font-medium hover:text-brand-700">{p.name}</A> <span className="text-xs text-navy-600">· {p.companies?.name} · {tx(catName(p.category))}{p.prescription_only ? ' · Rx' : ''}</span></span>
            <span className="flex items-center gap-2">
              <span className={cx('rounded px-1.5 py-0.5 text-[11px] font-semibold', p.status === 'published' ? 'bg-ok-50 text-ok-600' : p.status === 'hidden' ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600')}>{p.status}</span>
              {p.status === 'hidden'
                ? <button onClick={() => setStatus(p.id, 'draft')} className="inline-flex items-center gap-1 rounded-full border border-brand-200 px-2.5 py-1 text-xs font-semibold"><LuEye className="size-3.5" />{tx({ en: 'Release', so: 'Sii daa' })}</button>
                : <button onClick={() => setStatus(p.id, 'hidden')} className="inline-flex items-center gap-1 rounded-full border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700"><LuEyeOff className="size-3.5" />{tx({ en: 'Hide', so: 'Qari' })}</button>}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

interface Cond { id?: string; slug: string; name: Record<string, string>; summary: Record<string, string>; body: Record<string, string>; specialty_id: string; reviewed_by: string; reviewed_at: string; status: string }
const blank = (): Cond => ({ slug: '', name: {}, summary: {}, body: {}, specialty_id: '', reviewed_by: '', reviewed_at: '', status: 'draft' });

/** Admin: skin-conditions library. Publishing needs a named reviewing doctor and a review date (also enforced in the database). */
export function ConditionsAdmin() {
  const [rows, setRows] = useState<any[] | null>(null);
  const [edit, setEdit] = useState<Cond | null>(null); const [L, setL] = useState<Lang>('en');
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<[boolean, string] | null>(null);
  const load = () => rest<any[]>('conditions?select=*&order=slug.asc').then(setRows).catch(x => setMsg([false, x.message]));
  useEffect(() => { load(); }, []);
  const up = (p: Partial<Cond>) => edit && setEdit({ ...edit, ...p });
  const setLangField = (k: 'name' | 'summary' | 'body', v: string) => edit && up({ [k]: { ...edit[k], [L]: v } } as Partial<Cond>);
  const save = async (ev: React.FormEvent) => {
    ev.preventDefault(); if (!edit) return; setMsg(null);
    if (edit.status === 'published' && (!edit.reviewed_by.trim() || !edit.reviewed_at)) return setMsg([false, tx({ en: 'Publishing needs the reviewing doctor and the review date.', so: 'Daabacaaddu waxay u baahan tahay magaca dhakhtarka dib u eegay iyo taariikhda.' })]);
    if (!edit.name.en && !Object.values(edit.name).some(Boolean)) return setMsg([false, 'Name?']);
    setBusy(true);
    const clean = (m: Record<string, string>) => Object.fromEntries(Object.entries(m).filter(([, v]) => v && v.trim()));
    const slug = edit.slug.trim() || (edit.name.en || Object.values(edit.name)[0] || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const row = { slug, name: clean(edit.name), summary: clean(edit.summary), body: clean(edit.body), specialty_id: edit.specialty_id || null, reviewed_by: edit.reviewed_by.trim() || null, reviewed_at: edit.reviewed_at || null, status: edit.status, updated_at: new Date().toISOString() };
    try { if (edit.id) await patch('conditions', `id=eq.${edit.id}`, row); else await insert('conditions', row); setEdit(null); setMsg([true, '✓']); load(); }
    catch (x) { setMsg([false, (x as Error).message]); } finally { setBusy(false); }
  };
  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{tx({ en: 'Skin-conditions library', so: 'Maktabadda cudurrada maqaarka' })} <span className="text-navy-600">({rows?.length ?? '…'})</span></h2>
        {!edit && <Btn onClick={() => { setEdit(blank()); setL('en'); setMsg(null); }}><LuPlus className="size-4" />{tx({ en: 'New article', so: 'Maqaal cusub' })}</Btn>}
      </div>
      <p className="mt-1 text-sm text-navy-600">{tx({ en: 'Drafts are private. An article goes public only with a reviewing doctor’s name and date. Do not publish machine translations without review.', so: 'Qabyada waa qarsoon yihiin. Maqaal wuxuu soo baxaa oo keliya marka la qoro magaca dhakhtarka dib u eegay iyo taariikhda. Turjumaad mashiin ah ha daabicin adigoo aan dib u eegin.' })}</p>
      {msg && !edit && <p className={cx('mt-2 text-sm', msg[0] ? 'text-ok-600' : 'text-rose-700')}>{msg[1]}</p>}
      {edit && (
        <form onSubmit={save} className="mt-4 grid gap-4 rounded-2xl border border-brand-100 p-4">
          <div className="flex flex-wrap gap-1" role="tablist">{LANGS.map(l => <button type="button" role="tab" aria-selected={L === l.code} key={l.code} onClick={() => setL(l.code)} className={cx('rounded-full px-3 py-1.5 text-sm', L === l.code ? 'bg-brand-600 font-semibold text-white' : 'border border-brand-200')}>{l.name}{edit.body[l.code] ? ' ✓' : ''}</button>)}</div>
          <div dir={L === 'ar' ? 'rtl' : 'ltr'} className="grid gap-3">
            <Field label={`Name (${L})`}><input className={inputCls} value={edit.name[L] || ''} onChange={ev => setLangField('name', ev.target.value)} /></Field>
            <Field label={`Summary (${L})`}><input className={inputCls} value={edit.summary[L] || ''} onChange={ev => setLangField('summary', ev.target.value)} /></Field>
            <Field label={`Body (${L}) – blank line between paragraphs, "## " for headings, "- " for lists`}><textarea rows={14} className={cx(inputCls, 'font-mono text-[13px]')} value={edit.body[L] || ''} onChange={ev => setLangField('body', ev.target.value)} /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <Field label="Slug"><input className={inputCls} dir="ltr" value={edit.slug} onChange={ev => up({ slug: ev.target.value })} /></Field>
            <Field label={tx({ en: 'Specialty', so: 'Takhasus' })}><select className={inputCls} value={edit.specialty_id} onChange={ev => up({ specialty_id: ev.target.value })}><option value="">—</option>{SPECIALTIES.map(s => <option key={s.id} value={s.id}>{tx(s.name)}</option>)}</select></Field>
            <Field label={tx({ en: 'Reviewed by (doctor)', so: 'Dhakhtarka dib u eegay' })}><input className={inputCls} value={edit.reviewed_by} onChange={ev => up({ reviewed_by: ev.target.value })} /></Field>
            <Field label={tx({ en: 'Review date', so: 'Taariikhda' })}><input type="date" className={inputCls} value={edit.reviewed_at} onChange={ev => up({ reviewed_at: ev.target.value })} /></Field>
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="size-4 accent-brand-600" checked={edit.status === 'published'} onChange={ev => up({ status: ev.target.checked ? 'published' : 'draft' })} />{tx({ en: 'Published', so: 'La daabacay' })}</label>
          <div className="flex flex-wrap items-center gap-3"><Btn disabled={busy}>{busy ? '…' : tx({ en: 'Save', so: 'Kaydi' })}</Btn><Btn type="button" variant="ghost" onClick={() => setEdit(null)}>{tx({ en: 'Cancel', so: 'Jooji' })}</Btn>{msg && <span className={cx('text-sm', msg[0] ? 'text-ok-600' : 'text-rose-700')}>{msg[1]}</span>}</div>
        </form>
      )}
      <ul className="mt-3 divide-y divide-brand-100 rounded-2xl border border-brand-100 text-sm">
        {rows?.length === 0 && <li className="px-4 py-3 text-navy-600">—</li>}
        {rows?.map(r => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
            <span><b>{pick(r.name)}</b> <span className="text-xs text-navy-600">· {Object.keys(r.body || {}).join(', ').toUpperCase() || '—'}{r.reviewed_by ? ` · ${r.reviewed_by}` : ''}</span></span>
            <span className="flex items-center gap-2"><span className={cx('rounded px-1.5 py-0.5 text-[11px] font-semibold', r.status === 'published' ? 'bg-ok-50 text-ok-600' : 'bg-slate-100 text-slate-600')}>{r.status}</span>
              <button onClick={() => { setEdit({ ...blank(), ...r, specialty_id: r.specialty_id || '', reviewed_by: r.reviewed_by || '', reviewed_at: r.reviewed_at || '', summary: r.summary || {}, body: r.body || {} }); setL('en'); setMsg(null); }} className="rounded-full p-1.5 hover:bg-brand-50" aria-label="Edit"><LuPencil className="size-4" /></button></span>
          </li>
        ))}
      </ul>
    </section>
  );
}
