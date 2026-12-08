import React, { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Calendar, Search, X } from 'lucide-react';
import type { StockTransaction } from '../types/inventory';

interface HistoryViewProps {
  transactions: StockTransaction[];
  loading: boolean;
}

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function HistoryView({ transactions, loading }: HistoryViewProps) {
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'IN' | 'OUT'>('ALL');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== 'ALL' && tx.type !== typeFilter) {
        return false;
      }
      if (dateFilter) {
        if (!tx.createdAt) return false;
        const txDate = toLocalDateKey(tx.createdAt.toDate());
        if (txDate !== dateFilter) return false;
      }
      if (!q) return true;
      return (
        tx.productName.toLowerCase().includes(q) ||
        tx.barcode.toLowerCase().includes(q) ||
        tx.staffName.toLowerCase().includes(q) ||
        tx.note.toLowerCase().includes(q)
      );
    });
  }, [transactions, typeFilter, dateFilter, searchQuery]);

  const totalIn = filtered
    .filter((t) => t.type === 'IN')
    .reduce((sum, t) => sum + t.quantity, 0);
  const totalOut = filtered
    .filter((t) => t.type === 'OUT')
    .reduce((sum, t) => sum + t.quantity, 0);

  return (
    <div className="space-y-5">
      {/* Filter Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาชื่อสินค้า, Barcode, ชื่อพนักงาน..."
              className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Segmented Type Filter */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'ALL', label: 'ทั้งหมด' },
                  { id: 'IN', label: 'รับเข้า (IN)' },
                  { id: 'OUT', label: 'เบิกจ่าย (OUT)' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTypeFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    typeFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Date Filter */}
            <div className="flex items-center gap-1.5">
              <div className="relative flex items-center">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                <input
                  type="date"
                  aria-label="กรองตามวันที่"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="pl-9 pr-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              {dateFilter && (
                <button
                  type="button"
                  onClick={() => setDateFilter('')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 rounded-lg"
                >
                  <X className="w-3.5 h-3.5" />
                  ทุกวัน
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-100 text-xs text-slate-600">
          <span>
            แสดงผล <strong className="text-slate-900 tabular-nums">{filtered.length.toLocaleString('th-TH')}</strong> รายการ
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-emerald-700 tabular-nums">
            รวมรับเข้า: <strong>+{totalIn.toLocaleString('th-TH')}</strong> ชิ้น
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-700 tabular-nums">
            รวมเบิกจ่าย: <strong>-{totalOut.toLocaleString('th-TH')}</strong> ชิ้น
          </span>
        </div>
      </div>

      {/* History Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            ไม่พบประวัติการเคลื่อนไหวสต็อกตามเงื่อนไขที่เลือก
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">วัน-เวลา</th>
                    <th className="py-3 px-4">ประเภท</th>
                    <th className="py-3 px-4">สินค้า / Barcode</th>
                    <th className="py-3 px-4 text-right">จำนวน</th>
                    <th className="py-3 px-4 text-right">คงเหลือ (ก่อน → หลัง)</th>
                    <th className="py-3 px-4">พนักงาน</th>
                    <th className="py-3 px-4">หมายเหตุ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filtered.map((tx) => {
                    const isIn = tx.type === 'IN';
                    const timeStr = tx.createdAt
                      ? tx.createdAt.toDate().toLocaleString('th-TH', {
                          year: 'numeric',
                          month: 'short',
                          day: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'กำลังบันทึก...';

                    return (
                      <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {timeStr}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded border ${
                              isIn
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {isIn ? (
                              <ArrowDownLeft className="w-3 h-3" />
                            ) : (
                              <ArrowUpRight className="w-3 h-3" />
                            )}
                            {isIn ? 'รับเข้า (IN)' : 'เบิกจ่าย (OUT)'}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900">{tx.productName}</div>
                          <div className="text-xs font-mono text-slate-500">{tx.barcode}</div>
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-semibold tabular-nums whitespace-nowrap ${
                            isIn ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {isIn ? '+' : '-'}
                          {tx.quantity.toLocaleString('th-TH')} {tx.unit}
                        </td>
                        <td className="py-3 px-4 text-right text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {tx.previousStock.toLocaleString('th-TH')} →{' '}
                          <strong className="text-slate-900">
                            {tx.newStock.toLocaleString('th-TH')}
                          </strong>{' '}
                          {tx.unit}
                        </td>
                        <td className="py-3 px-4 text-slate-800 whitespace-nowrap">
                          {tx.staffName}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500 max-w-xs truncate">
                          {tx.note || '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile History List */}
            <div className="md:hidden divide-y divide-slate-200">
              {filtered.map((tx) => {
                const isIn = tx.type === 'IN';
                const timeStr = tx.createdAt
                  ? tx.createdAt.toDate().toLocaleString('th-TH', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'กำลังบันทึก...';

                return (
                  <div key={tx.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded border ${
                          isIn
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {isIn ? (
                          <ArrowDownLeft className="w-3 h-3" />
                        ) : (
                          <ArrowUpRight className="w-3 h-3" />
                        )}
                        {isIn ? 'รับเข้า (IN)' : 'เบิกจ่าย (OUT)'}
                      </span>
                      <span className="text-xs text-slate-500 tabular-nums">{timeStr}</span>
                    </div>

                    <div className="flex items-baseline justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-medium text-slate-900 truncate">{tx.productName}</div>
                        <div className="text-xs font-mono text-slate-500">{tx.barcode}</div>
                      </div>
                      <div
                        className={`text-sm font-bold tabular-nums shrink-0 ${
                          isIn ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {isIn ? '+' : '-'}
                        {tx.quantity.toLocaleString('th-TH')} {tx.unit}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-1">
                      <span>พนักงาน: {tx.staffName}</span>
                      <span className="tabular-nums">
                        สต็อก: {tx.previousStock.toLocaleString('th-TH')} →{' '}
                        {tx.newStock.toLocaleString('th-TH')} {tx.unit}
                      </span>
                    </div>
                    {tx.note && <p className="text-xs text-slate-500">หมายเหตุ: {tx.note}</p>}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
