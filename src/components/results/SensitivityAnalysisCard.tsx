/**
 * SensitivityAnalysisCard.tsx
 *
 * Interactive Sensitivity Analysis Engine & Line Chart Visualizer for Xvira PRO.
 * Allows structural engineers to examine how varying a single design variable
 * (Weld size, Bolt pitch, Bolt rows, Bolt diameter, Plate thickness, Shear demand)
 * affects the overall connection Demand-to-Capacity Ratio (DCR).
 */

import React, { useState, useMemo } from 'react';
import { CalcInput, CalcResult, Language } from '../../types';
import { calculateConnection } from '../../calculator';
import { 
  TrendingUp, 
  TrendingDown, 
  Sliders, 
  Activity, 
  Info, 
  CheckCircle2, 
  AlertTriangle,
  RotateCcw,
  Zap,
  Target
} from 'lucide-react';

export interface SensitivityAnalysisCardProps {
  input: CalcInput;
  currentResult: CalcResult;
  lang?: Language;
  onApplyVariableValue?: (variableKey: string, newValue: any) => void;
}

export type SensitivityVariable = 
  | 'weldSize' 
  | 'boltSpacing' 
  | 'boltRows' 
  | 'boltDiameter' 
  | 'plateThickness' 
  | 'shearForce';

interface VariableDefinition {
  id: SensitivityVariable;
  nameFa: string;
  nameEn: string;
  unit: string;
  descriptionFa: string;
  descriptionEn: string;
  applicable: (inp: CalcInput) => boolean;
  getCurrentValue: (inp: CalcInput) => number;
  generateRange: (inp: CalcInput) => { value: number; label: string }[];
  applyValue: (inp: CalcInput, val: number) => CalcInput;
}

export const SensitivityAnalysisCard: React.FC<SensitivityAnalysisCardProps> = ({
  input,
  currentResult,
  lang = 'fa',
  onApplyVariableValue
}) => {
  const isFa = lang === 'fa' || lang === 'ar';

  const isWelded = input.fasteningMethod === 'welded' || (input.weldSize && input.weldSize > 0);
  const isBolted = input.fasteningMethod === 'bolted' || (input.boltRows && input.boltRows > 0);

  // Available Sensitivity Variables definition
  const variableDefinitions: VariableDefinition[] = useMemo(() => [
    {
      id: 'weldSize',
      nameFa: 'بُعد جوش گوشه (Weld Leg Size)',
      nameEn: 'Fillet Weld Leg Size',
      unit: 'mm',
      descriptionFa: 'بررسی اثر تغییر سایز جوش بر ضریب بهره‌وری DCR',
      descriptionEn: 'Evaluates the impact of weld leg size on connection DCR',
      applicable: (inp) => Boolean(inp.fasteningMethod === 'welded' || (inp.weldSize && inp.weldSize > 0)),
      getCurrentValue: (inp) => inp.weldSize || 6,
      generateRange: (inp) => {
        const cur = inp.weldSize || 6;
        const vals = [3, 4, 5, 6, 7, 8, 9, 10, 12, 14];
        if (!vals.includes(cur)) vals.push(cur);
        vals.sort((a, b) => a - b);
        return vals.map(v => ({ value: v, label: `${v} mm` }));
      },
      applyValue: (inp, val) => {
        const clone = JSON.parse(JSON.stringify(inp));
        clone.weldSize = val;
        clone.filletWeldSize = val;
        return clone;
      }
    },
    {
      id: 'boltSpacing',
      nameFa: 'گام پیچ‌ها (Bolt Pitch/Spacing)',
      nameEn: 'Bolt Spacing / Pitch',
      unit: 'mm',
      descriptionFa: 'بررسی اثر تغییر فاصله بین سوراخ‌های پیچ بر لهیدگی و پارگی',
      descriptionEn: 'Evaluates the impact of bolt pitch on hole bearing and tearout',
      applicable: (inp) => Boolean(inp.fasteningMethod === 'bolted' || (inp.boltRows && inp.boltRows > 1)),
      getCurrentValue: (inp) => inp.boltSpacing || 70,
      generateRange: (inp) => {
        const cur = inp.boltSpacing || 70;
        const vals = [45, 50, 60, 70, 80, 90, 100, 110, 120];
        if (!vals.includes(cur)) vals.push(cur);
        vals.sort((a, b) => a - b);
        return vals.map(v => ({ value: v, label: `${v} mm` }));
      },
      applyValue: (inp, val) => {
        const clone = JSON.parse(JSON.stringify(inp));
        clone.boltSpacing = val;
        clone.spacingMode = 'manual';
        return clone;
      }
    },
    {
      id: 'boltRows',
      nameFa: 'تعداد ردیف پیچ‌ها (Bolt Rows)',
      nameEn: 'Bolt Rows Count',
      unit: 'rows',
      descriptionFa: 'تغییر ردیف‌های قائم پیچ‌ها و بررسی ظرفیت کل اتصال',
      descriptionEn: 'Varies the vertical bolt rows and tracks overall connection capacity',
      applicable: (inp) => Boolean(inp.fasteningMethod === 'bolted'),
      getCurrentValue: (inp) => inp.boltRows || 3,
      generateRange: (inp) => {
        const vals = [1, 2, 3, 4, 5, 6];
        return vals.map(v => ({ value: v, label: `${v} ${isFa ? 'ردیف' : 'rows'}` }));
      },
      applyValue: (inp, val) => {
        const clone = JSON.parse(JSON.stringify(inp));
        clone.boltRows = val;
        return clone;
      }
    },
    {
      id: 'boltDiameter',
      nameFa: 'قطر پیچ (Bolt Diameter)',
      nameEn: 'Bolt Diameter',
      unit: 'mm',
      descriptionFa: 'اثر سایز پیچ‌های استاندارد (M16 تا M30) بر برش و لهیدگی',
      descriptionEn: 'Standard bolt diameters (M16 to M30) impact on shear & bearing',
      applicable: (inp) => Boolean(inp.fasteningMethod === 'bolted'),
      getCurrentValue: (inp) => inp.bolt?.diameter || 16,
      generateRange: (inp) => {
        const vals = [16, 20, 22, 24, 27, 30];
        return vals.map(v => ({ value: v, label: `M${v}` }));
      },
      applyValue: (inp, val) => {
        const clone = JSON.parse(JSON.stringify(inp));
        clone.boltDiameter = val;
        if (clone.bolt) {
          clone.bolt.diameter = val;
          clone.bolt.area = (Math.PI * val * val) / 4;
        }
        return clone;
      }
    },
    {
      id: 'plateThickness',
      nameFa: 'ضخامت ورق/نبشی (Plate Thickness)',
      nameEn: 'Plate / Angle Thickness',
      unit: 'mm',
      descriptionFa: 'بررسی ضخامت المان متصل‌کننده بر تسلیم، برش قالبی و لهیدگی',
      descriptionEn: 'Connecting plate/angle thickness impact on yielding, rupture & bearing',
      applicable: () => true,
      getCurrentValue: (inp) => {
        const isAngle = inp.connectionFamily === 'double_angle' || inp.connectionFamily === 'seated';
        return isAngle ? (inp.angleProfile?.tw || 8) : (inp.plateProfile?.tw || 10);
      },
      generateRange: (inp) => {
        const vals = [6, 8, 10, 12, 14, 16, 20, 25];
        return vals.map(v => ({ value: v, label: `${v} mm` }));
      },
      applyValue: (inp, val) => {
        const clone = JSON.parse(JSON.stringify(inp));
        const isAngle = inp.connectionFamily === 'double_angle' || inp.connectionFamily === 'seated';
        if (isAngle && clone.angleProfile) {
          clone.angleProfile = { ...clone.angleProfile, tw: val, tf: val, t: val };
        } else if (clone.plateProfile) {
          clone.plateProfile = { ...clone.plateProfile, tw: val, tf: val, t: val };
        }
        clone.angleThickness = val;
        clone.plateThickness = val;
        return clone;
      }
    },
    {
      id: 'shearForce',
      nameFa: 'نیروی برشی طراحی (Factored Shear Vu)',
      nameEn: 'Factored Shear Force (Vu)',
      unit: 'kN',
      descriptionFa: 'رفتار اتصال تحت افزایش یا کاهش بار برشی طراحی (Vu)',
      descriptionEn: 'Joint behavior under scaled factored design shear forces',
      applicable: () => true,
      getCurrentValue: (inp) => Math.max(10, Math.abs(Number(inp.shearForce) || 100)),
      generateRange: (inp) => {
        const base = Math.max(10, Math.abs(Number(inp.shearForce) || 100));
        const factors = [0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0];
        return factors.map(f => {
          const val = Math.round(base * f);
          return { value: val, label: `${val} kN (${(f * 100).toFixed(0)}%)` };
        });
      },
      applyValue: (inp, val) => {
        const clone = JSON.parse(JSON.stringify(inp));
        clone.shearForce = val;
        return clone;
      }
    }
  ], [isFa]);

  // Available options based on current connection type
  const availableVars = variableDefinitions.filter(v => v.applicable(input));
  const [selectedVarId, setSelectedVarId] = useState<SensitivityVariable>(
    availableVars[0]?.id || 'shearForce'
  );

  const selectedDef = availableVars.find(v => v.id === selectedVarId) || availableVars[0];
  const currentValue = selectedDef.getCurrentValue(input);

  // Compute curve data points: (x, DCR)
  const curvePoints = useMemo(() => {
    const range = selectedDef.generateRange(input);
    return range.map(pt => {
      const simInput = selectedDef.applyValue(input, pt.value);
      let dcr = 0;
      let isPass = false;
      let governing = '';
      try {
        const simResult = calculateConnection(simInput, lang);
        dcr = simResult.utilization || 0;
        isPass = simResult.isPass && dcr <= 1.00;
        governing = simResult.criticalFailureMode || '';
      } catch (err) {
        dcr = 1.5;
        isPass = false;
      }
      return {
        x: pt.value,
        label: pt.label,
        dcr: Number(dcr.toFixed(3)),
        isPass,
        governing,
        isCurrent: pt.value === currentValue
      };
    });
  }, [selectedDef, input, lang, currentValue]);

  // Hover state for interactive tooltips
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // Chart Geometry & Scaling
  const width = 680;
  const height = 260;
  const padLeft = 55;
  const padRight = 35;
  const padTop = 30;
  const padBottom = 45;

  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const minDCR = 0.0;
  const maxDCRValue = Math.max(1.25, ...curvePoints.map(p => p.dcr));
  const maxDCR = Math.min(2.5, Math.ceil(maxDCRValue * 5) / 5); // round up to nearest 0.2

  const xCoords = curvePoints.map((_, i) => {
    if (curvePoints.length <= 1) return padLeft + chartW / 2;
    return padLeft + (i / (curvePoints.length - 1)) * chartW;
  });

  const getY = (dcr: number) => {
    const clamped = Math.max(0, Math.min(maxDCR, dcr));
    return padTop + chartH - ((clamped - minDCR) / (maxDCR - minDCR)) * chartH;
  };

  // SVG Path for DCR curve
  const pathD = curvePoints.reduce((acc, pt, idx) => {
    const x = xCoords[idx];
    const y = getY(pt.dcr);
    return idx === 0 ? `M ${x},${y}` : `${acc} L ${x},${y}`;
  }, '');

  // Optimal zone (0.75 to 0.90) and limit line (1.00) coordinates
  const yDcr100 = getY(1.00);
  const yDcr090 = getY(0.90);
  const yDcr075 = getY(0.75);

  // Rate of change (sensitivity gradient)
  const sensitivityRate = useMemo(() => {
    if (curvePoints.length < 2) return 0;
    const first = curvePoints[0];
    const last = curvePoints[curvePoints.length - 1];
    const deltaX = last.x - first.x;
    const deltaDCR = last.dcr - first.dcr;
    return deltaX !== 0 ? (deltaDCR / deltaX) : 0;
  }, [curvePoints]);

  // Minimum required value to pass (DCR <= 1.00)
  const passingPoints = curvePoints.filter(p => p.dcr <= 1.00);
  const breakEvenPoint = passingPoints.length > 0 ? passingPoints[0] : null;

  const activePoint = hoveredIndex !== null ? curvePoints[hoveredIndex] : curvePoints.find(p => p.isCurrent) || curvePoints[0];

  return (
    <div className="w-full space-y-4" dir={isFa ? 'rtl' : 'ltr'}>
      {/* Header Card with Selector */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-amber-500/20 to-amber-600/30 text-amber-600 dark:text-amber-400">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span>{isFa ? 'تحلیل حساسیت پارامتریک اتصال (Sensitivity Analysis)' : 'Parametric Sensitivity Analysis'}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300">
                {isFa ? 'تک‌متغیره' : 'Single Variable Curve'}
              </span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {isFa 
                ? 'رصد بلادرنگ حساسیت DCR نسبت به تغییر ابعاد، بعد جوش، گام پیچ یا تقاضای بار برشی' 
                : 'Real-time curve showing the sensitivity of overall DCR to varying parameters.'}
            </p>
          </div>
        </div>

        {/* Parameter Selector Dropdown */}
        <div className="flex items-center gap-2 self-start md:self-center">
          <span className="text-xs font-semibold text-slate-500 shrink-0">
            {isFa ? 'پارامتر متغیر:' : 'Variable:'}
          </span>
          <select
            value={selectedVarId}
            onChange={e => {
              setSelectedVarId(e.target.value as SensitivityVariable);
              setHoveredIndex(null);
            }}
            className="text-xs font-bold px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
          >
            {availableVars.map(v => (
              <option key={v.id} value={v.id}>
                {isFa ? v.nameFa : v.nameEn}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Chart Card */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        {/* Metric Badges Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-0.5">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">
              {isFa ? 'مقدار فعلی پروژه' : 'Current Value'}
            </span>
            <div className="font-mono text-sm font-black text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
              <span>{currentValue} {selectedDef.unit}</span>
              <span className="text-[10px] text-slate-400 font-sans">
                (DCR: {currentResult.utilization.toFixed(2)})
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-0.5">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">
              {isFa ? 'نقطه سربه سر مجاز (DCR ≤ ۱.۰۰)' : 'Break-Even Threshold'}
            </span>
            <div className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
              {breakEvenPoint ? `${breakEvenPoint.label} (DCR: ${breakEvenPoint.dcr.toFixed(2)})` : (isFa ? 'ناممکن در این بازه' : 'Unachievable')}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-0.5">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">
              {isFa ? 'نرخ حساسیت (شیب خط)' : 'Sensitivity Gradient'}
            </span>
            <div className="font-mono text-sm font-bold text-slate-700 dark:text-slate-300">
              {sensitivityRate < 0 ? (
                <span className="text-emerald-600 flex items-center gap-1">
                  <TrendingDown className="w-3.5 h-3.5 inline" />
                  {sensitivityRate.toFixed(4)} / {selectedDef.unit}
                </span>
              ) : (
                <span className="text-rose-500 flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5 inline" />
                  +{sensitivityRate.toFixed(4)} / {selectedDef.unit}
                </span>
              )}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-0.5">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">
              {isFa ? 'نقطه هایلایت‌شده' : 'Highlighted Point'}
            </span>
            <div className="font-mono text-sm font-bold text-slate-800 dark:text-slate-100">
              {activePoint ? `${activePoint.label} ➔ DCR ${activePoint.dcr.toFixed(2)}` : '--'}
            </div>
          </div>
        </div>

        {/* Interactive SVG Line Graph */}
        <div className="relative w-full overflow-x-auto select-none pt-2">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto max-h-[300px] overflow-visible font-sans"
          >
            {/* Grid & Axis Background */}
            <rect
              x={padLeft}
              y={padTop}
              width={chartW}
              height={chartH}
              fill="transparent"
              className="stroke-slate-200 dark:stroke-slate-800"
              strokeWidth="1"
            />

            {/* Optimal Zone Band (0.75 <= DCR <= 0.90) */}
            <rect
              x={padLeft}
              y={yDcr090}
              width={chartW}
              height={Math.max(2, yDcr075 - yDcr090)}
              fill="rgba(16, 185, 129, 0.08)"
            />
            <text
              x={width - padRight - 6}
              y={yDcr090 + 10}
              textAnchor="end"
              className="text-[9px] font-bold fill-emerald-600/70"
            >
              {isFa ? 'محدوده بهینه اقتصادی (۰.۷۵ - ۰.۹۰)' : 'Optimal Design Zone (0.75 - 0.90)'}
            </text>

            {/* Critical Limit Line: DCR = 1.00 (Red Dashed Line) */}
            <line
              x1={padLeft}
              y1={yDcr100}
              x2={width - padRight}
              y2={yDcr100}
              stroke="#f43f5e"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <text
              x={padLeft + 8}
              y={yDcr100 - 4}
              className="text-[10px] font-bold fill-rose-500 font-mono"
            >
              AISC Code Limit: DCR = 1.00
            </text>

            {/* Y-Axis Horizontal Grid Lines & Ticks */}
            {[0.0, 0.25, 0.50, 0.75, 1.00, 1.25, 1.50].filter(v => v <= maxDCR).map(val => {
              const y = getY(val);
              return (
                <g key={val}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="currentColor"
                    className="stroke-slate-200/80 dark:stroke-slate-800/80"
                    strokeWidth="0.75"
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    className="text-[10px] font-mono fill-slate-400"
                  >
                    {val.toFixed(2)}
                  </text>
                </g>
              );
            })}

            {/* X-Axis Vertical Grid Lines & Ticks */}
            {curvePoints.map((pt, idx) => {
              const x = xCoords[idx];
              return (
                <g key={idx}>
                  <line
                    x1={x}
                    y1={padTop}
                    x2={x}
                    y2={padTop + chartH}
                    stroke="currentColor"
                    className="stroke-slate-100 dark:stroke-slate-800/50"
                    strokeWidth="0.75"
                  />
                  <text
                    x={x}
                    y={padTop + chartH + 18}
                    textAnchor="middle"
                    className={`text-[10px] font-mono ${
                      pt.isCurrent 
                        ? 'font-black fill-amber-500' 
                        : 'fill-slate-500 dark:fill-slate-400'
                    }`}
                  >
                    {pt.x}
                  </text>
                </g>
              );
            })}

            {/* Curve Line */}
            <path
              d={pathD}
              fill="none"
              stroke="#f59e0b"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Interactive Data Points */}
            {curvePoints.map((pt, idx) => {
              const x = xCoords[idx];
              const y = getY(pt.dcr);
              const isSelected = hoveredIndex === idx || (hoveredIndex === null && pt.isCurrent);
              const pointColor = pt.dcr <= 0.80 ? '#10b981' : pt.dcr <= 1.00 ? '#f59e0b' : '#f43f5e';

              return (
                <g
                  key={idx}
                  className="cursor-pointer group"
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                >
                  {/* Invisible Hit Area */}
                  <circle
                    cx={x}
                    cy={y}
                    r="14"
                    fill="transparent"
                  />

                  {/* Pulsating Ring for current design point */}
                  {pt.isCurrent && (
                    <circle
                      cx={x}
                      cy={y}
                      r="10"
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="1.5"
                      className="animate-ping opacity-75"
                    />
                  )}

                  {/* Outer circle */}
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? "6" : "4"}
                    fill={pointColor}
                    stroke="#ffffff"
                    strokeWidth="2"
                    className="transition-all duration-150"
                  />

                  {/* DCR Text above point */}
                  <text
                    x={x}
                    y={y - 10}
                    textAnchor="middle"
                    className={`text-[9px] font-mono font-bold ${
                      pt.dcr <= 0.80 ? 'fill-emerald-600' : pt.dcr <= 1.00 ? 'fill-amber-600' : 'fill-rose-500'
                    }`}
                  >
                    {pt.dcr.toFixed(2)}
                  </text>
                </g>
              );
            })}

            {/* Current Value Vertical Pin Line */}
            {(() => {
              const curIdx = curvePoints.findIndex(p => p.isCurrent);
              if (curIdx === -1) return null;
              const curX = xCoords[curIdx];
              return (
                <line
                  x1={curX}
                  y1={padTop}
                  x2={curX}
                  y2={padTop + chartH}
                  stroke="#f59e0b"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
              );
            })()}
          </svg>
        </div>

        {/* Direct Action Bar: Apply selected parameter value to current design */}
        {activePoint && onApplyVariableValue && activePoint.x !== currentValue && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 flex items-center justify-between gap-3 animate-in fade-in">
            <div className="text-xs">
              <span className="font-bold text-amber-950 dark:text-amber-200">
                {isFa 
                  ? `اعمال مقدار پیشنهادی ${activePoint.label} (DCR = ${activePoint.dcr.toFixed(2)}) بر اتصال فعلی؟`
                  : `Apply candidate value ${activePoint.label} (Projected DCR = ${activePoint.dcr.toFixed(2)}) to current design?`}
              </span>
            </div>
            <button
              onClick={() => onApplyVariableValue(selectedDef.id, activePoint.x)}
              className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs transition-colors shrink-0 flex items-center gap-1 cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{isFa ? 'اعمال بر پروژه' : 'Apply to Model'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default SensitivityAnalysisCard;
