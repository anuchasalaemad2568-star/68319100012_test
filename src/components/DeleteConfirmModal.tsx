import React, { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { Product } from '../types/inventory';

interface DeleteConfirmModalProps {
  product: Product | null;
  onClose: () => void;
  onConfirm: (productId: string) => Promise<void>;
}

export function DeleteConfirmModal({
  product,
  onClose,
  onConfirm,
}: DeleteConfirmModalProps) {
  const [deleting, setDeleting] = useState(false);

  if (!product) return null;

  const handleConfirm = async () => {
    setDeleting(true);
    try {
      await onConfirm(product.id);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2 text-red-700">
            <AlertTriangle className="w-5 h-5" />
            <h2 id="delete-modal-title" className="text-base font-semibold text-slate-900">
              ยืนยันการลบสินค้า
            </h2>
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

        <div className="p-5 space-y-3">
          <p className="text-sm text-slate-700 leading-relaxed">
            คุณต้องการลบสินค้า <span className="font-semibold text-slate-900">{product.name}</span>{' '}
            (รหัส <span className="font-mono">{product.barcode}</span>) ออกจากระบบคลังสินค้าใช่หรือไม่?
          </p>
          <p className="text-xs text-slate-500">
            การลบจะนำรายการสินค้านี้ออกจากตารางสินค้า แต่ประวัติการรับเข้า-เบิกจ่ายเดิมจะยังคงถูกเก็บไว้เพื่อตรวจสอบย้อนหลัง
          </p>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={handleConfirm}
            className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50"
          >
            {deleting ? 'กำลังลบ...' : 'ลบสินค้า'}
          </button>
        </div>
      </div>
    </div>
  );
}
