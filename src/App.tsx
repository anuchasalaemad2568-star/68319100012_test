/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Boxes,
  CheckCircle2,
  History,
  LayoutDashboard,
  LogIn,
  LogOut,
  Package,
  QrCode,
  X,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DashboardView } from './components/DashboardView';
import { ProductsView } from './components/ProductsView';
import { ScannerView } from './components/ScannerView';
import { HistoryView } from './components/HistoryView';
import { ProductFormModal } from './components/ProductFormModal';
import { StockActionModal } from './components/StockActionModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { ProductQrModal } from './components/ProductQrModal';
import { useInventoryRealtime } from './hooks/useInventoryRealtime';
import {
  createProduct,
  deleteProduct,
  seedSampleProducts,
  updateProduct,
} from './services/inventoryService';
import type { NavTab, Product, ProductFormData, TransactionType } from './types/inventory';

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'ภาพรวม', icon: LayoutDashboard },
  { id: 'products', label: 'จัดการสินค้า', icon: Package },
  { id: 'scanner', label: 'สแกน Barcode', icon: QrCode },
  { id: 'history', label: 'ประวัติเคลื่อนไหว', icon: History },
];

function InventoryWorkspace() {
  const { user, authReady, storeReady, signingIn, authError, signInWithGoogle, signOut } = useAuth();
  const { products, transactions, loading } = useInventoryRealtime();

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [prefillBarcode, setPrefillBarcode] = useState<string>('');
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [qrModalProduct, setQrModalProduct] = useState<Product | null>(null);

  const [stockModalProduct, setStockModalProduct] = useState<Product | null>(null);
  const [stockModalType, setStockModalType] = useState<TransactionType>('IN');

  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 4500);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-sm font-medium text-slate-600">กำลังตรวจสอบสิทธิ์ผู้ใช้งาน...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Boxes className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">68319100012_test</h1>
              <p className="text-sm text-slate-500">ระบบจัดการสต็อกและคลังสินค้าร้านค้าปลีก</p>
            </div>
          </div>

          <div className="space-y-2 text-sm text-slate-600 leading-relaxed">
            <p>
              เข้าสู่ระบบด้วยบัญชี Google เพื่อจัดการรายการสินค้า สแกน Barcode / QR Code และบันทึกรับเข้า-เบิกจ่ายแบบ Real-time ร่วมกับพนักงานทุกคนในร้าน
            </p>
          </div>

          {authError && (
            <div className="p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={signingIn}
            onClick={signInWithGoogle}
            className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
          >
            <LogIn className="w-4 h-4" />
            {signingIn ? 'กำลังเปิดหน้าต่างเข้าสู่ระบบ...' : 'เข้าสู่ระบบด้วย Google'}
          </button>
        </div>
      </div>
    );
  }

  if (!storeReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-sm w-full bg-white border border-slate-200 rounded-xl p-6 text-center space-y-3">
          <div className="text-sm font-medium text-slate-800">
            {authError ? authError : 'กำลังเตรียมพื้นที่คลังสินค้า...'}
          </div>
          {authError && (
            <button
              type="button"
              onClick={signOut}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
            >
              ออกจากระบบ
            </button>
          )}
        </div>
      </div>
    );
  }

  const staffDisplayName =
    user.displayName || user.email?.split('@')[0] || 'พนักงานคลังสินค้า';

  const lowStockCount = products.filter(
    (p) => p.stock_quantity <= p.min_stock_alert
  ).length;

  // Keep modal product synced with live snapshot
  const liveStockModalProduct = stockModalProduct
    ? products.find((p) => p.id === stockModalProduct.id) || stockModalProduct
    : null;

  const handleSaveProduct = async (data: ProductFormData, productId?: string) => {
    if (productId) {
      await updateProduct(productId, data, products);
      showToast(`อัปเดตข้อมูล "${data.name}" เรียบร้อยแล้ว`);
    } else {
      await createProduct(data, user.uid, staffDisplayName);
      showToast(`เพิ่มสินค้า "${data.name}" เข้าสู่ระบบเรียบร้อยแล้ว`);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    await deleteProduct(productId);
    showToast('ลบรายการสินค้าออกจากคลังเรียบร้อยแล้ว');
  };

  const handleSeedSample = async () => {
    setSeeding(true);
    try {
      const count = await seedSampleProducts(user.uid, staffDisplayName);
      if (count > 0) {
        showToast(`นำเข้าข้อมูลสินค้าตัวอย่าง ${count} รายการเรียบร้อยแล้ว`);
      }
    } finally {
      setSeeding(false);
    }
  };

  const currentNavTitle =
    NAV_ITEMS.find((item) => item.id === activeTab)?.label ?? 'ภาพรวม';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white border-r border-slate-200">
        <div className="px-5 h-16 border-b border-slate-200 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
            <Boxes className="w-4 h-4" />
          </div>
          <span className="font-bold text-slate-900 tracking-tight truncate">
            68319100012_test
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1" aria-label="เมนูหลัก">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5 whitespace-nowrap">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {item.id === 'products' && lowStockCount > 0 && (
                  <span
                    className={`text-xs font-semibold tabular-nums px-1.5 py-0.5 rounded ${
                      isActive ? 'bg-red-500 text-white' : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {lowStockCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="min-w-0">
            <div className="text-xs text-slate-500">ผู้ใช้งานปัจจุบัน</div>
            <div className="text-sm font-medium text-slate-900 truncate">
              {staffDisplayName}
            </div>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            ออกจากระบบ
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0 pb-20 md:pb-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="md:hidden font-bold text-slate-900 truncate">
              68319100012_test
            </span>
            <span className="hidden md:inline text-sm text-slate-500">คลังสินค้า</span>
            <span className="hidden md:inline text-slate-300" aria-hidden="true">
              /
            </span>
            <h1 className="hidden md:inline text-base font-semibold text-slate-900 truncate">
              {currentNavTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('scanner')}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <QrCode className="w-4 h-4" />
              สแกน Barcode / QR
            </button>
            <button
              type="button"
              onClick={signOut}
              className="md:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
              aria-label="ออกจากระบบ"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Toast Notification */}
        {toast && (
          <div className="px-4 sm:px-6 pt-4 max-w-7xl w-full mx-auto">
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl flex items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{toast}</span>
              </div>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="p-1 text-emerald-700 hover:bg-emerald-100 rounded"
                aria-label="ปิดการแจ้งเตือน"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Active View Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              products={products}
              transactions={transactions}
              loading={loading}
              seeding={seeding}
              onSeedSample={handleSeedSample}
              onOpenStockAction={(product, type) => {
                setStockModalProduct(product);
                setStockModalType(type);
              }}
              onOpenAddProduct={() => {
                setEditingProduct(null);
                setPrefillBarcode('');
                setProductModalOpen(true);
              }}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'products' && (
            <ProductsView
              products={products}
              loading={loading}
              onOpenAdd={() => {
                setEditingProduct(null);
                setPrefillBarcode('');
                setProductModalOpen(true);
              }}
              onOpenEdit={(product) => {
                setEditingProduct(product);
                setPrefillBarcode('');
                setProductModalOpen(true);
              }}
              onOpenDelete={(product) => setDeletingProduct(product)}
              onOpenStockAction={(product, type) => {
                setStockModalProduct(product);
                setStockModalType(type);
              }}
              onOpenQr={(product) => setQrModalProduct(product)}
              onOpenScanner={() => setActiveTab('scanner')}
            />
          )}

          {activeTab === 'scanner' && (
            <ScannerView
              products={products}
              onProductFound={(product, type) => {
                setStockModalProduct(product);
                setStockModalType(type);
              }}
              onCreateWithBarcode={(code) => {
                setEditingProduct(null);
                setPrefillBarcode(code);
                setProductModalOpen(true);
              }}
            />
          )}

          {activeTab === 'history' && (
            <HistoryView transactions={transactions} loading={loading} />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="เมนูนำทางมือถือ"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 grid grid-cols-4 h-16"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                isActive ? 'text-blue-700' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-full px-1">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      <ProductFormModal
        open={productModalOpen}
        editingProduct={editingProduct}
        initialBarcode={prefillBarcode}
        onClose={() => setProductModalOpen(false)}
        onSubmit={handleSaveProduct}
      />

      <StockActionModal
        product={liveStockModalProduct}
        defaultType={stockModalType}
        defaultStaffName={staffDisplayName}
        onClose={() => setStockModalProduct(null)}
        onSuccess={showToast}
      />

      <DeleteConfirmModal
        product={deletingProduct}
        onClose={() => setDeletingProduct(null)}
        onConfirm={handleDeleteProduct}
      />

      <ProductQrModal
        product={qrModalProduct}
        onClose={() => setQrModalProduct(null)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <InventoryWorkspace />
      </AuthProvider>
    </ErrorBoundary>
  );
}
