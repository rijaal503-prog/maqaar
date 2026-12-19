import React from 'react';
import { t, getLang } from '../lib/i18n';
import { href } from '../lib/router';
import { A, Section } from '../components/ui';

export default function NotFound() {
  return (
    <Section className="py-24 text-center">
      <p className="text-6xl font-extrabold text-brand-200">404</p>
      <h1 className="mt-4 text-2xl font-bold">{t('nf.title')}</h1>
      <A to={href(getLang())} className="mt-6 inline-block rounded-full bg-brand-600 px-5 py-2.5 font-semibold text-white">{t('nf.back')}</A>
    </Section>
  );
}
