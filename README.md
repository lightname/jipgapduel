# 집값대결 (JipgapDuel)

> **"둘 중 더 비싼 집은?"**  
> 실제 거래된 수도권 아파트 매매 두 건 중 더 비싼 쪽을 탭 한 번으로 고르고, 즉시 가격과 차이를 확인하는 정적 웹 게임입니다.

---

## 주요 특징

- **데일리 10문제 (`/daily`)**: 매일 모든 사용자가 같은 10문제를 쉬움 → 어려움 순서로 풉니다.
- **무한 모드 (`/infinite`)**: 오답이 나올 때까지 계속 도전하며 최고 연속 기록을 갱신합니다.
- **즉시 가격 공개 & 근거 제시**: 선택 즉시 두 거래의 실제 거래 가격, 가격 차이 금액·비율, 국토교통부 출처를 표시합니다.
- **수도권 시군구 SVG 미니맵**: 단지 위치와 해당 시군구 경계를 데이터 기반 인라인 SVG로 시각화합니다.
- **결과 공유**: 가격은 숨기고 점수와 정답 격자(🟩🟥)만 담은 텍스트 복사 및 1080×1080 PNG 공유 이미지를 생성합니다.
- **가이드 콘텐츠 (`/guide/*`)**: 마이그레이션된 실거래 통계를 기반으로 데이터 출처·제외 기준(`/guide/data-source`)과 조건별 중간 가격(`/guide/median-price`)을 정적 페이지로 제공합니다.
- **무가입·무서버·정적 사이트**: 별도 로그인이나 서버 DB 없이 브라우저 `localStorage`에만 기록을 저장하며, Cloudflare Pages 정적 호스팅(`output: 'export'`)으로 동작합니다.

---

## 기술 스택

| 구분 | 구성 |
|---|---|
| 런타임 | Node.js 22 LTS, npm |
| 프레임워크 | Next.js 16.4.6 (App Router, Static Export), React 19.3.1, TypeScript 6.0.3 |
| 스타일·폰트 | Tailwind CSS 4.3.5, Pretendard Variable (`public/fonts/pretendard/PretendardVariable.woff2`) |
| 테스트·품질 | Vitest 5.1.1, Testing Library, Playwright 1.65.1, ESLint 9, Prettier 3 |
| 데이터·스크립트 | tsx, fast-xml-parser, marked |
| 배포 | Cloudflare Pages (`wrangler`) |

---

## 데이터 파이프라인

게임 문제 풀(`public/data/pool.json`)과 가이드·랜딩 통계(`src/generated/stats.json`)는 **단일 마이그레이션 명령어**로 API 수집부터 검증·생성까지 일괄 처리됩니다.

```text
[1] 시군구 경계 수집 (scripts/data/boundary.ts)
     └─ VWorld API 또는 KOSTAT 수도권 시군구 GeoJSON 폴백 (30일 로컬 캐시)
        폴백 시 개편된 시군구는 옛 경계로 대신 그림
        │
[2] 실거래 원본 수집 (scripts/data/collect.ts)
     └─ 국토교통부 아파트매매 실거래 상세 API (RTMSDataSvcAptTradeDev)
        │
[3] 정규화 & 필터링 (scripts/data/normalize.ts, filter.ts)
     └─ 해제·직거래·개인 외 거래·토지임대부 제외, 비교할 과거 거래 부족 제외,
        동일 단지 최근 거래 대비 ±40% 이상치 제외
     └─ 2026 행정구역 개편(인천 제물포·영종·서해·검단구, 화성 4개 구) 코드로 단지 정리
        │
[4] 단지 좌표 지오코딩 (scripts/data/geocode.ts)
     └─ 카카오 로컬 REST API (address → keyword) 또는 VWorld API (로컬 캐시 활용)
        │
[5] 게임 풀·통계 생성 및 검증 (scripts/data/build-pool.ts, stats.ts, verify-pool.ts)
     ├─ public/data/pool.json       (난이도 easy/medium/hard 페어 및 단지·시군구 데이터)
     └─ src/generated/stats.json    (기간, 필터 단계별 건수, 시군구·면적·연식별 중간 가격)
```

### 마이그레이션 실행 명령어

```bash
# 1. 증분 실데이터 마이그레이션 (기존 데이터 보존, 미수집 항목만 기본 30회 API·300개 단지씩 추가)
npm run migrate

# 배치 크기·개월 수 지정 (--limit=0, --geo-limit=0 지정 시 전체 일괄 처리)
npm run migrate -- --months=6 --limit=30 --geo-limit=300
npm run migrate -- --months=24 --limit=50

# 이미 수집된 최근 월 데이터까지 점진적으로 새로고침
npm run migrate -- --refresh-recent

# 오프라인/로컬 연동 JSON(연동결과-부동산실거래/data/005_apt_trade_dev.json) 기반 마이그레이션
npm run migrate -- --local-only

# 테스트 픽스처 기반 샘플 데이터 생성
npm run data:sample
```

> **API 키 (필수)**: 키는 소스에 두지 않습니다. 프로젝트 루트 `.env`(`.gitignore` 대상, 커밋 금지)나 환경변수로 `DATA_GO_KR_KEY` (국토교통부 실거래가 인증키), `KAKAO_REST_API_KEY` (카카오 로컬 REST API 키), `VWORLD_KEY` (VWorld API 키, 선택)를 지정하세요. 스크립트가 `.env`를 자동으로 읽습니다.
>
> ```bash
> # .env
> DATA_GO_KR_KEY=...
> KAKAO_REST_API_KEY=...
> VWORLD_KEY=
> ```

---

## 시작하기 및 빌드

### 1. 의존성 설치

```bash
npm install
```

### 2. 로컬 개발 서버

```bash
npm run dev
# http://localhost:3000
```

### 3. 검증 및 프로덕션 빌드

```bash
# 타입 체크 + 린트 + 단위 테스트 + 정적 빌드 + 시크릿 노출 검사
npm run verify

# 개별 실행
npm run typecheck
npm run lint
npm test
npm run build
```

빌드가 완료되면 정적 사이트 산출물이 `out/` 디렉터리에 생성됩니다.

### 4. 정적 결과물 로컬 미리보기

```bash
npm run build && npm run preview
# http://localhost:8788
```

### 5. 에셋 생성 (OG 이미지 & 파비콘·앱 아이콘)

```bash
# public/images/logo-symbol.svg, favicon-symbol.svg, og-base.svg 기반으로
# public/og/*.png, public/favicon.ico, public/icon.svg, public/icons/*.png 생성
npm run gen:og
```

---

## 디렉터리 구조

```text
├── config.ts                    # 사이트 설정(SITE_URL, indexLevel, 광고/분석 설정 등)
├── content/ko/guide/            # 가이드 마크다운 원문 (data-source.md, median-price.md)
├── public/
│   ├── data/pool.json           # 마이그레이션으로 생성된 게임 문제 풀
│   ├── fonts/pretendard/        # PretendardVariable.woff2 로컬 폰트
│   ├── icons/                   # 웹 매니페스트 앱 아이콘 (192, 512)
│   ├── images/                  # 로고/파비콘 SVG, WebP 일러스트 및 manifest.json
│   └── og/                      # 화면·가이드별 Open Graph PNG 이미지
├── scripts/
│   ├── data/                    # API 수집·정규화·필터·지오코딩·마이그레이션 스크립트
│   ├── gen-og.ts                # OG 이미지 합성 스크립트
│   ├── gen-icons.ts             # 파비콘·앱 아이콘 생성 스크립트
│   └── check-secrets.ts         # 빌드 결과물(out/) 시크릿 노출 검사
├── src/
│   ├── app/                     # Next.js App Router 페이지 (/, /daily, /infinite, /guide, /privacy)
│   ├── components/              # 공용 UI (Header, Footer, Img, AdSlot 등)
│   ├── features/                # 도메인 기능 (game, map, share, landing, guide, legal)
│   ├── generated/stats.json     # 마이그레이션으로 생성된 통계 JSON
│   ├── lib/                     # 유틸리티, 포맷터, SEO 메타데이터 빌더
│   └── messages/ko.json         # 화면 카피 메시지
└── tests/                       # 단위 테스트(vitest) 및 E2E 테스트(playwright)
```

---

## 배포 (Cloudflare Pages)

- **빌드 명령어**: `npm run build`
- **출력 디렉터리**: `out`
- 정적 호스팅 환경에 맞춰 `next.config.ts`에 `output: 'export'` 및 `images: { unoptimized: true }`가 설정되어 있습니다.
