import React from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Database,
  Package,
  Plus,
  QrCode,
} from 'lucide-react';
import type { NavTab, Product, StockTransaction, TransactionType } from '../types/inventory';

interface DashboardViewProps {
  products: Product[];
  transactions: StockTransaction[];
  loading: boolean;
  seeding: boolean;
  onSeedSample: () => void;
  onOpenStockAction: (product: Product, defaultType: TransactionType) => void;
  onOpenAddProduct: () => void;
  onNavigate: (tab: NavTab) => void;
}

function formatThaiDateTime(tx: StockTransaction): string {
  if (!tx.createdAt) return 'กำลังบันทึก...';
  return tx.createdAt.toDate().toLocaleString('th-TH', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function DashboardView({
  products,
  transactions,
  loading,
  seeding,
  onSeedSample,
  onOpenStockAction,
  onOpenAddProduct,
  onNavigate,
}: DashboardViewProps) {
  const totalProducts = products.length;
  const totalUnits = products.reduce((sum, item) => sum + item.stock_quantity, 0);
  const lowStockProducts = products.filter(
    (item) => item.stock_quantity <= item.min_stock_alert
  );
  const recentTransactions = transactions.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Prominent Red Alert Banner when Low Stock exists */}
      {!loading && lowStockProducts.length > 0 && (
        <div
          role="alert"
          className="bg-red-600 text-white rounded-xl p-4 sm:p-5 border border-red-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3.5">
            <div className="p-2 bg-red-700 rounded-lg shrink-0 mt-0.5">
              <AlertTriangle className="w-5 h-5 text-white" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-semibold leading-snug">
                แจ้งเตือนสต็อกใกล้หมด: พบสินค้า {lowStockProducts.length.toLocaleString('th-TH')} รายการถึงเกณฑ์สั่งซื้อ
              </h2>
              <p className="text-sm text-red-100 leading-relaxed">
                {lowStockProducts
                  .slice(0, 3)
                  .map((p) => `${p.name} (เหลือ ${p.stock_quantity} ${p.unit})`)
                  .join(' · ')}
                {lowStockProducts.length > 3 && ` · และอีก ${lowStockProducts.length - 3} รายการ`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('products')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold bg-white text-red-700 rounded-lg hover:bg-red-50 transition-colors whitespace-nowrap shrink-0"
          >
            ตรวจสอบสต็อก
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-sm font-medium text-slate-500">จำนวนรายการสินค้าทั้งหมด</p>
            {loading ? (
              <div className="h-9 w-24 bg-slate-100 rounded animate-pulse" />
            ) : (
              <p className="text-3xl font-bold text-slate-900 tabular-nums">
                {totalProducts.toLocaleString('th-TH')}
              </p>
            )}
            <p className="text-xs text-slate-500">รายการ SKU ในคลังสินค้า</p>
          </div>
          <div className="p-2.5 bg-slate-100 text-slate-700 rounded-lg shrink-0">
            <Package className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-sm font-medium text-slate-500">จำนวนชิ้นรวมในคลัง</p>
            {loading ? (
              <div className="h-9 w-28 bg-slate-100 rounded animate-pulse" />
            ) : (
              <p className="text-3xl font-bold text-slate-900 tabular-nums">
                {totalUnits.toLocaleString('th-TH')}
              </p>
            )}
            <p className="text-xs text-slate-500">รวมทุกหมวดหมู่สินค้า</p>
          </div>
          <div className="p-2.5 bg-blue-50 text-blue-700 rounded-lg shrink-0">
            <Boxes className="w-5 h-5" />
          </div>
        </div>

        <div
          className={`rounded-xl p-5 border flex items-start justify-between gap-4 ${
            lowStockProducts.length > 0
              ? 'bg-red-50 border-red-200'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="space-y-1.5">
            <p
              className={`text-sm font-medium ${
                lowStockProducts.length > 0 ? 'text-red-800' : 'text-slate-500'
              }`}
            >
              สินค้าใกล้หมดสต็อก (Low Stock)
            </p>
            {loading ? (
              <div className="h-9 w-20 bg-slate-100 rounded animate-pulse" />
            ) : (
              <p
                className={`text-3xl font-bold tabular-nums ${
                  lowStockProducts.length > 0 ? 'text-red-700' : 'text-emerald-700'
                }`}
              >
                {lowStockProducts.length.toLocaleString('th-TH')}
              </p>
            )}
            <p
              className={`text-xs ${
                lowStockProducts.length > 0 ? 'text-red-700' : 'text-slate-500'
              }`}
            >
              {lowStockProducts.length > 0
                ? 'ต่ำกว่าหรือเท่ากับเกณฑ์แจ้งเตือน'
                : 'สต็อกทุกรายการอยู่ในเกณฑ์ปกติ'}
            </p>
          </div>
          <div
            className={`p-2.5 rounded-lg shrink-0 ${
              lowStockProducts.length > 0
                ? 'bg-red-100 text-red-700'
                : 'bg-emerald-50 text-emerald-700'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Empty Catalog Onboarding Callout */}
      {!loading && products.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <div className="w-12 h-12 bg-slate-100 text-slate-700 rounded-xl flex items-center justify-center mx-auto">
            <Package className="w-6 h-6" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h3 className="text-lg font-semibold text-slate-900">ยังไม่มีรายการสินค้าในคลัง</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              เริ่มต้นด้วยการเพิ่มสินค้าชิ้นแรกของคุณ หรือนำเข้าชุดข้อมูลสินค้าตัวอย่างสำหรับร้านค้าปลีก 6 รายการเพื่อทดสอบระบบทันที
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onOpenAddProduct}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
            >
              <Plus className="w-4 h-4" />
              เพิ่มสินค้าใหม่
            </button>
            <button
              type="button"
              disabled={seeding}
              onClick={onSeedSample}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors"
            >
              <Database className="w-4 h-4" />
              {seeding ? 'กำลังนำเข้าข้อมูล...' : 'เพิ่มข้อมูลสินค้าตัวอย่าง (6 รายการ)'}
            </button>
          </div>
        </div>
      )}

      {/* Main Content Split: Low Stock Watchlist + Recent Movements */}
      {products.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Low Stock Watchlist */}
          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  รายการสินค้าใกล้หมดสต็อก (Low Stock Alert)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  แสดงสินค้าที่มีจำนวนคงเหลือน้อยกว่าหรือเท่ากับเกณฑ์แจ้งเตือน
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('scanner')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0"
              >
                <QrCode className="w-3.5 h-3.5" />
                สแกนรับ-เบิก
              </button>
            </div>

            {lowStockProducts.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                ไม่มีสินค้าที่ใกล้หมดสต็อกในขณะนี้ สต็อกทุกรายการเพียงพอต่อการจำหน่าย
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {lowStockProducts.map((product) => {
                  const isOut = product.stock_quantity === 0;
                  return (
                    <div
                      key={product.id}
                      className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-900 truncate">
                            {product.name}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded border shrink-0 ${
                              isOut
                                ? 'bg-red-100 text-red-800 border-red-200'
                                : 'bg-red-50 text-red-700 border-red-200'
                            }`}
                          >
                            <AlertTriangle className="w-3 h-3" />
                            {isOut ? 'หมดสต็อก' : 'ใกล้หมด'}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono">{product.barcode}</span>
                          <span aria-hidden="true">·</span>
                          <span>{product.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums text-red-700 font-medium">
                            คงเหลือ {product.stock_quantity.toLocaleString('th-TH')} {product.unit}
                          </span>
                          <span aria-hidden="true">/</span>
                          <span className="tabular-nums">
                            เกณฑ์ขั้นต่ำ {product.min_stock_alert.toLocaleString('th-TH')}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenStockAction(product, 'IN')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors whitespace-nowrap"
                        >
                          <ArrowDownLeft className="w-3.5 h-3.5" />
                          รับเข้า
                        </button>
                        <button
                          type="button"
                          disabled={product.stock_quantity <= 0}
                          onClick={() => onOpenStockAction(product, 'OUT')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" />
                          เบิกจ่าย
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Recent Stock Movements */}
          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">ความเคลื่อนไหวล่าสุด</h3>
                <p className="text-xs text-slate-500 mt-0.5">อัปเดต Real-time จากพนักงานทุกคน</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
              >
                ดูประวัติทั้งหมด
              </button>
            </div>

            {recentTransactions.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                ยังไม่มีประวัติการรับเข้าหรือเบิกจ่ายสินค้า
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentTransactions.map((tx) => {
                  const isIn = tx.type === 'IN';
                  return (
                    <div key={tx.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-xs font-medium rounded border shrink-0 ${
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
                            {isIn ? 'รับเข้า' : 'เบิกจ่าย'}
                          </span>
                          <span className="text-sm font-medium text-slate-900 truncate">
                            {tx.productName}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                          <span>โดย {tx.staffName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{formatThaiDateTime(tx)}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div
                          className={`text-sm font-semibold tabular-nums ${
                            isIn ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {isIn ? '+' : '-'}
                          {tx.quantity.toLocaleString('th-TH')} {tx.unit}
                        </div>
                        <div className="text-xs text-slate-500 tabular-nums">
                          คงเหลือ {tx.newStock.toLocaleString('th-TH')}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
