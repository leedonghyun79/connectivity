/**
 * 견적서 관리 조회 함수 — 서버 컴포넌트 전용 ('use server' 아님 → 서버 액션 엔드포인트로 노출되지 않음).
 * Prisma Decimal은 클라이언트 컴포넌트 props로 넘길 수 없으므로 문자열/숫자로 변환한다.
 */
import prisma from '../prisma';

/** 견적서 목록 (최신순) */
export async function getEstimates() {
  try {
    const estimates = await prisma.estimate.findMany({
      orderBy: { createdAt: 'desc' },
      include: { customer: true, items: true },
    });
    return estimates.map(est => ({
      ...est,
      amount: est.amount ? est.amount.toString() : '0',
      items: est.items.map(item => ({
        ...item,
        unitPrice: item.unitPrice.toString(),
        supplyValue: item.supplyValue.toString(),
        vat: item.vat.toString(),
      })),
    }));
  } catch (error) {
    console.error('Failed to fetch estimates:', error);
    return [];
  }
}

/** 견적 통계 (대기/승인/총액) */
export async function getEstimateStats() {
  try {
    const [pending, approved, totalSum] = await Promise.all([
      prisma.estimate.count({ where: { status: 'pending' } }),
      prisma.estimate.count({ where: { status: 'approved' } }),
      prisma.estimate.aggregate({ _sum: { amount: true } }),
    ]);
    return {
      pending,
      approved,
      totalAmount: Number(totalSum._sum.amount || 0),
    };
  } catch (error) {
    console.error('Error fetching estimate stats:', error);
    return { pending: 0, approved: 0, totalAmount: 0 };
  }
}

export type EstimateList = Awaited<ReturnType<typeof getEstimates>>;
export type EstimateStats = Awaited<ReturnType<typeof getEstimateStats>>;
