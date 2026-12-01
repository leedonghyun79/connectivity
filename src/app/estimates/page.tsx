import { Suspense } from 'react';
import PageLoader from '@/components/common/PageLoader';
import { getEstimates, getEstimateStats } from '@/lib/queries/estimates';
import EstimatesView from './EstimatesView';

// DB 값을 매 요청마다 조회한다 (빌드 시점 정적 생성 방지)
export const dynamic = 'force-dynamic';

async function EstimatesSection() {
  const [estimates, stats] = await Promise.all([getEstimates(), getEstimateStats()]);
  return <EstimatesView estimates={estimates} stats={stats} />;
}

export default function EstimatesPage() {
  return (
    <Suspense fallback={<PageLoader title="견적서 관리" variant="estimates" />}>
      <EstimatesSection />
    </Suspense>
  );
}
