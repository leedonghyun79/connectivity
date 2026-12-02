import { Suspense } from 'react';
import PageLoader from '@/components/common/PageLoader';
import { getTransactions, getSalesStats, getMonthlySalesStats } from '@/lib/queries/sales';
import SalesView from './SalesView';

// DB 값을 매 요청마다 조회한다 (빌드 시점 정적 생성 방지)
export const dynamic = 'force-dynamic';

async function SalesSection() {
  const [transactions, stats, monthlyData] = await Promise.all([
    getTransactions(),
    getSalesStats(),
    getMonthlySalesStats(),
  ]);
  return <SalesView transactions={transactions} stats={stats} monthlyData={monthlyData} />;
}

export default function SalesPage() {
  return (
    <Suspense fallback={<PageLoader title="매출 통계 분석" variant="sales" />}>
      <SalesSection />
    </Suspense>
  );
}
