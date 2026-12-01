import { Suspense } from 'react';
import PageLoader from '@/components/common/PageLoader';
import { getInquiries, getInquiryStats } from '@/lib/queries/inquiries';
import InquiriesView from './InquiriesView';

// DB 값을 매 요청마다 조회한다 (빌드 시점 정적 생성 방지)
export const dynamic = 'force-dynamic';

async function InquiriesSection() {
  const [inquiries, stats] = await Promise.all([getInquiries(), getInquiryStats()]);
  return <InquiriesView inquiries={inquiries} stats={stats} />;
}

export default function InquiriesPage() {
  return (
    <Suspense fallback={<PageLoader title="문의 게시판" variant="inquiries" />}>
      <InquiriesSection />
    </Suspense>
  );
}
