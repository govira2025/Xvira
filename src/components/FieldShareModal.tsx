import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { 
  X, Copy, Check, ExternalLink, Smartphone, ShieldCheck, 
  Share2, QrCode, Download, Layers
} from 'lucide-react';
import { CalcInput, Language, ProjectMetadata } from '../types';
import { generateFieldInspectionUrl } from '../utils/projectShare';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  input: CalcInput;
  metadata?: ProjectMetadata;
  lang: Language;
  onOpenMobileView?: () => void;
}

export function FieldShareModal({
  isOpen,
  onClose,
  input,
  metadata,
  lang,
  onOpenMobileView
}: Props) {
  const [isCopied, setIsCopied] = useState(false);

  if (!isOpen) return null;

  const inspectionUrl = generateFieldInspectionUrl(input, metadata);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(inspectionUrl);
      } else {
        const ta = document.createElement('textarea');
        ta.value = inspectionUrl;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2500);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDownloadQrSvg = () => {
    const svgEl = document.getElementById('field-share-qr-code');
    if (!svgEl) return;
    const svgData = new XMLSerializer().serializeToString(svgEl);
    const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Field_Inspection_QR_${metadata?.dossierNumber || 'XVIRA'}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto" dir={lang === 'fa' || lang === 'ar' ? 'rtl' : 'ltr'}>
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#8C7326] via-[#d6b659] to-[#F4E2A6] p-1 flex items-center justify-center text-slate-950 shadow-md">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white">
                {lang === 'fa' ? 'اشتراک‌گذاری و نظارت کارگاهی (Field Verification)' : 'Live Field Verification & QR'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {lang === 'fa' ? 'اسکن بارکد در کارگاه ساخت و نصب سازه' : 'Scan on-site for live connection verification'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* QR Code Presentation Box */}
        <div className="flex flex-col items-center justify-center p-6 bg-white rounded-2xl shadow-inner text-center">
          <QRCodeSVG 
            id="field-share-qr-code"
            value={inspectionUrl} 
            size={180} 
            level="M" 
            fgColor="#0f172a" 
            bgColor="#ffffff"
            includeMargin={true}
          />
          <div className="mt-3">
            <span className="text-xs font-black text-slate-900 font-mono tracking-wide">
              {metadata?.dossierNumber || 'XVIRA-FIELD-INSPECT'}
            </span>
            <div className="text-[10px] font-bold text-slate-500 mt-0.5">
              {input.columnProfile?.name} × {input.beamProfile?.name}
            </div>
          </div>
        </div>

        {/* Explanation text */}
        <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-xs text-slate-300 space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-[#d6b659]">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{lang === 'fa' ? 'قابلیت‌های نمای موبایل مهندس ناظر:' : 'Mobile Field Features:'}</span>
          </div>
          <ul className="text-[11px] text-slate-400 list-disc list-inside space-y-0.5 ps-1">
            <li>{lang === 'fa' ? 'چک‌لیست ابعاد هندسی دقیق مقاطع، گرید پیچ‌ها و بُعد جوش' : 'Checklist of profile sizes, bolt grades, weld sizes'}</li>
            <li>{lang === 'fa' ? 'نقشه شماتیک ۲بعدی لمسی با زوم دو انگشتی (Pinch to Zoom)' : 'Touch-friendly 2D schematic with pinch-to-zoom'}</li>
            <li>{lang === 'fa' ? 'ثبت نظر، امضا و تاییدیه دیجیتال مهندس ناظر در کارگاه' : 'Digital inspector sign-off and approval on-site'}</li>
          </ul>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={inspectionUrl}
              className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-slate-400 truncate select-all outline-none"
            />
            <button
              onClick={handleCopy}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-slate-700 transition-colors shrink-0"
            >
              {isCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{isCopied ? (lang === 'fa' ? 'کپی شد' : 'Copied') : (lang === 'fa' ? 'کپی لینک' : 'Copy')}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleDownloadQrSvg}
              className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
            >
              <Download className="w-4 h-4 text-slate-400" />
              <span>{lang === 'fa' ? 'دانلود فایل QR' : 'Download QR'}</span>
            </button>

            {onOpenMobileView && (
              <button
                onClick={() => {
                  onClose();
                  onOpenMobileView();
                }}
                className="py-2.5 px-3 rounded-xl bg-[#d6b659] hover:bg-[#c4a54c] text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 transition-colors shadow-sm"
              >
                <Smartphone className="w-4 h-4" />
                <span>{lang === 'fa' ? 'ورود به نمای موبایل' : 'Open Mobile View'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
