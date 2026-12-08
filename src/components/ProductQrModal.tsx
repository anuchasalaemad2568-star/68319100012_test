import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, QrCode, X } from 'lucide-react';
import type { Product } from '../types/inventory';

interface ProductQrModalProps {
  product: Product | null;
  onClose: () => void;
}

export function ProductQrModal({ product, onClose }: ProductQrModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [labelDataUrl, setLabelDataUrl] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!product) {
      setQrDataUrl('');
      setLabelDataUrl('');
      setError(null);
      return;
    }

    let cancelled = false;

    const generate = async () => {
      try {
        setError(null);
        const rawQrUrl = await QRCode.toDataURL(product.barcode, {
          width: 480,
          margin: 3,
          errorCorrectionLevel: 'M',
          color: {
            dark: '#0f172a',
            light: '#ffffff',
          },
        });

        if (cancelled) return;
        setQrDataUrl(rawQrUrl);

        // Build printable label canvas (QR + product name + barcode) for download
        const img = new Image();
        img.onload = () => {
          if (cancelled) return;
          const canvas = document.createElement('canvas');
          const width = 560;
          const height = 640;
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            setLabelDataUrl(rawQrUrl);
            return;
          }

          // White background
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);

          // Subtle border
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 2;
          ctx.strokeRect(12, 12, width - 24, height - 24);

          // QR Code centered
          const qrSize = 440;
          const qrX = (width - qrSize) / 2;
          const qrY = 36;
          ctx.drawImage(img, qrX, qrY, qrSize, qrSize);

          // Product name
          ctx.fillStyle = '#0f172a';
          ctx.font = '600 22px "Plus Jakarta Sans", "Noto Sans Thai", sans-serif';
          ctx.textAlign = 'center';
          const displayName =
            product.name.length > 34 ? `${product.name.slice(0, 33)}…` : product.name;
          ctx.fillText(displayName, width / 2, 524, width - 64);

          // Barcode string
          ctx.fillStyle = '#475569';
          ctx.font = '500 22px "JetBrains Mono", monospace';
          ctx.fillText(product.barcode, width / 2, 566, width - 64);

          // Unit / category subtitle
          ctx.fillStyle = '#64748b';
          ctx.font = '400 16px "Plus Jakarta Sans", "Noto Sans Thai", sans-serif';
          ctx.fillText(`${product.category} · หน่วย: ${product.unit}`, width / 2, 600, width - 64);

          setLabelDataUrl(canvas.toDataURL('image/png'));
        };
        img.onerror = () => {
          if (!cancelled) {
            setLabelDataUrl(rawQrUrl);
          }
        };
        img.src = rawQrUrl;
      } catch (err) {
        console.error('QR generation failed:', err);
        if (!cancelled) {
          setError('ไม่สามารถสร้างรูปภาพ QR Code ได้');
        }
      }
    };

    void generate();

    return () => {
      cancelled = true;
    };
  }, [product]);

  if (!product) return null;

  const handleDownload = () => {
    const href = labelDataUrl || qrDataUrl;
    if (!href) return;
    const safeFilename = product.barcode.replace(/[^a-zA-Z0-9_-]/g, '_') || 'product';
    const link = document.createElement('a');
    link.href = href;
    link.download = `qr_${safeFilename}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-slate-800" />
            <h2 id="qr-modal-title" className="text-base font-semibold text-slate-900">
              QR Code สินค้า
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 flex flex-col items-center text-center space-y-4">
          <div className="space-y-1 max-w-full">
            <div className="font-semibold text-slate-900 leading-snug break-words">
              {product.name}
            </div>
            <div className="text-xs text-slate-500">
              {product.category} <span aria-hidden="true">·</span> หน่วย: {product.unit}
            </div>
          </div>

          {error ? (
            <div className="w-full p-4 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          ) : (
            <div className="p-3 bg-white border border-slate-200 rounded-xl">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR Code สำหรับรหัสสินค้า ${product.barcode}`}
                  className="w-56 h-56 object-contain"
                />
              ) : (
                <div className="w-56 h-56 bg-slate-100 rounded-lg animate-pulse" />
              )}
            </div>
          )}

          <div className="px-3 py-1.5 bg-slate-100 rounded-lg font-mono text-sm font-medium text-slate-800 select-all">
            {product.barcode}
          </div>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
          >
            ปิด
          </button>
          <button
            type="button"
            disabled={!qrDataUrl}
            onClick={handleDownload}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors"
          >
            <Download className="w-4 h-4" />
            ดาวน์โหลดรูปภาพ
          </button>
        </div>
      </div>
    </div>
  );
}
