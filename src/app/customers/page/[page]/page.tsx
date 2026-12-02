import { Suspense } from 'react';
import PageLoader from '@/components/common/PageLoader';
import { getCustomers } from '@/lib/queries/customers';
import CustomersView from './CustomersView';

// DB 값을 매 요청마다 조회한다 (빌드 시점 정적 생성 방지)
export const dynamic = 'force-dynamic';

async function CustomersSection() {
  const customers = await getCustomers();
  return <CustomersView customers={customers} />;
}

export default function CustomersPage() {
  return (
    <Suspense fallback={<PageLoader title="고객 관리" />}>
      <CustomersSection />
    </Suspense>
  );
}
