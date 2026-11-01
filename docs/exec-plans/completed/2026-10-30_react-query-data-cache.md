# 2026-10-30 페이지 데이터를 TanStack Query로 캐싱 (재방문 스켈레톤·재요청 제거)

## Objective(목표)
메뉴를 떠났다 다시 들어올 때 스켈레톤이 다시 뜨고 서버 요청이 매번 새로 나가는 문제를 없앤다.
이미 받아온 데이터는 메모리 캐시에서 바로 그리고, 스켈레톤은 첫 로딩(캐시 없음)에서만 보여준다.

## Acceptance Criteria(수용 기준)
- [x] `QueryProvider`에 기본 `staleTime`(60초)을 설정한다.
- [x] 데이터를 읽는 페이지가 `useEffect` + `useState` 대신 `useQuery`를 쓴다.
- [x] 스켈레톤(`PageLoader`)은 캐시가 없는 첫 로딩에서만 뜬다 (`isPending` 기준).
- [x] 생성/수정/삭제/발행 뒤에는 `invalidateQueries`로 목록을 갱신한다.
- [x] 기간 필터(`visitors/keywords`, `visitors/sites`)는 기간을 바꿔도 화면 전체가 스켈레톤으로 바뀌지 않는다.
- [x] 라우트 `loading.tsx` 중 클라이언트 쿼리로 대체되는 파일은 제거하고, Next 라우터 캐시(`experimental.staleTimes`)로 재방문 RSC 요청을 줄인다.
- [x] Tailwind className, 레이아웃, 문구는 바꾸지 않는다 (로직만 변경). diff에서 className 변경 줄 없음 확인.

## Plan(계획)
1. `QueryProvider`: 기본 옵션 `staleTime: 60_000`.
2. 대상 페이지를 한 번에 전환하지 않고 슬라이스로 나눈다.
   - 슬라이스 A: `estimates` (파일럿, 패턴 확정)
   - 슬라이스 B: `customers`(목록/상세), `inquiries`, `logs`
   - 슬라이스 C: `columns`, `portfolios`, `sales`, `settings`
   - 슬라이스 D: `visitors/keywords`, `visitors/sites`
3. 각 슬라이스마다 `npm run type-check`, `npm run lint`(해당 파일), 관련 테스트를 돌린다.
4. `next.config.mjs`에 `experimental.staleTimes.dynamic` 설정 추가.
5. 제거 대상 `loading.tsx`: `sales`, `visitors`, `visitors/keywords`, `visitors/sites`.
   - 이유: 페이지 본문이 이미 `PageLoader`를 직접 그리고, 라우트 `loading.tsx`는 재방문 때마다 스켈레톤을 다시 띄운다.
6. 전체 검증 후 완료 폴더로 이동.

## 사용자 영향 · 호환성 · 롤백
- 사용자 영향: 재방문 시 스켈레톤 없이 이전 데이터가 바로 보인다. 60초 이상 지난 데이터는 배경에서 갱신된다.
- 호환성: 서버 액션 시그니처와 DB 스키마는 바꾸지 않는다.
- 데이터 신선도: 다른 페이지에서 바꾼 값은 최대 60초 동안 이전 값으로 보일 수 있다. 쓰기 작업 성공 시 `invalidateQueries()`로 바로잡는다.
- 롤백: `QueryProvider` 기본값과 각 페이지의 `useQuery` 전환을 되돌리고, 삭제한 `loading.tsx`를 복원하면 된다.
- 미해결 리스크: 기존 `npm run verify`는 과거 계획(2026-10-08)에서도 테스트/빌드 실패 이력이 있다. 이번 작업과 무관한 실패는 별도로 기록한다.

## Verification(검증)
- 통과: `npx tsc --noEmit` (exit 0)
- 통과: `npx eslint src/app src/components/dashboard/PerformanceMetrics.tsx next.config.mjs` (출력 없음)
- 통과: `npx next build` (exit 0, 모든 대상 라우트 빌드 성공)
- 테스트: `npx jest` 실패 suite 4개(`column-actions`, `actions`, `login/page`, `e2e/modal.spec.ts`)는 변경 전 `git stash`한 원본에서도 동일하게 실패했다. 실패 테스트 7개도 동일. 회귀 없음.
- 미검증: 브라우저에서 메뉴 왕복 시 네트워크 요청 수와 스켈레톤 노출 여부는 실제 실행으로 확인하지 않았다. 다음 단계로 `npm run dev` 후 확인 필요.

## Review · Compound · 완료
- 계획과 대조: 대상 11개 페이지 + `PerformanceMetrics` 컴포넌트 전환, `loading.tsx` 4개 제거, `next.config.mjs` 설정 추가.
- 주의: `staleTimes.dynamic`은 동적 라우트에만 적용된다. 빌드 결과 대부분 페이지가 정적(○)이라 이 설정의 효과는 제한적이다. 기본 정적 캐시(5분)가 이미 적용된다.
- 교훈은 `skills/lessons-learned.md`에 추가했다.
