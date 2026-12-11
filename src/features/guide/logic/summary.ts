import { formatCount, formatPrice, formatYm } from '@/lib/format';
import { t } from '@/lib/i18n/t';
import type { Stats } from '@/lib/stats';
import type { SummaryTokenName } from './tokens';

const pct = (part: number, whole: number) =>
  whole > 0 ? `${((part / whole) * 100).toFixed(1)}%` : '0%';

const maxBy = <T,>(items: T[], key: (x: T) => number): T | undefined =>
  items.reduce<T | undefined>((best, x) => (best === undefined || key(x) > key(best) ? x : best), undefined);

const minBy = <T,>(items: T[], key: (x: T) => number): T | undefined =>
  maxBy(items, (x) => -key(x));

const REASON_KEYS = [
  'afterCancel',
  'afterDirect',
  'afterNonIndividual',
  'afterLeasehold',
  'afterInsufficient',
  'afterOutlier',
] as const;

// 가이드 본문의 수치 문장. 데이터 갱신 때마다 stats.json에서 다시 만들어져 글이 낡지 않는다.
// 만들 수 없는 조건(빈 표 등)이면 null을 돌려 문장을 빼고 보여준다
export function buildSummary(name: SummaryTokenName, stats: Stats): string | null {
  const period = `${formatYm(stats.period.from)}~${formatYm(stats.period.to)}`;

  if (name === 'overall') {
    const o = stats.overall;
    if (o.count === 0) return null;
    return t('s06.summary.overall', {
      period,
      count: formatCount(o.count),
      complexCount: formatCount(o.complexCount),
      median: formatPrice(o.median),
      pp: formatPrice(o.ppMedian),
    });
  }

  if (name === 'region') {
    const rows = stats.byRegion.filter((r) => r.count > 0);
    const top = maxBy(rows, (r) => r.median);
    const bottom = minBy(rows, (r) => r.median);
    if (!top || !bottom || top === bottom || bottom.median === 0) return null;
    return t('s06.summary.region', {
      list: rows
        .map((r) => t('s06.summary.regionItem', { region: r.region, median: formatPrice(r.median) }))
        .join(', '),
      top: top.region,
      bottom: bottom.region,
      times: (top.median / bottom.median).toFixed(1),
    });
  }

  if (name === 'sgg') {
    const rows = stats.bySgg;
    const top = maxBy(rows, (r) => r.median);
    const low = minBy(rows, (r) => r.median);
    const ppTop = maxBy(rows, (r) => r.ppMedian);
    const busy = maxBy(rows, (r) => r.count);
    if (!top || !low || !ppTop || !busy) return null;
    return t('s06.summary.sgg', {
      topName: top.name,
      topMedian: formatPrice(top.median),
      lowName: low.name,
      lowMedian: formatPrice(low.median),
      ppTopName: ppTop.name,
      ppTop: formatPrice(ppTop.ppMedian),
      busyName: busy.name,
      busyCount: formatCount(busy.count),
    });
  }

  if (name === 'area') {
    const top = maxBy(stats.byArea, (r) => r.count);
    const total = stats.byArea.reduce((sum, r) => sum + r.count, 0);
    if (!top || top.count === 0) return null;
    return t('s06.summary.area', {
      band: top.band,
      count: formatCount(top.count),
      share: pct(top.count, total),
      median: formatPrice(top.median),
    });
  }

  if (name === 'age') {
    const rows = stats.byAge.filter((r) => r.count > 0);
    const first = rows[0];
    const last = rows[rows.length - 1];
    if (!first || !last || first === last) return null;
    return t('s06.summary.age', {
      newBand: first.band,
      newMedian: formatPrice(first.median),
      newPp: formatPrice(first.ppMedian),
      oldBand: last.band,
      oldMedian: formatPrice(last.median),
      oldPp: formatPrice(last.ppMedian),
    });
  }

  if (name === 'month') {
    const rows = stats.byMonth;
    const hi = maxBy(rows, (r) => r.median);
    const lo = minBy(rows, (r) => r.median);
    const busy = maxBy(rows, (r) => r.count);
    if (!hi || !lo || !busy) return null;
    return t('s06.summary.month', {
      min: formatPrice(lo.median),
      max: formatPrice(hi.median),
      busyYm: formatYm(busy.ym),
      busyCount: formatCount(busy.count),
    });
  }

  const c = stats.counts;
  if (c.fetched === 0) return null;
  const steps = ['fetched', ...REASON_KEYS] as const;
  const reasons = REASON_KEYS.map((key, i) => ({
    key,
    removed: c[steps[i]] - c[key],
  }));
  const top = maxBy(reasons, (r) => r.removed)!;
  const removed = c.fetched - c.afterOutlier;
  return t('s06.summary.source', {
    period,
    fetched: formatCount(c.fetched),
    removed: formatCount(removed),
    removedShare: pct(removed, c.fetched),
    remain: formatCount(c.afterOutlier),
    pool: formatCount(c.poolTrades),
    topReason: t(`table.reason.${top.key}`),
    topReasonCount: formatCount(top.removed),
  });
}
