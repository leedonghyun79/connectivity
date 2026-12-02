/**
 * 매출 통계 조회 함수 — 서버 컴포넌트 전용 ('use server' 아님 → 서버 액션 엔드포인트로 노출되지 않음).
 * Prisma Decimal은 클라이언트 컴포넌트 props로 넘길 수 없으므로 문자열/숫자로 변환한다.
 */
import prisma from '../prisma';

/** 전체 거래 내역 (최신순) */
export async function getTransactions() {
  try {
    const transactions = await prisma.transaction.findMany({
      orderBy: { date: 'desc' },
      include: { customer: true },
    });
    return transactions.map(tx => ({
      ...tx,
      amount: tx.amount.toString(),
    }));
  } catch (error) {
    console.error('Failed to fetch transactions:', error);
    return [];
  }
}

/** 매출 통계 (매출 분석 페이지용) */
export async function getSalesStats() {
  try {
    const [transactions, allTransactions] = await Promise.all([
      prisma.transaction.findMany({
        where: { status: 'completed' },
        orderBy: { date: 'asc' },
      }),
      prisma.transaction.findMany()
    ]);

    // 1. 총 매출 및 건수 계산
    const totalRevenue = transactions.reduce((acc, tx) => acc + Number(tx.amount), 0);
    const completedCount = transactions.length;
    const pendingCount = allTransactions.filter(tx => tx.status === 'pending').length;

    // 2. 월별 매출 집계 (최근 6개월)
    const monthlyMap: Record<string, number> = {};
    transactions.forEach(tx => {
      const date = new Date(tx.date);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      monthlyMap[key] = (monthlyMap[key] || 0) + Number(tx.amount);
    });

    const monthlySales = Object.entries(monthlyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([key, amount]) => ({
        name: `${parseInt(key.split('-')[1])}월`,
        amount,
      }));

    // 3. 서비스 비중 집계
    const typeMap: Record<string, number> = {};
    allTransactions.forEach(tx => {
      const type = tx.serviceType || '기타';
      typeMap[type] = (typeMap[type] || 0) + 1;
    });

    const serviceDistribution = Object.entries(typeMap).map(([name, value]) => ({
      name,
      value
    })).sort((a, b) => b.value - a.value);

    // 4. 일별 매출 집계 (최근 14일, 거래 없는 날은 0)
    const dailyMap: Record<string, number> = {};
    transactions.forEach(tx => {
      const date = new Date(tx.date);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      dailyMap[key] = (dailyMap[key] || 0) + Number(tx.amount);
    });

    const dailySales = Array.from({ length: 14 }).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (13 - i));
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      return {
        name: `${d.getMonth() + 1}.${d.getDate()}`,
        amount: dailyMap[key] || 0,
      };
    });

    return {
      totalRevenue,
      completedCount,
      pendingCount,
      monthlySales,
      dailySales,
      serviceDistribution
    };
  } catch (error) {
    console.error('Error fetching sales stats:', error);
    return {
      totalRevenue: 0,
      completedCount: 0,
      pendingCount: 0,
      monthlySales: [],
      dailySales: [],
      serviceDistribution: []
    };
  }
}

/** 월별 매출 집계 (최근 6개월) */
export async function getMonthlySalesStats() {
  try {
    const transactions = await prisma.transaction.findMany({
      where: { status: 'completed' },
      orderBy: { date: 'asc' },
    });

    const monthlyMap: Record<string, number> = {};
    transactions.forEach(tx => {
      const date = new Date(tx.date);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      monthlyMap[key] = (monthlyMap[key] || 0) + Number(tx.amount);
    });

    return Object.entries(monthlyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([key, amount]) => ({
        name: `${parseInt(key.split('-')[1])}월`,
        amount,
      }));
  } catch (error) {
    console.error('Error fetching monthly sales:', error);
    return [];
  }
}

export type TransactionList = Awaited<ReturnType<typeof getTransactions>>;
export type SalesStats = Awaited<ReturnType<typeof getSalesStats>>;
export type MonthlySales = Awaited<ReturnType<typeof getMonthlySalesStats>>;
