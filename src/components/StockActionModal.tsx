import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  X,
} from 'lucide-react';
import { StockValidationError, recordStockMovement } from '../services/inventoryService';
import type { Product, TransactionType } from '../types/inventory';

interface StockActionModalProps {
  product: Product | null;
  defaultType: TransactionType;
  defaultStaffName: string;
  onClose: () => void;
  onSuccess?: (message: string) => void;
}

export function StockActionModal({
  product,
  defaultType,
  defaultStaffName,
  onClose,
  onSuccess,
}: StockActionModalProps) {
  const [type, setType] = useState<TransactionType>(defaultType);
  const [quantity, setQuantity] = useState<string>('1');
  const [staffName, setStaffName] = useState<string>(defaultStaffName);
  const [note, setNote] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!product) return;
    setType(defaultType);
    setQuantity('1');
    setStaffName(defaultStaffName);
    setNote('');
    setError(null);
  }, [product?.id, defaultType, defaultStaffName]);

  if (!product) return null;

  const parsedQty = Math.floor(Number(quantity) || 0);
  const exceedsStock = type === 'OUT' && parsedQty > product.stock_quantity;
  const projectedStock =
    type === 'IN'
      ? product.stock_quantity + Math.max(0, parsedQty)
      : product.stock_quantity - Math.max(0, parsedQty);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (parsedQty <= 0) {
      setError('กรุณาระบุจำนวนสินค้าอย่างน้อย 1');
      return;
    }

    if (type === 'OUT' && parsedQty > product.stock_quantity) {
      setError(
        `ไม่สามารถเบิกจ่ายเกินจำนวนคงเหลือในคลังได้ (คงเหลือ ${product.stock_quantity.toLocaleString('th-TH')} ${product.unit})`
      );
      return;
    }

    if (!staffName.trim()) {
      setError('กรุณาระบุชื่อพนักงานผู้ทำรายการ');
      return;
    }

    setSubmitting(true);
    try {
      const result = await recordStockMovement({
        productId: product.id,
        type,
        quantity: parsedQty,
        staffName: staffName.trim(),
        note: note.trim(),
      });

      const actionLabel = type === 'IN' ? 'รับเข้า' : 'เบิกจ่าย';
      onSuccess?.(
        `บันทึก${actionLabel} "${product.name}" จำนวน ${parsedQty.toLocaleString('th-TH')} ${product.unit} สำเร็จ (คงเหลือ ${result.newStock.toLocaleString('th-TH')} ${product.unit})`
      );
      onClose();
    } catch (err) {
      if (err instanceof StockValidationError) {
        setError(err.message);
      } else {
        setError('บันทึกความเคลื่อนไหวไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stock-action-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="min-w-0">
            <h2 id="stock-action-title" className="text-base font-semibold text-slate-900 truncate">
              บันทึกรับเข้า / เบิกจ่ายสินค้า
            </h2>
            <p className="text-xs text-slate-500 font-mono mt-0.5">{product.barcode}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Product Summary Strip */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="font-semibold text-slate-900 truncate">{product.name}</div>
              <div className="text-xs text-slate-500 mt-0.5">
                {product.category} <span aria-hidden="true">·</span> เกณฑ์แจ้งเตือน{' '}
                {product.min_stock_alert.toLocaleString('th-TH')} {product.unit}
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-xs text-slate-500">คงเหลือปัจจุบัน</div>
              <div
                className={`text-lg font-bold tabular-nums ${
                  product.stock_quantity <= product.min_stock_alert
                    ? 'text-red-700'
                    : 'text-slate-900'
                }`}
              >
                {product.stock_quantity.toLocaleString('th-TH')} {product.unit}
              </div>
            </div>
          </div>

          {/* Segmented Type Selector */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setType('IN');
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-2 py-2 px-3 text-sm font-semibold rounded-md transition-colors ${
                type === 'IN'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowDownLeft className="w-4 h-4" />
              รับเข้า (Stock In)
            </button>
            <button
              type="button"
              onClick={() => {
                setType('OUT');
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-2 py-2 px-3 text-sm font-semibold rounded-md transition-colors ${
                type === 'OUT'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" />
              เบิกจ่าย (Stock Out)
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Quantity Input & Quick Presets */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="tx-qty" className="text-sm font-medium text-slate-700">
                จำนวนที่{type === 'IN' ? 'รับเข้า' : 'เบิกจ่าย'} ({product.unit})
              </label>
              <span className="text-xs text-slate-500 tabular-nums">
                ยอดหลังทำรายการ:{' '}
                <strong className={exceedsStock ? 'text-red-700' : 'text-slate-900'}>
                  {exceedsStock
                    ? 'เกินสต็อกคงเหลือ'
                    : `${projectedStock.toLocaleString('th-TH')} ${product.unit}`}
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <input
                id="tx-qty"
                type="number"
                min={1}
                max={type === 'OUT' ? Math.max(1, product.stock_quantity) : 1000000}
                value={quantity}
                onChange={(e) => {
                  setQuantity(e.target.value);
                  setError(null);
                }}
                className="flex-1 px-3.5 py-2.5 text-base font-semibold tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                required
              />
              {[1, 5, 10, 20].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setQuantity(String(preset));
                    setError(null);
                  }}
                  className="px-3 py-2.5 text-xs font-medium tabular-nums text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tx-staff" className="block text-sm font-medium text-slate-700 mb-1">
                ชื่อพนักงานผู้บันทึก
              </label>
              <input
                id="tx-staff"
                type="text"
                maxLength={100}
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                required
              />
            </div>

            <div>
              <label htmlFor="tx-note" className="block text-sm font-medium text-slate-700 mb-1">
                หมายเหตุ (ถ้ามี)
              </label>
              <input
                id="tx-note"
                type="text"
                maxLength={300}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={type === 'IN' ? 'เช่น รับจากซัพพลายเออร์' : 'เช่น เติมชั้นวางหน้าร้าน'}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={submitting || exceedsStock || (type === 'OUT' && product.stock_quantity === 0)}
              className={`inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${
                type === 'IN'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-amber-600 hover:bg-amber-700'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting
                ? 'กำลังบันทึก...'
                : type === 'IN'
                ? 'ยืนยันรับเข้าสต็อก'
                : 'ยืนยันเบิกจ่ายสต็อก'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
