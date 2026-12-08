import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Plus,
  QrCode,
  Search,
  Trash2,
} from 'lucide-react';
import type { Product, TransactionType } from '../types/inventory';

interface ProductsViewProps {
  products: Product[];
  loading: boolean;
  onOpenAdd: () => void;
  onOpenEdit: (product: Product) => void;
  onOpenDelete: (product: Product) => void;
  onOpenStockAction: (product: Product, defaultType: TransactionType) => void;
  onOpenQr: (product: Product) => void;
  onOpenScanner: () => void;
}

export function ProductsView({
  products,
  loading,
  onOpenAdd,
  onOpenEdit,
  onOpenDelete,
  onOpenStockAction,
  onOpenQr,
  onOpenScanner,
}: ProductsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [stockFilter, setStockFilter] = useState<'ALL' | 'LOW'>('ALL');

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => set.add(p.category));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'th'));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'ALL' && p.category !== selectedCategory) {
        return false;
      }
      if (stockFilter === 'LOW' && p.stock_quantity > p.min_stock_alert) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, selectedCategory, stockFilter]);

  const lowCount = products.filter((p) => p.stock_quantity <= p.min_stock_alert).length;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-xl">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาด้วยชื่อสินค้า, รหัส Barcode หรือหมวดหมู่..."
              className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenScanner}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <QrCode className="w-4 h-4" />
              สแกน Barcode / QR
            </button>
            <button
              type="button"
              onClick={onOpenAdd}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              เพิ่มสินค้าใหม่
            </button>
          </div>
        </div>

        {/* Filter Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setStockFilter('ALL')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                stockFilter === 'ALL'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              สินค้าทั้งหมด ({products.length.toLocaleString('th-TH')})
            </button>
            <button
              type="button"
              onClick={() => setStockFilter('LOW')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                stockFilter === 'LOW'
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ใกล้หมดสต็อก ({lowCount.toLocaleString('th-TH')})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="category-filter" className="text-xs font-medium text-slate-500">
              หมวดหมู่:
            </label>
            <select
              id="category-filter"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="ALL">ทุกหมวดหมู่</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Product Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="h-12 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700">
              {products.length === 0
                ? 'ยังไม่มีสินค้าในระบบ'
                : 'ไม่พบสินค้าที่ตรงกับคำค้นหาหรือตัวกรอง'}
            </p>
            {products.length === 0 && (
              <button
                type="button"
                onClick={onOpenAdd}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
              >
                <Plus className="w-4 h-4" />
                เพิ่มสินค้าแรก
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">รหัส Barcode</th>
                    <th className="py-3 px-4">ชื่อสินค้า / หมวดหมู่</th>
                    <th className="py-3 px-4 text-right">คงเหลือ</th>
                    <th className="py-3 px-4 text-right">เกณฑ์แจ้งเตือน</th>
                    <th className="py-3 px-4">สถานะสต็อก</th>
                    <th className="py-3 px-4 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredProducts.map((product) => {
                    const isLow = product.stock_quantity <= product.min_stock_alert;
                    const isOut = product.stock_quantity === 0;
                    return (
                      <tr
                        key={product.id}
                        className={`transition-colors ${
                          isLow ? 'bg-red-50/40 hover:bg-red-50/70' : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                          {product.barcode}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900">{product.name}</div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {product.category} <span aria-hidden="true">·</span> หน่วย: {product.unit}
                          </div>
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-semibold tabular-nums whitespace-nowrap ${
                            isLow ? 'text-red-700' : 'text-slate-900'
                          }`}
                        >
                          {product.stock_quantity.toLocaleString('th-TH')} {product.unit}
                        </td>
                        <td className="py-3 px-4 text-right text-slate-600 tabular-nums whitespace-nowrap">
                          {product.min_stock_alert.toLocaleString('th-TH')} {product.unit}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {isLow ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded">
                              <AlertTriangle className="w-3 h-3" />
                              {isOut ? 'หมดสต็อก' : 'ใกล้หมดสต็อก'}
                            </span>
                          ) : (
                            <span className="text-xs font-medium text-emerald-700">ปกติ</span>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenStockAction(product, 'IN')}
                              title="รับเข้าสต็อก"
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 transition-colors"
                            >
                              <ArrowDownLeft className="w-3.5 h-3.5" />
                              รับเข้า
                            </button>
                            <button
                              type="button"
                              disabled={product.stock_quantity <= 0}
                              onClick={() => onOpenStockAction(product, 'OUT')}
                              title="เบิกจ่ายสต็อก"
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-md hover:bg-amber-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                            >
                              <ArrowUpRight className="w-3.5 h-3.5" />
                              เบิกจ่าย
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenQr(product)}
                              title="ดู QR Code"
                              aria-label={`ดู QR Code ${product.name}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-md hover:bg-slate-200 transition-colors"
                            >
                              <QrCode className="w-3.5 h-3.5" />
                              QR Code
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenEdit(product)}
                              aria-label={`แก้ไข ${product.name}`}
                              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenDelete(product)}
                              aria-label={`ลบ ${product.name}`}
                              className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Rows */}
            <div className="md:hidden divide-y divide-slate-200">
              {filteredProducts.map((product) => {
                const isLow = product.stock_quantity <= product.min_stock_alert;
                const isOut = product.stock_quantity === 0;
                return (
                  <div
                    key={product.id}
                    className={`p-4 space-y-3 ${isLow ? 'bg-red-50/40' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900">{product.name}</div>
                        <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                          <span className="font-mono">{product.barcode}</span>
                          <span aria-hidden="true">·</span>
                          <span>{product.category}</span>
                        </div>
                      </div>
                      {isLow && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded shrink-0">
                          <AlertTriangle className="w-3 h-3" />
                          {isOut ? 'หมด' : 'ใกล้หมด'}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <div>
                        <span className="text-slate-500 text-xs">คงเหลือ: </span>
                        <span
                          className={`font-semibold tabular-nums ${
                            isLow ? 'text-red-700' : 'text-slate-900'
                          }`}
                        >
                          {product.stock_quantity.toLocaleString('th-TH')} {product.unit}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 tabular-nums">
                        เกณฑ์แจ้งเตือน: {product.min_stock_alert.toLocaleString('th-TH')}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenStockAction(product, 'IN')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg"
                        >
                          <ArrowDownLeft className="w-3.5 h-3.5" />
                          รับเข้า
                        </button>
                        <button
                          type="button"
                          disabled={product.stock_quantity <= 0}
                          onClick={() => onOpenStockAction(product, 'OUT')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg disabled:opacity-40"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" />
                          เบิกจ่าย
                        </button>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onOpenQr(product)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg"
                          aria-label={`ดู QR Code ${product.name}`}
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          QR
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenEdit(product)}
                          className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
                          aria-label={`แก้ไข ${product.name}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenDelete(product)}
                          className="p-2 text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg"
                          aria-label={`ลบ ${product.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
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
