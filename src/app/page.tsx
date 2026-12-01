import { Suspense } from "react";
import WorkStatusCards from "@/components/dashboard/WorkStatusCards";
import TrafficSource from "@/components/dashboard/TrafficSource";
import DailySummary from "@/components/dashboard/DailySummary";
import VisitorTrendCard from "@/components/dashboard/VisitorTrendCard";
import RecentInquiryList from "@/components/dashboard/RecentInquiryList";
import SalesMetricCards from "@/components/dashboard/SalesMetricCards";
import {
  getWorkStats,
  getDailyStats,
  getTrafficSources,
  getSalesSummary,
  getTodayStats,
  getRecentInquiries,
} from "@/lib/queries/dashboard";

// DB 값을 매 요청마다 조회한다 (빌드 시점 정적 생성 방지)
export const dynamic = "force-dynamic";

/*
 * 서버 컴포넌트에서 바로 조회한다.
 * 카드마다 Suspense로 감싸서, 먼저 끝난 카드부터 화면에 채운다 (나머지는 각 카드의 스켈레톤).
 * fallback은 data 없이 렌더한 같은 컴포넌트 = 기존 스켈레톤.
 */
async function WorkStatusSection() {
  return <WorkStatusCards data={await getWorkStats()} />;
}
async function VisitorTrendSection() {
  return <VisitorTrendCard data={await getDailyStats(7)} />;
}
async function TrafficSourceSection() {
  return <TrafficSource data={await getTrafficSources(30)} />;
}
async function SalesMetricSection() {
  return <SalesMetricCards data={await getSalesSummary()} />;
}
async function DailySummarySection() {
  return <DailySummary data={await getTodayStats()} />;
}
async function RecentInquirySection() {
  return <RecentInquiryList data={await getRecentInquiries()} />;
}

export default function Dashboard() {
  return (
    <div className="w-full animate-in fade-in duration-700 pt-0 pb-10 space-y-4">
      {/* 프리미엄 헤더 섹션 */}


      <Suspense fallback={<WorkStatusCards />}>
        <WorkStatusSection />
      </Suspense>

      {/* 방문자 분석 (7일) + 유입 경로 */}
      <h3 className="!mt-[30px] mb-[15px] text-[28px] font-black text-[#060606] uppercase tracking-tighter">방문자 통계</h3>
      <div className="flex flex-col lg:flex-row gap-4">
        {/* 대기 중인 견적 카드 중간선까지 (4열 그리드 기준 2.5칸) */}
        <div className="lg:w-[calc(62.5%+2px)]">
          <Suspense fallback={<VisitorTrendCard />}>
            <VisitorTrendSection />
          </Suspense>
        </div>
        <div className="flex-1">
          <Suspense fallback={<TrafficSource />}>
            <TrafficSourceSection />
          </Suspense>
        </div>
      </div>

      {/* 매출 지표 */}
      <Suspense fallback={<SalesMetricCards />}>
        <SalesMetricSection />
      </Suspense>

      {/* 오늘 요약 + 문의 */}
      <h3 className="!mt-[24px] mb-[15px] text-[26px] font-black text-[#060606] uppercase tracking-tighter">업무 현황</h3>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Suspense fallback={<DailySummary />}>
          <DailySummarySection />
        </Suspense>
        <Suspense fallback={<RecentInquiryList />}>
          <RecentInquirySection />
        </Suspense>
      </div>

    </div>
  );
}
