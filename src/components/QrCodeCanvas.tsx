import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download } from 'lucide-react';

interface QrCodeCanvasProps {
  value: string;
  size?: number;
  label?: string;
  downloadName?: string;
  showDownload?: boolean;
}

export function QrCodeCanvas({
  value,
  size = 200,
  label,
  downloadName = 'campusledger-qr.png',
  showDownload = false,
}: QrCodeCanvasProps) {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#0F1B2D',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) {
          setDataUrl(url);
          setError('');
        }
      })
      .catch(() => {
        if (active) setError('Unable to render QR pass.');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  const handleDownload = () => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = downloadName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="flex flex-col items-center">
      <div
        className="bg-white border border-slate-200 p-3 flex items-center justify-center"
        style={{ width: size + 24, height: size + 24 }}
      >
        {dataUrl ? (
          <img
            src={dataUrl}
            alt={label || 'QR Code'}
            width={size}
            height={size}
            className="block"
            style={{ imageRendering: 'pixelated' }}
          />
        ) : error ? (
          <p className="text-xs text-red-700 text-center px-2">{error}</p>
        ) : (
          <div className="w-full h-full bg-slate-100 animate-pulse" />
        )}
      </div>
      {label && (
        <p className="mt-2 text-xs text-slate-500 font-mono tabular-nums text-center max-w-[240px] truncate">
          {label}
        </p>
      )}
      {showDownload && dataUrl && (
        <button
          type="button"
          onClick={handleDownload}
          className="mt-3 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#0F1B2D] bg-white border border-slate-300 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Download QR Pass
        </button>
      )}
    </div>
  );
}
