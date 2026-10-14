import React from 'react';
import { ForceUnit, StressUnit, MomentUnit, FORCE_UNITS_CATALOG, STRESS_UNITS_CATALOG, MOMENT_UNITS_CATALOG } from '../../utils/engineeringUnits';

interface UnitSelectorFieldProps {
  label: string;
  value: number;
  selectedUnit: string;
  onValueChange: (val: number) => void;
  onUnitChange: (unit: string) => void;
  type: 'force' | 'stress' | 'moment';
  lang?: string;
  placeholder?: string;
  step?: string;
  min?: number;
  className?: string;
}

export const UnitSelectorField: React.FC<UnitSelectorFieldProps> = ({
  label,
  value,
  selectedUnit,
  onValueChange,
  onUnitChange,
  type,
  lang = 'fa',
  placeholder = '0',
  step = 'any',
  min = 0,
  className = ''
}) => {
  const isFa = lang === 'fa' || lang === 'ar' || lang === 'ku';

  const catalog = type === 'force' 
    ? FORCE_UNITS_CATALOG 
    : type === 'stress' 
      ? STRESS_UNITS_CATALOG 
      : MOMENT_UNITS_CATALOG;

  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-center justify-between">
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          {label}
        </label>
      </div>
      
      <div className="relative flex items-center rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 focus-within:ring-2 focus-within:ring-amber-500/30 focus-within:border-amber-500 transition-all shadow-2xs">
        <input
          type="number"
          value={value === 0 ? '' : value}
          onChange={(e) => {
            const raw = e.target.value;
            const parsed = raw === '' ? 0 : parseFloat(raw);
            onValueChange(isNaN(parsed) ? 0 : parsed);
          }}
          placeholder={placeholder}
          step={step}
          min={min}
          className="w-full px-3 py-2 bg-transparent text-sm font-mono font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
        />

        <div className="border-s border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/80 rounded-e-xl shrink-0 px-1 py-1">
          <select
            value={selectedUnit}
            onChange={(e) => onUnitChange(e.target.value)}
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
};
