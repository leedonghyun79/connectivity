/**
 * 문의 게시판 조회 함수 — 서버 컴포넌트 전용 ('use server' 아님 → 서버 액션 엔드포인트로 노출되지 않음).
 */
import prisma from '../prisma';

/** 문의 목록 (최신순) */
export async function getInquiries() {
  try {
    return await prisma.inquiry.findMany({
      orderBy: { createdAt: 'desc' },
      include: { customer: true },
    });
  } catch (error) {
    console.error('Failed to fetch inquiries:', error);
    return [];
  }
}

/** 문의 통계 (전체/대기/완료) */
export async function getInquiryStats() {
  try {
    const [total, pending, answered] = await Promise.all([
      prisma.inquiry.count(),
      prisma.inquiry.count({ where: { status: 'pending' } }),
      prisma.inquiry.count({ where: { status: 'answered' } }),
    ]);
    return { total, pending, answered };
  } catch (error) {
    console.error('Failed to fetch inquiry stats:', error);
    return { total: 0, pending: 0, answered: 0 };
  }
}

export type InquiryList = Awaited<ReturnType<typeof getInquiries>>;
export type InquiryStats = Awaited<ReturnType<typeof getInquiryStats>>;
