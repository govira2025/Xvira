import React, { useState, useEffect } from 'react';
import { 
  ForceUnit, 
  StressUnit, 
  MomentUnit, 
  FORCE_UNITS_CATALOG, 
  STRESS_UNITS_CATALOG, 
  MOMENT_UNITS_CATALOG,
  FORCE_TO_KN,
  MOMENT_TO_KNM,
  STRESS_TO_MPA
} from '../../utils/engineeringUnits';

export interface UnitSelectorFieldProps {
  label: string;
  value?: number; // Value in selected unit (backward compatibility)
  canonicalValue?: number; // Canonical value (kN for force, kN·m for moment, MPa for stress)
  onValueChange?: (val: number) => void;
  onCanonicalChange?: (canonicalVal: number) => void;
  selectedUnit: string;
  onUnitChange: (unit: string) => void;
  type: 'force' | 'stress' | 'moment';
  lang?: string;
  placeholder?: string;
  step?: string;
  min?: number;
  className?: string;
  allowNegative?: boolean;
  unitLabel?: string;
  layout?: 'stacked' | 'inline';
}

function getUnitFactor(type: 'force' | 'stress' | 'moment', unit: string): number {
  if (type === 'force') {
    return FORCE_TO_KN[unit as ForceUnit] || 1.0;
  }
  if (type === 'moment') {
    return MOMENT_TO_KNM[unit as MomentUnit] || 1.0;
  }
  return STRESS_TO_MPA[unit as StressUnit] || 1.0;
}

export const UnitSelectorField: React.FC<UnitSelectorFieldProps> = ({
  label,
  value,
  canonicalValue,
  onValueChange,
  onCanonicalChange,
  selectedUnit,
  onUnitChange,
  type,
  lang = 'fa',
  placeholder = '0',
  className = '',
  allowNegative = false,
  unitLabel,
  layout = 'stacked'
}) => {
  const isFa = lang === 'fa' || lang === 'ar' || lang === 'ku';

  const catalog = type === 'force' 
    ? FORCE_UNITS_CATALOG 
    : type === 'stress' 
      ? STRESS_UNITS_CATALOG 
      : MOMENT_UNITS_CATALOG;

  const factor = getUnitFactor(type, selectedUnit);
  const [isFocused, setIsFocused] = useState(false);

  // Helper to format numeric values cleanly without scientific notation or trailing floating noise
  const formatValue = (num: number | undefined): string => {
    if (num === undefined || num === null || isNaN(num) || num === 0) return '';
    const rounded = Number(num.toFixed(3));
    return rounded.toString();
  };

  // Compute the current target value in the selected unit
  const computeDisplayValue = (): number => {
    if (canonicalValue !== undefined) {
      return factor > 0 ? canonicalValue / factor : 0;
    }
    return value ?? 0;
  };

  // Local string buffer to isolate user typing from external store round-trips
  const [localStr, setLocalStr] = useState<string>(() => formatValue(computeDisplayValue()));

  // Synchronize local string only when NOT focused (e.g. external store updates, presets, undo/redo)
  useEffect(() => {
    if (!isFocused) {
      const currentVal = computeDisplayValue();
      setLocalStr(formatValue(currentVal));
    }
  }, [canonicalValue, value, factor, isFocused]);

  // Handle unit change: convert local buffer symmetrically
  const handleUnitChange = (newUnit: string) => {
    onUnitChange(newUnit);
    const newFactor = getUnitFactor(type, newUnit);

    if (canonicalValue !== undefined) {
      const converted = newFactor > 0 ? canonicalValue / newFactor : 0;
      setLocalStr(formatValue(converted));
    } else if (value !== undefined) {
      const oldFactor = factor;
      const canonical = value * oldFactor;
      const converted = newFactor > 0 ? canonical / newFactor : 0;
      setLocalStr(formatValue(converted));
      onValueChange?.(Number(converted.toFixed(3)));
    }
  };

  // Handle numeric text input changes with zero jumping or cursor jumps
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let raw = e.target.value;

    // Normalize Persian/Arabic digits to English digits
    raw = raw.replace(/[۰-۹]/g, d => '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(d)]);
    // Replace comma with dot
    raw = raw.replace(',', '.');

    // Filter characters
    const validPattern = allowNegative ? /^-?\d*\.?\d*$/ : /^\d*\.?\d*$/;
    if (raw !== '' && !validPattern.test(raw)) {
      return;
    }

    setLocalStr(raw);

    if (raw === '' || raw === '-' || raw === '.') {
      if (canonicalValue !== undefined && onCanonicalChange) {
        onCanonicalChange(0);
      } else if (onValueChange) {
        onValueChange(0);
      }
      return;
    }

    const parsed = parseFloat(raw);
    if (!isNaN(parsed)) {
      if (canonicalValue !== undefined && onCanonicalChange) {
        const canonical = parsed * factor;
        onCanonicalChange(Number(canonical.toFixed(4)));
      } else if (onValueChange) {
        onValueChange(parsed);
      }
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    const parsed = parseFloat(localStr);
    if (isNaN(parsed) || localStr.trim() === '' || localStr === '-') {
      setLocalStr('');
      if (canonicalValue !== undefined && onCanonicalChange) {
        onCanonicalChange(0);
      } else if (onValueChange) {
        onValueChange(0);
      }
    } else {
      setLocalStr(parsed.toString());
    }
  };

  if (layout === 'inline') {
    return (
      <div className={`space-y-1.5 ${className}`}>
        {label && (
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            {label}
          </label>
        )}
        <div className="relative flex items-center rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 focus-within:ring-2 focus-within:ring-amber-500/30 focus-within:border-amber-500 transition-all shadow-2xs">
          <input
            type="text"
            inputMode="decimal"
            value={localStr}
            onChange={handleChange}
            onFocus={() => setIsFocused(true)}
            onBlur={handleBlur}
            placeholder={placeholder}
            className="w-full px-3 py-2 bg-transparent text-base font-mono font-bold text-left dir-ltr text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          <div className="border-s border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/80 rounded-e-xl shrink-0 px-1 py-1">
            <select
              value={selectedUnit}
              onChange={(e) => handleUnitChange(e.target.value)}
              className="bg-transparent text-xs font-bold text-amber-600 dark:text-amber-400 focus:outline-none cursor-pointer py-1 px-1.5"
              title={isFa ? 'تغییر یکا' : 'Change Unit'}
            >
              {catalog.map((unit) => (
                <option 
                  key={unit.value} 
                  value={unit.value} 
                  className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                >
                  {unit.symbol} {isFa ? `(${unit.labelFa.split(' ')[0]})` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    );
  }

  // Default: Two-Row Stacked Layout (Full-Width Numeric Input on Row 1, Unit Selector on Row 2)
  return (
    <div className={`space-y-2 ${className}`}>
      {label && (
        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
          {label}
        </label>
      )}

      {/* Row 1: Full-Width Numeric Input */}
      <div className="w-full">
        <input
          type="text"
          inputMode="decimal"
          value={localStr}
          onChange={handleChange}
          onFocus={() => setIsFocused(true)}
          onBlur={handleBlur}
          placeholder={placeholder}
          className="w-full h-11 px-3 text-lg font-mono font-bold text-left dir-ltr bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all shadow-2xs"
        />
      </div>

      {/* Row 2: Full-Width Unit Selector */}
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
          {unitLabel || (isFa ? 'انتخاب یکا:' : 'Unit:')}
        </span>
        <select
          value={selectedUnit}
          onChange={(e) => handleUnitChange(e.target.value)}
          className="w-full h-9 px-2 text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer shadow-2xs transition"
          title={isFa ? 'تغییر یکا' : 'Change Unit'}
        >
          {catalog.map((unit) => (
            <option 
              key={unit.value} 
              value={unit.value} 
              className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
            >
              {unit.symbol} — {isFa ? unit.labelFa : unit.labelEn}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};
