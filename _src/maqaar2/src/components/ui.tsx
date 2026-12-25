import React from 'react';
import {
  LuStethoscope, LuSparkles, LuHand, LuLayers, LuScanSearch, LuFlower2, LuScissors, LuZap, LuBaby, LuWind, LuPalette, LuShieldAlert,
  LuBadgeCheck, LuClock, LuVideo, LuStar,
} from 'react-icons/lu';
import { onLinkClick } from '../lib/router';
import { t } from '../lib/i18n';
import type { VStatus } from '../data/types';

export const ICONS: Record<string, React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>> = {
  LuStethoscope, LuSparkles, LuHand, LuLayers, LuScanSearch, LuFlower2, LuScissors, LuZap, LuBaby, LuWind, LuPalette, LuShieldAlert,
};

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');

export function A({ to, className, children, ...rest }: { to: string; className?: string; children: React.ReactNode } & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a href={to} onClick={onLinkClick} className={className} {...rest}>{children}</a>;
}

export function Btn({ variant = 'primary', className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'soft' }) {
  const v = variant === 'primary' ? 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm'
    : variant === 'soft' ? 'bg-brand-50 text-brand-700 hover:bg-brand-100'
    : 'border border-brand-200 text-navy-900 hover:bg-brand-50';
  return <button {...p} className={cx('inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50', v, className)} />;
}

export function SampleTag() {
  return <span className="inline-flex items-center rounded-md bg-warn-50 px-1.5 py-0.5 text-[11px] font-semibold text-warn-700 ring-1 ring-amber-200" title={t('sample.banner')}>{t('sample.badge')}</span>;
}

/** Shown on every sample listing so it is never mistaken for a real provider or product */
export function SampleBadge() { return <span className="inline-flex items-center rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-800">{t('sample.badge')}</span>; }
export function SampleNote({ kind }: { kind: 'doctor' | 'clinic' | 'company' | 'product' }) {
  return <p role="note" className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><b>{t('sample.badge')}: </b>{t('sample.' + kind)}</p>;
}
export function VerifyBadge({ s, compact }: { s: VStatus; compact?: boolean }) {
  if (s === 'verified') return <span className="inline-flex items-center gap-1 text-xs font-semibold text-ok-600"><LuBadgeCheck className="size-4" aria-hidden />{!compact && t('p.verified')}{compact && <span className="sr-only">{t('p.verified')}</span>}</span>;
  if (s === 'pending') return <span className="inline-flex items-center gap-1 text-xs font-medium text-navy-600"><LuClock className="size-3.5" aria-hidden />{t('p.pending')}</span>;
  return null;
}

export function OnlineChip() {
  return <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700"><LuVideo className="size-3.5" aria-hidden />{t('p.online')}</span>;
}

export function Rating({ value, count }: { value?: number; count: number }) {
  if (!count || !value) return <span className="text-xs text-navy-600">{t('p.noReviews')}</span>;
  return <span className="inline-flex items-center gap-1 text-sm"><LuStar className="size-4 fill-amber-400 text-amber-400" aria-hidden /><b>{value.toFixed(1)}</b><span className="text-navy-600">({count} {t('p.reviews')})</span></span>;
}

const TONES = ['bg-brand-100 text-brand-700', 'bg-sky-100 text-sky-800', 'bg-indigo-100 text-indigo-800', 'bg-cyan-100 text-cyan-800'];
/** Initials avatar. Real profiles will use uploaded photos; samples never use photos of real people. */
export function Avatar({ name, size = 'md', square, src }: { name: string; size?: 'sm' | 'md' | 'lg'; square?: boolean; src?: string }) {
  const ini = name.replace(/^(Dr\.|Sample)\s+/g, '').split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) | 0;
  const s = size === 'lg' ? 'size-24 text-2xl' : size === 'sm' ? 'size-10 text-sm' : 'size-16 text-lg';
  if (src) return <img src={src} alt="" loading="lazy" className={cx('shrink-0 border border-brand-100 bg-white', square ? 'rounded-2xl object-contain' : 'rounded-full object-cover', s)} />;
  return <div aria-hidden className={cx('grid shrink-0 place-items-center font-bold', square ? 'rounded-2xl' : 'rounded-full', s, TONES[Math.abs(h) % TONES.length])}>{ini}</div>;
}

export function Section({ title, action, children, className }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cx('mx-auto w-full max-w-6xl px-4 py-10 sm:px-6', className)}>
      {title && <div className="mb-5 flex items-end justify-between gap-4"><h2 className="text-2xl font-bold tracking-tight text-navy-900">{title}</h2>{action}</div>}
      {children}
    </section>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block text-sm"><span className="mb-1 block font-medium text-navy-800">{label}</span>{children}</label>;
}
export const inputCls = 'w-full rounded-xl border border-brand-200 bg-white px-3 py-2.5 text-sm text-navy-900 placeholder:text-navy-600/60 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100';
