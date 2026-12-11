'use client';

import Link from 'next/link';
import { t } from '@/lib/i18n/t';
import { track } from '@/lib/analytics/track';

export type DataSourceVariant = 'footer' | 'reveal' | 'guide' | 'landing';

export type DataSourceProps = {
  variant: DataSourceVariant;
  linkable: boolean;
  from?: string;
};

const DEFAULT_FROM: Record<DataSourceVariant, string> = {
  footer: 'footer',
  reveal: 'S-04',
  guide: 'S-06',
  landing: 'S-01',
};

// 갱신 날짜는 표시하지 않는다(시간이 지나면 낡아 보임). 데이터 기간은 각 표·문장이 보여준다
export function DataSource({ variant, linkable, from }: DataSourceProps) {
  const screenFrom = from ?? DEFAULT_FROM[variant];

  const onLinkClick = () => {
    track('internal_link_click', { from: screenFrom, to: 'CT-01' });
  };

  if (variant === 'footer') {
    return (
      <p className="type-small text-text-muted">
        {t('common.source.footer')}
      </p>
    );
  }

  if (variant === 'guide') {
    return (
      <p className="type-small text-text-muted">
        {t('common.source.guide')}
      </p>
    );
  }

  if (variant === 'reveal') {
    return (
      <p className="type-small text-text-muted">
        <span>{t('common.source.reveal')}</span>
        {linkable ? (
          <>
            <span> · </span>
            <Link
              href="/guide/data-source"
              onClick={onLinkClick}
              className="btn-text type-small h-auto px-0"
            >
              {t('common.source.revealLink')}
            </Link>
          </>
        ) : null}
      </p>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <p className="type-body text-text">{t('common.source.landing')}</p>
      {linkable ? (
        <Link href="/guide/data-source" onClick={onLinkClick} className="btn-text">
          {t('common.source.landingLink')}
        </Link>
      ) : null}
    </div>
  );
}
