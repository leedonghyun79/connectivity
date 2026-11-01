'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Filter, MoreHorizontal, Download, Eye, Trash2, Edit2, Users } from 'lucide-react';
import PageLoader from '@/components/common/PageLoader';
import { getCustomers, deleteCustomer } from '@/lib/actions';
import { toast } from 'sonner';
import CustomerModal from '@/components/modals/CustomerModal';
import DataTable, { Column } from '@/components/common/DataTable';
import { PAGE_SIZE } from '@/components/common/Pagination';
import ConfirmModal from '@/components/common/ConfirmModal';

export default function CustomersPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: customers = [], isPending: isLoading } = useQuery({
    queryKey: ['customers', 'list'],
    queryFn: getCustomers,
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<any>(null);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isReadOnly, setIsReadOnly] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [deletingCustomerData, setDeletingCustomerData] = useState<{ id: string, name: string } | null>(null);
  const [page, setPage] = useState(1);
  const filterRef = useRef<HTMLDivElement>(null);

  // 고객 정보는 견적서 목록에도 쓰이므로 전체 캐시를 무효화한다
  const refetchCustomers = () => queryClient.invalidateQueries();

  // 메뉴 및 필터 외부 클릭 감지
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // 1. 드롭다운 메뉴 닫기 로직
      if (activeMenuId && !(event.target as Element).closest('.action-menu')) {
        setActiveMenuId(null);
      }

      // 2. 필터 닫기 로직
      if (filterRef.current && !filterRef.current.contains(event.target as Node)) {
        setIsFilterOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [activeMenuId]);

  const filteredCustomers = customers.filter(customer => {
    const matchesSearch =
      customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (customer.email && customer.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (customer.company && customer.company.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus = statusFilter === 'all' || customer.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // 검색·필터가 바뀌면 첫 페이지로
  useEffect(() => {
    setPage(1);
  }, [searchTerm, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / PAGE_SIZE));
  const pageCustomers = filteredCustomers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleDelete = (id: string, name: string) => {
    setDeletingCustomerData({ id, name });
    setIsDeleteConfirmOpen(true);
  };

  const confirmDelete = async () => {
    if (!deletingCustomerData) return;

    const res = await deleteCustomer(deletingCustomerData.id);
    if (res.success) {
      toast.success('삭제되었습니다.');
      refetchCustomers();
    } else {
      toast.error(res.error || '삭제 중 오류가 발생했습니다.');
    }
    setDeletingCustomerData(null);
    setIsDeleteConfirmOpen(false);
  };

  const handleEdit = (customer: any) => {
    setEditingCustomer(customer);
    setIsReadOnly(false);
    setIsModalOpen(true);
    setActiveMenuId(null);
  };

  const handleViewProfile = (customer: any) => {
    setEditingCustomer(customer);
    setIsReadOnly(true);
    setIsModalOpen(true);
    setActiveMenuId(null);
  };

  // 현재 필터가 적용된 고객 목록을 엑셀(.xlsx)로 내보내기
  const handleExport = async () => {
    if (filteredCustomers.length === 0) {
      toast.error('내보낼 데이터가 없습니다.');
      return;
    }

    const { Workbook } = await import('exceljs');
    const workbook = new Workbook();
    const sheet = workbook.addWorksheet('고객 목록');

    sheet.columns = [
      { header: '고객명', key: 'name', width: 16 },
      { header: '회사명', key: 'company', width: 24 },
      { header: '이메일', key: 'email', width: 28 },
      { header: '연락처', key: 'phone', width: 16 },
      { header: '상태', key: 'status', width: 10 },
      { header: '등록일', key: 'createdAt', width: 14 },
    ];
    sheet.getRow(1).font = { bold: true };

    filteredCustomers.forEach(customer => {
      sheet.addRow({
        name: customer.name,
        company: customer.company || '개인 고객',
        email: customer.email || '',
        phone: customer.phone || '',
        status: customer.status === 'pending' ? '대기' : customer.status === 'processing' ? '진행' : '완료',
        createdAt: customer.createdAt ? new Date(customer.createdAt).toLocaleDateString('ko-KR') : '',
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `고객목록_${new Date().toISOString().split('T')[0]}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('엑셀 파일 다운로드가 시작되었습니다.');
  };

  if (isLoading) return <PageLoader title="고객 관리" />;
  if (!customers) return <div>데이터를 불러오지 못했습니다.</div>;

  return (
    <div className="space-y-4 pt-0 pb-10">
      <CustomerModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingCustomer(null);
        }}
        onSuccess={refetchCustomers}
        customer={editingCustomer}
        isReadOnly={isReadOnly}
      />

      <ConfirmModal
        isOpen={isDeleteConfirmOpen}
        onClose={() => setIsDeleteConfirmOpen(false)}
        onConfirm={confirmDelete}
        title="고객 정보 삭제"
        message={`'${deletingCustomerData?.name}' 고객 정보를 삭제하시겠습니까? 삭제된 데이터는 복구할 수 없습니다.`}
        confirmText="삭제하기"
        type="danger"
      />

      {/* 필터 및 검색 */}
      <div className="flex flex-col sm:flex-row gap-6 items-center justify-start relative !mt-[30px]">
        <div className="relative w-full sm:w-[480px] group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#4B5563] group-focus-within:text-[#060606] transition-colors" size={22} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="고객 이름, 회사명 또는 프로젝트 검색..."
            className="w-full pl-12 pr-6 py-4 bg-white border border-[#D1D5DB] rounded-[8px] focus:ring-4 focus:ring-black/5 outline-none text-sm font-bold transition-all"
          />
        </div>
        <div className="relative" ref={filterRef}>
          <button
            onClick={() => {
              setIsFilterOpen(!isFilterOpen);
            }}
            className={`flex items-center gap-3 px-8 py-4 rounded-[8px] text-[11px] font-black uppercase tracking-widest transition-all border
              ${isFilterOpen || statusFilter !== 'all' ? 'bg-[#2563EB] text-white border-[#2563EB]' :'bg-white text-gray-400 border-[#D1D5DB] hover:text-[#060606] hover:border-black'}`}
          >
            <Filter size={18} />
            {statusFilter === 'all' ? '상세 검색 필터' : `필터: ${statusFilter === 'pending' ? '대기' : statusFilter === 'processing' ? '진행' : '완료'}`}
          </button>

          {/* 필터 드롭다운 */}
          {isFilterOpen && (
            <div
              className="absolute left-0 top-full mt-4 w-64 bg-white border border-[#D1D5DB] rounded-[8px] shadow-[0_40px_80px_rgba(0,0,0,0.12)] z-40 p-6 animate-in fade-in slide-in-from-top-4 duration-300"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-[10px] font-black text-[#4B5563] uppercase tracking-widest mb-4">상태별 보기</div>
              <div className="space-y-2">
                {[
                  { id: 'all', label: '전체 고객 보기' },
                  { id: 'pending', label: '대기 (Waiting)' },
                  { id: 'processing', label: '진행 (Active)' },
                  { id: 'closed', label: '완료 (Completed)' }
                ].map((option) => (
                  <button
                    key={option.id}
                    onClick={() => {
                      setStatusFilter(option.id);
                      setIsFilterOpen(false);
                    }}
                    className={`w-full px-5 py-3 text-left rounded-[8px] text-[11px] font-black uppercase tracking-wider transition-all
                      ${statusFilter === option.id ? 'bg-black text-white' : 'text-gray-500 hover:bg-gray-50 hover:text-[#060606]'}`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <div className="h-px bg-gray-50 my-6"></div>
              <button
                onClick={() => {
                  setSearchTerm('');
                  setStatusFilter('all');
                  setIsFilterOpen(false);
                }}
                className="w-full py-3 text-center text-[10px] font-black text-gray-400 hover:text-[#060606] transition-colors uppercase tracking-widest"
              >
                필터 초기화
              </button>
            </div>
          )}
        </div>
        <div className="flex items-stretch gap-4 shrink-0 ml-auto">
          <button
            onClick={handleExport}
            className="px-4 py-4 bg-white border border-[#D1D5DB] rounded-[8px] text-[10px] font-black text-[#060606] uppercase tracking-widest hover:bg-gray-50 transition-all flex items-center gap-2 active:scale-95">
            <Download size={14} />
            데이터 내보내기
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setEditingCustomer(null);
              setIsReadOnly(false);
              setIsModalOpen(true);
            }}
            className="px-8 py-4 bg-black text-white rounded-[8px] text-[11px] font-black uppercase tracking-[0.2em] hover:bg-gray-800 transition-all active:scale-95 flex items-center gap-2"
          >
            + 신규 고객 등록
          </button>
        </div>
      </div>

      {/* 테이블 */}
      <DataTable
        data={pageCustomers}
        pagination={{ page, totalPages, onPageChange: setPage }}
        noDataIcon={<Search size={48} />}
        noDataMessage="일치하는 고객 정보가 없습니다."
        onRowClick={(customer) => {
          router.push(`/customers/${customer.id}`);
        }}
        columns={[
          {
            header: '이름',
            className: 'px-10 py-8',
            cell: (customer) => (
              <div className="font-black text-xl text-gray-900 group-hover:translate-x-1 transition-transform">{customer.name}</div>
            )
          },
          {
            header: '고객사',
            className: 'px-10 py-8',
            cell: (customer) => (
              <div className="text-gray-900 text-base font-bold">{customer.company || '-'}</div>
            )
          },
          {
            header: '이메일',
            className: 'px-10 py-8',
            cell: (customer) => (
              <div className="text-gray-900 text-base font-bold tracking-tight">{customer.email || '-'}</div>
            )
          },
          {
            header: '전화번호',
            className: 'px-10 py-8',
            cell: (customer) => (
              <div className="text-gray-900 text-base font-bold">{customer.phone || '-'}</div>
            )
          },
          {
            header: '주소',
            className: 'px-10 py-8',
            cell: (customer) => (
              <div className="text-gray-900 text-base">{customer.address || '-'}</div>
            )
          },
          {
            header: '',
            className: 'px-10 py-8 relative action-menu w-24', // action-menu 클래스 유지
            cell: (customer) => (
              <>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveMenuId(activeMenuId === customer.id ? null : customer.id);
                  }}
                  className="p-3 text-[#4B5563] hover:text-[#060606] rounded-[8px] hover:bg-gray-100 transition-all border border-transparent hover:border-[#D1D5DB]"
                >
                  <MoreHorizontal size={20} />
                </button>

                {/* 드롭다운 메뉴 */}
                {activeMenuId === customer.id && (
                  <div className="absolute right-10 top-20 w-48 bg-white border border-[#D1D5DB] rounded-[8px] shadow-[0_30px_60px_rgba(0,0,0,0.12)] z-30 overflow-hidden animate-in fade-in slide-in-from-top-4 duration-300">
                    <div className="p-2 space-y-1">
                      <button
                        className="w-full px-4 py-3 text-left text-[11px] font-black uppercase tracking-widest text-gray-700 hover:bg-gray-50 rounded-[8px] flex items-center gap-3 transition-colors"
                        onClick={(e) => { e.stopPropagation(); handleViewProfile(customer); }}
                      >
                        <Eye size={16} /> 프로필 확인
                      </button>
                      <button
                        className="w-full px-4 py-3 text-left text-[11px] font-black uppercase tracking-widest text-[#060606] hover:bg-gray-50 rounded-[8px] flex items-center gap-3 transition-colors"
                        onClick={(e) => { e.stopPropagation(); handleEdit(customer); }}
                      >
                        <Edit2 size={16} /> 정보 수정
                      </button>
                      <div className="h-px bg-gray-50 my-1"></div>
                      <button
                        className="w-full px-4 py-3 text-left text-[11px] font-black uppercase tracking-widest text-[#060606] hover:bg-gray-100 rounded-[8px] flex items-center gap-3 transition-colors"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveMenuId(null);
                          handleDelete(customer.id, customer.name);
                        }}
                      >
                        <Trash2 size={16} /> 데이터 삭제
                      </button>
                    </div>
                  </div>
                )}
              </>
            )
          }
        ]}
      >
      </DataTable>
    </div>
  );
}
