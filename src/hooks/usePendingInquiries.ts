'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { getPendingInquirySummary } from '@/lib/actions';

export interface PendingInquiryItem {
  id: string;
  title: string;
  authorName: string | null;
  type: string | null;
  createdAt: string;
}

const POLL_MS = 30_000;

/**
 * 답변 대기 문의 수/목록. 30초마다 + 페이지 이동 시 갱신.
 * Header와 Sidebar가 같이 쓰므로 하나의 쿼리 키를 공유해 요청은 1번만 나간다.
 */
export function usePendingInquiries() {
  const pathname = usePathname();
  const { data, isSuccess, refetch } = useQuery({
    queryKey: ['pending-inquiries'],
    queryFn: () => getPendingInquirySummary(),
    // 탭이 백그라운드면 폴링을 멈춘다 (refetchIntervalInBackground 기본값 false)
    refetchInterval: POLL_MS,
  });

  // 페이지 이동 시 갱신. cancelRefetch: false → 이미 진행 중인 요청이 있으면 새로 보내지 않고 그 결과를 같이 쓴다
  // (Header·Sidebar 두 곳에서 동시에 호출돼도 요청은 1번)
  useEffect(() => {
    refetch({ cancelRefetch: false });
  }, [pathname, refetch]);

  return {
    count: data?.count ?? 0,
    recent: (data?.recent ?? []) as PendingInquiryItem[],
    isLoaded: isSuccess,
    refresh: () => refetch({ cancelRefetch: false }),
  };
}
