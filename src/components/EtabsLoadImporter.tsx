import React, { useState, useRef } from 'react';
import { useAppStore } from '../store';
import { EtabsLoadRow, CriticalLoadsSummary } from '../types';
import { 
  parseClipboardText, 
  parseExcelFile, 
  findCriticalEnvelope 
} from '../utils/etabsParser';
import { 
  Clipboard, Upload, FileSpreadsheet, CheckCircle2, AlertTriangle, 
  Flame, Zap, ArrowDownUp, RefreshCw, X, Table, HelpCircle, Layers, Check
} from 'lucide-react';
import { t } from '../locales';
import { SectionHelpButton } from './common/SectionHelpButton';

interface EtabsLoadImporterProps {
  isOpen: boolean;
  onClose: () => void;
  onApplied?: () => void;
}

export const EtabsLoadImporter: React.FC<EtabsLoadImporterProps> = ({ isOpen, onClose, onApplied }) => {
  const { 
    lang, 
    setShearForce, 
    setMomentForce, 
    setAxialForce,
    setUseLoadCombinations,
    setLoadCombinations,
    loadCombinations,
    connectionCategory
  } = useAppStore();

  const [rawText, setRawText] = useState('');
  const [parsedRows, setParsedRows] = useState<EtabsLoadRow[]>([]);
  const [criticalSummary, setCriticalSummary] = useState<CriticalLoadsSummary | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showAllRows, setShowAllRows] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleProcessText = (text: string) => {
    setIsProcessing(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const rows = parseClipboardText(text);
      if (rows.length === 0) {
        setErrorMessage(
          lang === 'fa' 
            ? 'هیچ داده معتبری یافت نشد. لطفاً از صحت ستون‌ها (LoadCombo, Station, P, V2, M3) اطمینان حاصل کنید.' 
            : 'No valid data rows found. Ensure columns match: LoadCombo, Station, P, V2, M3.'
        );
        setParsedRows([]);
        setCriticalSummary(null);
      } else {
        const summary = findCriticalEnvelope(rows);
        setParsedRows(rows);
        setCriticalSummary(summary);
        setSuccessMessage(
          lang === 'fa' 
            ? `${rows.length} ردیف بار با موفقیت پردازش و آنالیز شد.` 
            : `Successfully parsed & analyzed ${rows.length} load rows.`
        );
      }
    } catch (err: any) {
      console.error('Error parsing load text:', err);
      setErrorMessage(
        lang === 'fa' 
          ? 'خطا در پردازش اطلاعات. لطفاً ساختار داده را بررسی کنید.' 
          : 'Failed to process data. Please verify text formatting.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClipboardPaste = async () => {
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (!text || !text.trim()) {
          setErrorMessage(
            lang === 'fa' 
              ? 'کلیپ‌بورد خالی است. ابتدا جدول را از اکسل یا ETABS کپی (Ctrl+C) کنید.' 
              : 'Clipboard is empty. Copy table from Excel/ETABS first.'
          );
          setIsProcessing(false);
          return;
        }
        setRawText(text);
        handleProcessText(text);
      } else {
        setErrorMessage(
          lang === 'fa' 
            ? 'دسترسی خودکار به کلیپ‌بورد مجاز نیست. لطفاً داده‌ها را در کادر متنی پیست کنید.' 
            : 'Clipboard access denied. Please paste text directly into the box.'
        );
      }
    } catch (err: any) {
      setErrorMessage(
        lang === 'fa' 
          ? 'دسترسی مرورگر به کلیپ‌بورد مسدود است. لطفاً داده‌ها را مستقیماً در کادر پیست (Ctrl+V) کنید.' 
          : 'Could not access clipboard directly. Please paste into the textarea.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const rows = await parseExcelFile(file);
      if (rows.length === 0) {
        setErrorMessage(
          lang === 'fa' 
            ? 'فایل فاقد اطلاعات معتبر است یا ستون‌های مورد نظر پیدا نشدند.' 
            : 'Excel file is empty or missing recognized column headers.'
        );
        setParsedRows([]);
        setCriticalSummary(null);
      } else {
        const summary = findCriticalEnvelope(rows);
        setParsedRows(rows);
        setCriticalSummary(summary);
        setSuccessMessage(
          lang === 'fa' 
            ? `فایل ${file.name} با موفقیت بارگذاری شد (${rows.length} ردیف بار).` 
            : `File ${file.name} imported successfully (${rows.length} rows).`
        );
      }
    } catch (err: any) {
      console.error('File parsing error:', err);
      setErrorMessage(
        lang === 'fa' 
          ? 'خطا در خواندن فایل اکسل. لطفاً فایل استاندارد .xlsx یا .csv انتخاب نمایید.' 
          : 'Error reading Excel file. Please use valid .xlsx or .csv format.'
      );
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const rows = await parseExcelFile(file);
      if (rows.length === 0) {
        setErrorMessage(
          lang === 'fa' 
            ? 'فایل فاقد اطلاعات معتبر است.' 
            : 'File is empty or unrecognized.'
        );
      } else {
        const summary = findCriticalEnvelope(rows);
        setParsedRows(rows);
        setCriticalSummary(summary);
        setSuccessMessage(
          lang === 'fa' 
            ? `فایل ${file.name} بارگذاری شد (${rows.length} ردیف بار).` 
            : `Loaded ${file.name} (${rows.length} rows).`
        );
      }
    } catch (err: any) {
      setErrorMessage(lang === 'fa' ? 'خطا در خواندن فایل بارگذاری‌شده' : 'Failed to parse dropped file');
    } finally {
      setIsProcessing(false);
    }
  };

  /**
   * Applies the critical envelope loads directly to Step 3 inputs:
   * - Sets shearForce to Max |V2|
   * - Sets momentForce to Max |M3|
   * - Sets axialForce to governing axial load (P)
   */
  const handleApplyCriticalEnvelope = () => {
    if (!criticalSummary) return;

    // Apply values to primary design inputs
    setShearForce(Math.abs(criticalSummary.maxAbsV2.val));
    setMomentForce(Math.abs(criticalSummary.maxAbsM3.val));
    setAxialForce(criticalSummary.governingRow.p);

    if (onApplied) onApplied();
    onClose();
  };

  /**
   * Imports all unique combinations into the multi-load envelope store
   */
  const handleImportAllToEnvelope = () => {
    if (parsedRows.length === 0) return;

    // Filter unique or governing combos per load combo name
    const comboMap = new Map<string, EtabsLoadRow>();
    parsedRows.forEach((r) => {
      const existing = comboMap.get(r.loadCombo);
      if (!existing) {
        comboMap.set(r.loadCombo, r);
      } else {
        // Keep the one with higher severity
        const currSev = Math.abs(r.v2) + Math.abs(r.m3) * 0.5 + Math.abs(r.p) * 0.2;
        const existSev = Math.abs(existing.v2) + Math.abs(existing.m3) * 0.5 + Math.abs(existing.p) * 0.2;
        if (currSev > existSev) {
          comboMap.set(r.loadCombo, r);
        }
      }
    });

    const newCombos = Array.from(comboMap.values()).map((row) => ({
      id: `imported-${Date.now()}-${row.loadCombo.replace(/\s+/g, '-')}`,
      name: `${row.loadCombo}${row.station ? ` (St: ${row.station}m)` : ''}`,
      shear: Math.abs(row.v2),
      moment: Math.abs(row.m3),
      axial: row.p,
      isSeismic: row.loadCombo.toLowerCase().includes('e') || row.loadCombo.toLowerCase().includes('ex') || row.loadCombo.toLowerCase().includes('ey'),
    }));

    setLoadCombinations(newCombos);
    setUseLoadCombinations(true);

    // Also update governing inputs to ensure single-mode has critical envelope
    if (criticalSummary) {
      setShearForce(Math.abs(criticalSummary.maxAbsV2.val));
      setMomentForce(Math.abs(criticalSummary.maxAbsM3.val));
      setAxialForce(criticalSummary.governingRow.p);
    }

    if (onApplied) onApplied();
    onClose();
  };

  // Sample data to test or populate quickly
  const handleLoadSampleData = () => {
    const sample = `LoadCombo\tStation\tP (kN)\tV2 (kN)\tM3 (kN.m)
1.4D\t0.00\t-12.5\t85.4\t42.3
1.2D+1.6L\t0.00\t-28.0\t168.5\t94.2
1.2D+1.6L\t0.45\t-26.2\t142.1\t78.5
1.2D+1.0E+0.5L\t0.00\t45.8\t195.2\t215.6
1.2D-1.0E+0.5L\t0.00\t-68.4\t182.0\t-198.4
0.9D+1.0E\t0.00\t62.3\t135.0\t188.0
0.9D-1.0E\t0.00\t-41.2\t128.5\t-175.2
1.2D+0.5L+1.0W\t0.00\t18.5\t110.2\t132.8`;
    setRawText(sample);
    handleProcessText(sample);
  };

  const displayedRows = showAllRows ? parsedRows : parsedRows.slice(0, 10);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        className="bg-white dark:bg-slate-900 w-full max-w-4xl max-h-[92vh] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden text-slate-800 dark:text-slate-100"
        dir={lang === 'fa' ? 'rtl' : 'ltr'}
      >
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-[#282d36] via-[#1f232b] to-[#171a20] text-white p-5 border-b-2 border-[#d6b659] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#d6b659] to-[#8C7326] p-0.5 flex items-center justify-center shadow-md">
              <FileSpreadsheet className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <h3 className="text-base font-black tracking-tight text-white flex items-center gap-2">
                <span>{lang === 'fa' ? 'ورود بارهای طراحی از ETABS / اکسل' : 'Import Design Loads from ETABS / Excel'}</span>
                <span className="text-[10px] font-mono text-[#F4E2A6] bg-[#d6b659]/20 border border-[#d6b659]/40 px-2 py-0.5 rounded">
                  ETABS v18-v22 / XLSX
                </span>
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                {lang === 'fa' 
                  ? 'شناسایی خودکار بحرانی‌ترین برش، لنگر و نیروی محوری و انتقال به ویزارد طراحی' 
                  : 'Auto-identify governing shear, moment & axial envelope for connection design'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <SectionHelpButton sectionKey="etabs_bridge" lang={lang} variant="pill" />
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-6">
          {/* Action Row: Paste from Clipboard & Upload File */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Direct Clipboard Button */}
            <button
              onClick={handleClipboardPaste}
              disabled={isProcessing}
              className="flex items-center justify-center gap-3 p-4 rounded-xl border-2 border-dashed border-[#d6b659] bg-[#d6b659]/5 hover:bg-[#d6b659]/10 text-slate-800 dark:text-slate-200 transition-all font-bold group shadow-xs active:scale-[0.99]"
            >
              <Clipboard className="w-6 h-6 text-[#d6b659] group-hover:scale-110 transition-transform" />
              <div className="text-start">
                <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {lang === 'fa' ? 'پیست مستقیم از کلیپ‌بورد' : 'Paste from Clipboard'}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {lang === 'fa' ? 'کپی شده مستقیم از جدول ETABS یا اکسل' : 'Direct copy (Ctrl+C) from ETABS / Excel'}
                </div>
              </div>
            </button>

            {/* File Drag & Drop / Upload */}
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`flex items-center justify-center gap-3 p-4 rounded-xl border-2 border-dashed cursor-pointer transition-all font-bold shadow-xs active:scale-[0.99] ${
                dragOver 
                  ? 'border-emerald-500 bg-emerald-500/10' 
                  : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800/70'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileUpload}
                className="hidden"
              />
              <Upload className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              <div className="text-start">
                <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {lang === 'fa' ? 'آپلود فایل اکسل (.xlsx / .csv)' : 'Upload Excel / CSV'}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {lang === 'fa' ? 'یا فایل را به این کادر بکشید و رها کنید' : 'Or drag & drop table file here'}
                </div>
              </div>
            </div>
          </div>

          {/* Text Area Collapsible / Direct Input */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Table className="w-4 h-4 text-[#d6b659]" />
                <span>{lang === 'fa' ? 'متن جدول بارگذاری (تایپ یا پیست دستی):' : 'Raw Table Text (Paste or Type):'}</span>
              </span>
              <button
                type="button"
                onClick={handleLoadSampleData}
                className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1"
              >
                <span>{lang === 'fa' ? 'بارگذاری داده نمونه ETABS' : 'Load ETABS Sample Data'}</span>
              </button>
            </div>
            <textarea
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                if (e.target.value.trim().length > 10) {
                  handleProcessText(e.target.value);
                }
              }}
              placeholder={`LoadCombo\tStation\tP (kN)\tV2 (kN)\tM3 (kN.m)\n1.2D+1.6L\t0.00\t-25.0\t140.0\t85.0\n1.2D+1.0E\t0.00\t45.0\t195.0\t210.0`}
              rows={3}
              className="w-full text-xs font-mono p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-[#d6b659]/50"
            />
          </div>

          {/* Error & Success Messages */}
          {errorMessage && (
            <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl flex items-center gap-2.5 text-xs text-rose-700 dark:text-rose-300 font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-xl flex items-center gap-2.5 text-xs text-emerald-700 dark:text-emerald-300 font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Critical Envelope Summary Cards */}
          {criticalSummary && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                <div className="flex items-center gap-2">
                  <Flame className="w-5 h-5 text-amber-500" />
                  <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {lang === 'fa' ? 'نتایج تحلیل پوش بارهای بحرانی (Critical Envelope)' : 'Critical Load Envelope Results'}
                  </h4>
                </div>
                <span className="text-xs font-mono font-bold text-slate-500">
                  {parsedRows.length} {lang === 'fa' ? 'ردیف بررسی شد' : 'rows analyzed'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {/* Max Shear */}
                <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 p-3.5 rounded-xl">
                  <div className="flex items-center justify-between text-[11px] font-bold text-rose-700 dark:text-rose-300">
                    <span>{lang === 'fa' ? 'بیشینه برش |V2|' : 'Max Shear |V2|'}</span>
                    <span className="bg-rose-200 dark:bg-rose-900 text-rose-800 dark:text-rose-200 px-1.5 py-0.5 rounded text-[10px]">
                      Shear Critical
                    </span>
                  </div>
                  <div className="mt-2 text-2xl font-black font-mono text-rose-600 dark:text-rose-400">
                    {criticalSummary.maxAbsV2.val} <span className="text-xs font-bold text-rose-500">kN</span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400 font-medium truncate" title={criticalSummary.maxAbsV2.combo}>
                    {criticalSummary.maxAbsV2.combo}
                  </div>
                </div>

                {/* Max Moment */}
                <div className="bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900/60 p-3.5 rounded-xl">
                  <div className="flex items-center justify-between text-[11px] font-bold text-purple-700 dark:text-purple-300">
                    <span>{lang === 'fa' ? 'بیشینه لنگر |M3|' : 'Max Moment |M3|'}</span>
                    <span className="bg-purple-200 dark:bg-purple-900 text-purple-800 dark:text-purple-200 px-1.5 py-0.5 rounded text-[10px]">
                      Moment Critical
                    </span>
                  </div>
                  <div className="mt-2 text-2xl font-black font-mono text-purple-600 dark:text-purple-400">
                    {criticalSummary.maxAbsM3.val} <span className="text-xs font-bold text-purple-500">kN.m</span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400 font-medium truncate" title={criticalSummary.maxAbsM3.combo}>
                    {criticalSummary.maxAbsM3.combo}
                  </div>
                </div>

                {/* Max Tension */}
                <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60 p-3.5 rounded-xl">
                  <div className="flex items-center justify-between text-[11px] font-bold text-blue-700 dark:text-blue-300">
                    <span>{lang === 'fa' ? 'بیشینه کشش (+P)' : 'Max Tension (+P)'}</span>
                    <span className="bg-blue-200 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-1.5 py-0.5 rounded text-[10px]">
                      Tension
                    </span>
                  </div>
                  <div className="mt-2 text-2xl font-black font-mono text-blue-600 dark:text-blue-400">
                    {criticalSummary.maxTension.val > 0 ? `+${criticalSummary.maxTension.val}` : criticalSummary.maxTension.val} <span className="text-xs font-bold text-blue-500">kN</span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400 font-medium truncate" title={criticalSummary.maxTension.combo}>
                    {criticalSummary.maxTension.combo}
                  </div>
                </div>

                {/* Max Compression */}
                <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 p-3.5 rounded-xl">
                  <div className="flex items-center justify-between text-[11px] font-bold text-amber-700 dark:text-amber-300">
                    <span>{lang === 'fa' ? 'بیشینه فشار (-P)' : 'Max Compression (-P)'}</span>
                    <span className="bg-amber-200 dark:bg-amber-900 text-amber-800 dark:text-amber-200 px-1.5 py-0.5 rounded text-[10px]">
                      Compression
                    </span>
                  </div>
                  <div className="mt-2 text-2xl font-black font-mono text-amber-600 dark:text-amber-400">
                    {criticalSummary.maxCompression.val} <span className="text-xs font-bold text-amber-500">kN</span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400 font-medium truncate" title={criticalSummary.maxCompression.combo}>
                    {criticalSummary.maxCompression.combo}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Preview Table */}
          {parsedRows.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                  <span>{lang === 'fa' ? 'پیش‌نمایش ردیف‌های بارگذاری شده:' : 'Loaded Rows Preview:'}</span>
                  <span className="text-[11px] text-slate-500">
                    ({showAllRows ? parsedRows.length : Math.min(10, parsedRows.length)} از {parsedRows.length} ردیف)
                  </span>
                </div>
                {parsedRows.length > 10 && (
                  <button
                    type="button"
                    onClick={() => setShowAllRows(!showAllRows)}
                    className="text-xs font-bold text-[#8C7326] dark:text-[#d6b659] hover:underline"
                  >
                    {showAllRows 
                      ? (lang === 'fa' ? 'نمایش ۱۰ ردیف اول' : 'Show Top 10 Only') 
                      : (lang === 'fa' ? `نمایش تمام ${parsedRows.length} ردیف` : `Show All ${parsedRows.length} Rows`)}
                  </button>
                )}
              </div>

              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto shadow-xs">
                <table className="w-full text-xs text-start border-collapse">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 font-extrabold text-[11px]">
                      <th className="py-2.5 px-3 text-start">{lang === 'fa' ? 'ترکیب بار (Load Combo)' : 'Load Combo'}</th>
                      <th className="py-2.5 px-3 text-center">{lang === 'fa' ? 'ایستگاه (Station)' : 'Station (m)'}</th>
                      <th className="py-2.5 px-3 text-center">{lang === 'fa' ? 'P محوری (kN)' : 'P (kN)'}</th>
                      <th className="py-2.5 px-3 text-center">{lang === 'fa' ? 'V2 برش (kN)' : 'V2 (kN)'}</th>
                      <th className="py-2.5 px-3 text-center">{lang === 'fa' ? 'M3 لنگر (kN.m)' : 'M3 (kN.m)'}</th>
                      <th className="py-2.5 px-3 text-center">{lang === 'fa' ? 'وضعیت بحرانی' : 'Status'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                    {displayedRows.map((row, idx) => {
                      const isGov = criticalSummary?.governingRow.id === row.id;
                      const isV2 = row.isCriticalV2;
                      const isM3 = row.isCriticalM3;
                      const isAx = row.isCriticalAxial;

                      return (
                        <tr
                          key={row.id}
                          className={`hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors ${
                            isGov 
                              ? 'bg-amber-500/10 font-bold' 
                              : isV2 || isM3
                              ? 'bg-rose-500/5'
                              : ''
                          }`}
                        >
                          <td className="py-2 px-3 font-sans font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                            {isGov && <Flame className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                            <span>{row.loadCombo}</span>
                          </td>
                          <td className="py-2 px-3 text-center text-slate-500">
                            {row.station.toFixed(2)}
                          </td>
                          <td className={`py-2 px-3 text-center ${row.p > 0 ? 'text-blue-600 dark:text-blue-400 font-bold' : row.p < 0 ? 'text-amber-600 dark:text-amber-400 font-bold' : 'text-slate-600 dark:text-slate-400'}`}>
                            {row.p > 0 ? `+${row.p.toFixed(1)}` : row.p.toFixed(1)}
                          </td>
                          <td className={`py-2 px-3 text-center ${isV2 ? 'text-rose-600 dark:text-rose-400 font-extrabold' : 'text-slate-700 dark:text-slate-300'}`}>
                            {row.v2.toFixed(1)}
                          </td>
                          <td className={`py-2 px-3 text-center ${isM3 ? 'text-purple-600 dark:text-purple-400 font-extrabold' : 'text-slate-700 dark:text-slate-300'}`}>
                            {row.m3.toFixed(1)}
                          </td>
                          <td className="py-2 px-3 text-center font-sans">
                            <div className="flex items-center justify-center gap-1 flex-wrap">
                              {isGov && (
                                <span className="bg-amber-500 text-slate-950 font-bold text-[10px] px-1.5 py-0.5 rounded shadow-xs">
                                  {lang === 'fa' ? 'حاکم' : 'Gov'}
                                </span>
                              )}
                              {isV2 && (
                                <span className="bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300 font-bold text-[10px] px-1.5 py-0.5 rounded">
                                  Max V2
                                </span>
                              )}
                              {isM3 && (
                                <span className="bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300 font-bold text-[10px] px-1.5 py-0.5 rounded">
                                  Max M3
                                </span>
                              )}
                              {isAx && !isV2 && !isM3 && (
                                <span className="bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-bold text-[10px] px-1.5 py-0.5 rounded">
                                  Max P
                                </span>
                              )}
                              {!isGov && !isV2 && !isM3 && !isAx && (
                                <span className="text-slate-400 text-[10px]">-</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ETABS Import Guide & Column Specifications */}
          <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-2">
            <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4 text-[#d6b659]" />
              <span>{lang === 'fa' ? 'راهنمای کپی جدول از ETABS:' : 'ETABS Export Instructions:'}</span>
            </div>
            <ol className="list-decimal list-inside space-y-1 text-[11px] leading-relaxed">
              <li>{lang === 'fa' ? 'در نرم‌افزار ETABS به مسیر Display > Show Tables بروید.' : 'In ETABS, navigate to Display > Show Tables.'}</li>
              <li>{lang === 'fa' ? 'جدول Analysis Results > Element Output > Frame Output > Element Forces - Beams را باز کنید.' : 'Open Analysis Results > Element Output > Frame Output > Element Forces - Beams.'}</li>
              <li>{lang === 'fa' ? 'ترکیب بارها و تیر مورد نظر را انتخاب کرده و کل جدول را Copy (یا به اکسل Export) کنید.' : 'Select desired combos & beam, copy the table or export to Excel.'}</li>
              <li>{lang === 'fa' ? 'ستون‌های استاندارد: LoadCombo, Station, P, V2, M3 به‌صورت خودکار توسط سیستم تشخیص داده می‌شوند.' : 'Columns: LoadCombo, Station, P, V2, M3 are automatically detected.'}</li>
            </ol>
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="p-4 md:p-5 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500 font-medium">
            {criticalSummary ? (
              <span>
                {lang === 'fa' ? 'پوش بحرانی:' : 'Governing:'} <strong className="text-slate-800 dark:text-white">{criticalSummary.governingRow.loadCombo}</strong> (V2={criticalSummary.maxAbsV2.val} kN, M3={criticalSummary.maxAbsM3.val} kN.m)
              </span>
            ) : (
              <span>{lang === 'fa' ? 'داده‌ای انتخاب نشده است.' : 'No data loaded yet.'}</span>
            )}
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none px-4 py-2 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
            >
              {lang === 'fa' ? 'انصراف' : 'Cancel'}
            </button>

            {/* Import All to Envelope Analysis */}
            <button
              type="button"
              onClick={handleImportAllToEnvelope}
              disabled={parsedRows.length === 0}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-slate-800 hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
              title={lang === 'fa' ? 'افزودن کلیه ترکیب بارها به بخش تحلیل پوش چندگانه' : 'Add all combinations to multi-case envelope'}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{lang === 'fa' ? 'واردسازی همه به پوش بارها' : 'Import All to Envelope'}</span>
            </button>

            {/* Apply Governing Critical Envelope to Step 3 */}
            <button
              type="button"
              onClick={handleApplyCriticalEnvelope}
              disabled={!criticalSummary}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2 text-xs font-extrabold rounded-xl btn-tactile-gold text-slate-950 shadow-md transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Check className="w-4 h-4" />
              <span>{lang === 'fa' ? 'اعمال پوش بحرانی به گام ۳' : 'Apply Critical Envelope to Step 3'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
