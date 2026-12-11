import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { Pool } from '@/features/game';
import { pickTaster, TasterSection } from '@/features/landing';

const square = (x: number, y: number, s: number) =>
  `M ${x} ${y} L ${x + s} ${y} L ${x + s} ${y + s} L ${x} ${y + s} Z`;

const pool: Pool = {
  schemaVersion: 1,
  poolVersion: '20261211-0000',
  generatedAt: '2026-12-11T00:00:00Z',
  period: { from: '2025-12', to: '2026-11' },
  sgg: [
    { code: '11680', name: '서울 강남구', path: square(800, 750, 50) },
    { code: '41135', name: '경기 성남시 분당구', path: square(820, 820, 40) },
    { code: '41500', name: '경기 이천시', path: square(5000, 5000, 40) },
  ],
  complexes: [
    { id: 'C1', name: '가단지', sggCode: '11680', umd: '대치동', buildYear: 2015, lat: 37.5, lng: 127.06, coordSource: 'parcel' },
    { id: 'C2', name: '나단지', sggCode: '41135', umd: '정자동', buildYear: 2000, lat: 37.36, lng: 127.11, coordSource: 'parcel' },
  ],
  trades: [
    { id: 'T1', complexId: 'C1', areaM2: 84.97, floor: 12, dealYm: '2026-10', price: 230000 },
    { id: 'T2', complexId: 'C2', areaM2: 84.5, floor: 5, dealYm: '2026-09', price: 150000 },
    { id: 'T3', complexId: 'C2', areaM2: 59.9, floor: 3, dealYm: '2026-08', price: 90000 },
  ],
  pairs: { easy: [[0, 2]], medium: [[0, 1]], hard: [] },
};

describe('Landing taster (S-01)', () => {
  afterEach(() => cleanup());

  it('pickTaster는 medium 쌍 하나를 고르고 거래 2건과 보이는 시군구만 남긴다', () => {
    const taster = pickTaster(pool)!;
    expect(taster.question).toEqual({ left: 0, right: 1, band: 'medium' });
    expect(taster.pool.trades.map((tr) => tr.id).sort()).toEqual(['T1', 'T2']);
    expect(taster.pool.complexes.map((c) => c.id).sort()).toEqual(['C1', 'C2']);
    expect(taster.pool.sgg.map((s) => s.code)).toEqual(['11680', '41135']);
    expect(taster.pool.pairs).toEqual({ easy: [], medium: [], hard: [] });
    expect(pickTaster(pool)).toEqual(taster);
  });

  it('쌍이 없으면 null을 돌려준다', () => {
    expect(pickTaster({ ...pool, pairs: { easy: [], medium: [], hard: [] } })).toBeNull();
  });

  it('카드를 고르면 정답·가격 차이와 이어서 풀기 링크를 보여준다', () => {
    const taster = pickTaster(pool)!;
    render(<TasterSection pool={taster.pool} question={taster.question} />);

    expect(screen.getByRole('heading', { name: '맛보기 한 문제' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: '이어서 오늘의 10문제 풀기' })).toBeNull();

    const higher = taster.pool.trades[0].price > taster.pool.trades[1].price ? 'left' : 'right';
    fireEvent.click(screen.getByTestId(`question-card-${higher}`));

    expect(screen.getByText('정답이에요')).toBeTruthy();
    expect(screen.getByText('8억원 더 비싸요 (53.3%)')).toBeTruthy();
    expect(screen.getByRole('link', { name: '이어서 오늘의 10문제 풀기' }).getAttribute('href')).toBe(
      '/daily',
    );
    expect((screen.getByTestId('question-card-left') as HTMLButtonElement).disabled).toBe(true);
  });
});
