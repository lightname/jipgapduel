import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { getVworldKey } from './keys';
import { project } from '../../src/features/map/logic/projection';
import {
  BASE_LAWD_CODES,
  DERIVED_BOUNDARIES,
  RETIRED_LAWD_CODES,
  SPLIT_LNG,
  formatSggDisplayName,
  getLawdEntry,
} from './lawd-codes';

const VWORLD_DATA_URL = 'https://api.vworld.kr/req/data';
const KOSTAT_GEOJSON_URL =
  'https://raw.githubusercontent.com/southkorea/southkorea-maps/master/kostat/2018/json/skorea-municipalities-2018-geo.json';
const CACHE_TTL_MS = 30 * 86400 * 1000;

export type Ring = [number, number][];

export type BoundaryFeature = {
  code: string;
  sigKorNm: string;
  name: string;
  rings: Ring[];
  centroid: { lat: number; lng: number };
  path: string;
};

export type SggOutput = { code: string; name: string; path: string };

export type BoundaryResult =
  | { ok: true; data: BoundaryFeature[] }
  | { ok: false; error: { code: 'BOUNDARY_FAILED'; message: string } };

export function simplify(pts: [number, number][], tol = 0.002): [number, number][] {
  if (pts.length < 3) return pts;
  const a = pts[0];
  const b = pts[pts.length - 1];
  let idx = 0;
  let max = 0;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const denom = Math.hypot(dx, dy) || 1;

  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i];
    const d =
      dx === 0 && dy === 0
        ? Math.hypot(x - a[0], y - a[1])
        : Math.abs(dy * x - dx * y + b[0] * a[1] - b[1] * a[0]) / denom;
    if (d > max) {
      max = d;
      idx = i;
    }
  }
  if (max <= tol) return [a, b];
  return [
    ...simplify(pts.slice(0, idx + 1), tol).slice(0, -1),
    ...simplify(pts.slice(idx), tol),
  ];
}

export function pointInRing(lng: number, lat: number, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

export function toPath(polygons: Ring[][]): string {
  const parts: string[] = [];
  for (const poly of polygons) {
    const outer = poly[0];
    if (!outer) continue;
    const simp = simplify(outer);
    if (simp.length < 4) continue;
    const coords = simp.map(([lng, lat]) => project(lng, lat));
    const d = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ');
    parts.push(`${d} Z`);
  }
  return parts.join(' ');
}

function calcCentroid(rings: Ring[]): { lat: number; lng: number } {
  let sumLng = 0;
  let sumLat = 0;
  let count = 0;
  for (const ring of rings) {
    for (const [lng, lat] of ring) {
      sumLng += lng;
      sumLat += lat;
      count += 1;
    }
  }
  return count > 0 ? { lat: sumLat / count, lng: sumLng / count } : { lat: 0, lng: 0 };
}

type RawVworldFeature = {
  properties?: { sig_cd?: string; sig_kor_nm?: string };
  geometry?: { type?: string; coordinates?: unknown };
};

function parseFeature(f: RawVworldFeature): BoundaryFeature | null {
  const code = (f.properties?.sig_cd ?? '').trim();
  const sigKorNm = (f.properties?.sig_kor_nm ?? '').trim();
  if (!code || !f.geometry?.coordinates) return null;
  const polygons: Ring[][] =
    f.geometry.type === 'Polygon'
      ? [f.geometry.coordinates as Ring[]]
      : (f.geometry.coordinates as Ring[][]);
  const rings = polygons.map((p) => p[0]).filter((r): r is Ring => Array.isArray(r) && r.length > 0);
  return {
    code,
    sigKorNm,
    name: formatSggDisplayName(code, sigKorNm),
    rings,
    centroid: calcCentroid(rings),
    path: toPath(polygons),
  };
}

async function fetchBoundariesFromKostat(f: typeof fetch): Promise<BoundaryResult> {
  let res: Response;
  try {
    res = await f(KOSTAT_GEOJSON_URL);
  } catch (e) {
    return { ok: false, error: { code: 'BOUNDARY_FAILED', message: String(e) } };
  }
  if (!res.ok) {
    return { ok: false, error: { code: 'BOUNDARY_FAILED', message: `KOSTAT HTTP ${res.status}` } };
  }

  type KostatFeature = {
    properties?: { code?: string; name?: string };
    geometry?: { type?: string; coordinates?: unknown };
  };
  const json = (await res.json()) as { features?: KostatFeature[] };
  const features = json.features ?? [];

  const sidoMap: Record<string, string> = { '11': '11', '23': '28', '31': '41' };
  const normName = (s: string) => s.replace(/\s+/g, '');
  const lawdByKey = new Map<string, { code: string; name: string }>();
  for (const entry of BASE_LAWD_CODES) {
    const key = `${entry.code.slice(0, 2)}:${normName(entry.name)}`;
    if (!lawdByKey.has(key)) lawdByKey.set(key, { code: entry.code, name: entry.name });
  }

  const all: BoundaryFeature[] = [];
  for (const feat of features) {
    const kCode = (feat.properties?.code ?? '').trim();
    const kNameRaw = (feat.properties?.name ?? '').trim();
    const sido = sidoMap[kCode.slice(0, 2)];
    if (!sido || !kNameRaw || !feat.geometry?.coordinates) continue;

    const kName = sido === '28' && kNameRaw === '남구' ? '미추홀구' : kNameRaw;
    const matched = lawdByKey.get(`${sido}:${normName(kName)}`);
    if (!matched) continue;

    const polygons: Ring[][] =
      feat.geometry.type === 'Polygon'
        ? [feat.geometry.coordinates as Ring[]]
        : (feat.geometry.coordinates as Ring[][]);
    const rings = polygons.map((p) => p[0]).filter((r): r is Ring => Array.isArray(r) && r.length > 0);
    all.push({
      code: matched.code,
      sigKorNm: matched.name,
      name: formatSggDisplayName(matched.code, matched.name),
      rings,
      centroid: calcCentroid(rings),
      path: toPath(polygons),
    });
  }

  if (all.length === 0) {
    return { ok: false, error: { code: 'BOUNDARY_FAILED', message: 'KOSTAT matched 0 features' } };
  }
  all.sort((a, b) => a.code.localeCompare(b.code));
  return { ok: true, data: all };
}

export async function fetchBoundaries(
  f: typeof fetch = fetch,
  cacheFile = 'data/cache/sgg-boundary.json',
): Promise<BoundaryResult> {
  if (existsSync(cacheFile) && Date.now() - statSync(cacheFile).mtimeMs < CACHE_TTL_MS) {
    const cached = JSON.parse(readFileSync(cacheFile, 'utf8')) as BoundaryFeature[];
    return { ok: true, data: cached };
  }

  const vworldKey = getVworldKey();
  if (f === fetch && !vworldKey) {
    const kostat = await fetchBoundariesFromKostat(f);
    if (!kostat.ok) return kostat;
    mkdirSync(dirname(cacheFile), { recursive: true });
    writeFileSync(cacheFile, JSON.stringify(kostat.data));
    return kostat;
  }

  const all: BoundaryFeature[] = [];
  for (const sido of ['11', '28', '41']) {
    const q = new URLSearchParams({
      service: 'data',
      request: 'GetFeature',
      data: 'LT_C_ADSIGG_INFO',
      attrFilter: `sig_cd:like:${sido}`,
      geometry: 'true',
      crs: 'EPSG:4326',
      size: '1000',
      page: '1',
      format: 'json',
      key: vworldKey,
    });
    let res: Response;
    try {
      res = await f(`${VWORLD_DATA_URL}?${q}`);
    } catch (e) {
      return { ok: false, error: { code: 'BOUNDARY_FAILED', message: String(e) } };
    }
    if (!res.ok) {
      return { ok: false, error: { code: 'BOUNDARY_FAILED', message: `HTTP ${res.status}` } };
    }
    const json = (await res.json()) as {
      response?: { status?: string; result?: { featureCollection?: { features?: RawVworldFeature[] } } };
    };
    if (json?.response?.status !== 'OK') {
      return {
        ok: false,
        error: { code: 'BOUNDARY_FAILED', message: `status=${json?.response?.status ?? 'UNKNOWN'}` },
      };
    }
    const features = json.response.result?.featureCollection?.features ?? [];
    for (const feat of features) {
      const parsed = parseFeature(feat);
      if (parsed) all.push(parsed);
    }
  }

  all.sort((a, b) => a.code.localeCompare(b.code));
  mkdirSync(dirname(cacheFile), { recursive: true });
  writeFileSync(cacheFile, JSON.stringify(all));
  return { ok: true, data: all };
}

// 현재 행정구역 경계가 빠진 경우(KOSTAT 2018 폴백) 옛 경계로 새 시군구를 만들고 폐지 코드는 뺀다.
// 이미 현재 코드 경계가 있으면(VWorld) 그대로 둔다.
export function applyRegionChanges(boundaries: BoundaryFeature[]): BoundaryFeature[] {
  const byCode = new Map(boundaries.map((b) => [b.code, b]));
  const derived: BoundaryFeature[] = [];
  for (const [code, rule] of Object.entries(DERIVED_BOUNDARIES)) {
    if (byCode.has(code)) continue;
    const rings: Ring[] = [];
    for (const src of rule.from) {
      const b = byCode.get(src.code);
      if (!b) continue;
      for (const ring of b.rings) {
        if (src.split) {
          const lng = ring.reduce((sum, [x]) => sum + x, 0) / ring.length;
          if (src.split === 'west' ? lng >= SPLIT_LNG : lng < SPLIT_LNG) continue;
        }
        rings.push(ring);
      }
    }
    if (rings.length === 0) continue;
    const name = getLawdEntry(code)?.name ?? code;
    derived.push({
      code,
      sigKorNm: name,
      name: formatSggDisplayName(code, name),
      rings,
      centroid: calcCentroid(rings),
      path: toPath(rings.map((r) => [r])),
    });
  }
  return [...boundaries.filter((b) => !RETIRED_LAWD_CODES.has(b.code)), ...derived].sort((a, b) =>
    a.code.localeCompare(b.code),
  );
}

export function findContainingSgg(
  lng: number,
  lat: number,
  boundaries: BoundaryFeature[],
): BoundaryFeature | null {
  for (const b of boundaries) {
    if (b.rings.some((ring) => pointInRing(lng, lat, ring))) return b;
  }
  return null;
}

export function toSggList(boundaries: BoundaryFeature[]): SggOutput[] {
  return [...boundaries]
    .sort((a, b) => a.code.localeCompare(b.code))
    .map((b) => ({ code: b.code, name: b.name, path: b.path }));
}
