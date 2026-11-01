'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { Plus, Pencil, Trash2, Send, Undo2, Loader2, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { getColumns, deleteColumn, publishColumn, unpublishColumn } from '@/lib/actions';
import ConfirmModal from '@/components/common/ConfirmModal';
import Pagination, { PAGE_SIZE } from '@/components/common/Pagination';
import { formatDot } from '@/lib/dateFormat';

type Column = {
  id: string;
  title: string;
  category: string;
  status: string;
  publishedAt: string | Date | null;
  updatedAt: string | Date;
};

export default function ColumnsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: rows = [], isPending: loading } = useQuery({
    queryKey: ['columns', 'list'],
    queryFn: async () => (await getColumns()) as Column[],
  });
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const load = () => queryClient.invalidateQueries({ queryKey: ['columns'] });

  const doPublish = async (id: string) => {
    setBusyId(id);
    const res = await publishColumn(id);
    setBusyId(null);
    if (res.success) { toast.success('발행했습니다.'); load(); }
    else toast.error(res.error || '발행 실패');
  };
  const doUnpublish = async (id: string) => {
    setBusyId(id);
    const res = await unpublishColumn(id);
    setBusyId(null);
    if (res.success) { toast.success('발행을 취소했습니다.'); load(); }
    else toast.error(res.error || '발행 취소 실패');
  };
  const doDelete = async () => {
    if (!deleteId) return;
    setBusyId(deleteId);
    const res = await deleteColumn(deleteId);
    setBusyId(null);
    setDeleteId(null);
    if (res.success) { toast.success('삭제했습니다.'); load(); }
    else toast.error(res.error || '삭제 실패');
  };

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-4 pt-0 pb-10">
      <div className="flex items-center justify-end">
        <Link
          href="/columns/new"
          className="inline-flex items-center gap-1.5 rounded-[8px] bg-black px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"
        >
          <Plus size={16} /> 새 칼럼
        </Link>
      </div>

      <div className="overflow-hidden rounded-[8px] border border-[#D1D5DB] bg-white shadow-sm">
        {loading ? (
          <div className="p-8 space-y-5 animate-pulse">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-6">
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-1/3 bg-gray-100 rounded" />
                  <div className="h-2.5 w-1/5 bg-gray-50 rounded" />
                </div>
                <div className="h-6 w-16 bg-gray-100 rounded-[8px]" />
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="flex h-48 flex-col items-center justify-center gap-2 text-gray-400">
            <FileText size={28} className="opacity-40" />
            <p className="text-sm">아직 작성한 칼럼이 없습니다.</p>
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="h-[65px] border-b border-[#D1D5DB] text-[11px] font-bold uppercase tracking-wider text-gray-400">
                <th className="px-6 !py-0 align-middle">제목</th>
                <th className="px-4 py-4">카테고리</th>
                <th className="px-4 py-4">상태</th>
                <th className="px-4 py-4">발행일</th>
                <th className="px-4 py-4">수정일</th>
                <th className="px-6 !py-0 align-middle text-left"></th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((r) => {
                const published = r.status === 'published';
                const rowBusy = busyId === r.id;
                return (
                  <tr key={r.id} className="border-b border-gray-200 last:border-0 hover:bg-gray-50/60">
                    <td className="px-6 py-4">
                      <Link href={`/columns/${r.id}/edit`} className="text-base font-bold text-gray-900 hover:underline">
                        {r.title || '(제목 없음)'}
                      </Link>
                    </td>
                    <td className="px-4 py-4 text-base font-bold text-gray-900">{r.category}</td>
                    <td className="px-4 py-4">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        published ? 'bg-black text-white' : 'bg-gray-100 text-gray-500'
                      }`}>
                        {published ? '발행됨' : '임시저장'}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-base font-bold text-gray-900">{formatDot(r.publishedAt)}</td>
                    <td className="px-4 py-4 text-base font-bold text-gray-900">{formatDot(r.updatedAt)}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => router.push(`/columns/${r.id}/edit`)}
                          className="rounded-[8px] p-1.5 text-gray-400 hover:bg-gray-100 hover:text-[#060606]"
                          title="수정"
                        >
                          <Pencil size={15} />
                        </button>
                        {published ? (
                          <button
                            onClick={() => doUnpublish(r.id)} disabled={rowBusy}
                            className="rounded-[8px] p-1.5 text-gray-400 hover:bg-gray-100 hover:text-[#060606] disabled:opacity-40"
                            title="발행 취소"
                          >
                            {rowBusy ? <Loader2 size={15} className="animate-spin" /> : <Undo2 size={15} />}
                          </button>
                        ) : (
                          <button
                            onClick={() => doPublish(r.id)} disabled={rowBusy}
                            className="rounded-[8px] p-1.5 text-gray-400 hover:bg-gray-100 hover:text-[#060606] disabled:opacity-40"
                            title="발행"
                          >
                            {rowBusy ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                          </button>
                        )}
                        <button
                          onClick={() => setDeleteId(r.id)}
                          className="rounded-[8px] p-1.5 text-gray-400 hover:bg-gray-100 hover:text-[#060606]"
                          title="삭제"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {totalPages > 1 && (
          <div className="px-10 py-6 border-t border-[#D1D5DB]">
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={doDelete}
        title="칼럼 삭제"
        message="이 칼럼을 삭제하시겠습니까? 발행된 경우 공개 사이트에서도 제거됩니다."
        confirmText="삭제"
        type="danger"
      />
    </div>
  );
}
