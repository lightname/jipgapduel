'use client';

import { useSyncExternalStore, type ReactNode } from 'react';
import { LinkButton } from '@/components/Button';
import { Img } from '@/components/Img';
import { kstDate } from '@/features/game';
import { QuickShareButton } from '@/features/share';
import { track } from '@/lib/analytics/track';
import { t } from '@/lib/i18n/t';
import { storage } from '@/lib/storage';

const emptySubscribe = () => () => {};

function getTodayDoneScore(): number | null {
  const rec = storage.getDaily(kstDate());
  if (!rec || !rec.done) return null;
  return rec.answers.filter(Boolean).length;
}

// children(맛보기 문제)가 있으면 그림 자리에 넣고, 카드 두 장이 들어갈 폭을 위해 태블릿까지는 세로로 쌓는다
export function HeroSection({ children }: { children?: ReactNode }) {
  const doneScore = useSyncExternalStore(emptySubscribe, getTodayDoneScore, () => null);

  const badge =
    doneScore !== null ? (
      <span className="type-small inline-flex items-center rounded-[var(--radius-sm)] bg-success-soft px-[var(--space-2)] py-[var(--space-1)] font-semibold text-success">
        {t('s01.hero.doneBadge', { score: doneScore })}
      </span>
    ) : null;

  return (
    <section className="mx-auto w-full max-w-[1120px] px-5 pt-[var(--space-8)] md:px-8 md:pt-[var(--space-12)] xl:pt-[var(--space-20)]">
      <div
        className={`grid grid-cols-1 items-center gap-[var(--space-8)] xl:grid-cols-12 ${
          children ? '' : 'md:grid-cols-8'
        }`}
      >
        <div className={children ? 'xl:col-span-5' : 'md:col-span-5 xl:col-span-6'}>
          <h1 className="type-h1 text-text">{t('s01.hero.title')}</h1>
          <p className="type-body mt-[var(--space-3)] text-text-muted">{t('s01.hero.sub')}</p>
          <p className="type-small mt-[var(--space-4)] text-text">{t('s01.hero.message')}</p>

          <div className="mt-[var(--space-6)]">
            {badge ? <div className="mb-[var(--space-2)] md:hidden">{badge}</div> : null}

            <div className="flex flex-col gap-[var(--space-3)] md:flex-row md:flex-wrap md:items-center">
              <LinkButton
                href="/daily"
                variant="primary"
                onClick={() =>
                  track('cta_click', {
                    screen: 'S-01',
                    cta: 'primary',
                    label_key: 's01.hero.ctaPrimary',
                  })
                }
              >
                {t('s01.hero.ctaPrimary')}
              </LinkButton>

              {badge ? <div className="hidden md:inline-flex">{badge}</div> : null}

              <LinkButton
                href="/infinite"
                variant="secondary"
                onClick={() => {
                  track('cta_click', {
                    screen: 'S-01',
                    cta: 'secondary',
                    label_key: 's01.hero.ctaSecondary',
                  });
                  track('mode_switch', { from: 'S-01', to: 'infinite' });
                }}
              >
                {t('s01.hero.ctaSecondary')}
              </LinkButton>
            </div>

            <p className="type-small mt-[var(--space-3)] text-text-muted">
              {t('s01.hero.noSignup')}
            </p>
            <div className="mt-[var(--space-2)]">
              <QuickShareButton
                label={t('s01.hero.share')}
                title={t('meta.s01.title')}
                text={t('s01.hero.sub')}
                path="/"
              />
            </div>
          </div>
        </div>

        {children ? (
          <div className="w-full max-w-[640px] xl:col-span-7">{children}</div>
        ) : (
          <div className="flex items-center justify-center md:col-span-3 xl:col-span-6">
            <Img
              id="IMG-03"
              priority
              className="h-auto max-h-[220px] w-full object-contain [mask-image:radial-gradient(ellipse_at_center,black_55%,transparent_75%)] md:max-h-none md:max-w-[560px]"
            />
          </div>
        )}
      </div>
    </section>
  );
}
