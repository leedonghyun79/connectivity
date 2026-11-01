'use client';

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { DollarSign, TrendingUp, CreditCard, Download, Activity, Calendar, Filter, PieChart as PieIcon } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import PageLoader from '@/components/common/PageLoader';
import Pagination, { PAGE_SIZE } from '@/components/common/Pagination';
import { getTransactions, getSalesStats, getMonthlySalesStats } from '@/lib/actions';
import TransactionModal from '@/components/modals/TransactionModal';
import StatChart from '@/components/dashboard/StatChart';
import { Plus } from 'lucide-react';
import { useFormatDate } from '@/lib/SystemConfigContext';
import { formatDot } from '@/lib/dateFormat';

export default function SalesPage() {
  const fmt = useFormatDate();
  const queryClient = useQueryClient();
  const { data: transactions = [], isPending: isTxPending } = useQuery({
    queryKey: ['sales', 'transactions'],
    queryFn: getTransactions,
  });
  const { data: stats, isPending: isStatsPending } = useQuery({
    queryKey: ['sales', 'stats'],
    queryFn: getSalesStats,
  });
  const { data: monthlyData = [], isPending: isMonthPending } = useQuery({
    queryKey: ['sales', 'monthly'],
    queryFn: getMonthlySalesStats,
  });
  const isLoading = isTxPending || isStatsPending || isMonthPending;
  const [filterStatus, setFilterStatus] = useState<'all' | 'completed' | 'pending'>('all');
  const [txPage, setTxPage] = useState(1);
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);

  const refetchSales = () => queryClient.invalidateQueries({ queryKey: ['sales'] });

  // 필터가 바뀌면 첫 페이지로
  useEffect(() => {
    setTxPage(1);
  }, [filterStatus]);

  const filteredTx = transactions.filter(tx => filterStatus === 'all' || tx.status === filterStatus);
  const txTotalPages = Math.max(1, Math.ceil(filteredTx.length / PAGE_SIZE));
  const pageTx = filteredTx.slice((txPage - 1) * PAGE_SIZE, txPage * PAGE_SIZE);

  if (isLoading || !stats) return <PageLoader title="매출 통계 분석" variant="sales" />;

  const COLORS = ['#000000', '#333333', '#666666', '#999999', '#CCCCCC', '#E5E5E5'];
  
  // CSV 다운로드 기능
  const downloadCSV = () => {
    if (transactions.length === 0) {
      toast.error('내보낼 데이터가 없습니다.');
      return;
    }
    
    const headers = ['날짜', '고객사', '서비스', '금액', '상태'];
    const rows = transactions.map(tx => [
      fmt(tx.date),
      tx.customer?.name || '알 수 없음',
      tx.serviceType || '-',
      tx.amount,
      tx.status === 'completed' ? '정산완료' : '입금대기'
    ]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.join(','))
    ].join('\n');
    
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `매출분석_리포트_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('리포트 다운로드가 시작되었습니다.');
  };

  return (
    <div className="space-y-4 pt-0 pb-10">
      {/* 헤더 섹션 */}
      <div className="flex flex-col sm:flex-row justify-end items-end gap-6">
        <div className="flex gap-4">
          <button 
            onClick={downloadCSV}
            className="px-4 py-2.5 bg-white border border-[#D1D5DB] rounded-[8px] text-[10px] font-black text-[#060606] uppercase tracking-widest hover:bg-black hover:text-white transition-all flex items-center gap-2 active:scale-95">
            <Download size={16} />
            데이터 내보내기
          </button>
        </div>
      </div>

      {/* 핵심 지표 카드 */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 !mt-[30px]">
        <MetricCard
          title="총 매출액"
          value={`${Number(stats.totalRevenue).toLocaleString()}`}
          unit="원"
          trend="전체 누적 매출 흐름"
          icon={DollarSign}
          black
        />
        <MetricCard
          title="정산 완료"
          value={`${stats.completedCount}`}
          unit="건"
          trend="결제 승인 완료"
          icon={TrendingUp}
        />
        <MetricCard
          title="미결제 잔액"
          value={`${stats.pendingCount}`}
          unit="건"
          trend="입금 확인 대기 중"
          icon={CreditCard}
        />
        <MetricCard
          title="거래 활성량"
          value={`${transactions.length}`}
          unit="건"
          trend="전체 거래 로그 데이터"
          icon={Activity}
        />
      </div>

      {/* 매출 통계 */}
      <StatChart data={monthlyData} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* 월별 매출 그래프 */}
        <div className="lg:col-span-2 bg-white p-10 rounded-[8px] border border-[#D1D5DB] h-[480px] flex flex-col group">
          <div className="flex justify-between items-start mb-8">
            <div>
              <h4 className="my-[15px] text-[21px] font-black text-[#060606] uppercase tracking-tighter">일별 매출 흐름</h4>
            </div>
          </div>
          <div className="flex-1 min-h-0 w-full flex flex-col items-center justify-center">
            {!stats.dailySales || stats.dailySales.every((d: any) => d.amount === 0) ? (
              <div className="relative w-full h-[220px]">
                <div className="h-full flex items-end gap-2 pb-4 blur-[5px] opacity-60">
                  {[45, 70, 55, 85, 60, 75].map((height, i) => (
                    <div key={i} className="flex-1 bg-gray-100 rounded-t-lg" style={{ height: `${height}%` }} />
                  ))}
                </div>
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-[#D1D5DB]">
                  <Activity size={40} />
                  <span className="text-[10px] font-black uppercase tracking-widest">수집된 성장 데이터가 없습니다</span>
                </div>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.dailySales}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f8fafc" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#cbd5e1', fontSize: 10, fontWeight: 700 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#cbd5e1', fontSize: 10, fontWeight: 700 }} />
                  <RechartsTooltip
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ backgroundColor: '#fff', borderRadius: '16px', border: '1px solid #D1D5DB', color: '#060606', padding: '12px' }}
                    itemStyle={{ fontSize: '10px', fontWeight: 900, textTransform: 'uppercase', color: '#060606' }}
                    formatter={(value: number) => [`${Number(value).toLocaleString()} ₩`, '매출']}
                    labelStyle={{ color: '#94a3b8', fontSize: '10px', fontWeight: 700, marginBottom: '4px' }}
                  />
                  <Bar dataKey="amount" fill="#000000" radius={[12, 12, 0, 0]} barSize={16} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* 서비스 비중 차트 */}
        <div className="bg-white p-10 rounded-[8px] border border-[#D1D5DB] h-[480px] flex flex-col group">
          <div className="flex justify-between items-start mb-10">
            <div>
              <h4 className="my-[15px] text-[21px] font-black text-[#060606] uppercase tracking-tighter">서비스 비중</h4>
            </div>
            <div className="p-3 bg-gray-50 rounded-[8px] text-[#4B5563] group-hover:text-[#060606] transition-all">
              <PieIcon size={20} />
            </div>
          </div>
          <div className="flex-1 min-h-0 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.serviceDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {stats.serviceDistribution.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip
                  contentStyle={{ backgroundColor: '#000', borderRadius: '16px', border: 'none', color: '#fff', fontSize: '10px' }}
                />
                <Legend
                  layout="vertical"
                  verticalAlign="bottom"
                  align="center"
                  iconType="circle"
                  wrapperStyle={{ fontSize: '10px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.1em' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 최근 거래 목록 */}
      <div className="bg-white rounded-[8px] border border-[#D1D5DB] overflow-hidden">
        <div className="px-10 py-8 border-b border-[#D1D5DB] flex justify-between items-end">
          <div>
            <h4 className="my-[15px] text-[21px] font-black text-[#060606] uppercase tracking-tighter">전체 거래 내역</h4>
          </div>
          <div className="flex gap-4">
            <button 
              onClick={() => setIsTransactionModalOpen(true)}
              className="flex items-center gap-2 px-6 py-3 bg-black text-white rounded-[8px] text-[10px] font-black uppercase tracking-widest hover:bg-gray-800 transition-all active:scale-95">
              <Plus size={16} /> 거래 등록
            </button>
            <button 
              onClick={() => {
                const next: Record<string, 'all' | 'completed' | 'pending'> = {
                  all: 'completed',
                  completed: 'pending',
                  pending: 'all'
                };
                setFilterStatus(next[filterStatus]);
              }}
              className={`flex items-center gap-2 px-6 py-3 rounded-[8px] text-[10px] font-black uppercase tracking-widest transition-all
                ${filterStatus === 'all' ? 'bg-gray-50 text-gray-400' : 'bg-black text-white'}`}>
              <Filter size={16} /> 
              {filterStatus === 'all' ? '결과 필터링' : filterStatus === 'completed' ? '정산 완료만' : '대기 중만'}
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#D1D5DB] h-[65px]">
                <th className="px-10 !py-0 align-middle uppercase tracking-[0.2em] text-[10px] font-black text-gray-400">거래 참조 번호</th>
                <th className="px-10 !py-0 align-middle uppercase tracking-[0.2em] text-[10px] font-black text-gray-400">책임 당사자</th>
                <th className="px-10 !py-0 align-middle uppercase tracking-[0.2em] text-[10px] font-black text-gray-400 text-left">거래 금액</th>
                <th className="px-10 !py-0 align-middle uppercase tracking-[0.2em] text-[10px] font-black text-gray-400 text-left">상태</th>
                <th className="px-10 !py-0 align-middle uppercase tracking-[0.2em] text-[10px] font-black text-gray-400 text-left">프로토콜 날짜</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {transactions && transactions.length > 0 ? (
                pageTx
                  .map((tx) => (
                  <tr key={tx.id} className="hover:bg-gray-50/50 transition-all group">
                    <td className="px-10 py-8 font-mono font-bold text-[#4B5563] group-hover:text-[#060606] transition-colors">
                      #{tx.id.substring(0, 8).toUpperCase()}
                    </td>
                    <td className="px-10 py-8">
                      <div className="text-base font-black text-gray-900 uppercase tracking-tight">{tx.customerName || tx.customer?.name}</div>
                    </td>
                    <td className="px-10 py-8 text-left font-black text-[#060606] text-base">
                      {Number(tx.amount).toLocaleString()} <span className="text-xs text-[#4B5563]">₩</span>
                    </td>
                    <td className="px-10 py-8 text-left">
                      <span className={`inline-block px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border
                        ${tx.status === 'completed' ? 'bg-black text-white border-black' : 'bg-gray-50 text-gray-400 border-[#D1D5DB]'}`}>
                        {tx.status === 'completed' ? '정산 완료' : '대기 중'}
                      </span>
                    </td>
                    <td className="px-10 py-8 text-left text-gray-900 text-base font-bold">
                      {formatDot(tx.date)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-32 text-left">
                    <div className="flex flex-col items-center gap-4 text-[#D1D5DB]">
                      <CreditCard size={40} />
                      <span className="text-[#D1D5DB] text-[10px] font-black uppercase tracking-[0.3em]">수집된 거래 데이터가 없습니다</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {txTotalPages > 1 && (
          <div className="px-10 py-6 border-t border-[#D1D5DB]">
            <Pagination page={txPage} totalPages={txTotalPages} onPageChange={setTxPage} />
          </div>
        )}
      </div>

      <TransactionModal
        isOpen={isTransactionModalOpen}
        onClose={() => setIsTransactionModalOpen(false)}
        onSuccess={refetchSales}
      />
    </div>
  );
}

// 보조 컴포넌트:MetricCard
function MetricCard({ title, value, unit, trend, icon: Icon, black, highlight }: any) {
  return (
    <div className={`p-8 rounded-[8px] border transition-all duration-500 relative overflow-hidden group
        ${black ? 'bg-black text-white border-black' : 'bg-white text-[#060606] border-[#D1D5DB]'}
        ${highlight ? 'border-l-4 border-l-black' : ''}`}>

      <div className="flex justify-between items-start mb-6">
        <div className={`text-[10px] font-black uppercase tracking-widest group-hover:tracking-[0.2em] transition-all ${black ? 'text-gray-500' : 'text-[#4B5563]'}`}>
          {title}
        </div>
        <div className={`p-2 rounded-[8px] transition-colors ${black ? 'bg-white/10 text-white' : 'bg-gray-50 text-[#4B5563] group-hover:text-[#060606]'}`}>
          <Icon size={18} />
        </div>
      </div>

      <div className="flex items-end gap-2">
        <div className="text-3xl font-black tracking-tighter">{value}</div>
        <div className={`text-[10px] font-bold mb-1.5 uppercase tracking-widest ${black ? 'text-gray-500' : 'text-[#4B5563]'}`}>
          {unit}
        </div>
      </div>
      <p className={`text-[10px] font-bold mt-2 uppercase tracking-widest ${black ? 'text-gray-600' : 'text-gray-400'}`}>{trend}</p>
    </div>
  );
}
