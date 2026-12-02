# 2026-12-01 조회를 Server Component로 이전 (로딩은 컴포넌트별 스켈레톤 유지)

## Objective(목표)
Next.js App Router의 일반적인 구조로 맞춘다.
- **조회**: 서버 컴포넌트에서 직접 DB 조회 (`src/lib/queries/*`, `'use server'` 아님 → 외부 호출 엔드포인트로 노출되지 않음)
- **쓰기**: 서버 액션 (`src/lib/actions.ts`) + `revalidatePath`
- **로딩**: 기존 컴포넌트별 스켈레톤을 그대로 `<Suspense fallback>`으로 사용. 먼저 끝난 카드부터 채워진다 (스트리밍).

배경: 클라이언트 `useEffect`/`useQuery`에서 서버 액션으로 조회하면 (1) JS 로드 후에야 요청이 시작되고 (2) 서버 액션은 하나씩 순서대로 실행돼 요청이 줄줄이 이어진다.

## 패턴
```tsx
// 컴포넌트: data prop이 없으면 기존 스켈레톤을 그린다 → fallback으로 재사용
export default function Card({ data }: { data?: T }) { if (!data) return <기존 스켈레톤/>; ... }

// page.tsx (서버)
export const dynamic = 'force-dynamic';
async function CardSection() { return <Card data={await getX()} />; }
<Suspense fallback={<Card />}><CardSection /></Suspense>
```
- 상호작용(차트 크기 측정, 모달, 필터)이 있는 컴포넌트는 `'use client'`를 유지하고 props로 데이터만 받는다.
- 서버→클라이언트 props로 Prisma `Decimal`은 넘길 수 없으므로 조회 함수에서 `String()`으로 변환한다.

## Acceptance Criteria(수용 기준)
- [x] 슬라이스 A — 대시보드(`/`): 서버 컴포넌트 + 카드 6개 각각 Suspense. 대시보드 전용 조회는 `src/lib/queries/dashboard.ts`로 이동.
- [x] 슬라이스 B — `inquiries`, `estimates` (목록 + 통계 + 모달 쓰기 → `router.refresh()`)
- [x] 슬라이스 C — `customers`(목록/상세), `sales`, `logs`
- [ ] 슬라이스 D — `columns`, `portfolios`, `settings`
- [ ] 슬라이스 E — `visitors/*` (기간 필터: searchParams 기반으로 전환 검토)
- [ ] 모든 슬라이스에서 Tailwind className 변경 0줄 (`git diff -U0 main | grep className`)
- [ ] 전부 이전 후 쓰지 않는 조회용 서버 액션 정리, React Query 사용처 재검토

## 슬라이스 A 결과 (2026-12-01)
- `src/app/page.tsx`: `'use client'` 제거, `force-dynamic`, 카드별 `Suspense`.
- 컴포넌트 6개: `data?` prop을 받음. 상호작용이 없는 5개는 `'use client'` 제거(서버 컴포넌트), `VisitorTrendCard`는 차트 크기 측정 때문에 클라이언트 유지.
- `getDashboardStats`/`getRecentInquiries`는 `actions.ts`에서 `queries/dashboard.ts`로 이동(대시보드 외 사용처 없음 확인). `getDailyStats`/`getTrafficSources`/`getTodayStats`는 다른 화면·테스트가 써서 `actions.ts`에 두고 re-export.
- 같은 날 앞서 만든 `getDashboardData` + `useDashboardData`(요청 1개로 묶기)는 이 방식으로 대체되어 제거.

## 데이터 신선도
- `experimental.staleTimes.dynamic: 60`: 60초 안에 대시보드로 돌아오면 라우터 캐시를 보여준다.
- 서버 액션에서 `revalidatePath`를 호출하면 클라이언트 라우터 캐시가 비워져 다음 진입 때 최신값을 조회한다.

## Verification(검증) — 슬라이스 A
- 통과: `npx tsc --noEmit` (exit 0)
- 통과: `npx eslint src/app/page.tsx src/lib src/components/dashboard` (exit 0)
- 통과: `npx next build` — `/`가 ƒ(Dynamic)로 빌드됨. google-gax `package.json` 경고는 main에서도 동일한 기존 경고.
- 테스트: `npx jest` 4 suite / 7 test 실패. 기존 실패 목록과 동일, 회귀 없음.
- className 변경 0줄.
- 미검증: 로그인한 브라우저에서 실제 렌더·스트리밍 순서. `npm run dev` 후 대시보드에서 카드가 스켈레톤 → 데이터 순으로 채워지는지 확인 필요.

## 슬라이스 B 결과 (2026-12-01)
- 목록 페이지 패턴: 기존 `page.tsx`를 `git mv`로 `XxxView.tsx`(클라이언트)로 옮기고, 새 `page.tsx`(서버)에서 `Promise.all`로 조회 → View에 props 전달.
- 로딩: 기존 `PageLoader`(페이지 전체 스켈레톤)를 `Suspense fallback`으로 그대로 사용.
- 쓰기 후 갱신: `invalidateQueries` → `router.refresh()`. transition으로 처리되어 스켈레톤이 다시 뜨지 않고 검색어·필터·모달 상태가 유지된다.
- `getInquiries`/`getInquiryStats`/`getEstimates`/`getEstimateStats`는 `actions.ts`에서 `queries/inquiries.ts`, `queries/estimates.ts`로 이동 (다른 사용처 없음 확인).
- 검증: `tsc` exit 0, `eslint` exit 0, `next build` 통과(`/inquiries`, `/estimates` ƒ Dynamic, First Load JS 130→120kB / 293→283kB), `jest` 기존 실패 7개 동일, className 변경 0줄.
- 미검증: 로그인 상태에서 상태 변경·답변·삭제 후 목록 갱신, 대시보드 `?id=` 진입 시 모달 자동 열림.

## 추가 수정 — 대기 문의 배지 중복 요청 (2026-12-01)
- 원인: `usePendingInquiries`를 Header와 Sidebar가 각각 `useState`+`useEffect`로 호출해, 페이지 이동마다 `getPendingInquirySummary`가 2번씩 순서대로 실행됐다.
- 수정: React Query 키 `['pending-inquiries']` 하나를 공유. 이동 시 `refetch({ cancelRefetch: false })`로 진행 중인 요청에 합류 → 1번만 실행. 30초 폴링은 `refetchInterval`(탭이 백그라운드면 정지, 기존 visibility 체크와 동일).
- 문의 답변·상태 변경·삭제 후 배지도 바로 갱신 (`invalidateQueries(['pending-inquiries'])`).
- 검증: `tsc`/`eslint` exit 0, `next build` 통과. 반환값 형태(`count`, `recent`, `isLoaded`, `refresh`)는 그대로라 Header·Sidebar 코드는 변경 없음.

## 슬라이스 C 계획 (2026-12-02)
- 페이지: `customers/page/[page]`(목록), `customers/[id]`(상세), `sales`, `logs` — 슬라이스 B와 같은 `git mv page.tsx → XxxView.tsx` + 서버 `page.tsx`.
- 조회 이동:
  - `queries/customers.ts`: `getCustomerById` 이동. `getCustomers`는 `EstimateModal`·`TransactionModal`이 클라이언트에서 호출하므로 `actions.ts`에 두고 re-export.
  - `queries/sales.ts`: `getTransactions`, `getSalesStats`, `getMonthlySalesStats` 이동 (sales 외 사용처 없음).
  - `queries/logs.ts`: `getLogsByDate` 이동. `getStatsByDate`는 logs 화면에서 조회만 하고 렌더하지 않음 → 삭제.
- 쓰기 후 갱신: `invalidateQueries` → `router.refresh()`.
- logs 날짜 이동: `?date=` searchParams를 서버에서 읽는다. `router.push`를 `useTransition`으로 감싸 이동 중에는 기존처럼 표 영역만 스켈레톤.
- 상세 페이지에서 고객이 없을 때: 기존대로 토스트 + 목록으로 이동 (View의 effect 유지).

## 슬라이스 C 결과 (2026-12-02)
- 계획대로 4개 페이지 이전. `actions.ts`에서 `getCustomerById`/`getTransactions`/`getSalesStats`/`getMonthlySalesStats`/`getLogsByDate` 이동, `getStatsByDate` 삭제(사용처 없음).
- `getSalesStats` 실패 시 반환값에 빠져 있던 `dailySales: []` 추가 (타입 일관성).
- logs `?date=`는 서버에서 `YYYY-MM-DD` 형식 검증, 틀리면 KST 오늘.
- 검증: `tsc` exit 0, `eslint`(customers/sales/logs/lib) exit 0, `next build` 통과(`/customers/[id]`, `/customers/page/[page]`, `/logs`, `/sales` ƒ Dynamic), `jest` 4 suite / 7 test 실패 — 기존 실패와 동일(prisma mock에 `column.findFirst`·`estimate.findUnique` 없음, 이번 변경과 무관), className 변경 0줄.
- 미검증: 로그인 상태에서 고객 등록·수정·삭제 / 거래 등록 후 목록 갱신, logs 날짜 이동 시 표 스켈레톤 표시와 브라우저 뒤로가기.
- 남은 이슈(범위 밖): 고객 목록 URL `/customers/page/[page]`의 page 값을 화면이 쓰지 않음(교훈 #3, 클라이언트 페이지 상태만 사용).

## 롤백
슬라이스 단위 커밋을 revert한다.
