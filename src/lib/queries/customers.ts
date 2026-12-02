/**
 * 고객 관리 조회 함수 — 서버 컴포넌트 전용 ('use server' 아님 → 서버 액션 엔드포인트로 노출되지 않음).
 * Prisma Decimal은 클라이언트 컴포넌트 props로 넘길 수 없으므로 문자열로 변환한다.
 */
import prisma from '../prisma';

// 견적·거래 등록 모달이 클라이언트에서 서버 액션으로 호출하므로 actions.ts에 두고 재노출한다.
export { getCustomers } from '../actions';

/** 고객 단일 조회 (상세 페이지용 - 연관 데이터 포함) */
export async function getCustomerById(id: string) {
  try {
    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        projects: { orderBy: { createdAt: 'desc' } },
        estimates: {
          orderBy: { createdAt: 'desc' },
          include: { items: true },
        },
        transactions: { orderBy: { date: 'desc' } },
        inquiries: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!customer) return null;
    return {
      ...customer,
      estimates: customer.estimates.map(est => ({
        ...est,
        amount: est.amount?.toString() || '0',
        items: est.items.map(item => ({
          ...item,
          unitPrice: item.unitPrice.toString(),
          supplyValue: item.supplyValue.toString(),
          vat: item.vat.toString(),
        })),
      })),
      transactions: customer.transactions.map(tx => ({
        ...tx,
        amount: tx.amount.toString(),
      })),
    };
  } catch (error) {
    console.error('Failed to fetch customer by id:', error);
    return null;
  }
}

export type CustomerList = Awaited<ReturnType<typeof import('../actions').getCustomers>>;
export type CustomerDetail = NonNullable<Awaited<ReturnType<typeof getCustomerById>>>;
