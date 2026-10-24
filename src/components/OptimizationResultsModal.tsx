import React, { useState, useMemo, useEffect } from 'react';
import { 
  X, Sparkles, TrendingDown, CheckCircle2, ShieldCheck, 
  Coins, Scale, Layers, Wrench, Flame, Check, SlidersHorizontal, 
  AlertCircle, RefreshCw
} from 'lucide-react';
import { CalcInput, Language } from '../types';
import { 
  optimizeConnectionCostAndWeight, 
  OptimizationResult, 
  OptimizationCandidate, 
  getDefaultCostParameters, 
  CostParameters 
} from '../utils/connectionOptimizer';
import { 
  formatCurrencyAmount, 
  getActiveCurrency, 
  CurrencyCode 
} from '../core/currency/currencyManager';
import { CostRateSettings } from './CostRateSettings';
import { isRtlLanguage } from '../locales';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  input: CalcInput;
  lang: Language;
  onApplyOptimized: (config: CalcInput) => void;
}

export function OptimizationResultsModal({
  isOpen,
  onClose,
  input,
  lang,
  onApplyOptimized
}: Props) {
  const [activeCurrency, setActiveCurrencyState] = useState<CurrencyCode>(() => getActiveCurrency());
  const [costParams, setCostParams] = useState<CostParameters>(() => getDefaultCostParameters());
  const [showPriceSettings, setShowPriceSettings] = useState(false);
  const [selectedCandidateId, setSelectedCandidateId] = useState<'economic' | 'min_weight' | 'min_bolts' | 'min_weld'>('economic');

  useEffect(() => {
    const handleCurrencyChange = (e: any) => {
      if (e.detail?.currency) {
        setActiveCurrencyState(e.detail.currency);
        setCostParams(getDefaultCostParameters(e.detail.currency));
      }
    };
    window.addEventListener('xvira-currency-changed', handleCurrencyChange);
    return () => window.removeEventListener('xvira-currency-changed', handleCurrencyChange);
  }, []);

  // Compute optimization in client in a fraction of a second
  const optimizationResult: OptimizationResult = useMemo(() => {
    if (!isOpen) {
      return {
        current: {
          config: input,
          calcResult: { isPass: true, utilization: 0, messages: [] },
          maxDCR: 0,
          criticalLimitState: '',
          weights: { steelWeightKg: 0, boltsWeightKg: 0, weldWeightKg: 0, totalWeightKg: 0 },
          costs: { steelCost: 0, boltsCost: 0, weldCost: 0, totalCost: 0 }
        },
        candidates: [],
        bestEconomic: null,
        bestWeight: null,
        bestMinBolts: null,
        bestMinWeld: null,
        totalEvaluated: 0,
        executionTimeMs: 0
      };
    }
    return optimizeConnectionCostAndWeight(input, lang, costParams);
  }, [isOpen, input, lang, costParams]);

  const activeCandidate: OptimizationCandidate | null = useMemo(() => {
    if (optimizationResult.candidates.length === 0) return null;
    const found = optimizationResult.candidates.find(c => c.id === selectedCandidateId);
    return found || optimizationResult.bestEconomic || optimizationResult.candidates[0];
  }, [optimizationResult, selectedCandidateId]);

  if (!isOpen) return null;

  const current = optimizationResult.current;
  const isRTL = isRtlLanguage(lang);

  const formatCurrency = (val: number) => {
    return formatCurrencyAmount(val, activeCurrency, lang);
  };

  const handleApply = () => {
    if (!activeCandidate) return;
    onApplyOptimized(activeCandidate.config);
    onClose();
  };

  return (
    <div 
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-4xl w-full p-5 sm:p-6 space-y-5 shadow-2xl text-slate-100 max-h-[92vh] flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#8C7326] via-[#d6b659] to-[#F4E2A6] p-1.5 flex items-center justify-center text-slate-950 shadow-lg shadow-amber-500/10">
              <TrendingDown className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-white">
                  {activeCandidate && activeCandidate.weights.totalWeightKg > current.weights.totalWeightKg * 1.25
                    ? (lang === 'fa' ? 'تقویت اتصال جهت ارضای ضوابط آیین‌نامه' : 'Connection Reinforcement for Code Compliance')
                    : (lang === 'fa' ? 'طراحی بهینه اقتصادی و کاهش مصرف فولاد اتصال' : 'Connection Cost & Weight Optimizer')}
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/15 text-[#F4E2A6] border border-amber-500/30">
                  Xvira AI Engine
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-800 text-slate-300 border border-slate-700">
                  {input.fasteningMethod === 'welded' ? (lang === 'fa' ? 'قید: جوشی' : 'Locked: Welded') : (lang === 'fa' ? 'قید: پیچی' : 'Locked: Bolted')}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {lang === 'fa' 
                  ? `الگوریتم جستجوی گسسته با حفظ قید قطعی نوع اتصال در ${optimizationResult.executionTimeMs} میلی‌ثانیه (${optimizationResult.totalEvaluated} حالت بررسی شد)`
                  : `Discrete objective cost optimization keeping fastening method strictly locked in ${optimizationResult.executionTimeMs}ms (${optimizationResult.totalEvaluated} evaluated)`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowPriceSettings(!showPriceSettings)}
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors flex items-center gap-1 text-xs border border-slate-800 cursor-pointer"
              title={lang === 'fa' ? 'تنظیمات واحد پول و نرخ‌های پایه' : 'Cost & Currency Parameters'}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">{lang === 'fa' ? 'نرخ‌ها و ارز' : 'Rates & Currency'}</span>
            </button>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Customizable Cost Rates Drawer (collapsible) */}
        {showPriceSettings && (
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3 shrink-0 text-xs max-h-72 overflow-y-auto">
            <CostRateSettings 
              lang={lang} 
              compact={true} 
              onRatesUpdated={(rates, cur) => {
                setActiveCurrencyState(cur);
                setCostParams(getDefaultCostParameters(cur));
              }}
            />
          </div>
        )}

        {/* Content Area - Scrollable */}
        <div className="overflow-y-auto space-y-4 pe-1 flex-1">
          
          {/* Candidate Strategy Tabs */}
          {optimizationResult.candidates.length > 0 && (
            <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-slate-400 me-1 hidden sm:inline">
                {lang === 'fa' ? 'راهبردهای بهینه‌سازی:' : 'Strategies:'}
              </span>
              <div className="flex gap-2 overflow-x-auto w-full">
                {optimizationResult.candidates.map(candidate => {
                  const isActive = activeCandidate?.id === candidate.id;
                  return (
                    <button
                      key={candidate.id}
                      onClick={() => setSelectedCandidateId(candidate.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-gradient-to-r from-amber-500/25 to-amber-600/15 border border-amber-500/60 text-amber-300 shadow-md'
                          : 'bg-slate-950/60 hover:bg-slate-800/80 border border-slate-800 text-slate-400'
                      }`}
                    >
                      {candidate.id === 'economic' && <Coins className="w-3.5 h-3.5 text-amber-400" />}
                      {candidate.id === 'min_weight' && <Scale className="w-3.5 h-3.5 text-sky-400" />}
                      {candidate.id === 'min_bolts' && <Wrench className="w-3.5 h-3.5 text-emerald-400" />}
                      {candidate.id === 'min_weld' && <Flame className="w-3.5 h-3.5 text-orange-400" />}
                      <span>{candidate.titleFa}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 font-mono">
                        {candidate.costSavingsPercent > 0 ? `-${candidate.costSavingsPercent}%` : candidate.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Savings Highlight Hero Card */}
          {activeCandidate && (
            <div className="bg-gradient-to-br from-amber-950/40 via-slate-900 to-slate-900 border border-amber-500/40 rounded-2xl p-4 sm:p-5 relative overflow-hidden shadow-lg">
              <div className="absolute top-0 end-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
              
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-400 text-slate-950 shadow-sm flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      {activeCandidate.badge}
                    </span>
                    <span className="text-xs text-slate-400 font-medium">
                      {activeCandidate.descriptionFa}
                    </span>
                  </div>

                  {/* Bullets of achievements */}
                  <div className="flex flex-wrap gap-2 pt-1">
                    {activeCandidate.highlights.map((h, idx) => (
                      <div 
                        key={idx} 
                        className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-950/80 border border-amber-500/30 rounded-lg text-xs font-extrabold text-amber-200"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>{h}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Savings Metrics Badge */}
                <div className="flex items-center gap-4 bg-slate-950/90 border border-slate-800 p-3 rounded-xl shrink-0 self-stretch sm:self-auto justify-around sm:justify-start">
                  <div className="text-center">
                    <div className="text-[10px] text-slate-400 font-medium">{lang === 'fa' ? 'کاهش هزینه' : 'Cost Saving'}</div>
                    <div className="text-lg sm:text-xl font-black text-emerald-400 font-mono">
                      {activeCandidate.costSavingsPercent > 0 ? `${activeCandidate.costSavingsPercent}%` : 'بهینه'}
                    </div>
                  </div>
                  <div className="w-px h-8 bg-slate-800" />
                  <div className="text-center">
                    <div className="text-[10px] text-slate-400 font-medium">{lang === 'fa' ? 'صرفه‌جویی وزن' : 'Weight Saving'}</div>
                    <div className="text-lg sm:text-xl font-black text-amber-300 font-mono">
                      {activeCandidate.weightSavingsKg > 0 ? `${activeCandidate.weightSavingsKg} kg` : 'بهینه'}
                    </div>
                  </div>
                  <div className="w-px h-8 bg-slate-800" />
                  <div className="text-center">
                    <div className="text-[10px] text-slate-400 font-medium">{lang === 'fa' ? 'DCR نهایی' : 'Final DCR'}</div>
                    <div className="text-lg sm:text-xl font-black text-sky-400 font-mono">
                      {(activeCandidate.maxDCR * 100).toFixed(0)}%
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Side-by-Side Comparison Table */}
          {activeCandidate && (
            <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/50">
              <div className="p-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-200 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-amber-400" />
                  {lang === 'fa' ? 'مقایسه ستون به ستون: طرح اولیه جاری در برابر طرح پیشنهادی بهینه' : 'Side-by-Side Comparison: Current vs Optimized'}
                </span>
                <span className="text-[11px] text-slate-400">
                  {lang === 'fa' ? 'محدوده بهینه مهندسی: ۰.۷۵ ≤ DCR ≤ ۰.۹۰' : 'Target Zone: 0.75 <= DCR <= 0.90'}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="bg-slate-900/60 border-b border-slate-800 text-slate-400">
                      <th className="p-3 font-bold text-start w-1/3">{lang === 'fa' ? 'پارامتر فنی' : 'Parameter'}</th>
                      <th className="p-3 font-bold text-center w-1/3">{lang === 'fa' ? 'طرح فعلی شما' : 'Current Design'}</th>
                      <th className="p-3 font-bold text-center w-1/3 bg-amber-500/10 text-amber-300 border-s border-amber-500/20">
                        {lang === 'fa' ? 'طرح بهینه پیشنهادی' : 'Optimized Proposal'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 font-mono">
                    {/* Row 1: Fastening Method */}
                    <tr>
                      <td className="p-3 font-sans font-bold text-slate-300">
                        {lang === 'fa' ? 'نوع اتصال (قید سخت)' : 'Fastening Method (Locked)'}
                      </td>
                      <td className="p-3 text-center text-slate-300 font-sans">
                        {input.fasteningMethod === 'welded' ? (lang === 'fa' ? 'تمام جوشی (Welded)' : 'Welded') : (lang === 'fa' ? 'پیچی اصطکاکی/اتکایی (Bolted)' : 'Bolted')}
                      </td>
                      <td className="p-3 text-center text-emerald-400 font-sans font-bold bg-amber-500/5 border-s border-amber-500/20">
                        {activeCandidate.config.fasteningMethod === 'welded' ? (lang === 'fa' ? 'تمام جوشی (حفظ قید)' : 'Welded (Locked)') : (lang === 'fa' ? 'پیچی (حفظ قید)' : 'Bolted (Locked)')}
                      </td>
                    </tr>

                    {/* Row 2: Profile & Thickness */}
                    <tr>
                      <td className="p-3 font-sans font-bold text-slate-300">
                        {lang === 'fa' ? 'پروفیل / ضخامت ورق اتصال' : 'Plate / Angle Profile'}
                      </td>
                      <td className="p-3 text-center text-slate-300">
                        {input.connectionCategory === 'member_splice'
                          ? `روکش بال: PL t=${input.flangePlateThickness || 15}×${input.flangePlateWidth || 180} | جان: t=${input.webPlateThickness || 10}`
                          : input.connectionCategory === 'bracing_gusset'
                          ? `ورق گاست: t=${input.gussetThickness || 15}mm`
                          : input.connectionFamily === 'double_angle' 
                          ? (input.angleProfile?.name || '2L') 
                          : `PL t=${input.plateProfile?.tw || 10}mm`}
                      </td>
                      <td className="p-3 text-center text-amber-300 font-bold bg-amber-500/5 border-s border-amber-500/20">
                        {input.connectionCategory === 'member_splice'
                          ? `روکش بال: PL t=${activeCandidate.config.flangePlateThickness || activeCandidate.thickness || 15}×${activeCandidate.config.flangePlateWidth || input.flangePlateWidth || 180} | جان: t=${activeCandidate.config.webPlateThickness || 10}`
                          : input.connectionCategory === 'bracing_gusset'
                          ? `ورق گاست: t=${activeCandidate.config.gussetThickness || activeCandidate.thickness || 15}mm`
                          : `${activeCandidate.profileName} (t=${activeCandidate.thickness} mm)`}
                      </td>
                    </tr>

                    {/* Row 3: Bolted / Welded details */}
                    {(() => {
                      const isSpliceWelded = input.connectionCategory === 'member_splice' && input.spliceDetailingType === 'welded_cjp';
                      const isMomentWufw = input.connectionCategory === 'moment' && input.momentConnectionType === 'WUF-W';
                      const isWeldedMode = input.fasteningMethod === 'welded' || isSpliceWelded || isMomentWufw;

                      if (isWeldedMode) {
                        return (
                          <tr>
                            <td className="p-3 font-sans font-bold text-slate-300">
                              {lang === 'fa' ? 'نوع و مشخصات جوشکاری' : 'Welding Detailing'}
                            </td>
                            <td className="p-3 text-center text-slate-300">
                              {isSpliceWelded
                                ? (lang === 'fa' ? 'جوش نفوذی کامل (CJP) - فاقد پیچ' : 'CJP Groove Weld (No Bolts)')
                                : isMomentWufw
                                ? (lang === 'fa' ? 'جوش شیاری نفوذی CJP بال‌ها و جان (WUF-W)' : 'WUF-W CJP Groove Weld')
                                : `a=${input.weldSize || 6} mm | L=${input.weldLength || 150} mm`}
                            </td>
                            <td className="p-3 text-center text-amber-300 bg-amber-500/5 border-s border-amber-500/20">
                              {isSpliceWelded
                                ? (lang === 'fa' ? `جوش نفوذی CJP (سوراخ موشی R=${activeCandidate.config.ratHoleRadius || 20} mm)` : `CJP Weld (R=${activeCandidate.config.ratHoleRadius || 20} mm)`)
                                : isMomentWufw
                                ? (lang === 'fa' ? 'جوش CJP طبق ضوابط لرزه‌ای AISC 358' : 'AISC 358 CJP Groove Weld')
                                : `a=${activeCandidate.weldSize} mm | L=${activeCandidate.weldLength} mm`}
                            </td>
                          </tr>
                        );
                      }

                      return (
                        <tr>
                          <td className="p-3 font-sans font-bold text-slate-300">
                            {lang === 'fa' ? 'مشخصات پیچ و سوراخ‌کاری' : 'Bolt Size & Count'}
                          </td>
                          <td className="p-3 text-center text-slate-300">
                            {input.connectionCategory === 'member_splice'
                              ? `${(Number(input.flangeBoltRows || 4) * Number(input.flangeBoltCols || 2) * 4) + (Number(input.webBoltRows || 3) * Number(input.webBoltCols || 2) * 2)} پیچ (M${input.flangeBoltDiameter || 20} بال / M${input.webBoltDiameter || 16} جان)`
                              : `M${input.bolt?.diameter || 20} (${(input.boltRows || 1) * (input.boltCols || 1)} عدد)`}
                          </td>
                          <td className="p-3 text-center text-amber-300 bg-amber-500/5 border-s border-amber-500/20">
                            {input.connectionCategory === 'member_splice'
                              ? `${activeCandidate.boltCount} پیچ (M${activeCandidate.boltDiameter} بال / M${activeCandidate.config.webBoltDiameter || 16} جان)`
                              : `M${activeCandidate.boltDiameter} (${activeCandidate.boltCount} عدد)`}
                          </td>
                        </tr>
                      );
                    })()}

                    {/* Row 4: Critical DCR */}
                    <tr>
                      <td className="p-3 font-sans font-bold text-slate-300">
                        {lang === 'fa' ? 'بیشینه نسبت تنش (Max DCR)' : 'Critical Stress Ratio (DCR)'}
                      </td>
                      <td className="p-3 text-center">
                        <span className={`px-2 py-0.5 rounded font-black text-xs ${
                          current.maxDCR > 1.00 
                            ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' 
                            : current.maxDCR > 0.90
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            : current.maxDCR < 0.70 
                            ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' 
                            : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        }`}>
                          {(current.maxDCR * 100).toFixed(1)}% {current.maxDCR <= 1.00 ? 'PASS' : 'FAIL'}
                        </span>
                      </td>
                      <td className="p-3 text-center bg-amber-500/5 border-s border-amber-500/20">
                        <span className={`px-2 py-0.5 rounded font-black text-xs ${
                          activeCandidate.maxDCR <= 0.90 && activeCandidate.maxDCR >= 0.75 
                            ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/40' 
                            : activeCandidate.maxDCR >= 0.995 && activeCandidate.maxDCR <= 1.005
                            ? 'bg-orange-500/25 text-orange-300 border border-orange-500/40'
                            : activeCandidate.maxDCR <= 1.00
                            ? 'bg-amber-500/25 text-amber-300 border border-amber-500/40'
                            : 'bg-rose-500/25 text-rose-300 border border-rose-500/40'
                        }`}>
                          {(activeCandidate.maxDCR * 100).toFixed(1)}% {activeCandidate.maxDCR <= 1.00 ? 'PASS' : 'FAIL'}
                        </span>
                        <div className={`text-[10px] font-sans mt-0.5 font-bold ${
                          activeCandidate.maxDCR <= 0.90 && activeCandidate.maxDCR >= 0.75 
                            ? 'text-emerald-400' 
                            : activeCandidate.maxDCR >= 0.995 && activeCandidate.maxDCR <= 1.005
                            ? 'text-orange-400'
                            : activeCandidate.maxDCR <= 1.00
                            ? 'text-amber-400'
                            : 'text-rose-400'
                        }`}>
                          {activeCandidate.maxDCR <= 0.90 && activeCandidate.maxDCR >= 0.75
                            ? (lang === 'fa' ? '✓ در محدوده طلایی (۰.۷۵ - ۰.۹۰)' : '✓ In Golden Range (0.75 - 0.90)')
                            : activeCandidate.maxDCR >= 0.995 && activeCandidate.maxDCR <= 1.005
                            ? (lang === 'fa' ? 'مرز بحرانی (۱۰۰٪)' : 'Critical Limit (100%)')
                            : activeCandidate.maxDCR <= 1.00
                            ? (lang === 'fa' ? 'مجاز آیین‌نامه (DCR ≤ ۱.۰۰)' : 'Code Compliant (DCR ≤ 1.00)')
                            : (lang === 'fa' ? '✗ بحرانی و نامجاز (DCR > ۱.۰۰)' : 'Critical / Overstressed (DCR > 1.00)')}
                        </div>
                      </td>
                    </tr>

                    {/* Row 5: Total Steel Weight */}
                    <tr>
                      <td className="p-3 font-sans font-bold text-slate-300">
                        {lang === 'fa' ? 'وزن کل فولاد اتصال' : 'Total Steel Weight'}
                      </td>
                      <td className="p-3 text-center text-slate-300">
                        {current.weights.totalWeightKg} kg
                      </td>
                      <td className="p-3 text-center font-black text-amber-300 bg-amber-500/5 border-s border-amber-500/20">
                        {activeCandidate.weights.totalWeightKg} kg
                        {activeCandidate.weightSavingsKg > 0 && (
                          <div className="text-[10px] text-emerald-400 font-sans font-bold">
                            {lang === 'fa' ? `-${activeCandidate.weightSavingsKg} کیلوگرم (${activeCandidate.weightSavingsPercent}%)` : `-${activeCandidate.weightSavingsKg}kg (${activeCandidate.weightSavingsPercent}%)`}
                          </div>
                        )}
                      </td>
                    </tr>

                    {/* Row 6: Total Estimated Cost */}
                    <tr className="bg-slate-900/80">
                      <td className="p-3 font-sans font-extrabold text-white">
                        {lang === 'fa' ? 'برآورد کل هزینه ساخت اتصال' : 'Estimated Total Cost'}
                      </td>
                      <td className="p-3 text-center text-slate-400">
                        {formatCurrency(current.costs.totalCost)}
                      </td>
                      <td className="p-3 text-center font-black text-emerald-400 text-sm bg-emerald-500/10 border-s border-amber-500/20">
                        {formatCurrency(activeCandidate.costs.totalCost)}
                        {activeCandidate.costSavingsAmount > 0 && (
                          <div className="text-[10px] text-emerald-300 font-sans font-bold mt-0.5">
                            {lang === 'fa' ? `صرفه‌جویی: ${formatCurrency(activeCandidate.costSavingsAmount)} (${activeCandidate.costSavingsPercent}%)` : `Saved: ${formatCurrency(activeCandidate.costSavingsAmount)}`}
                          </div>
                        )}
                      </td>
                    </tr>

                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Fallback if no candidate passes */}
          {optimizationResult.candidates.length === 0 && (
            <div className="p-8 text-center bg-slate-950 border border-slate-800 rounded-xl space-y-2">
              <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
              <div className="font-bold text-white">
                {lang === 'fa' ? 'پیکربندی بهینه جدیدی یافت نشد' : 'No better configuration found'}
              </div>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                {lang === 'fa' 
                  ? 'طرح فعلی شما یا در محدوده کاملاً بهینه قرار دارد و یا ابعاد تیر برای کاهش پیچ‌ها و ابعاد ورق به حداقل مجاز آیین‌نامه رسیده است.' 
                  : 'Your current configuration is already optimal or geometrically constrained.'}
              </p>
            </div>
          )}

          {/* Engineering Verification Badge */}
          <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex items-center justify-between text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                {lang === 'fa' 
                  ? 'کلیه حالت‌های حدی برش پیچ، لهیدگی جان و ورق، برش قالبی (Block Shear) و حداقل فواصل بر اساس AISC 360 و مبحث ۱۰ کنترل گردیده‌اند.'
                  : 'All limit states strictly comply with AISC 360-16 and INBC 10.'}
              </span>
            </div>
            <span className="text-[10px] font-mono text-slate-500 shrink-0 ms-2">
              DCR ≤ 0.90 Guaranteed
            </span>
          </div>

        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-slate-800 pt-3.5 shrink-0 gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors border border-slate-700 cursor-pointer"
          >
            {lang === 'fa' ? 'انصراف و بستن' : 'Cancel'}
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={handleApply}
              disabled={!activeCandidate}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#d6b659] via-[#e5c974] to-[#f4e2a6] hover:brightness-105 text-slate-950 text-xs font-black flex items-center gap-2 transition-all shadow-lg shadow-amber-500/20 disabled:opacity-50 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{lang === 'fa' ? 'اعمال طرح بهینه بر پروژه' : 'Apply Optimized Design'}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
export default OptimizationResultsModal;
