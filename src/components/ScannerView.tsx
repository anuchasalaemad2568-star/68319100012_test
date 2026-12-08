import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  AlertCircle,
  Camera,
  CameraOff,
  Keyboard,
  Plus,
  QrCode,
  Search,
} from 'lucide-react';
import type { Product, TransactionType } from '../types/inventory';

interface ScannerViewProps {
  products: Product[];
  onProductFound: (product: Product, defaultType: TransactionType) => void;
  onCreateWithBarcode: (barcode: string) => void;
}

const SCANNER_ELEMENT_ID = 'retail-barcode-qr-reader';

export function ScannerView({
  products,
  onProductFound,
  onCreateWithBarcode,
}: ScannerViewProps) {
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');
  const [notFoundCode, setNotFoundCode] = useState<string | null>(null);
  const [lastScannedCode, setLastScannedCode] = useState<string | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const productsRef = useRef<Product[]>(products);
  const lastTriggerRef = useRef<{ code: string; time: number }>({ code: '', time: 0 });

  useEffect(() => {
    productsRef.current = products;
  }, [products]);

  const stopCamera = async () => {
    const instance = scannerRef.current;
    if (!instance) {
      setCameraActive(false);
      return;
    }
    try {
      if (instance.isScanning) {
        await instance.stop();
      }
      instance.clear();
    } catch {
      // Ignore cleanup errors if already stopped
    } finally {
      scannerRef.current = null;
      setCameraActive(false);
    }
  };

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, []);

  const lookupBarcode = (rawCode: string) => {
    const code = rawCode.trim();
    if (!code) return;

    setLastScannedCode(code);
    const matched = productsRef.current.find(
      (p) => p.barcode.toLowerCase() === code.toLowerCase()
    );

    if (matched) {
      setNotFoundCode(null);
      onProductFound(matched, 'IN');
    } else {
      setNotFoundCode(code);
    }
  };

  const startCamera = async () => {
    setCameraError(null);
    setNotFoundCode(null);
    setCameraStarting(true);

    try {
      await stopCamera();
      const html5QrCode = new Html5Qrcode(SCANNER_ELEMENT_ID);
      scannerRef.current = html5QrCode;

      await html5QrCode.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 260, height: 160 },
          aspectRatio: 1.5,
        },
        (decodedText) => {
          const now = Date.now();
          if (
            lastTriggerRef.current.code === decodedText &&
            now - lastTriggerRef.current.time < 2000
          ) {
            return;
          }
          lastTriggerRef.current = { code: decodedText, time: now };
          void stopCamera();
          lookupBarcode(decodedText);
        },
        () => {
          // Per-frame scan misses are normal; do nothing
        }
      );

      setCameraActive(true);
    } catch (err) {
      console.error('Camera start error:', err);
      setCameraError(
        'ไม่สามารถเปิดกล้องได้ (อาจไม่มีกล้องหรือไม่ได้รับอนุญาตเข้าถึงกล้อง) กรุณาใช้ช่องพิมพ์รหัสด้านข้างแทน'
      );
      setCameraActive(false);
    } finally {
      setCameraStarting(false);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    lookupBarcode(manualCode);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Camera Scanner Panel */}
      <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              สแกน Barcode / QR Code ด้วยกล้อง
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              รองรับทั้งรหัสแท่ง Barcode (EAN-13, Code 128) และ QR Code
            </p>
          </div>

          {!cameraActive ? (
            <button
              type="button"
              disabled={cameraStarting}
              onClick={startCamera}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Camera className="w-4 h-4" />
              {cameraStarting ? 'กำลังเปิดกล้อง...' : 'เปิดกล้องสแกน'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void stopCamera()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors whitespace-nowrap"
            >
              <CameraOff className="w-4 h-4" />
              ปิดกล้อง
            </button>
          )}
        </div>

        <div className="p-5 flex-1 flex flex-col justify-center">
          {cameraError && (
            <div className="mb-4 p-3.5 text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <span>{cameraError}</span>
            </div>
          )}

          <div className="relative bg-slate-900 rounded-xl overflow-hidden min-h-[280px] flex items-center justify-center border border-slate-200">
            <div id={SCANNER_ELEMENT_ID} className="w-full" />
            {!cameraActive && !cameraStarting && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-slate-50">
                <div className="w-14 h-14 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-700 mb-3">
                  <QrCode className="w-7 h-7" />
                </div>
                <p className="text-sm font-medium text-slate-900">กล้องยังไม่ได้เปิดใช้งาน</p>
                <p className="text-xs text-slate-500 mt-1 max-w-xs">
                  กดปุ่ม &ldquo;เปิดกล้องสแกน&rdquo; ด้านบน เพื่อส่อง Barcode หรือ QR Code ของสินค้า
                </p>
              </div>
            )}
          </div>

          {lastScannedCode && (
            <p className="mt-3 text-xs text-slate-500">
              รหัสล่าสุดที่ตรวจพบ: <span className="font-mono font-semibold text-slate-800">{lastScannedCode}</span>
            </p>
          )}
        </div>
      </section>

      {/* Manual Input & Quick Lookup Panel */}
      <section className="lg:col-span-5 space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-slate-100 text-slate-700 rounded-lg shrink-0">
              <Keyboard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                พิมพ์รหัสสินค้าด้วยตนเอง
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                ใช้กรณีไม่มีกล้อง หรือใช้เครื่องยิง Barcode แบบ USB (กด Enter เพื่อค้นหา)
              </p>
            </div>
          </div>

          <form onSubmit={handleManualSubmit} className="flex gap-2">
            <input
              type="text"
              value={manualCode}
              onChange={(e) => {
                setManualCode(e.target.value);
                setNotFoundCode(null);
              }}
              placeholder="กรอกรหัส Barcode เช่น 8850999320015"
              className="flex-1 px-3.5 py-2 text-sm font-mono bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="w-4 h-4" />
              ค้นหา
            </button>
          </form>

          {notFoundCode && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg space-y-2.5">
              <p className="text-sm text-red-800 font-medium">
                ไม่พบสินค้าสำหรับรหัส <span className="font-mono">{notFoundCode}</span> ในระบบ
              </p>
              <button
                type="button"
                onClick={() => onCreateWithBarcode(notFoundCode)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-red-600 rounded-md hover:bg-red-700 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                เพิ่มสินค้าใหม่ด้วยรหัสนี้
              </button>
            </div>
          )}
        </div>

        {/* Quick Select Existing Product for Rapid Testing / Touch Use */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">เลือกสินค้าด่วนจากรายการ</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              แตะที่รายการเพื่อเปิดหน้าต่างรับเข้า / เบิกจ่ายทันที
            </p>
          </div>
          {products.length === 0 ? (
            <div className="p-5 text-xs text-slate-500 text-center">
              ยังไม่มีรายการสินค้าในระบบ
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
              {products.slice(0, 12).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setManualCode(item.barcode);
                    setNotFoundCode(null);
                    onProductFound(item, 'IN');
                  }}
                  className="w-full px-5 py-3 text-left flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 truncate">{item.name}</div>
                    <div className="text-xs font-mono text-slate-500">{item.barcode}</div>
                  </div>
                  <div className="text-xs font-semibold tabular-nums text-slate-700 shrink-0">
                    {item.stock_quantity.toLocaleString('th-TH')} {item.unit}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
