export type SidoShort = '서울' | '인천' | '경기';

export type LawdCodeEntry = {
  code: string;
  sido: SidoShort;
  name: string;
};

export const SIDO_FULL_NAME: Record<string, string> = {
  '11': '서울특별시',
  '28': '인천광역시',
  '41': '경기도',
};

export const SIDO_SHORT_NAME: Record<string, SidoShort> = {
  '11': '서울',
  '28': '인천',
  '41': '경기',
};

export const BASE_LAWD_CODES: readonly LawdCodeEntry[] = [
  // 서울
  { code: '11110', sido: '서울', name: '종로구' },
  { code: '11140', sido: '서울', name: '중구' },
  { code: '11170', sido: '서울', name: '용산구' },
  { code: '11200', sido: '서울', name: '성동구' },
  { code: '11215', sido: '서울', name: '광진구' },
  { code: '11230', sido: '서울', name: '동대문구' },
  { code: '11260', sido: '서울', name: '중랑구' },
  { code: '11290', sido: '서울', name: '성북구' },
  { code: '11305', sido: '서울', name: '강북구' },
  { code: '11320', sido: '서울', name: '도봉구' },
  { code: '11350', sido: '서울', name: '노원구' },
  { code: '11380', sido: '서울', name: '은평구' },
  { code: '11410', sido: '서울', name: '서대문구' },
  { code: '11440', sido: '서울', name: '마포구' },
  { code: '11470', sido: '서울', name: '양천구' },
  { code: '11500', sido: '서울', name: '강서구' },
  { code: '11530', sido: '서울', name: '구로구' },
  { code: '11545', sido: '서울', name: '금천구' },
  { code: '11560', sido: '서울', name: '영등포구' },
  { code: '11590', sido: '서울', name: '동작구' },
  { code: '11620', sido: '서울', name: '관악구' },
  { code: '11650', sido: '서울', name: '서초구' },
  { code: '11680', sido: '서울', name: '강남구' },
  { code: '11710', sido: '서울', name: '송파구' },
  { code: '11740', sido: '서울', name: '강동구' },
  // 인천
  { code: '28110', sido: '인천', name: '중구' },
  { code: '28140', sido: '인천', name: '동구' },
  { code: '28177', sido: '인천', name: '미추홀구' },
  { code: '28185', sido: '인천', name: '연수구' },
  { code: '28200', sido: '인천', name: '남동구' },
  { code: '28237', sido: '인천', name: '부평구' },
  { code: '28245', sido: '인천', name: '계양구' },
  { code: '28260', sido: '인천', name: '서구' },
  { code: '28125', sido: '인천', name: '제물포구' },
  { code: '28155', sido: '인천', name: '영종구' },
  { code: '28275', sido: '인천', name: '서해구' },
  { code: '28290', sido: '인천', name: '검단구' },
  { code: '28710', sido: '인천', name: '강화군' },
  { code: '28720', sido: '인천', name: '옹진군' },
  // 경기
  { code: '41111', sido: '경기', name: '수원시 장안구' },
  { code: '41113', sido: '경기', name: '수원시 권선구' },
  { code: '41115', sido: '경기', name: '수원시 팔달구' },
  { code: '41117', sido: '경기', name: '수원시 영통구' },
  { code: '41131', sido: '경기', name: '성남시 수정구' },
  { code: '41133', sido: '경기', name: '성남시 중원구' },
  { code: '41135', sido: '경기', name: '성남시 분당구' },
  { code: '41150', sido: '경기', name: '의정부시' },
  { code: '41171', sido: '경기', name: '안양시 만안구' },
  { code: '41173', sido: '경기', name: '안양시 동안구' },
  { code: '41190', sido: '경기', name: '부천시' },
  { code: '41192', sido: '경기', name: '부천시 원미구' },
  { code: '41194', sido: '경기', name: '부천시 소사구' },
  { code: '41196', sido: '경기', name: '부천시 오정구' },
  { code: '41210', sido: '경기', name: '광명시' },
  { code: '41220', sido: '경기', name: '평택시' },
  { code: '41250', sido: '경기', name: '동두천시' },
  { code: '41271', sido: '경기', name: '안산시 상록구' },
  { code: '41273', sido: '경기', name: '안산시 단원구' },
  { code: '41281', sido: '경기', name: '고양시 덕양구' },
  { code: '41285', sido: '경기', name: '고양시 일산동구' },
  { code: '41287', sido: '경기', name: '고양시 일산서구' },
  { code: '41290', sido: '경기', name: '과천시' },
  { code: '41310', sido: '경기', name: '구리시' },
  { code: '41360', sido: '경기', name: '남양주시' },
  { code: '41370', sido: '경기', name: '오산시' },
  { code: '41390', sido: '경기', name: '시흥시' },
  { code: '41410', sido: '경기', name: '군포시' },
  { code: '41430', sido: '경기', name: '의왕시' },
  { code: '41450', sido: '경기', name: '하남시' },
  { code: '41461', sido: '경기', name: '용인시 처인구' },
  { code: '41463', sido: '경기', name: '용인시 기흥구' },
  { code: '41465', sido: '경기', name: '용인시 수지구' },
  { code: '41480', sido: '경기', name: '파주시' },
  { code: '41500', sido: '경기', name: '이천시' },
  { code: '41550', sido: '경기', name: '안성시' },
  { code: '41570', sido: '경기', name: '김포시' },
  { code: '41590', sido: '경기', name: '화성시' },
  { code: '41591', sido: '경기', name: '화성시 만세구' },
  { code: '41593', sido: '경기', name: '화성시 효행구' },
  { code: '41595', sido: '경기', name: '화성시 병점구' },
  { code: '41597', sido: '경기', name: '화성시 동탄구' },
  { code: '41610', sido: '경기', name: '광주시' },
  { code: '41630', sido: '경기', name: '양주시' },
  { code: '41650', sido: '경기', name: '포천시' },
  { code: '41670', sido: '경기', name: '여주시' },
  { code: '41800', sido: '경기', name: '연천군' },
  { code: '41820', sido: '경기', name: '가평군' },
  { code: '41830', sido: '경기', name: '양평군' },
];

// 폐지된 코드. 과거 거래(이상치 비교용) 수집에만 쓰고 화면·통계 시군구로는 쓰지 않는다.
// 41190 부천시(2024-01 일반구 부활), 41590 화성시(2026-02 일반구 설치),
// 28110 중구·28140 동구·28260 서구(2026-07 인천 행정체제 개편)
export const RETIRED_LAWD_CODES: ReadonlySet<string> = new Set([
  '28110',
  '28140',
  '28260',
  '41190',
  '41590',
]);

// 현재 시군구 경계가 없을 때(KOSTAT 2018 폴백) 옛 경계로 대신 그릴 범위.
// split: 옛 경계 폴리곤 중심 경도 기준으로 서쪽(west)·동쪽(east)만 쓴다(인천 중구 영종도 분리).
export type DerivedBoundary = { from: { code: string; split?: 'west' | 'east' }[] };
export const SPLIT_LNG = 126.58;
export const DERIVED_BOUNDARIES: Record<string, DerivedBoundary> = {
  '28125': { from: [{ code: '28110', split: 'east' }, { code: '28140' }] },
  '28155': { from: [{ code: '28110', split: 'west' }] },
  '28275': { from: [{ code: '28260' }] },
  '28290': { from: [{ code: '28260' }] },
  '41192': { from: [{ code: '41190' }] },
  '41194': { from: [{ code: '41190' }] },
  '41196': { from: [{ code: '41190' }] },
  '41591': { from: [{ code: '41590' }] },
  '41593': { from: [{ code: '41590' }] },
  '41595': { from: [{ code: '41590' }] },
  '41597': { from: [{ code: '41590' }] },
};

const LAWD_MAP = new Map(BASE_LAWD_CODES.map((entry) => [entry.code, entry]));

export function getLawdEntry(code: string): LawdCodeEntry | undefined {
  return LAWD_MAP.get(code);
}

export function formatSggDisplayName(code: string, sigKorNm?: string): string {
  const shortSido = SIDO_SHORT_NAME[code.slice(0, 2)] ?? '';
  if (sigKorNm) return `${shortSido} ${sigKorNm}`.trim();
  const base = LAWD_MAP.get(code);
  return base ? `${base.sido} ${base.name}` : code;
}

type CodedTrade = { complexId: string; lawdCode: string; umdName: string; dealDate: string };

// 단지(aptSeq)별 현재 시군구 코드. 행정구역 개편 뒤에도 aptSeq는 그대로라
// 1) 그 단지의 가장 최근 현행 코드 거래 → 2) 같은 옛 코드·법정동에서 관측된 현행 코드가 하나뿐이면 그 코드
// → 3) 둘 다 없으면 null(출제·통계 제외, 이상치 비교에는 계속 쓰임)
export function resolveCurrentCodes(trades: CodedTrade[]): Map<string, string | null> {
  const latest = new Map<string, { code: string; date: string }>();
  for (const t of trades) {
    if (RETIRED_LAWD_CODES.has(t.lawdCode)) continue;
    const cur = latest.get(t.complexId);
    if (!cur || t.dealDate > cur.date) latest.set(t.complexId, { code: t.lawdCode, date: t.dealDate });
  }

  const byUmd = new Map<string, Set<string>>();
  for (const t of trades) {
    const cur = latest.get(t.complexId);
    if (!cur) continue;
    const key = `${t.complexId.split('-')[0]}|${t.umdName}`;
    const set = byUmd.get(key) ?? new Set<string>();
    set.add(cur.code);
    byUmd.set(key, set);
  }

  const out = new Map<string, string | null>();
  for (const t of trades) {
    if (out.has(t.complexId)) continue;
    const cur = latest.get(t.complexId);
    if (cur) {
      out.set(t.complexId, cur.code);
      continue;
    }
    const cands = byUmd.get(`${t.complexId.split('-')[0]}|${t.umdName}`);
    out.set(t.complexId, cands && cands.size === 1 ? [...cands][0] : null);
  }
  return out;
}
