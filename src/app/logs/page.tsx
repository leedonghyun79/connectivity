import { Suspense } from 'react';
import PageLoader from '@/components/common/PageLoader';
import { getLogsByDate, normalizeLogDate } from '@/lib/queries/logs';
import LogsView from './LogsView';

// DB 값을 매 요청마다 조회한다 (빌드 시점 정적 생성 방지)
export const dynamic = 'force-dynamic';

async function LogsSection({ date }: { date: string }) {
  const logs = await getLogsByDate(date);
  return <LogsView date={date} logs={logs} />;
}

export default async function LogsPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string | string[] }>;
}) {
  // 날짜 설정 (쿼리 파라미터가 있으면 사용, 없거나 형식이 틀리면 KST 오늘)
  const date = normalizeLogDate((await searchParams).date);
  return (
    <Suspense fallback={<PageLoader title="일일 활동 내역" toolbar="nav" />}>
      <LogsSection date={date} />
    </Suspense>
  );
}
