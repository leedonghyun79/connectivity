import { Suspense } from 'react';
import PageLoader from '@/components/common/PageLoader';
import { getCustomerById } from '@/lib/queries/customers';
import CustomerDetailView from './CustomerDetailView';

// DB 값을 매 요청마다 조회한다 (빌드 시점 정적 생성 방지)
export const dynamic = 'force-dynamic';

async function CustomerDetailSection({ id }: { id: string }) {
  const customer = await getCustomerById(id);
  return <CustomerDetailView id={id} customer={customer} />;
}

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={<PageLoader variant="generic" />}>
      <CustomerDetailSection id={id} />
    </Suspense>
  );
}
