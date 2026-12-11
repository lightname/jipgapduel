'use client';

import { useEffect, useState } from 'react';
import { site } from '@config';
import { Button } from '@/components/Button';
import { ShareIcon } from '@/components/icons';
import { track } from '@/lib/analytics/track';
import { t } from '@/lib/i18n/t';
import { copyShareText } from '../logic/do-share';

export type QuickShareButtonProps = {
  label: string;
  title: string;
  text: string;
  path: string;
  className?: string;
};

export function QuickShareButton({
  label,
  title,
  text,
  path,
  className = '',
}: QuickShareButtonProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(id);
  }, [copied]);

  const buildUrl = (medium: 'webshare' | 'copy') =>
    `${site.SITE_URL}${path}?utm_source=share&utm_medium=${medium}`;

  const handleClick = async () => {
    const nav = navigator as Navigator & { share?: (data: ShareData) => Promise<void> };
    if (typeof nav.share === 'function') {
      track('share_click', { method: 'webshare' });
      try {
        await nav.share({ title, text, url: buildUrl('webshare') });
        track('share_done', { method: 'webshare' });
        return;
      } catch (e) {
        if ((e as { name?: string })?.name === 'AbortError') return;
      }
    }

    track('share_click', { method: 'copy' });
    const ok = await copyShareText(buildUrl('copy'));
    if (ok) {
      setCopied(true);
      track('share_done', { method: 'copy' });
    }
  };

  return (
    <div className={`inline-flex items-center gap-[var(--space-2)] ${className}`}>
      <Button variant="text" icon={<ShareIcon />} onClick={handleClick}>
        {label}
      </Button>
      {copied ? (
        <span role="status" className="type-small font-semibold text-success">
          {t('s05.share.copied')}
        </span>
      ) : null}
    </div>
  );
}
