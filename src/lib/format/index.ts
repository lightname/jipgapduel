const n = (v: number) => v.toLocaleString('ko-KR');

export function formatPrice(manwon: number, _l: 'ko' = 'ko'): string {
  void _l;
  const eok = Math.floor(manwon / 10000);
  const rest = manwon % 10000;
  if (eok === 0) return `${n(rest)}만원`;
  return rest === 0 ? `${eok}억원` : `${eok}억 ${n(rest)}만원`;
}

export function diffPct(a: number, b: number): number {
  return (Math.max(a, b) - Math.min(a, b)) / Math.min(a, b);
}

// 싼 쪽 대비 차이. 두 배 이상이면 배수로, 아니면 퍼센트로
export function formatRatio(a: number, b: number): string {
  const pct = diffPct(a, b);
  return pct >= 1
    ? `약 ${(Math.max(a, b) / Math.min(a, b)).toFixed(1)}배`
    : `${(pct * 100).toFixed(1)}%`;
}

// 전용면적 3.3㎡(1평)당 가격, 만원 단위 반올림
export function pricePerPyeong(manwon: number, areaM2: number): number {
  return Math.round((manwon * 3.3058) / areaM2);
}

export function formatArea(m2: number): string {
  return `전용 ${Number(m2.toFixed(2))}㎡ (${(m2 / 3.3058).toFixed(1)}평)`;
}

export function formatYm(ym: string): string {
  const [y, m] = ym.split('-');
  return `${y}년 ${Number(m)}월`;
}

export function formatDateKo(d: string): string {
  const [y, m, dd] = d.split('-');
  return `${y}년 ${Number(m)}월 ${Number(dd)}일`;
}

export function formatDotDate(d: string): string {
  return d.replaceAll('-', '.');
}

export function formatCount(v: number): string {
  return n(v);
}
