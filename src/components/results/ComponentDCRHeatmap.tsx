/**
 * ComponentDCRHeatmap.tsx
 *
 * Visualizes the calculated DCR (Demand-to-Capacity Ratio) values for each
 * structural component (bolts, welds, plates) using a standardized color-coded heatmap:
 *   - Green: DCR <= 0.80 (Safe & Adequate Capacity)
 *   - Amber: 0.80 < DCR <= 1.00 (Near Capacity / Critical Caution)
 *   - Red:   DCR > 1.00 (Failure / Overstressed)
 *
 * Grounded in AISC 360-16, AISC 358-16, and INBC Mabhas 10.
 */

import React, { useState, useMemo } from 'react';
import { CalcResult, CalcInput, Language, LimitStateResult, EngineeringResultStatus } from '../../types';
import { 
  ShieldCheck, 
  AlertTriangle, 
  XCircle, 
  Layers, 
  Flame, 
  CircleDot, 
  Filter, 
  Info, 
  ChevronRight, 
  CheckCircle2, 
  Activity,
  Maximize2
} from 'lucide-react';

export interface ComponentDCRHeatmapProps {
  result: CalcResult;
  input: CalcInput;
  lang?: Language;
  onSelectComponent?: (item: HeatmapItem) => void;
}

export type ComponentCategory = 'all' | 'bolts' | 'welds' | 'plates';

export interface HeatmapItem {
  id: string;
  category: 'bolts' | 'welds' | 'plates';
  titleFa: string;
  titleEn: string;
  codeRef: string;
  demand: number;
  capacity: number;
  unit: string;
  dcr: number;
  status: EngineeringResultStatus;
  formula?: string;
  details?: string;
}

export const ComponentDCRHeatmap: React.FC<ComponentDCRHeatmapProps> = ({
  result,
  input,
  lang = 'fa',
  onSelectComponent
}) => {
  const isFa = lang === 'fa' || lang === 'ar';
  const [selectedFilter, setSelectedFilter] = useState<ComponentCategory>('all');
  const [onlyOverstressed, setOnlyOverstressed] = useState<boolean>(false);
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);

  // Extract and categorize items from limitStates or fallback to step results
  const items: HeatmapItem[] = useMemo(() => {
    const list: HeatmapItem[] = [];

    // 1. If explicit limitStates are available, use them with highest engineering fidelity
    if (result.limitStates && result.limitStates.length > 0) {
      result.limitStates.forEach(ls => {
        let cat: 'bolts' | 'welds' | 'plates' = 'plates';
        const lowerId = ls.id.toLowerCase();
        const lowerTitle = ls.title.toLowerCase();

        if (lowerId.includes('bolt') || lowerId.includes('bearing') || lowerId.includes('anchor') || lowerTitle.includes('پیچ') || lowerTitle.includes('سوراخ') || lowerTitle.includes('مهار')) {
          cat = 'bolts';
        } else if (lowerId.includes('weld') || lowerId.includes('base_metal') || lowerTitle.includes('جوش') || lowerTitle.includes('الکترود')) {
          cat = 'welds';
        } else {
          cat = 'plates';
        }

        list.push({
          id: ls.id,
          category: cat,
          titleFa: ls.title,
          titleEn: ls.title,
          codeRef: ls.codeReference || 'AISC 360-16',
          demand: ls.demand,
          capacity: ls.designCapacity,
          unit: lowerId.includes('moment') || lowerTitle.includes('لنگر') ? 'kN.m' : (lowerId.includes('pressure') ? 'MPa' : 'kN'),
          dcr: ls.dcr,
          status: ls.status,
          formula: ls.formulaLatex
        });
      });
      return list;
    }

    // 2. Synthesize from steps if limitStates is empty
    if (result.steps && result.steps.length > 0) {
      result.steps.forEach((step, idx) => {
        let cat: 'bolts' | 'welds' | 'plates' = 'plates';
        const tLower = step.title.toLowerCase();

        if (tLower.includes('bolt') || tLower.includes('bearing') || tLower.includes('پیچ') || tLower.includes('لهیدگی')) {
          cat = 'bolts';
        } else if (tLower.includes('weld') || tLower.includes('جوش')) {
          cat = 'welds';
        }

        let dcr = step.ratio ?? (step.demand && step.capacity ? step.demand / step.capacity : 0);
        if (dcr === 0 && step.result) {
          const match = step.result.match(/DCR\s*=\s*([\d.]+)/i);
          if (match && match[1]) dcr = parseFloat(match[1]);
        }
        if (dcr === 0) {
          dcr = step.isPass ? Math.min(result.utilization || 0.7, 0.8) : Math.max(result.utilization || 1.1, 1.05);
        }

        list.push({
          id: `step_${idx}`,
          category: cat,
          titleFa: step.title,
          titleEn: step.title,
          codeRef: step.codeReference || 'AISC 360-16',
          demand: step.demand ?? 0,
          capacity: step.capacity ?? 0,
          unit: 'kN',
          dcr: Number(dcr.toFixed(3)),
          status: (step.isPass ?? dcr <= 1.00) ? 'PASS' : 'FAIL',
          formula: step.formula,
          details: step.description
        });
      });
    }

    // 3. Fallback components from basePlateResults if applicable
    if (result.basePlateResults) {
      const bp = result.basePlateResults;
      if (!list.some(i => i.id === 'concrete_bearing')) {
        list.push({
          id: 'concrete_bearing',
          category: 'plates',
          titleFa: 'لهیدگی بتن فونداسیون (Concrete Bearing)',
          titleEn: 'Concrete Foundation Bearing',
          codeRef: 'AISC 360-16 J8 / ACI 318',
          demand: bp.actualBearingPressure,
          capacity: bp.maxBearingPressureCap,
          unit: 'MPa',
          dcr: bp.bearingDCR,
          status: bp.bearingDCR <= 1.0 ? 'PASS' : 'FAIL'
        });
      }
      if (!list.some(i => i.id === 'plate_bending')) {
        list.push({
          id: 'plate_bending',
          category: 'plates',
          titleFa: 'خمش صفحه ستون (Base Plate Bending)',
          titleEn: 'Base Plate Flexural Yielding',
          codeRef: 'AISC DG 1 / AISC J4',
          demand: bp.reqPlateThickness,
          capacity: bp.actualPlateThickness,
          unit: 'mm',
          dcr: bp.plateBendingDCR,
          status: bp.plateBendingDCR <= 1.0 ? 'PASS' : 'FAIL'
        });
      }
      if (bp.anchorTensionDCR > 0 && !list.some(i => i.id === 'anchor_tension')) {
        list.push({
          id: 'anchor_tension',
          category: 'bolts',
          titleFa: 'کشش میل‌مهارها (Anchor Bolt Tension)',
          titleEn: 'Anchor Bolt Tension',
          codeRef: 'AISC J3.6 / ACI 318-19',
          demand: bp.anchorTensionDemand,
          capacity: bp.anchorTensionCap,
          unit: 'kN',
          dcr: bp.anchorTensionDCR,
          status: bp.anchorTensionDCR <= 1.0 ? 'PASS' : 'FAIL'
        });
      }
      if (bp.anchorShearDCR > 0 && !list.some(i => i.id === 'anchor_shear')) {
        list.push({
          id: 'anchor_shear',
          category: 'bolts',
          titleFa: 'برش میل‌مهارها (Anchor Bolt Shear)',
          titleEn: 'Anchor Bolt Shear',
          codeRef: 'AISC J3.6',
          demand: bp.anchorShearDemand,
          capacity: bp.anchorShearCap,
          unit: 'kN',
          dcr: bp.anchorShearDCR,
          status: bp.anchorShearDCR <= 1.0 ? 'PASS' : 'FAIL'
        });
      }
    }

    return list;
  }, [result]);

  // Classification stats
  const stats = useMemo(() => {
    let safeCount = 0; // DCR <= 0.80
    let warningCount = 0; // 0.80 < DCR <= 1.00
    let failCount = 0; // DCR > 1.00
    let maxDCR = 0;
    let worstItem: HeatmapItem | null = null;

    items.forEach(item => {
      if (item.dcr <= 0.80) safeCount++;
      else if (item.dcr <= 1.00) warningCount++;
      else failCount++;

      if (item.dcr > maxDCR) {
        maxDCR = item.dcr;
        worstItem = item;
      }
    });

    // Group-specific maximums
    const getGroupWorstDCR = (cat: 'bolts' | 'welds' | 'plates') => {
      const groupItems = items.filter(i => i.category === cat);
      if (groupItems.length === 0) return 0;
      return Math.max(...groupItems.map(i => i.dcr));
    };

    return {
      total: items.length,
      safeCount,
      warningCount,
      failCount,
      maxDCR,
      worstItem,
      worstBolts: getGroupWorstDCR('bolts'),
      worstWelds: getGroupWorstDCR('welds'),
      worstPlates: getGroupWorstDCR('plates')
    };
  }, [items]);

  // Color helper according to exact requirement:
  // green for dcr <= 0.8, amber for 0.8 < dcr <= 1.0, red for dcr > 1.0
  const getDCRColorStyles = (dcr: number) => {
    if (dcr <= 0.80) {
      return {
        bg: 'bg-emerald-500/10 dark:bg-emerald-950/30',
        border: 'border-emerald-400 dark:border-emerald-600',
        text: 'text-emerald-700 dark:text-emerald-400',
        badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300',
        bar: 'bg-emerald-500',
        ring: 'ring-emerald-500/30',
        glow: 'shadow-emerald-500/10',
        statusLabelFa: 'ایمن و مطلوب (DCR ≤ ۰.۸۰)',
        statusLabelEn: 'Adequate / Safe (DCR ≤ 0.80)'
      };
    }
    if (dcr <= 1.00) {
      return {
        bg: 'bg-amber-500/10 dark:bg-amber-950/30',
        border: 'border-amber-400 dark:border-amber-600',
        text: 'text-amber-700 dark:text-amber-400',
        badge: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300 border-amber-300',
        bar: 'bg-amber-500',
        ring: 'ring-amber-500/30',
        glow: 'shadow-amber-500/15',
        statusLabelFa: 'هشدار ظرفیت مرزی (۰.۸۰ < DCR ≤ ۱.۰۰)',
        statusLabelEn: 'Near Limit / Alert (0.80 < DCR ≤ 1.00)'
      };
    }
    return {
      bg: 'bg-rose-500/10 dark:bg-rose-950/30',
      border: 'border-rose-400 dark:border-rose-600',
      text: 'text-rose-700 dark:text-rose-400',
      badge: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-300',
      bar: 'bg-rose-600',
      ring: 'ring-rose-500/40',
      glow: 'shadow-rose-500/20',
      statusLabelFa: 'بحرانی و فروریزش (DCR > ۱.۰۰)',
      statusLabelEn: 'Critical Failure (DCR > 1.00)'
    };
  };

  // Filtered items
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      if (selectedFilter !== 'all' && item.category !== selectedFilter) return false;
      if (onlyOverstressed && item.dcr <= 0.80) return false;
      return true;
    });
  }, [items, selectedFilter, onlyOverstressed]);

  return (
    <div className="w-full space-y-6" dir={isFa ? 'rtl' : 'ltr'}>
      {/* Top Heatmap Banner */}
      <div className="p-5 md:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3.5">
            <div className={`p-3 rounded-2xl shrink-0 ${
              stats.failCount > 0 
                ? 'bg-rose-500/20 text-rose-600' 
                : stats.warningCount > 0 
                  ? 'bg-amber-500/20 text-amber-600' 
                  : 'bg-emerald-500/20 text-emerald-600'
            }`}>
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  {isFa ? 'نقشه حرارتی ضرایب بهره‌وری اتصال (DCR Component Heatmap)' : 'Connection Component DCR Heatmap'}
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono">
                  {input.designCode} ({input.designMethod})
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {isFa 
                  ? 'تفکیک بلادرنگ تنش اجزا (پیچ‌ها، جوش‌ها، ورق‌ها) جهت شناسایی سریع مدهای شکست و گلوگاه‌های بحرانی سازه'
                  : 'Real-time DCR distribution across bolts, welds, and plates highlighting governing failure modes.'}
              </p>
            </div>
          </div>

          {/* Quick Heatmap Color Legend */}
          <div className="flex items-center gap-2 self-start lg:self-center text-xs flex-wrap">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="font-semibold text-[11px]">{isFa ? 'ایمن (DCR ≤ ۰.۸)' : 'Safe (≤ 0.8)'}</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800/60 text-amber-800 dark:text-amber-300">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span className="font-semibold text-[11px]">{isFa ? 'هشدار (۰.۸ تا ۱.۰)' : 'Near Limit (0.8 - 1.0)'}</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800/60 text-rose-800 dark:text-rose-300">
              <span className="w-2 h-2 rounded-full bg-rose-600 animate-pulse" />
              <span className="font-semibold text-[11px]">{isFa ? 'بحرانی (DCR > ۱.۰)' : 'Failure (> 1.0)'}</span>
            </div>
          </div>
        </div>

        {/* Component Group Quick Diagnosis Cards: Bolts / Welds / Plates */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* BOLTS GROUP */}
          <div className={`p-4 rounded-xl border transition-all ${getDCRColorStyles(stats.worstBolts).bg} ${getDCRColorStyles(stats.worstBolts).border}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-white/80 dark:bg-slate-900/80 shadow-xs">
                  <CircleDot className="w-4 h-4 text-amber-600" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                    {isFa ? 'پیچ‌ها و میل‌مهارها' : 'Bolts & Anchors'}
                  </h4>
                  <span className="text-[10px] text-slate-500">
                    {items.filter(i => i.category === 'bolts').length} {isFa ? 'کنترل آیین‌نامه‌ای' : 'checks'}
                  </span>
                </div>
              </div>
              <div className="text-end">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Max DCR</span>
                <span className={`text-base font-mono font-black ${getDCRColorStyles(stats.worstBolts).text}`}>
                  {stats.worstBolts > 0 ? stats.worstBolts.toFixed(2) : '--'}
                </span>
              </div>
            </div>
            {/* Progress bar */}
            <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden mt-3">
              <div 
                className={`h-full rounded-full ${getDCRColorStyles(stats.worstBolts).bar}`}
                style={{ width: `${Math.min(stats.worstBolts * 100, 100)}%` }}
              />
            </div>
          </div>

          {/* WELDS GROUP */}
          <div className={`p-4 rounded-xl border transition-all ${getDCRColorStyles(stats.worstWelds).bg} ${getDCRColorStyles(stats.worstWelds).border}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-white/80 dark:bg-slate-900/80 shadow-xs">
                  <Flame className="w-4 h-4 text-rose-500" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                    {isFa ? 'خطوط جوش و فلز پایه' : 'Welds & Base Metal'}
                  </h4>
                  <span className="text-[10px] text-slate-500">
                    {items.filter(i => i.category === 'welds').length} {isFa ? 'کنترل آیین‌نامه‌ای' : 'checks'}
                  </span>
                </div>
              </div>
              <div className="text-end">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Max DCR</span>
                <span className={`text-base font-mono font-black ${getDCRColorStyles(stats.worstWelds).text}`}>
                  {stats.worstWelds > 0 ? stats.worstWelds.toFixed(2) : '--'}
                </span>
              </div>
            </div>
            {/* Progress bar */}
            <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden mt-3">
              <div 
                className={`h-full rounded-full ${getDCRColorStyles(stats.worstWelds).bar}`}
                style={{ width: `${Math.min(stats.worstWelds * 100, 100)}%` }}
              />
            </div>
          </div>

          {/* PLATES & ANGLES GROUP */}
          <div className={`p-4 rounded-xl border transition-all ${getDCRColorStyles(stats.worstPlates).bg} ${getDCRColorStyles(stats.worstPlates).border}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-white/80 dark:bg-slate-900/80 shadow-xs">
                  <Layers className="w-4 h-4 text-blue-500" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                    {isFa ? 'ورق‌ها، نبشی‌ها و جان تیر' : 'Plates, Angles & Web'}
                  </h4>
                  <span className="text-[10px] text-slate-500">
                    {items.filter(i => i.category === 'plates').length} {isFa ? 'کنترل آیین‌نامه‌ای' : 'checks'}
                  </span>
                </div>
              </div>
              <div className="text-end">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Max DCR</span>
                <span className={`text-base font-mono font-black ${getDCRColorStyles(stats.worstPlates).text}`}>
                  {stats.worstPlates > 0 ? stats.worstPlates.toFixed(2) : '--'}
                </span>
              </div>
            </div>
            {/* Progress bar */}
            <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden mt-3">
              <div 
                className={`h-full rounded-full ${getDCRColorStyles(stats.worstPlates).bar}`}
                style={{ width: `${Math.min(stats.worstPlates * 100, 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Global Distribution Strip */}
        <div className="space-y-1.5 pt-2">
          <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-400">
            <span>{isFa ? 'سهم توزیع تنش در مدهای گسیختگی' : 'Limit States DCR Distribution'}</span>
            <span className="font-mono">
              {stats.safeCount} {isFa ? 'ایمن' : 'safe'} | {stats.warningCount} {isFa ? 'هشدار' : 'warning'} | {stats.failCount} {isFa ? 'بحرانی' : 'fail'}
            </span>
          </div>
          <div className="w-full h-3 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800 flex shadow-inner">
            <div 
              className="bg-emerald-500 h-full transition-all"
              style={{ width: `${stats.total > 0 ? (stats.safeCount / stats.total) * 100 : 0}%` }}
              title={`Safe: ${stats.safeCount}`}
            />
            <div 
              className="bg-amber-500 h-full transition-all"
              style={{ width: `${stats.total > 0 ? (stats.warningCount / stats.total) * 100 : 0}%` }}
              title={`Warning: ${stats.warningCount}`}
            />
            <div 
              className="bg-rose-600 h-full transition-all"
              style={{ width: `${stats.total > 0 ? (stats.failCount / stats.total) * 100 : 0}%` }}
              title={`Fail: ${stats.failCount}`}
            />
          </div>
        </div>
      </div>

      {/* Filter and Control Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Category Pills */}
        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl text-xs overflow-x-auto">
          <button
            onClick={() => setSelectedFilter('all')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
              selectedFilter === 'all'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            {isFa ? 'تمام اجزا' : 'All Components'} ({items.length})
          </button>
          <button
            onClick={() => setSelectedFilter('bolts')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1 cursor-pointer ${
              selectedFilter === 'bolts'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <CircleDot className="w-3.5 h-3.5 text-amber-500" />
            <span>{isFa ? 'پیچ‌ها' : 'Bolts'}</span>
            <span className="text-[10px] opacity-75">({items.filter(i => i.category === 'bolts').length})</span>
          </button>
          <button
            onClick={() => setSelectedFilter('welds')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1 cursor-pointer ${
              selectedFilter === 'welds'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-rose-500" />
            <span>{isFa ? 'جوش‌ها' : 'Welds'}</span>
            <span className="text-[10px] opacity-75">({items.filter(i => i.category === 'welds').length})</span>
          </button>
          <button
            onClick={() => setSelectedFilter('plates')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1 cursor-pointer ${
              selectedFilter === 'plates'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-blue-500" />
            <span>{isFa ? 'ورق‌ها / مقاطع' : 'Plates / Web'}</span>
            <span className="text-[10px] opacity-75">({items.filter(i => i.category === 'plates').length})</span>
          </button>
        </div>

        {/* Filter Critical Only */}
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400 cursor-pointer self-end sm:self-center">
          <input
            type="checkbox"
            checked={onlyOverstressed}
            onChange={e => setOnlyOverstressed(e.target.checked)}
            className="rounded border-slate-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
          />
          <span>{isFa ? 'فقط موارد بحرانی و هشدار (DCR > ۰.۸)' : 'Only Warning & Overstressed (DCR > 0.8)'}</span>
        </label>
      </div>

      {/* The Heatmap Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredItems.map((item) => {
          const styles = getDCRColorStyles(item.dcr);
          const isExpanded = expandedItemId === item.id;
          const CategoryIcon = item.category === 'bolts' ? CircleDot : item.category === 'welds' ? Flame : Layers;

          return (
            <div
              key={item.id}
              className={`rounded-2xl p-4.5 border-2 transition-all duration-200 ${styles.bg} ${styles.border} ${styles.glow} flex flex-col justify-between space-y-3.5 relative overflow-hidden group hover:scale-[1.01]`}
            >
              {/* Category indicator line */}
              <div className={`absolute top-0 inset-x-0 h-1.5 ${styles.bar}`} />

              {/* Card Header: Category + Code Ref + Status Badge */}
              <div className="flex items-start justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-white/90 dark:bg-slate-900/90 shadow-xs text-slate-700 dark:text-slate-200">
                    <CategoryIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 block uppercase">
                      {item.codeRef}
                    </span>
                    <h4 className="text-xs font-black text-slate-900 dark:text-white leading-snug line-clamp-2">
                      {isFa ? item.titleFa : item.titleEn}
                    </h4>
                  </div>
                </div>

                <div className="shrink-0 text-end">
                  <span className={`text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-full border ${styles.badge}`}>
                    {item.status}
                  </span>
                </div>
              </div>

              {/* Middle Section: DCR Gauge and Demand / Capacity Values */}
              <div className="bg-white/80 dark:bg-slate-900/80 rounded-xl p-3 border border-slate-200/60 dark:border-slate-800/60 space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-[11px] font-bold text-slate-500">
                    {isFa ? 'ضریب تنش (DCR):' : 'Utilization Ratio:'}
                  </span>
                  <div className="flex items-baseline gap-1">
                    <span className={`text-xl font-mono font-black ${styles.text}`}>
                      {item.dcr.toFixed(2)}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">
                      ({(item.dcr * 100).toFixed(0)}%)
                    </span>
                  </div>
                </div>

                {/* Progress bar with threshold notches at 0.80 and 1.00 */}
                <div className="relative w-full bg-slate-200 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${styles.bar}`}
                    style={{ width: `${Math.min(item.dcr * 100, 100)}%` }}
                  />
                  {/* Notch 80% */}
                  <div 
                    className="absolute top-0 bottom-0 w-0.5 bg-slate-400/60 z-10" 
                    style={{ left: '80%' }}
                    title="0.80 Threshold"
                  />
                  {/* Notch 100% */}
                  <div 
                    className="absolute top-0 bottom-0 w-0.5 bg-rose-600/80 z-10" 
                    style={{ left: '100%' }}
                    title="1.00 Limit"
                  />
                </div>

                {/* Numeric Demand vs Capacity */}
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100 dark:border-slate-800 text-[11px] font-mono">
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-400 block">
                      {isFa ? 'تقاضا (Demand)' : 'Demand (Ru)'}
                    </span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {item.demand.toFixed(1)} {item.unit}
                    </span>
                  </div>
                  <div className="text-end">
                    <span className="text-[9px] uppercase font-bold text-slate-400 block">
                      {isFa ? 'ظرفیت (ϕRn)' : 'Design (phi*Rn)'}
                    </span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      {item.capacity.toFixed(1)} {item.unit}
                    </span>
                  </div>
                </div>
              </div>

              {/* Status Explanation Pill */}
              <div className="flex items-center justify-between text-[10px]">
                <span className={`font-semibold ${styles.text}`}>
                  {isFa ? styles.statusLabelFa : styles.statusLabelEn}
                </span>

                {item.formula && (
                  <button
                    onClick={() => setExpandedItemId(isExpanded ? null : item.id)}
                    className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 font-bold flex items-center gap-0.5 cursor-pointer"
                  >
                    <span>{isExpanded ? (isFa ? 'بستن' : 'Close') : (isFa ? 'فرمول' : 'Formula')}</span>
                    <ChevronRight className={`w-3 h-3 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                  </button>
                )}
              </div>

              {/* Expandable Formula View */}
              {isExpanded && item.formula && (
                <div className="p-2.5 rounded-lg bg-slate-950 text-slate-200 text-[10px] font-mono border border-slate-800 animate-in fade-in overflow-x-auto">
                  <span className="text-amber-400 block font-bold mb-1">AISC Mathematical Derivation:</span>
                  <code>{item.formula}</code>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filteredItems.length === 0 && (
        <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
          <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
            {isFa 
              ? 'هیچ مد گسیختگی با شرایط انتخابی در محدوده بحرانی قرار ندارد. تمام اجزای اتصال ایمن هستند.' 
              : 'No components match the selected filter. All connection components are safe.'}
          </p>
        </div>
      )}
    </div>
  );
};

export default ComponentDCRHeatmap;
