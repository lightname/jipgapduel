import type { Stats } from '../../src/lib/stats';
import type { EnrichedTrade, PoolData } from './build-pool';
import type { FilterCounts } from './filter';
import { PAIRS, STATS_BANDS } from './rules';

function medianInt(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  const raw = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return Math.round(raw);
}

// 전용 3.3㎡(1평)당 가격. 화면의 pricePerPyeong과 같은 식
const perPyeong = (t: EnrichedTrade) => (t.price * 3.3058) / t.areaM2;

const REGION_PREFIX: { prefix: string; region: string }[] = [
  { prefix: '11', region: '서울' },
  { prefix: '28', region: '인천' },
  { prefix: '41', region: '경기' },
];

function priceStat(trades: EnrichedTrade[]) {
  return {
    median: medianInt(trades.map((t) => t.price)),
    ppMedian: medianInt(trades.map(perPyeong)),
    count: trades.length,
  };
}

export function buildStats(opts: {
  allFilteredTrades: EnrichedTrade[];
  filterCounts: FilterCounts;
  pool: PoolData;
}): Stats {
  const { allFilteredTrades, filterCounts, pool } = opts;

  const sggBuckets = new Map<string, { name: string; trades: EnrichedTrade[] }>();
  for (const t of allFilteredTrades) {
    const cur = sggBuckets.get(t.sggCode) ?? { name: t.sggName, trades: [] };
    cur.trades.push(t);
    sggBuckets.set(t.sggCode, cur);
  }

  const bySgg = [...sggBuckets.entries()]
    .filter(([, v]) => v.trades.length >= STATS_BANDS.minSggCount)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([code, v]) => ({ code, name: v.name, ...priceStat(v.trades) }));

  const byRegion = REGION_PREFIX.map(({ prefix, region }) => {
    const trades = allFilteredTrades.filter((t) => t.sggCode.startsWith(prefix));
    const sggCount = new Set(trades.map((t) => t.sggCode)).size;
    return { region, ...priceStat(trades), sggCount };
  }).filter((r) => r.count > 0);

  const monthBuckets = new Map<string, number[]>();
  for (const t of allFilteredTrades) {
    const cur = monthBuckets.get(t.dealYm) ?? [];
    cur.push(t.price);
    monthBuckets.set(t.dealYm, cur);
  }
  const byMonth = [...monthBuckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([ym, prices]) => ({ ym, median: medianInt(prices), count: prices.length }));

  const byArea = STATS_BANDS.area.map((b) => ({
    band: b.band,
    ...priceStat(allFilteredTrades.filter((t) => t.areaM2 > b.min && t.areaM2 <= b.max)),
  }));

  const byAge = STATS_BANDS.age.map((b) => ({
    band: b.band,
    ...priceStat(
      allFilteredTrades.filter((t) => {
        const age = Number(t.dealYm.slice(0, 4)) - t.buildYear;
        return age >= b.min && age <= b.max;
      }),
    ),
  }));

  return {
    schemaVersion: 1,
    generatedAt: pool.generatedAt,
    poolVersion: pool.poolVersion,
    period: pool.period,
    sggCount: pool.sgg.length,
    counts: {
      ...filterCounts,
      poolTrades: pool.trades.length,
    },
    pairBands: {
      easy: { count: pool.pairs.easy.length, minPct: PAIRS.bands.easy.min, maxPct: null },
      medium: {
        count: pool.pairs.medium.length,
        minPct: PAIRS.bands.medium.min,
        maxPct: PAIRS.bands.medium.max,
      },
      hard: {
        count: pool.pairs.hard.length,
        minPct: PAIRS.bands.hard.min,
        maxPct: PAIRS.bands.hard.max,
      },
    },
    overall: {
      ...priceStat(allFilteredTrades),
      complexCount: new Set(allFilteredTrades.map((t) => t.complexId)).size,
    },
    byRegion,
    byMonth,
    bySgg,
    byArea,
    byAge,
  };
}
