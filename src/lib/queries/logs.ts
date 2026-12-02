/**
 * 일일 활동 내역 조회 함수 — 서버 컴포넌트 전용 ('use server' 아님 → 서버 액션 엔드포인트로 노출되지 않음).
 */
import prisma from '../prisma';

/** KST 기준 오늘 'YYYY-MM-DD' */
export function kstToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
}

/** 'YYYY-MM-DD' 형식이 아니면 KST 오늘로 대체 */
export function normalizeLogDate(value: string | string[] | undefined) {
  const v = Array.isArray(value) ? value[0] : value;
  return v && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : kstToday();
}

/** 특정 날짜(KST)의 시스템 로그 (최신순) */
export async function getLogsByDate(dateStr: string) {
  try {
    const start = new Date(`${dateStr}T00:00:00+09:00`);
    const end = new Date(`${dateStr}T23:59:59.999+09:00`);

    return await prisma.systemLog.findMany({
      where: { createdAt: { gte: start, lte: end } },
      orderBy: { createdAt: 'desc' },
    });
  } catch (error) {
    console.error('Failed to get logs by date:', error);
    return [];
  }
}

export type LogList = Awaited<ReturnType<typeof getLogsByDate>>;
