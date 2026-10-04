import React, { useState, useEffect } from 'react';
import { AlertCircle } from 'lucide-react';
import { Language } from '../types';
import { validateNumericInput } from '../utils/validationRules';

export interface FormInputProps {
  label?: string;
  value: number | string;
  onChange: (val: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
  className?: string;
  lang?: Language;
  allowNegative?: boolean;
  placeholder?: string;
  helperText?: string;
  autoClampOnBlur?: boolean;
  id?: string;
}

export const FormInput: React.FC<FormInputProps> = ({
  label,
  value,
  onChange,
  min = 1,
  max = 10000,
  step = 1,
  unit,
  disabled = false,
  className = '',
  lang = 'fa',
  allowNegative = false,
  placeholder,
  helperText,
  autoClampOnBlur = true,
  id
}) => {
  const isFa = lang === 'fa';
  const [localStr, setLocalStr] = useState<string>(
    value === undefined || value === null ? '' : String(value)
  );
  const [error, setError] = useState<string | null>(null);

  // Sync with external value changes
  useEffect(() => {
    const strVal = value === undefined || value === null ? '' : String(value);
    setLocalStr(strVal);
    const check = validateNumericInput(value, min, max, allowNegative, lang);
    setError(check.isValid ? null : check.errorMessage || 'مقدار نامعتبر است');
  }, [value, min, max, allowNegative, lang]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setLocalStr(raw);

    // Validate raw string immediately
    const check = validateNumericInput(raw, min, max, allowNegative, lang);
    if (!check.isValid) {
      setError(check.errorMessage || (isFa ? 'مقدار نامعتبر است' : 'Invalid value'));
      // If valid number but out of bounds, we still do not update the store with 0 or negative
      if (check.value > 0) {
        onChange(check.value);
      }
    } else {
      setError(null);
      onChange(check.value);
    }
  };

  const handleBlur = () => {
    const check = validateNumericInput(localStr, min, max, allowNegative, lang);
    if (!check.isValid) {
      if (autoClampOnBlur) {
        // Auto-correct to safe bounds (min or max)
        const parsed = Number(localStr);
        let corrected = min;
        if (!isNaN(parsed) && parsed > max) {
          corrected = max;
        } else if (!isNaN(parsed) && parsed < min) {
          corrected = min;
        }
        setLocalStr(String(corrected));
        setError(null);
        onChange(corrected);
      }
    } else {
      setError(null);
      onChange(check.value);
    }
  };

  const hasError = Boolean(error);

  return (
    <div className={`flex flex-col space-y-1 ${className}`}>
      {label && (
        <div className="flex items-center justify-between">
          <label
            htmlFor={id}
            className={`text-xs font-semibold select-none flex items-center gap-1.5 ${
              hasError
                ? 'text-red-600 dark:text-red-400 font-bold'
                : 'text-slate-700 dark:text-slate-300'
            }`}
          >
            {label}
            {unit && (
              <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono font-normal">
                ({unit})
              </span>
            )}
          </label>
        </div>
      )}

      <div className="relative rounded-lg shadow-2xs">
        <input
          id={id}
          type="number"
          min={min}
          max={max}
          step={step}
          value={localStr}
          onChange={handleChange}
          onBlur={handleBlur}
          disabled={disabled}
          placeholder={placeholder}
          className={`w-full px-3 py-2 text-xs font-mono font-medium rounded-lg transition-all border outline-none ${
            disabled
              ? 'bg-slate-100 dark:bg-slate-900/50 text-slate-400 cursor-not-allowed border-slate-200 dark:border-slate-800'
              : hasError
              ? 'bg-red-50/40 dark:bg-red-950/20 border-red-500 text-red-900 dark:text-red-200 ring-1 ring-red-500 focus:ring-2 focus:ring-red-500'
              : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-slate-400 dark:hover:border-slate-600 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20'
          }`}
        />

        {unit && (
          <div className="absolute inset-y-0 end-0 flex items-center pe-2.5 pointer-events-none text-[11px] font-mono text-slate-400 dark:text-slate-500">
            {unit}
          </div>
        )}
      </div>

      {/* Visual Instant Feedback / Error message */}
      {hasError ? (
        <div className="flex items-center gap-1 text-[11px] font-medium text-red-600 dark:text-red-400 animate-fadeIn">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span className="leading-tight">{error}</span>
        </div>
      ) : helperText ? (
        <p className="text-[10px] text-slate-400 dark:text-slate-500">{helperText}</p>
      ) : null}
    </div>
  );
};
