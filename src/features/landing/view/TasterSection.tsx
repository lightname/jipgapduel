'use client';

import { useState } from 'react';
import { LinkButton } from '@/components/Button';
import { QuestionCard, type QuestionCardState, type Pool, type Question } from '@/features/game';
import { track } from '@/lib/analytics/track';
import { formatPrice, formatRatio, pricePerPyeong } from '@/lib/format';
import { t } from '@/lib/i18n/t';

export type TasterSectionProps = {
  pool: Pool;
  question: Question;
};

type Side = 'left' | 'right';

export function TasterSection({ pool, question }: TasterSectionProps) {
  const [selected, setSelected] = useState<Side | null>(null);
  const left = pool.trades[question.left];
  const right = pool.trades[question.right];
  const higher: Side = left.price > right.price ? 'left' : 'right';
  const revealed = selected !== null;
  const correct = selected === higher;

  const cardState = (side: Side): QuestionCardState => {
    if (!revealed) return 'idle';
    if (side !== selected) return 'unpicked';
    return correct ? 'correctPick' : 'wrongPick';
  };

  return (
    <div data-testid="landing-taster" className="w-full">
      <div className="mb-[var(--space-3)]">
        <h2 className="type-h4 text-text">{t('s01.taster.title')}</h2>
        <p className="type-small mt-[var(--space-1)] text-text-muted">
          {revealed ? t('s01.taster.after') : t('s02.question.hint')}
        </p>
      </div>

      <div className="relative grid grid-cols-2 items-stretch gap-[var(--space-3)] md:gap-[var(--space-4)]">
        {(['left', 'right'] as const).map((side) => (
          <QuestionCard
            key={side}
            pool={pool}
            tradeIndex={side === 'left' ? question.left : question.right}
            side={side}
            state={cardState(side)}
            isHigher={side === higher}
            revealed={revealed}
            onSelect={setSelected}
          />
        ))}
        <span
          aria-hidden="true"
          className="type-small pointer-events-none absolute top-1/2 left-1/2 z-10 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[var(--radius-full)] bg-secondary font-extrabold text-white shadow-[var(--shadow-card)]"
        >
          {t('s02.vs')}
        </span>
      </div>

      {revealed ? (
        <div className="reveal-fade mt-[var(--space-4)]">
          <div
            aria-live="polite"
            className={`rounded-[var(--radius-lg)] p-[var(--space-3)] ${
              correct ? 'bg-success-soft' : 'bg-danger-soft'
            }`}
          >
            <p className={`type-h4 ${correct ? 'text-success' : 'text-danger'}`}>
              {correct ? t('s04.verdict.correct') : t('s04.verdict.wrong')}
            </p>
            <p className="type-body tabular-nums text-text">
              {t('s04.verdict.diff', {
                diff: formatPrice(Math.abs(left.price - right.price)),
                ratio: formatRatio(left.price, right.price),
              })}
            </p>
            <p className="type-small mt-[var(--space-1)] tabular-nums text-text-muted">
              {t('s04.verdict.perPyeong', {
                left: formatPrice(pricePerPyeong(left.price, left.areaM2)),
                right: formatPrice(pricePerPyeong(right.price, right.areaM2)),
              })}
            </p>
          </div>
          <LinkButton
            href="/daily"
            variant="primary"
            className="mt-[var(--space-3)] w-full md:w-full"
            onClick={() =>
              track('cta_click', { screen: 'S-01', cta: 'primary', label_key: 's01.taster.cta' })
            }
          >
            {t('s01.taster.cta')}
          </LinkButton>
        </div>
      ) : null}
    </div>
  );
}
