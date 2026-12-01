/**
 * 대시보드 조회 함수 — 서버 컴포넌트 전용.
 * 'use server'가 아니므로 클라이언트에서 호출할 수 있는 서버 액션 엔드포인트로 노출되지 않는다.
 * 각 함수는 실패하면 기본값을 돌려주므로 카드 하나가 실패해도 나머지는 표시된다.
 */
import prisma from '../prisma';

export { getDailyStats, getTrafficSources, getTodayStats } from '../actions';

/** 상단 카드: 오늘 방문자, 대기 문의/견적, 누적 매출 */
export async function getWorkStats() {
  try {
    // 오늘(KST) 날짜의 GA4 순 방문자 — 동기화 전이면 0
    const kstToday = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const [pendingInquiries, pendingEstimates, revenue, todayStat] = await Promise.all([
      prisma.inquiry.count({ where: { status: 'pending' } }),
      prisma.estimate.count({ where: { status: 'pending' } }),
      prisma.transaction.aggregate({ _sum: { amount: true }, where: { status: 'completed' } }),
      prisma.dailyStat.findUnique({ where: { date: new Date(`${kstToday}T00:00:00+09:00`) } }),
    ]);
    return {
      todayVisitors: todayStat?.visitors ?? 0,
      pendingInquiries,
      pendingEstimates,
      totalRevenue: String(revenue._sum.amount ?? 0),
    };
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    return { todayVisitors: 0, pendingInquiries: 0, pendingEstimates: 0, totalRevenue: '0' };
  }
}

/** 매출 카드: 거래 목록 전체 대신 DB 집계만 쓴다 */
export async function getSalesSummary() {
  try {
    const [completed, pendingCount, transactionCount] = await Promise.all([
      prisma.transaction.aggregate({ _sum: { amount: true }, _count: true, where: { status: 'completed' } }),
      prisma.transaction.count({ where: { status: 'pending' } }),
      prisma.transaction.count(),
    ]);
    return {
      totalRevenue: String(completed._sum.amount ?? 0),
      completedCount: completed._count,
      pendingCount,
      transactionCount,
    };
  } catch (error) {
    console.error('Error fetching dashboard sales summary:', error);
    return { totalRevenue: '0', completedCount: 0, pendingCount: 0, transactionCount: 0 };
  }
}

/** 최근 문의 4건 */
export async function getRecentInquiries() {
  try {
    return await prisma.inquiry.findMany({
      take: 4,
      orderBy: { createdAt: 'desc' },
      include: { customer: true },
    });
  } catch (error) {
    console.error('Error fetching recent inquiries:', error);
    return [];
  }
}

export type WorkStats = Awaited<ReturnType<typeof getWorkStats>>;
export type SalesSummary = Awaited<ReturnType<typeof getSalesSummary>>;
export type RecentInquiries = Awaited<ReturnType<typeof getRecentInquiries>>;
