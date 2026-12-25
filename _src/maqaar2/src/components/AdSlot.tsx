// Labelled advertisement slot (admin-managed). Renders nothing when no ad is active.
import React, { useEffect, useState } from 'react';
import { rest } from '../lib/supa';
import { tx } from '../lib/i18n';

export default function AdSlot({ placement }: { placement: 'home' | 'products' | 'directory' }) {
  const [ad, setAd] = useState<any>(null);
  useEffect(() => { rest<any[]>(`advertisements?placement=eq.${placement}&select=id,title,body,image_url,link_url,advertiser&limit=5`).then(r => r.length && setAd(r[Math.floor(Math.random() * r.length)])).catch(() => {}); }, [placement]);
  if (!ad) return null;
  return (
    <a href={ad.link_url} target="_blank" rel="noopener sponsored" className="flex items-center gap-4 rounded-2xl border border-brand-100 bg-white p-4 hover:border-brand-300">
      {ad.image_url && <img src={ad.image_url} alt="" className="size-16 shrink-0 rounded-xl object-cover" />}
      <span className="min-w-0"><span className="text-[11px] font-semibold uppercase text-navy-600">{tx({ en: 'Ad', so: 'Xayeysiis', ar: 'إعلان', fr: 'Publicité', sw: 'Tangazo', tr: 'Reklam', am: 'ማስታወቂያ' })}{ad.advertiser ? ` · ${ad.advertiser}` : ''}</span><span className="block font-bold">{ad.title}</span>{ad.body && <span className="block text-sm text-navy-600">{ad.body}</span>}</span>
    </a>
  );
}
