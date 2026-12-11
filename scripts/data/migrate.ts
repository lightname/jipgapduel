import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { fetchBoundaries, toSggList } from './boundary';
import { buildPool, type EnrichedTrade, type PoolData } from './build-pool';
import { collectIncremental, type RawTradeItem } from './collect';
import { filterTrades } from './filter';
import { geocodeComplexes, type ComplexInput } from './geocode';
import { BASE_LAWD_CODES, formatSggDisplayName } from './lawd-codes';
import { collectMonths } from './months';
import { normalizeTrades } from './normalize';
import { COLLECT } from './rules';
import { kstPoolVersion } from './run-update';
import { buildStats } from './stats';
import { verifyAndWrite } from './verify-pool';

function parseIntArg(args: string[], prefix: string, fallback: number): number {
  const hit = args.find((a) => a.startsWith(prefix));
  if (!hit) return fallback;
  const n = Number(hit.slice(prefix.length));
  return Number.isInteger(n) && n >= 0 ? n : fallback;
}

function seedGeocodeCacheFromPool(
  poolPath = 'public/data/pool.json',
  cacheFile = 'data/cache/geocode.json',
): void {
  if (!existsSync(poolPath)) return;
  try {
    const pool = JSON.parse(readFileSync(poolPath, 'utf8')) as Partial<PoolData>;
    if (!Array.isArray(pool.complexes) || pool.complexes.length === 0) return;
    const cache: Record<string, { lat: number; lng: number; source: 'parcel' | 'road' }> = existsSync(cacheFile)
      ? (JSON.parse(readFileSync(cacheFile, 'utf8')) as Record<
          string,
          { lat: number; lng: number; source: 'parcel' | 'road' }
        >)
      : {};
    let added = 0;
    for (const c of pool.complexes) {
      if (cache[c.id]) continue;
      if (c.coordSource === 'parcel' || c.coordSource === 'road') {
        cache[c.id] = { lat: c.lat, lng: c.lng, source: c.coordSource };
        added += 1;
      }
    }
    if (added > 0) {
      mkdirSync(dirname(cacheFile), { recursive: true });
      writeFileSync(cacheFile, JSON.stringify(cache));
    }
  } catch {
    // ignore malformed existing pool
  }
}

export async function runMigrate(args: string[] = process.argv.slice(2)): Promise<void> {
  const monthsCount = parseIntArg(args, '--months=', 6) || 6;
  const recentCount = Math.min(monthsCount, parseIntArg(args, '--recent=', COLLECT.recentMonths));
  const limit = parseIntArg(args, '--limit=', 30);
  const geoLimit = parseIntArg(args, '--geo-limit=', 300);
  const refreshRecent = args.includes('--refresh-recent');
  const localOnly = args.includes('--local-only');

  const now = new Date();
  const poolVersion = kstPoolVersion(now);
  const generatedAt = now.toISOString();

  console.log(
    `[migrate] START poolVersion=${poolVersion} months=${monthsCount} limit=${limit} geoLimit=${geoLimit} refreshRecent=${refreshRecent} localOnly=${localOnly}`,
  );

  // 1. 시군구 경계 수집 (VWorld 키 또는 KOSTAT GeoJSON 폴백 + 30일 캐시)
  const bnd = await fetchBoundaries();
  if (!bnd.ok) {
    console.error(`[migrate] FAIL boundary ${bnd.error.code}: ${bnd.error.message}`);
    process.exit(1);
  }
  const sggList = toSggList(bnd.data);
  console.log(`[migrate] boundary OK ${sggList.length}개 시군구`);

  // 2. 실거래 증분 수집 (기존 data/raw 보존 + 미수집 항목만 limit만큼 추가)
  let rawItems: RawTradeItem[];
  let remainingTargets = 0;
  if (localOnly) {
    const localPath = '연동결과-부동산실거래/data/005_apt_trade_dev.json';
    if (!existsSync(localPath)) {
      console.error(`[migrate] FAIL local file missing: ${localPath}`);
      process.exit(1);
    }
    const parsed = JSON.parse(readFileSync(localPath, 'utf8')) as { items?: RawTradeItem[] };
    rawItems = parsed.items ?? [];
    console.log(`[migrate] local OK ${rawItems.length}건 (${localPath})`);
  } else {
    const codeSet = new Set([...BASE_LAWD_CODES.map((c) => c.code), ...bnd.data.map((b) => b.code)]);
    const months = collectMonths(now, monthsCount, recentCount);
    const collected = await collectIncremental([...codeSet].sort(), months, {
      limit,
      refreshRecent,
    });
    if (!collected.ok) {
      console.error(`[migrate] FAIL collect ${collected.error.code}: ${collected.error.message}`);
      process.exit(1);
    }
    rawItems = collected.data.items;
    remainingTargets = collected.data.remainingTargets;
    console.log(
      `[migrate] collect OK 누적 ${rawItems.length}건 (신규 ${collected.data.fetchedTargets}건, 기존유지 ${collected.data.skippedTargets}건, 남은대상 ${remainingTargets}건)`,
    );
  }

  // 3. 정규화 + 필터링 (해제·직거래·개인외·토지임대부·이상치 제외)
  const norm = normalizeTrades(rawItems);
  const filtered = filterTrades(norm, { sample: localOnly, fetchedCount: rawItems.length });
  console.log(`[migrate] filter OK ${filtered.trades.length}건`);

  // 4. 기존 pool.json의 단지 좌표를 캐시에 반영한 뒤, 신규 단지만 geoLimit만큼 증분 지오코딩
  seedGeocodeCacheFromPool();
  const complexMap = new Map<string, ComplexInput>();
  for (const t of filtered.trades) {
    if (!complexMap.has(t.complexId)) {
      complexMap.set(t.complexId, {
        complexId: t.complexId,
        complexName: t.complexName,
        lawdCode: t.lawdCode,
        umdName: t.umdName,
        jibun: t.jibun,
        roadAddr: t.roadAddr,
      });
    }
  }
  const geo = await geocodeComplexes([...complexMap.values()], bnd.data, fetch, 'data/cache/geocode.json', geoLimit);
  if (!geo.ok) {
    console.error(`[migrate] FAIL geocode ${geo.error.code}: ${geo.error.message}`);
    process.exit(1);
  }
  const geoMap = geo.data;

  // 5. 풀 & 통계 빌드
  const enriched: EnrichedTrade[] = filtered.trades
    .filter((t) => geoMap.has(t.complexId))
    .map((t) => {
      const g = geoMap.get(t.complexId)!;
      return { ...t, sggCode: g.sggCode, sggName: g.sggName || formatSggDisplayName(g.sggCode) };
    });

  const filteredSggCount = new Set(enriched.map((t) => t.sggCode)).size;
  const yms = enriched.map((t) => t.dealYm).sort();
  const period = { from: yms[0] ?? '', to: yms[yms.length - 1] ?? '' };

  const pool = buildPool({
    trades: enriched,
    geoMap,
    sgg: sggList,
    poolVersion,
    generatedAt,
    period,
    sample: localOnly,
  });
  const stats = buildStats({ allFilteredTrades: enriched, filterCounts: filtered.counts, pool });

  // 6. 검증 및 원자적 저장 (public/data/pool.json, src/generated/stats.json)
  const v = verifyAndWrite({
    pool,
    stats,
    sample: localOnly,
    filteredSggCount: localOnly ? undefined : filteredSggCount,
  });
  if (!v.ok) {
    console.error(`[migrate] FAIL ${v.error.code}: ${v.error.message}`);
    process.exit(1);
  }

  console.log(
    `[migrate] DONE pool=${pool.trades.length}건, complexes=${pool.complexes.length}개, sgg=${stats.sggCount}개, period=${period.from}~${period.to}, remaining=${remainingTargets}건`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runMigrate().catch((e) => {
    console.error(`[migrate] FAIL: ${String(e)}`);
    process.exit(1);
  });
}
