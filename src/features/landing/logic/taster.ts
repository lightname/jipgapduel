import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  hashString,
  mulberry32,
  toQuestion,
  type Band,
  type Pool,
  type Question,
} from '@/features/game';
import { pathBox, viewBoxFor } from '@/features/map';

export type Taster = { pool: Pool; question: Question };

const POOL_PATH = join(process.cwd(), 'public/data/pool.json');
const BAND_ORDER: Band[] = ['medium', 'easy', 'hard'];

type Box = { x: number; y: number; w: number; h: number };

function parseViewBox(vb: string): Box {
  const [x, y, w, h] = vb.split(' ').map(Number);
  return { x, y, w, h };
}

function overlaps(a: Box, b: Box): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

// 랜딩 맛보기 1문제. 풀 버전마다 한 쌍을 고정으로 고르고, 화면에 필요한 거래 2건·단지 2개와
// 두 미니맵에 보이는 시군구 경계만 남겨 랜딩 HTML이 풀 전체 경계를 싣지 않게 한다
export function pickTaster(pool: Pool): Taster | null {
  const band = BAND_ORDER.find((b) => pool.pairs[b].length > 0);
  if (!band) return null;

  const rnd = mulberry32(hashString(`taster|${pool.poolVersion}`));
  const list = pool.pairs[band];
  const [a, b] = list[Math.floor(rnd() * list.length)];
  const q = toQuestion(a, b, band, rnd);

  const trades = [pool.trades[q.left], pool.trades[q.right]];
  const complexes = trades.map((tr) => pool.complexes.find((c) => c.id === tr.complexId));
  if (complexes.some((c) => !c)) return null;

  // 서울 경계는 서울 밖 미니맵의 확대 폭 계산에도 쓰여 항상 남긴다
  const views = complexes.map((c) => parseViewBox(viewBoxFor(pool.sgg, c!.sggCode)));
  const sgg = pool.sgg.filter(
    (s) => s.code.startsWith('11') || views.some((v) => overlaps(v, pathBox(s.path))),
  );

  return {
    pool: {
      ...pool,
      sgg,
      complexes: complexes.filter((c, i) => complexes.indexOf(c) === i) as Pool['complexes'],
      trades,
      pairs: { easy: [], medium: [], hard: [] },
    },
    question: { left: 0, right: 1, band },
  };
}

export function loadTaster(): Taster | null {
  if (!existsSync(POOL_PATH)) return null;
  return pickTaster(JSON.parse(readFileSync(POOL_PATH, 'utf8')) as Pool);
}
