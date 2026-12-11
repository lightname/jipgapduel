import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { GuideBody, RelatedGuide, splitBody } from '@/features/guide';
import { getGuide } from '@/lib/content/load';
import { buildMetadata } from '@/lib/seo/build-metadata';
import type { Stats } from '@/lib/stats';

const mockStats: Stats = {
  schemaVersion: 1,
  generatedAt: '2026-11-25T15:27:02.622Z',
  poolVersion: '20261126-0027',
  period: { from: '2024-11', to: '2026-10' },
  sggCount: 5,
  counts: {
    fetched: 412,
    afterCancel: 406,
    afterDirect: 395,
    afterNonIndividual: 390,
    afterLeasehold: 388,
    afterInsufficient: 388,
    afterOutlier: 388,
    poolTrades: 369,
  },
  pairBands: {
    easy: { count: 300, minPct: 0.3, maxPct: null },
    medium: { count: 300, minPct: 0.1, maxPct: 0.3 },
    hard: { count: 300, minPct: 0.02, maxPct: 0.1 },
  },
  overall: { median: 59400, ppMedian: 2628, count: 388, complexCount: 120 },
  byRegion: [
    { region: '서울', median: 97000, ppMedian: 4473, count: 200, sggCount: 3 },
    { region: '인천', median: 41000, ppMedian: 1791, count: 88, sggCount: 1 },
    { region: '경기', median: 53500, ppMedian: 2334, count: 100, sggCount: 1 },
  ],
  byMonth: [
    { ym: '2026-09', median: 54500, count: 120 },
    { ym: '2026-10', median: 56300, count: 180 },
  ],
  bySgg: [
    { code: '11680', name: '서울 강남구', median: 315000, ppMedian: 9100, count: 93 },
    { code: '41800', name: '경기 연천군', median: 10150, ppMedian: 520, count: 40 },
  ],
  byArea: [
    { band: '60㎡ 이하', median: 129750, ppMedian: 7000, count: 138 },
    { band: '60~85㎡', median: 150000, ppMedian: 6000, count: 250 },
  ],
  byAge: [
    { band: '5년 이내', median: 240000, ppMedian: 8000, count: 23 },
    { band: '30년 초과', median: 200000, ppMedian: 8500, count: 40 },
  ],
};

describe('Guide (S-06)', () => {
  afterEach(() => {
    cleanup();
  });

  it('허용 토큰을 표·메타·CTA로 렌더한다', () => {
    const body = [
      '{{meta:period}}',
      '{{table:filterFunnel}}',
      '{{table:pairBands}}',
      '{{table:bySgg}}',
      '{{cta:primary}}',
      '{{cta:secondary}}',
    ].join('\n\n');

    render(<GuideBody body={body} stats={mockStats} />);

    expect(screen.getByText('2024년 11월 ~ 2026년 10월')).toBeTruthy();
    expect(screen.getByTestId('table-filterFunnel')).toBeTruthy();
    expect(screen.getByTestId('table-pairBands')).toBeTruthy();
    expect(screen.getByTestId('table-bySgg')).toBeTruthy();
    expect(screen.getByText('거래 30건 미만 시군구는 표에서 뺐어요')).toBeTruthy();
    expect(screen.getByText('31억 5,000만원')).toBeTruthy();
    expect(screen.getByRole('link', { name: '오늘의 10문제 풀기' }).getAttribute('href')).toBe(
      '/daily',
    );
    expect(screen.getByRole('link', { name: '무한 모드 하기' }).getAttribute('href')).toBe(
      '/infinite',
    );
  });

  it('summary 토큰은 stats로 수치 문장을 만들고 새 표(byRegion·byMonth)를 렌더한다', () => {
    const body = [
      '{{summary:overall}}',
      '{{summary:region}}',
      '{{summary:sgg}}',
      '{{summary:area}}',
      '{{summary:age}}',
      '{{summary:month}}',
      '{{summary:source}}',
      '{{table:byRegion}}',
      '{{table:byMonth}}',
    ].join('\n\n');

    render(<GuideBody body={body} stats={mockStats} />);

    expect(screen.getByTestId('summary-overall').textContent).toBe(
      '2024년 11월~2026년 10월 동안 수도권에서 해제·직거래·이상치 등을 빼고 남은 아파트 매매는 388건(120개 단지)이에요. 이 거래들의 중위가격은 5억 9,400만원, 전용 3.3㎡당 중위가격은 2,628만원이에요.',
    );
    expect(screen.getByTestId('summary-region').textContent).toBe(
      '지역별 중위가격은 서울 9억 7,000만원, 인천 4억 1,000만원, 경기 5억 3,500만원이에요. 가장 높은 곳(서울)은 가장 낮은 곳(인천)의 2.4배예요.',
    );
    expect(screen.getByTestId('summary-sgg').textContent).toContain(
      '중위가격이 가장 높은 시군구는 서울 강남구(31억 5,000만원), 가장 낮은 시군구는 경기 연천군(1억 150만원)이에요.',
    );
    expect(screen.getByTestId('summary-area').textContent).toBe(
      '거래가 가장 많은 면적대는 전용 60~85㎡로 250건, 전체의 64.4%예요. 이 면적대의 중위가격은 15억원이에요.',
    );
    expect(screen.getByTestId('summary-age').textContent).toContain('준공 5년 이내 아파트의 중위가격은 24억원');
    expect(screen.getByTestId('summary-month').textContent).toBe(
      '월별 중위가격은 5억 4,500만원에서 5억 6,300만원 사이였어요. 거래가 가장 많았던 달은 2026년 10월(180건)이에요.',
    );
    expect(screen.getByTestId('summary-source').textContent).toBe(
      '2024년 11월~2026년 10월 동안 신고된 수도권 아파트 매매는 412건이에요. 이 중 24건(5.8%)을 빼고 남은 388건으로 통계를 냈고, 문제에는 그중 369건을 골라 써요. 가장 많이 빠진 이유는 직거래(11건)이에요.',
    );
    expect(screen.getByTestId('table-byRegion').textContent).toContain('3.3㎡당 4,473만원');
    expect(screen.getByTestId('table-byMonth').textContent).toContain('2026년 10월');
  });

  it('알 수 없는 토큰이나 줄 중간 토큰, stats 없음이면 throw한다', () => {
    expect(() => splitBody('{{table:unknown}}')).toThrow();
    expect(() => splitBody('앞 문장 {{meta:period}} 뒤 문장')).toThrow();
    expect(() => render(<GuideBody body="{{meta:period}}" stats={null} />)).toThrow();
  });

  it('검수·본문 있는 가이드 파일은 indexLevel 2에서 robots index를 반환한다', () => {
    const g1 = getGuide('data-source');
    const g2 = getGuide('median-price');
    expect(g1).not.toBeNull();
    expect(g2).not.toBeNull();
    expect(g1!.reviewed).toBe(true);
    expect(g1!.hasBody).toBe(true);
    expect(g2!.reviewed && g2!.hasBody).toBe(true);

    const meta = buildMetadata({
      path: `/guide/${g1!.slug}`,
      title: `${g1!.title} | 집값대결`,
      description: g1!.description,
      og: `guide-${g1!.slug}`,
      page: { kind: 'guide', reviewed: g1!.reviewed, hasBody: g1!.hasBody },
    });
    expect(meta.robots).toEqual({ index: true, follow: true });
  });

  it('상대 글이 미검수(null)이면 관련 글 섹션을 숨긴다', () => {
    const { rerender } = render(<RelatedGuide fromId="CT-01" toId="CT-02" guide={null} />);
    expect(screen.queryByTestId('related-guide')).toBeNull();

    rerender(
      <RelatedGuide
        fromId="CT-01"
        toId="CT-02"
        guide={{ slug: 'median-price', title: '중간 가격', description: '설명' }}
      />,
    );
    expect(screen.getByTestId('related-guide')).toBeTruthy();
    expect(screen.getByRole('link').getAttribute('href')).toBe('/guide/median-price');
  });
});
