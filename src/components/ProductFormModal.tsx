import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  PRODUCT_CATEGORIES,
  PRODUCT_UNITS,
  type Product,
  type ProductFormData,
} from '../types/inventory';

interface ProductFormModalProps {
  open: boolean;
  editingProduct: Product | null;
  initialBarcode?: string;
  onClose: () => void;
  onSubmit: (data: ProductFormData, productId?: string) => Promise<void>;
}

export function ProductFormModal({
  open,
  editingProduct,
  initialBarcode,
  onClose,
  onSubmit,
}: ProductFormModalProps) {
  const [barcode, setBarcode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>(PRODUCT_CATEGORIES[0]);
  const [stockQuantity, setStockQuantity] = useState<string>('0');
  const [minStockAlert, setMinStockAlert] = useState<string>('5');
  const [unit, setUnit] = useState<string>(PRODUCT_UNITS[0]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingProduct) {
      setBarcode(editingProduct.barcode);
      setName(editingProduct.name);
      setCategory(editingProduct.category);
      setStockQuantity(String(editingProduct.stock_quantity));
      setMinStockAlert(String(editingProduct.min_stock_alert));
      setUnit(editingProduct.unit);
    } else {
      setBarcode(initialBarcode || '');
      setName('');
      setCategory(PRODUCT_CATEGORIES[0]);
      setStockQuantity('0');
      setMinStockAlert('5');
      setUnit(PRODUCT_UNITS[0]);
    }
  }, [open, editingProduct, initialBarcode]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedStock = Math.floor(Number(stockQuantity));
    const parsedMin = Math.floor(Number(minStockAlert));

    if (!barcode.trim()) {
      setError('กรุณากรอกรหัส Barcode หรือ QR Code');
      return;
    }
    if (!name.trim()) {
      setError('กรุณากรอกชื่อสินค้า');
      return;
    }
    if (!Number.isFinite(parsedStock) || parsedStock < 0) {
      setError('จำนวนสินค้าคงเหลือต้องเป็นตัวเลขตั้งแต่ 0 ขึ้นไป');
      return;
    }
    if (!Number.isFinite(parsedMin) || parsedMin < 0) {
      setError('เกณฑ์แจ้งเตือนต้องเป็นตัวเลขตั้งแต่ 0 ขึ้นไป');
      return;
    }

    setSaving(true);
    try {
      await onSubmit(
        {
          barcode: barcode.trim(),
          name: name.trim(),
          category: category.trim() || 'อื่นๆ',
          stock_quantity: parsedStock,
          min_stock_alert: parsedMin,
          unit: unit.trim() || 'ชิ้น',
        },
        editingProduct?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'บันทึกข้อมูลสินค้าไม่สำเร็จ');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="product-modal-title" className="text-base font-semibold text-slate-900">
            {editingProduct ? 'แก้ไขข้อมูลสินค้า' : 'เพิ่มสินค้าใหม่เข้าคลัง'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="prod-barcode" className="block text-sm font-medium text-slate-700 mb-1">
              รหัส Barcode / QR Code
            </label>
            <input
              id="prod-barcode"
              type="text"
              maxLength={64}
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              placeholder="เช่น 8850999320015"
              className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              required
            />
          </div>

          <div>
            <label htmlFor="prod-name" className="block text-sm font-medium text-slate-700 mb-1">
              ชื่อสินค้า
            </label>
            <input
              id="prod-name"
              type="text"
              maxLength={160}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="เช่น น้ำดื่มตราสิงห์ 600 มล."
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prod-category" className="block text-sm font-medium text-slate-700 mb-1">
                หมวดหมู่
              </label>
              <select
                id="prod-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                {!PRODUCT_CATEGORIES.includes(category as (typeof PRODUCT_CATEGORIES)[number]) && (
                  <option value={category}>{category}</option>
                )}
              </select>
            </div>

            <div>
              <label htmlFor="prod-unit" className="block text-sm font-medium text-slate-700 mb-1">
                หน่วยนับ
              </label>
              <select
                id="prod-unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {PRODUCT_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
                {!PRODUCT_UNITS.includes(unit as (typeof PRODUCT_UNITS)[number]) && (
                  <option value={unit}>{unit}</option>
                )}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prod-stock" className="block text-sm font-medium text-slate-700 mb-1">
                จำนวนคงเหลือ
              </label>
              <input
                id="prod-stock"
                type="number"
                min={0}
                max={10000000}
                value={stockQuantity}
                onChange={(e) => setStockQuantity(e.target.value)}
                className="w-full px-3.5 py-2 text-sm tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                required
              />
            </div>

            <div>
              <label htmlFor="prod-min" className="block text-sm font-medium text-slate-700 mb-1">
                เกณฑ์แจ้งเตือนใกล้หมด
              </label>
              <input
                id="prod-min"
                type="number"
                min={0}
                max={1000000}
                value={minStockAlert}
                onChange={(e) => setMinStockAlert(e.target.value)}
                className="w-full px-3.5 py-2 text-sm tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                required
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors"
            >
              {saving ? 'กำลังบันทึก...' : editingProduct ? 'บันทึกการแก้ไข' : 'เพิ่มสินค้า'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
