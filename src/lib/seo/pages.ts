import { listGuides } from '@/lib/content/load';
import { loadStats } from '@/lib/stats';
import type { PageInput } from './index-policy';

export type PageEntry = { path: string; page: PageInput; lastModified: string };

export function allPages(): PageEntry[] {
  const gen = loadStats()?.generatedAt ?? new Date().toISOString();
  return [
    { path: '/', page: { kind: 'landing' }, lastModified: gen },
    { path: '/daily', page: { kind: 'game' }, lastModified: gen },
    { path: '/infinite', page: { kind: 'game' }, lastModified: gen },
    ...listGuides().map((g) => ({
      path: `/guide/${g.slug}`,
      // 가이드 표는 데이터 갱신 때 함께 바뀌므로 글 수정일과 데이터 생성일 중 늦은 값
      lastModified: g.updatedAt > gen.slice(0, 10) ? g.updatedAt : gen,
      page: { kind: 'guide' as const, reviewed: g.reviewed, hasBody: g.hasBody },
    })),
    { path: '/privacy', page: { kind: 'legal' }, lastModified: gen },
  ];
}
