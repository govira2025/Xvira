import React, { useState } from 'react';
import { 
  X, Cpu, Download, Copy, Check, FileCode2, Info, Layers, 
  CheckCircle2, ArrowDownToLine, Sparkles
} from 'lucide-react';
import { NC1Part, generateNC1File, downloadNC1 } from '../utils/dstvExporter';
import { ProjectMetadata, Language } from '../types';
import { SectionHelpButton } from './common/SectionHelpButton';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  parts: NC1Part[];
  metadata?: ProjectMetadata;
  lang: Language;
}

export function NC1ExportModal({
  isOpen,
  onClose,
  parts,
  metadata,
  lang
}: Props) {
  const [selectedPartId, setSelectedPartId] = useState<string>(parts[0]?.id || '');
  const [copied, setCopied] = useState(false);

  if (!isOpen || parts.length === 0) return null;

  const activePart = parts.find(p => p.id === selectedPartId) || parts[0];
  const nc1Content = generateNC1File(activePart, metadata);
  const isRTL = lang === 'fa' || lang === 'ar';

  const handleCopy = () => {
    navigator.clipboard.writeText(nc1Content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadActive = () => {
    const safePartMark = activePart.partMark.replace(/[^a-zA-Z0-9_-]/g, '');
    const fileName = `Connection_Part_${safePartMark || activePart.id}.nc1`;
    downloadNC1(nc1Content, fileName);
  };

  const handleDownloadAll = () => {
    parts.forEach((part, index) => {
      setTimeout(() => {
        const content = generateNC1File(part, metadata);
        const safePartMark = part.partMark.replace(/[^a-zA-Z0-9_-]/g, '');
        const fileName = `Connection_Part_${safePartMark || part.id}.nc1`;
        downloadNC1(content, fileName);
      }, index * 200);
    });
  };

  return (
    <div 
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-3xl w-full p-5 sm:p-6 space-y-4 shadow-2xl text-slate-100 flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 p-2 flex items-center justify-center text-white shadow-lg shadow-emerald-600/20">
              <Cpu className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-white">
                  {lang === 'fa' ? 'خروجی استاندارد NC1 (دستگاه‌های برش و پانچ CNC)' : 'Standard DSTV-NC1 CNC Export'}
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono">
                  DSTV-NC Compliant
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {lang === 'fa' 
                  ? 'فرمت استاندارد بین‌المللی جهت خطوط برش پلاسما/هواگاز و دریلینگ CNC (Voortman, Peddinghaus, Ficep)' 
                  : 'Standard numeric control file for CNC plate cutting, punching and drilling lines'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <SectionHelpButton sectionKey="tekla_cad" lang={lang} variant="pill" />
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Parts Tabs (if multiple parts exist, e.g. 2 web angles) */}
        {parts.length > 1 && (
          <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto shrink-0">
            <span className="text-xs font-bold text-slate-400 me-1 shrink-0">
              {lang === 'fa' ? 'انتخاب قطعه کار:' : 'Select Part:'}
            </span>
            {parts.map(part => {
              const isSelected = part.id === activePart.id;
              return (
                <button
                  key={part.id}
                  onClick={() => setSelectedPartId(part.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
                    isSelected
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 shadow-sm'
                      : 'bg-slate-800/60 hover:bg-slate-800 text-slate-400 border border-slate-800'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{lang === 'fa' ? part.nameFa : part.name}</span>
                  <span className="text-[10px] px-1 py-0.2 rounded bg-slate-900 text-slate-300 font-mono">
                    {part.partMark}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Part Technical Overview Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0 text-xs font-mono">
          <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-xl">
            <div className="text-[10px] text-slate-400 font-sans">{lang === 'fa' ? 'کد قطعه (Piece Mark)' : 'Part Mark'}</div>
            <div className="text-sm font-bold text-emerald-400 mt-0.5">{activePart.partMark}</div>
          </div>
          <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-xl">
            <div className="text-[10px] text-slate-400 font-sans">{lang === 'fa' ? 'پروفیل و ابعاد' : 'Profile & Size'}</div>
            <div className="text-sm font-bold text-slate-200 mt-0.5">{activePart.profileName} (L={activePart.length}mm)</div>
          </div>
          <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-xl">
            <div className="text-[10px] text-slate-400 font-sans">{lang === 'fa' ? 'سوراخ‌کاری (بلاک BO)' : 'Drill Specs (BO)'}</div>
            <div className="text-sm font-bold text-amber-300 mt-0.5">
              {activePart.holes.length} سوراخ Ø{activePart.holes[0]?.diameter || 22}mm
            </div>
          </div>
          <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-xl">
            <div className="text-[10px] text-slate-400 font-sans">{lang === 'fa' ? 'رده فولاد (Material)' : 'Steel Grade'}</div>
            <div className="text-sm font-bold text-sky-400 mt-0.5">{activePart.material}</div>
          </div>
        </div>

        {/* NC1 Code Preview */}
        <div className="flex-1 flex flex-col min-h-0 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold flex items-center gap-1.5">
              <FileCode2 className="w-4 h-4 text-emerald-400" />
              {lang === 'fa' ? 'پیش‌نمایش محتوای فایل DSTV-NC1:' : 'DSTV-NC1 Content Preview:'}
            </span>
            <span className="text-[10px] font-mono text-slate-500">
              {activePart.partMark}.nc1 | ASCII CRLF
            </span>
          </div>

          <div className="flex-1 bg-slate-950 border border-slate-800 rounded-xl p-3 overflow-y-auto font-mono text-[11px] text-emerald-300 leading-relaxed select-all">
            <pre className="whitespace-pre">{nc1Content}</pre>
          </div>
        </div>

        {/* DSTV Standards Info Footnote */}
        <div className="p-2.5 bg-emerald-950/20 border border-emerald-500/20 rounded-xl flex items-center gap-2 text-xs text-emerald-300/80 shrink-0">
          <Info className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            {lang === 'fa' 
              ? 'قطر سوراخ‌ها به صورت خودکار با تلرانس استاندارد (قطر پیچ + ۲ میلی‌متر) بر اساس مبحث ۱۰ و AISC 360 محاسبه شده است.'
              : 'Hole diameters are automatically computed with standard +2mm clearance per AISC 360 and Eurocode 3.'}
          </span>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-slate-800 pt-3 shrink-0 gap-3">
          <button
            onClick={handleCopy}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors border border-slate-700 flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? (lang === 'fa' ? 'کپی شد!' : 'Copied!') : (lang === 'fa' ? 'کپی متن NC1' : 'Copy NC1')}</span>
          </button>

          <div className="flex items-center gap-2">
            {parts.length > 1 && (
              <button
                onClick={handleDownloadAll}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors border border-slate-700 flex items-center gap-1.5 cursor-pointer"
                title={lang === 'fa' ? 'دانلود فایل تمام قطعات به صورت مجزا' : 'Download all parts as NC1'}
              >
                <ArrowDownToLine className="w-4 h-4 text-emerald-400" />
                <span>{lang === 'fa' ? `دانلود تمام قطعات (${parts.length})` : 'Download All'}</span>
              </button>
            )}

            <button
              onClick={handleDownloadActive}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 font-black text-xs flex items-center gap-2 transition-all shadow-lg shadow-emerald-500/20 cursor-pointer"
            >
              <Download className="w-4 h-4 text-slate-950" />
              <span>
                {lang === 'fa' 
                  ? `دانلود فایل Connection_Part_${activePart.partMark}.nc1` 
                  : `Download Connection_Part_${activePart.partMark}.nc1`}
              </span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
