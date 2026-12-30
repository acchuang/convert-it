'use client';

import { useLocale } from './LocaleProvider';

export default function HomeIntro() {
  const { t } = useLocale();
  return (
    <section className="mb-10">
      <h1
        className="text-4xl sm:text-5xl text-[var(--text-primary)] mb-3"
        style={{
          fontFamily: 'var(--font-display)',
          letterSpacing: '0.06em',
          textWrap: 'balance',
          wordBreak: 'auto-phrase', // Japanese has no spaces, so it would break mid-word
        }}
      >
        {t('home.heading')}
      </h1>
      <p className="text-[var(--text-secondary)] text-base max-w-2xl leading-relaxed">
        {t('home.description')}
      </p>
    </section>
  );
}
