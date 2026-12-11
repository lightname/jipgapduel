import { XMLParser } from 'fast-xml-parser';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { getDataGoKrKey } from './keys';
import type { MonthTarget } from './months';

const API_URL = 'https://apis.data.go.kr/1613000/RTMSDataSvcAptTradeDev/getRTMSDataSvcAptTradeDev';
const DELAYS = [1000, 3000, 9000];
const parser = new XMLParser({ parseTagValue: false, ignoreAttributes: true });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type RawTradeItem = Record<string, string>;
export type CollectResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: string; message: string; context?: Record<string, string> } };

async function fetchPage(
  lawd: string,
  ym: string,
  page: number,
  f: typeof fetch = fetch,
): Promise<CollectResult<{ items: RawTradeItem[]; total: number }>> {
  const q = new URLSearchParams({
    LAWD_CD: lawd,
    DEAL_YMD: ym,
    pageNo: String(page),
    numOfRows: '1000',
  });
  let res: Response;
  try {
    res = await f(`${API_URL}?serviceKey=${getDataGoKrKey()}&${q}`);
  } catch (e) {
    return {
      ok: false,
      error: { code: 'COLLECT_HTTP', message: String(e), context: { lawd, ym } },
    };
  }
  if (!res.ok) {
    return {
      ok: false,
      error: { code: 'COLLECT_HTTP', message: `HTTP ${res.status}`, context: { lawd, ym } },
    };
  }
  const x = parser.parse(await res.text())?.response;
  const code = String(x?.header?.resultCode ?? '');
  if (code !== '000' && code !== '00') {
    return {
      ok: false,
      error: {
        code: 'COLLECT_API',
        message: `${code} ${x?.header?.resultMsg ?? ''}`.trim(),
        context: { lawd, ym },
      },
    };
  }
  const raw = x?.body?.items?.item;
  const items: RawTradeItem[] = raw ? (Array.isArray(raw) ? raw : [raw]) : [];
  return { ok: true, data: { items, total: Number(x?.body?.totalCount ?? 0) } };
}

export async function fetchMonth(
  lawd: string,
  ym: string,
  f: typeof fetch = fetch,
): Promise<CollectResult<RawTradeItem[]>> {
  const all: RawTradeItem[] = [];
  for (let page = 1; ; page++) {
    let r: CollectResult<{ items: RawTradeItem[]; total: number }> | null = null;
    for (let i = 0; i <= DELAYS.length; i++) {
      r = await fetchPage(lawd, ym, page, f);
      if (r.ok) break;
      if (i < DELAYS.length) await sleep(DELAYS[i]);
    }
    if (!r || !r.ok) {
      return r ?? { ok: false, error: { code: 'COLLECT_HTTP', message: 'no response' } };
    }
    all.push(...r.data.items);
    await sleep(100);
    if (all.length >= r.data.total || r.data.items.length === 0) {
      return { ok: true, data: all };
    }
  }
}

export async function collectMonth(
  lawd: string,
  ym: string,
  recent: boolean,
  f: typeof fetch = fetch,
  baseDir = 'data/raw',
): Promise<CollectResult<RawTradeItem[]>> {
  const dir = join(baseDir, lawd);
  const file = join(dir, `${ym}.json`);
  if (!recent && existsSync(file)) {
    return { ok: true, data: JSON.parse(readFileSync(file, 'utf8')) as RawTradeItem[] };
  }
  const r = await fetchMonth(lawd, ym, f);
  if (r.ok) {
    mkdirSync(dir, { recursive: true });
    writeFileSync(file, JSON.stringify(r.data));
    return r;
  }
  if (existsSync(file)) {
    console.warn(`[collect] WARN ${r.error.code}: ${lawd} ${ym} 캐시 사용`);
    return { ok: true, data: JSON.parse(readFileSync(file, 'utf8')) as RawTradeItem[] };
  }
  return {
    ok: false,
    error: { code: 'COLLECT_NO_CACHE', message: r.error.message, context: { lawd, ym } },
  };
}

export async function collectAll(
  codes: string[],
  months: MonthTarget[],
  f: typeof fetch = fetch,
  baseDir = 'data/raw',
): Promise<CollectResult<RawTradeItem[]>> {
  const all: RawTradeItem[] = [];
  for (const lawd of codes) {
    for (const { ym, recent } of months) {
      const r = await collectMonth(lawd, ym, recent, f, baseDir);
      if (!r.ok) return r;
      all.push(...r.data);
      console.log(`[collect] OK ${lawd} ${ym} ${r.data.length}건`);
    }
  }
  return { ok: true, data: all };
}

export type IncrementalCollectStats = {
  items: RawTradeItem[];
  fetchedTargets: number;
  skippedTargets: number;
  remainingTargets: number;
};

export function loadAllRawFromDisk(baseDir = 'data/raw'): RawTradeItem[] {
  if (!existsSync(baseDir)) return [];
  const all: RawTradeItem[] = [];
  for (const lawd of readdirSync(baseDir).sort()) {
    const dir = join(baseDir, lawd);
    let files: string[];
    try {
      files = readdirSync(dir).filter((name) => name.endsWith('.json')).sort();
    } catch {
      continue;
    }
    for (const name of files) {
      const parsed = JSON.parse(readFileSync(join(dir, name), 'utf8')) as RawTradeItem[];
      if (Array.isArray(parsed)) all.push(...parsed);
    }
  }
  return all;
}

export async function collectIncremental(
  codes: string[],
  months: MonthTarget[],
  opts: {
    limit?: number;
    refreshRecent?: boolean;
    f?: typeof fetch;
    baseDir?: string;
  } = {},
): Promise<CollectResult<IncrementalCollectStats>> {
  const limit = opts.limit ?? 30;
  const refreshRecent = opts.refreshRecent ?? false;
  const f = opts.f ?? fetch;
  const baseDir = opts.baseDir ?? 'data/raw';

  const pending: Array<{ lawd: string; ym: string; recent: boolean }> = [];
  let skippedTargets = 0;

  for (const { ym, recent } of months) {
    for (const lawd of codes) {
      const file = join(baseDir, lawd, `${ym}.json`);
      const alreadyExists = existsSync(file);
      if (alreadyExists && !(refreshRecent && recent)) {
        skippedTargets += 1;
        continue;
      }
      pending.push({ lawd, ym, recent });
    }
  }

  const batch = limit > 0 ? pending.slice(0, limit) : pending;
  let fetchedTargets = 0;

  for (const target of batch) {
    const r = await collectMonth(
      target.lawd,
      target.ym,
      refreshRecent && target.recent,
      f,
      baseDir,
    );
    if (!r.ok) return r;
    fetchedTargets += 1;
    console.log(`[collect] NEW ${target.lawd} ${target.ym} ${r.data.length}건 (${fetchedTargets}/${batch.length})`);
  }

  const items = loadAllRawFromDisk(baseDir);
  return {
    ok: true,
    data: {
      items,
      fetchedTargets,
      skippedTargets,
      remainingTargets: Math.max(0, pending.length - batch.length),
    },
  };
}
