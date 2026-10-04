import React, { useState, useEffect } from 'react';
import { 
  X, Download, Printer, Layers, CheckCircle2, AlertTriangle, 
  Copy, Plus, Trash2, Edit3, ArrowRight, ShieldCheck, 
  FileSpreadsheet, Scale, Wrench, Sparkles, Filter, ExternalLink, Coins, Paintbrush
} from 'lucide-react';
import { useProjectConnectionsStore, ProjectConnection, TotalProjectMTO } from '../../core/store/projectConnectionsStore';
import { useAppStore } from '../../store';
import { Language } from '../../types';
import { t } from '../../locales';
import { NewConnectionDropdown } from './NewConnectionDropdown';
import { 
  getActiveCurrency, 
  getCostRates, 
  getCurrencyConfig, 
  formatCurrencyAmount, 
  CurrencyCode 
} from '../../core/currency/currencyManager';

interface ProjectScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  onSelectConnectionToEdit?: (id: string) => void;
}

export function ProjectScheduleModal({
  isOpen,
  onClose,
  lang,
  onSelectConnectionToEdit
}: ProjectScheduleModalProps) {
  const isRTL = lang === 'fa' || lang === 'ar';
  const { 
    connections, 
    activeConnectionId, 
    setActiveConnectionId, 
    addConnection, 
    duplicateConnection, 
    deleteConnection, 
    getTotalMTO,
    updateConnection,
    getActiveProject
  } = useProjectConnectionsStore();

  const { projectMetadata } = useAppStore();
  const [filterType, setFilterType] = useState<'ALL' | 'BEAM_COLUMN' | 'BASE_PLATE'>('ALL');
  const [editingMarkId, setEditingMarkId] = useState<string | null>(null);
  const [editNameText, setEditNameText] = useState('');
  const [activeCurrency, setActiveCurrencyState] = useState<CurrencyCode>(() => getActiveCurrency());

  useEffect(() => {
    const handleCurrency = (e: any) => {
      if (e.detail?.currency) setActiveCurrencyState(e.detail.currency);
    };
    window.addEventListener('xvira-currency-changed', handleCurrency);
    return () => window.removeEventListener('xvira-currency-changed', handleCurrency);
  }, []);

  if (!isOpen) return null;

  const totalMTO: TotalProjectMTO = getTotalMTO();
  const costRates = getCostRates(activeCurrency);
  const curConfig = getCurrencyConfig(activeCurrency);

  // Financial estimations
  const totalSteelCost = totalMTO.totalSteelWeightKg * costRates.steelUnitPrice;
  const totalBoltsCost = Object.values(totalMTO.boltsBySpec).reduce((acc, b) => {
    const unitPrice = costRates.boltUnitPrices[String(b.diameter) as keyof typeof costRates.boltUnitPrices] ?? costRates.boltUnitPrices.default;
    return acc + (b.count * unitPrice);
  }, 0);
  const totalWeldCost = totalMTO.totalWeldLengthMeters * costRates.weldUnitPricePerMeter;
  const totalEstimatedCost = totalSteelCost + totalBoltsCost + totalWeldCost;

  const filteredConnections = connections.filter(c => {
    if (filterType === 'ALL') return true;
    return c.type === filterType;
  });

  // Export Matrix Table & MTO to CSV with UTF-8 BOM for Microsoft Excel
  const handleExportCSV = () => {
    const activeProject = getActiveProject();
    const projName = activeProject?.name || projectMetadata.projectName || 'پروژه سازه اسکلت فولادی';
    const bom = '\uFEFF';
    let csv = `${bom}جدول تیپ‌بندی اتصالات فولادی و متره مصالح پروژه (Connection Schedule & MTO)\n`;
    csv += `پروژه: "${projName}",شماره پرونده: "${projectMetadata.dossierNumber || '-'}",کارفرما: "${projectMetadata.clientName || '-'}",مهندس محاسب: "${projectMetadata.engineerName || '-'}",تاریخ: "${projectMetadata.date || new Date().toLocaleDateString('fa-IR')}"\n`;
    csv += `واحد پولی محاسبات: "${curConfig.nameFa} (${curConfig.symbol})",نرخ فولاد: "${costRates.steelUnitPrice} ${curConfig.symbol}/kg",نرخ جوشکاری: "${costRates.weldUnitPricePerMeter} ${curConfig.symbol}/m"\n\n`;

    // 1. Matrix Schedule Table
    csv += `ردیف,شناسه اتصال (Mark),عنوان اتصال,نوع اتصال,ستون / پدستال,تیر متصل,ابعاد ورق / نبشی,مشخصات پیچ و میل‌مهار,مشخصات جوشکاری,بحرانی‌ترین DCR,ضابطه حاکم,وضعیت,وزن فولاد اتصالی (kg),مساحت رنگ‌آمیزی و سندبلاست (m2)\n`;

    connections.forEach((c, idx) => {
      const typeFa = c.type === 'BASE_PLATE' ? 'کف‌ستون (Base Plate)' : c.category === 'moment' ? 'گیردار (Moment)' : 'مفصلی (Shear)';
      const col = c.columnProfileName || '-';
      const beam = c.beamProfileName || (c.pedestalDim ? `پدستال ${c.pedestalDim}` : '-');
      const plate = c.plateOrAngleDesc || '-';
      const bolt = c.boltDesc || '-';
      const weld = c.weldDesc || '-';
      const dcr = Math.round(c.dcrMax * 100) + '%';
      const gov = `"${(c.governingLimitState || '').replace(/"/g, '""')}"`;
      const status = c.status === 'PASS' ? 'تایید (PASS)' : 'عدم تایید (FAIL)';
      const weight = (c.mto?.steelWeightKg || 0).toFixed(1);
      const paint = (c.mto?.surfaceAreaM2 || 0).toFixed(2);

      csv += `${idx + 1},${c.mark},"${c.name.replace(/"/g, '""')}",${typeFa},"${col}","${beam}","${plate}","${bolt}","${weld}",${dcr},${gov},${status},${weight},${paint}\n`;
    });

    // 2. Summary MTO
    csv += `\n--- خلاصه متره تجمیعی کل مصالح پروژه (Total Material Takeoff) ---\n`;
    csv += `تعداد کل اتصالات,${totalMTO.totalConnectionsCount},اتصال\n`;
    csv += `نرخ قبولی (Pass Rate),${totalMTO.passRatePercent}%,(${totalMTO.passCount} تایید شده / ${totalMTO.failCount} نیاز به بازبینی)\n`;
    csv += `بحرانی‌ترین نسبت تنش سازه (Max DCR),${totalMTO.maxGoverningDCR} (اتصال ${totalMTO.governingConnectionMark})\n`;
    csv += `وزن کل فولاد ورق‌ها و نبشی‌های اتصال,${totalMTO.totalSteelWeightKg} کیلوگرم (${totalMTO.totalSteelWeightTonnes} تن)\n`;
    csv += `مساحت کل رنگ‌آمیزی و سندبلاست قطعات اتصال,${totalMTO.totalSurfaceAreaM2} مترمربع (برآورد مصرف رنگ: ${totalMTO.estimatedPaintLiters} لیتر)\n`;
    csv += `تعداد کل پیچ‌ها و میل‌مهارها,${totalMTO.totalBoltsCount} عدد\n`;
    csv += `طول کل خطوط جوشکاری پروژه,${totalMTO.totalWeldLengthMeters} متر\n\n`;

    // 3. Financial Costs Breakdown
    csv += `\n--- برآورد مالی و بهای تمام‌شده مصالح اتصالات (${curConfig.code} - ${curConfig.symbol}) ---\n`;
    csv += `هزینه کل تامین ورق‌ها و نبشی‌ها,${totalSteelCost.toLocaleString()} ${curConfig.symbol}\n`;
    csv += `هزینه کل پیچ‌ها و میل‌مهارها,${totalBoltsCost.toLocaleString()} ${curConfig.symbol}\n`;
    csv += `هزینه کل خطوط جوشکاری,${totalWeldCost.toLocaleString()} ${curConfig.symbol}\n`;
    csv += `مجموع برآورد مالی مصالح و دستمزد اتصالات,${totalEstimatedCost.toLocaleString()} ${curConfig.symbol}\n\n`;

    // 4. Bolts breakdown
    csv += `تفکیک پیچ‌ها و میل‌مهارهای پروژه:\nسایز و رده مقاومتی,تعداد کل (عدد),نرخ واحد (${curConfig.symbol}),مجموع (${curConfig.symbol})\n`;
    Object.values(totalMTO.boltsBySpec).forEach(b => {
      const uPrice = costRates.boltUnitPrices[String(b.diameter) as keyof typeof costRates.boltUnitPrices] ?? costRates.boltUnitPrices.default;
      const sub = b.count * uPrice;
      csv += `"${b.label}",${b.count},${uPrice.toLocaleString()},${sub.toLocaleString()}\n`;
    });

    // 5. Welds breakdown
    csv += `\nتفکیک جوشکاری پروژه بر اساس بعد ساق:\nبعد ساق جوش (mm),متر طول کل (m),وزن تقریبی فلز جوش (kg)\n`;
    Object.values(totalMTO.weldsBySize).forEach(w => {
      csv += `${w.sizeMm} mm,${w.lengthMeters.toFixed(2)} m,${w.weightKg.toFixed(2)} kg\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeName = projName.replace(/[\\/:*?"<>|\s]+/g, '_');
    link.setAttribute('download', `${safeName}_MTO_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleSelectToEdit = (id: string) => {
    setActiveConnectionId(id);
    if (onSelectConnectionToEdit) {
      onSelectConnectionToEdit(id);
    }
    onClose();
  };

  const startEditName = (conn: ProjectConnection) => {
    setEditingMarkId(conn.id);
    setEditNameText(conn.name);
  };

  const saveEditName = (id: string) => {
    if (editNameText.trim()) {
      updateConnection(id, { name: editNameText.trim() });
    }
    setEditingMarkId(null);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto print:p-0 print:static print:bg-white">
      <div 
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl w-full max-w-7xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200 print:border-none print:shadow-none print:max-h-none print:w-full"
        dir={isRTL ? 'rtl' : 'ltr'}
      >
        {/* ============================================================ */}
        {/* MODAL HEADER                                                 */}
        {/* ============================================================ */}
        <div className="p-4 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800/80 shrink-0 print:border-b-2 print:border-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 shadow-sm shrink-0">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                  {lang === 'fa' ? 'جدول تیپ‌بندی اتصالات و متره تجمیعی پروژه (MTO)' : 'Project Connection Schedule & Material Takeoff'}
                </h2>
                <span className="text-[11px] font-mono font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded-md">
                  {connections.length} {lang === 'fa' ? 'تیپ اتصال' : 'Types'}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {projectMetadata.projectName || 'پروژه سازه اسکلت فولادی'} • {projectMetadata.dossierNumber || 'ENG-1403'} • {projectMetadata.engineerName || 'مهندس محاسب'}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 shrink-0 print:hidden">
            {/* + New Connection Action (5 Standard Structural Models with Auto Close & Step 1 Navigation) */}
            <NewConnectionDropdown
              lang={lang}
              variant="modal"
              onCloseParentModal={onClose}
              onCreated={() => {
                onClose();
              }}
            />

            <div className="h-6 w-px bg-slate-300 dark:bg-slate-700 mx-1" />

            <button
              onClick={handleExportCSV}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm flex items-center gap-1.5 transition-all cursor-pointer"
              title={lang === 'fa' ? 'خروجی اکسل جدول تیپ‌بندی و مقادیر متره با انکودینگ UTF-8' : 'Export Schedule & MTO to Excel CSV'}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{t('actions.exportExcel', lang)}</span>
            </button>

            <button
              onClick={handlePrint}
              className="px-3.5 py-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
              title={lang === 'fa' ? 'چاپ شیت تیپ‌بندی یا ذخیره به صورت PDF' : 'Print / Export PDF'}
            >
              <Printer className="w-4 h-4" />
              <span>{t('actions.printSheet', lang)}</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ============================================================ */}
        {/* MODAL BODY (SCROLLABLE)                                      */}
        {/* ============================================================ */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">

          {/* ---------------------------------------------------------- */}
          {/* SECTION 1: TOTAL PROJECT MTO CARDS (کارت‌های تجمیعی متره) */}
          {/* ---------------------------------------------------------- */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
            {/* Card 1: Total Steel Plates Weight */}
            <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden group hover:border-amber-500/40 transition-colors">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {lang === 'fa' ? 'وزن فولاد اتصالی کل سازه' : 'Total Connection Steel'}
                </span>
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
                  <Scale className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                    {totalMTO.totalSteelWeightKg.toLocaleString()}
                  </span>
                  <span className="text-xs font-bold text-amber-600 dark:text-amber-400 font-mono">
                    {lang === 'fa' ? 'کیلوگرم' : 'kg'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono">
                  ≈ {totalMTO.totalSteelWeightTonnes} {lang === 'fa' ? 'تن فولاد تجمیعی' : 'Tonnes'}
                </div>
              </div>
            </div>

            {/* Card 2: Total Bolts & Anchors */}
            <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden group hover:border-emerald-500/40 transition-colors">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {lang === 'fa' ? 'تعداد کل پیچ‌ها و میل‌مهارها' : 'Total Bolts & Anchors'}
                </span>
                <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                  <Wrench className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                    {totalMTO.totalBoltsCount}
                  </span>
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    {lang === 'fa' ? 'عدد' : 'pcs'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex gap-1 flex-wrap font-mono">
                  {Object.values(totalMTO.boltsBySpec).slice(0, 2).map((b, i) => (
                    <span key={i} className="bg-slate-200 dark:bg-slate-700/70 px-1.5 py-0.5 rounded text-[10px]">
                      {b.count}× {b.label}
                    </span>
                  ))}
                  {Object.keys(totalMTO.boltsBySpec).length > 2 && (
                    <span className="text-[10px] text-slate-400">+{Object.keys(totalMTO.boltsBySpec).length - 2}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Card 3: Total Welds Length */}
            <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden group hover:border-blue-500/40 transition-colors">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {lang === 'fa' ? 'طول کل خطوط جوشکاری' : 'Total Weld Length'}
                </span>
                <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                    {totalMTO.totalWeldLengthMeters}
                  </span>
                  <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                    {lang === 'fa' ? 'متر طول' : 'meters'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono">
                  ≈ {totalMTO.totalWeldWeightKg} kg {lang === 'fa' ? 'فلز جوش' : 'weld deposit'}
                </div>
              </div>
            </div>

            {/* Card 4: Compliance & Governing DCR */}
            <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden group hover:border-purple-500/40 transition-colors">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {lang === 'fa' ? 'ضریب اطمینان و DCR حاکم' : 'Compliance & Max DCR'}
                </span>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                  totalMTO.maxGoverningDCR <= 1.0 ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'
                }`}>
                  <ShieldCheck className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <div className="flex items-baseline gap-2">
                  <span className={`text-xl sm:text-2xl font-black tracking-tight ${
                    totalMTO.maxGoverningDCR <= 1.0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                  }`}>
                    {Math.round(totalMTO.maxGoverningDCR * 100)}%
                  </span>
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    ({totalMTO.governingConnectionMark || 'Gov'})
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${totalMTO.failCount === 0 ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                  <span>{totalMTO.passCount} {lang === 'fa' ? 'تایید' : 'Pass'} • {totalMTO.failCount} {lang === 'fa' ? 'نیاز بازبینی' : 'Fail'}</span>
                </div>
              </div>
            </div>

            {/* Card 5: Total Estimated Financial Cost */}
            <div className="bg-slate-50 dark:bg-slate-800/60 border border-amber-500/30 rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden group hover:border-amber-500/60 transition-colors shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-amber-500" />
                  <span>{lang === 'fa' ? 'برآورد مالی مصالح' : 'Est. Materials Cost'}</span>
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-400 font-bold border border-amber-500/30">
                  {curConfig.code}
                </span>
              </div>
              <div className="mt-3">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-lg sm:text-xl font-black text-amber-600 dark:text-amber-400 tracking-tight font-mono">
                    {formatCurrencyAmount(totalEstimatedCost, activeCurrency, lang)}
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 font-mono">
                  {lang === 'fa' ? `ورق: ${Math.round(totalSteelCost).toLocaleString()} | پیچ: ${Math.round(totalBoltsCost).toLocaleString()}` : `Plates: ${Math.round(totalSteelCost).toLocaleString()} | Bolts: ${Math.round(totalBoltsCost).toLocaleString()}`}
                </div>
              </div>
            </div>

            {/* Card 6: Total Painting & Sandblasting Area */}
            <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden group hover:border-cyan-500/40 transition-colors">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {lang === 'fa' ? 'مساحت رنگ و سندبلاست' : 'Total Surface Paint'}
                </span>
                <div className="w-8 h-8 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center">
                  <Paintbrush className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                    {(totalMTO.totalSurfaceAreaM2 || 0).toFixed(2)}
                  </span>
                  <span className="text-xs font-bold text-cyan-600 dark:text-cyan-400">
                    m²
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono">
                  ≈ {(totalMTO.estimatedPaintLiters || Math.round((totalMTO.totalSurfaceAreaM2 || 0) / 5)).toFixed(1)} {lang === 'fa' ? 'لیتر رنگ کارخانه' : 'Liters paint'}
                </div>
              </div>
            </div>
          </div>

          {/* ---------------------------------------------------------- */}
          {/* SECTION 2: MATRIX SCHEDULE TABLE (جدول ماتریسی تیپ‌بندی)    */}
          {/* ---------------------------------------------------------- */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-xs">
            {/* Table Toolbar */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-800/40">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {lang === 'fa' ? 'فیلتر دسته‌بندی:' : 'Filter:'}
                </span>
                <div className="flex bg-slate-200 dark:bg-slate-800 p-0.5 rounded-xl text-xs font-bold">
                  <button
                    onClick={() => setFilterType('ALL')}
                    className={`px-3 py-1 rounded-lg transition-all ${
                      filterType === 'ALL' 
                        ? 'bg-white dark:bg-slate-700 text-slate-950 dark:text-white shadow-xs' 
                        : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                    }`}
                  >
                    {lang === 'fa' ? 'همه اتصالات' : 'All'} ({connections.length})
                  </button>
                  <button
                    onClick={() => setFilterType('BEAM_COLUMN')}
                    className={`px-3 py-1 rounded-lg transition-all ${
                      filterType === 'BEAM_COLUMN' 
                        ? 'bg-white dark:bg-slate-700 text-slate-950 dark:text-white shadow-xs' 
                        : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                    }`}
                  >
                    {lang === 'fa' ? 'تیر به ستون' : 'Beam-Column'} ({connections.filter(c => c.type === 'BEAM_COLUMN').length})
                  </button>
                  <button
                    onClick={() => setFilterType('BASE_PLATE')}
                    className={`px-3 py-1 rounded-lg transition-all ${
                      filterType === 'BASE_PLATE' 
                        ? 'bg-white dark:bg-slate-700 text-slate-950 dark:text-white shadow-xs' 
                        : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                    }`}
                  >
                    {lang === 'fa' ? 'کف‌ستون‌ها' : 'Base Plates'} ({connections.filter(c => c.type === 'BASE_PLATE').length})
                  </button>
                </div>
              </div>

              <span className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'fa' ? 'کلیک روی هر اتصال جهت بارگذاری مستقیم در استودیو' : 'Click on any row to load into design studio'}
              </span>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                    <th className="p-3 text-center w-12">#</th>
                    <th className="p-3 text-start w-28">{lang === 'fa' ? 'شناسه (Mark)' : 'Mark'}</th>
                    <th className="p-3 text-start min-w-[200px]">{lang === 'fa' ? 'عنوان و شرح موقعیت' : 'Connection Title'}</th>
                    <th className="p-3 text-start min-w-[130px]">{lang === 'fa' ? 'نوع اتصال' : 'Type'}</th>
                    <th className="p-3 text-start min-w-[160px]">{lang === 'fa' ? 'مقاطع متصل' : 'Connected Members'}</th>
                    <th className="p-3 text-start min-w-[160px]">{lang === 'fa' ? 'ورق / نبشی' : 'Plate / Angle'}</th>
                    <th className="p-3 text-start min-w-[170px]">{lang === 'fa' ? 'پیچ‌ها / میل‌مهار' : 'Bolts / Anchors'}</th>
                    <th className="p-3 text-start min-w-[140px]">{lang === 'fa' ? 'جوشکاری' : 'Welds'}</th>
                    <th className="p-3 text-center w-20">{lang === 'fa' ? 'وزن (kg)' : 'Wt (kg)'}</th>
                    <th className="p-3 text-center w-24">{lang === 'fa' ? 'رنگ (m²)' : 'Paint (m²)'}</th>
                    <th className="p-3 text-center w-24">{lang === 'fa' ? 'نسبت تنش (DCR)' : 'DCR'}</th>
                    <th className="p-3 text-center w-24">{lang === 'fa' ? 'وضعیت' : 'Status'}</th>
                    <th className="p-3 text-center w-32 print:hidden">{lang === 'fa' ? 'عملیات' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80 text-slate-800 dark:text-slate-200">
                  {filteredConnections.map((conn, idx) => {
                    const isActive = conn.id === activeConnectionId;
                    const dcrPercent = Math.round(conn.dcrMax * 100);
                    const isPass = conn.status === 'PASS';

                    return (
                      <tr 
                        key={conn.id}
                        className={`hover:bg-amber-500/5 transition-colors cursor-pointer ${
                          isActive ? 'bg-amber-500/10 font-medium' : ''
                        }`}
                        onClick={() => handleSelectToEdit(conn.id)}
                      >
                        {/* 1. Index */}
                        <td className="p-3 text-center text-slate-400 font-mono">
                          {idx + 1}
                        </td>

                        {/* 2. Mark */}
                        <td className="p-3 font-mono font-bold text-amber-600 dark:text-amber-400">
                          <span className="bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">
                            {conn.mark}
                          </span>
                        </td>

                        {/* 3. Name */}
                        <td className="p-3 font-semibold text-slate-900 dark:text-white">
                          {editingMarkId === conn.id ? (
                            <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                              <input
                                type="text"
                                value={editNameText}
                                onChange={(e) => setEditNameText(e.target.value)}
                                className="px-2 py-1 bg-white dark:bg-slate-800 border border-amber-500 rounded text-xs w-full"
                                autoFocus
                              />
                              <button 
                                onClick={() => saveEditName(conn.id)}
                                className="p-1 bg-emerald-600 text-white rounded hover:bg-emerald-700"
                              >
                                ✓
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between group">
                              <span>
                                {conn.mark === 'CON-01'
                                  ? t('connection.beamWebShear', lang, conn.name)
                                  : conn.mark === 'BP-01'
                                  ? t('connection.columnBasePlate', lang, conn.name)
                                  : conn.name}
                              </span>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  startEditName(conn);
                                }}
                                className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-amber-500 transition-opacity"
                                title={lang === 'fa' ? 'ویرایش نام اتصال' : 'Rename'}
                              >
                                <Edit3 className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                          <span className="block text-[10px] text-slate-400 mt-0.5 font-normal">
                            {conn.governingLimitState}
                          </span>
                        </td>

                        {/* 4. Type */}
                        <td className="p-3">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold ${
                            conn.type === 'BASE_PLATE' 
                              ? 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/30'
                              : conn.category === 'moment'
                              ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30'
                              : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                          }`}>
                            {conn.type === 'BASE_PLATE'
                              ? t('actions.basePlate', lang, 'کف‌ستون')
                              : conn.category === 'moment'
                              ? t('connection.momentBehavior', lang, 'گیردار')
                              : t('connection.shearBehavior', lang, 'مفصلی')}
                          </span>
                        </td>

                        {/* 5. Members */}
                        <td className="p-3 text-[11px]">
                          <div className="font-bold text-slate-900 dark:text-slate-100">{conn.columnProfileName}</div>
                          <div className="text-slate-500 dark:text-slate-400">
                            {conn.type === 'BASE_PLATE' ? conn.pedestalDim : conn.beamProfileName}
                          </div>
                        </td>

                        {/* 6. Plate / Angle */}
                        <td className="p-3 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                          {conn.plateOrAngleDesc || '-'}
                        </td>

                        {/* 7. Bolts */}
                        <td className="p-3 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                          {conn.boltDesc || '-'}
                        </td>

                        {/* 8. Welds */}
                        <td className="p-3 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                          {conn.weldDesc || '-'}
                        </td>

                        {/* 8b. Weight */}
                        <td className="p-3 text-center font-mono font-bold text-slate-700 dark:text-slate-300 text-[11px]">
                          {(conn.mto?.steelWeightKg || 0).toFixed(1)}
                        </td>

                        {/* 8c. Paint Area */}
                        <td className="p-3 text-center font-mono font-bold text-cyan-600 dark:text-cyan-400 text-[11px]">
                          {(conn.mto?.surfaceAreaM2 || 0).toFixed(2)}
                        </td>

                        {/* 9. DCR */}
                        <td className="p-3 text-center">
                          <div className="flex flex-col items-center">
                            <span className={`font-mono font-bold ${
                              isPass ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                            }`}>
                              {dcrPercent}%
                            </span>
                            <div className="w-16 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden mt-1">
                              <div 
                                className={`h-full rounded-full ${
                                  conn.dcrMax <= 0.85 ? 'bg-emerald-500' : conn.dcrMax <= 1.0 ? 'bg-amber-500' : 'bg-rose-500'
                                }`}
                                style={{ width: `${Math.min(100, dcrPercent)}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        {/* 10. Status */}
                        <td className="p-3 text-center">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            isPass 
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                              : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                          }`}>
                            {isPass ? 'PASS' : 'FAIL'}
                          </span>
                        </td>

                        {/* 11. Actions */}
                        <td className="p-3 text-center print:hidden" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => duplicateConnection(conn.id)}
                              className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-amber-500 transition-colors"
                              title={lang === 'fa' ? 'تکثیر اتصال مشابه' : 'Duplicate'}
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleSelectToEdit(conn.id)}
                              className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-emerald-500 transition-colors"
                              title={lang === 'fa' ? 'طراحی و ویرایش پارامترها' : 'Edit Design'}
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => deleteConnection(conn.id)}
                              className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-rose-500 transition-colors"
                              title={lang === 'fa' ? 'حذف این اتصال از پروژه' : 'Delete'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* ---------------------------------------------------------- */}
          {/* SECTION 3: MTO BILL OF MATERIALS BREAKDOWN                 */}
          {/* ---------------------------------------------------------- */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Bolts Procurement Summary */}
            <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-emerald-500" />
                  <span>{lang === 'fa' ? 'فهرست خرید و سفارش پیچ‌ها و میل‌مهارها' : 'Bolts Procurement List'}</span>
                </h3>
                <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                  {lang === 'fa' ? `جمع: ${totalBoltsCost.toLocaleString()} ${curConfig.symbol}` : `Sum: ${totalBoltsCost.toLocaleString()} ${curConfig.symbol}`}
                </span>
              </div>
              <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700/80">
                <table className="w-full text-xs text-start">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="p-2 text-start">{lang === 'fa' ? 'سایز و استاندارد' : 'Spec'}</th>
                      <th className="p-2 text-center">{lang === 'fa' ? 'رده' : 'Grade'}</th>
                      <th className="p-2 text-center">{lang === 'fa' ? 'تعداد' : 'Qty'}</th>
                      <th className="p-2 text-center">{lang === 'fa' ? `فی (${curConfig.symbol})` : `Rate`}</th>
                      <th className="p-2 text-center">{lang === 'fa' ? `مجموع (${curConfig.symbol})` : `Subtotal`}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono text-[11px]">
                    {Object.values(totalMTO.boltsBySpec).map((b, i) => {
                      const uPrice = costRates.boltUnitPrices[String(b.diameter) as keyof typeof costRates.boltUnitPrices] ?? costRates.boltUnitPrices.default;
                      const sub = b.count * uPrice;
                      return (
                        <tr key={i} className="hover:bg-slate-100/50 dark:hover:bg-slate-800/50">
                          <td className="p-2 text-slate-900 dark:text-slate-200 font-bold">M{b.diameter}</td>
                          <td className="p-2 text-center text-slate-600 dark:text-slate-300">{b.grade}</td>
                          <td className="p-2 text-center font-bold text-emerald-600 dark:text-emerald-400">{b.count}</td>
                          <td className="p-2 text-center text-slate-500">{uPrice.toLocaleString()}</td>
                          <td className="p-2 text-center font-bold text-slate-900 dark:text-white">{sub.toLocaleString()}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Welds Summary by Size */}
            <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-blue-500" />
                  <span>{lang === 'fa' ? 'احجام و طول جوشکاری به تفکیک بعد ساق' : 'Weld Volumes by Leg Size'}</span>
                </h3>
                <span className="text-[10px] font-mono text-blue-600 dark:text-blue-400 font-bold">
                  {lang === 'fa' ? `جمع: ${totalWeldCost.toLocaleString()} ${curConfig.symbol}` : `Sum: ${totalWeldCost.toLocaleString()} ${curConfig.symbol}`}
                </span>
              </div>
              <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700/80">
                <table className="w-full text-xs text-start">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="p-2 text-start">{lang === 'fa' ? 'بعد ساق جوش' : 'Leg Size'}</th>
                      <th className="p-2 text-center">{lang === 'fa' ? 'متر طول' : 'Length (m)'}</th>
                      <th className="p-2 text-center">{lang === 'fa' ? 'وزن فلز' : 'Weight'}</th>
                      <th className="p-2 text-center">{lang === 'fa' ? `فی (${curConfig.symbol}/m)` : `Rate/m`}</th>
                      <th className="p-2 text-center">{lang === 'fa' ? `مجموع (${curConfig.symbol})` : `Subtotal`}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono text-[11px]">
                    {Object.values(totalMTO.weldsBySize).map((w, i) => {
                      const weldSub = w.lengthMeters * costRates.weldUnitPricePerMeter;
                      return (
                        <tr key={i} className="hover:bg-slate-100/50 dark:hover:bg-slate-800/50">
                          <td className="p-2 text-slate-900 dark:text-slate-200 font-bold">{w.sizeMm} mm (Fillet)</td>
                          <td className="p-2 text-center text-blue-600 dark:text-blue-400 font-bold">{w.lengthMeters.toFixed(1)} m</td>
                          <td className="p-2 text-center text-slate-600 dark:text-slate-300">{w.weightKg.toFixed(1)} kg</td>
                          <td className="p-2 text-center text-slate-500">{costRates.weldUnitPricePerMeter.toLocaleString()}</td>
                          <td className="p-2 text-center font-bold text-slate-900 dark:text-white">{Math.round(weldSub).toLocaleString()}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

        </div>

        {/* ============================================================ */}
        {/* MODAL FOOTER                                                 */}
        {/* ============================================================ */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>{lang === 'fa' ? 'پایگاه داده پروژه همگام با استور چنداتصاله Xvira PRO' : 'Project database synced with Xvira PRO Multi-Joint Engine'}</span>
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition-colors cursor-pointer"
          >
            {lang === 'fa' ? 'بستن پنجره' : 'Close'}
          </button>
        </div>

      </div>
    </div>
  );
}
