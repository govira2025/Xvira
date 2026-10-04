import React, { useState, useEffect } from 'react';
import { 
  Coins, RotateCcw, Check, DollarSign, Layers, Wrench, Flame, 
  HelpCircle, Sparkles, Save, ShieldCheck 
} from 'lucide-react';
import { Language } from '../types';
import { 
  CurrencyCode, 
  CurrencyRates, 
  CURRENCIES, 
  getActiveCurrency, 
  setActiveCurrency, 
  getCostRates, 
  saveCostRates, 
  resetCostRatesToDefaults, 
  getCurrencyConfig, 
  formatCurrencyAmount 
} from '../core/currency/currencyManager';

export interface CostRateSettingsProps {
  lang: Language;
  onRatesUpdated?: (rates: CurrencyRates, currency: CurrencyCode) => void;
  compact?: boolean;
}

export const CostRateSettings: React.FC<CostRateSettingsProps> = ({
  lang,
  onRatesUpdated,
  compact = false
}) => {
  const isRTL = lang === 'fa' || lang === 'ar';
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>(() => getActiveCurrency());
  const [rates, setRates] = useState<CurrencyRates>(() => getCostRates(selectedCurrency));
  const [isSaved, setIsSaved] = useState(false);

  // Sync when currency changes
  useEffect(() => {
    const curRates = getCostRates(selectedCurrency);
    setRates(curRates);
  }, [selectedCurrency]);

  // Listen to global currency changes
  useEffect(() => {
    const handleCurrencyChange = (e: any) => {
      if (e.detail?.currency && e.detail.currency !== selectedCurrency) {
        setSelectedCurrency(e.detail.currency);
        setRates(getCostRates(e.detail.currency));
      }
    };
    window.addEventListener('xvira-currency-changed', handleCurrencyChange);
    return () => window.removeEventListener('xvira-currency-changed', handleCurrencyChange);
  }, [selectedCurrency]);

  const handleCurrencySelect = (code: CurrencyCode) => {
    setSelectedCurrency(code);
    setActiveCurrency(code);
    const newRates = getCostRates(code);
    setRates(newRates);
    if (onRatesUpdated) onRatesUpdated(newRates, code);
  };

  const handleRateChange = (field: keyof CurrencyRates, value: number) => {
    const updated = { ...rates, [field]: value };
    if (field === 'weldUnitPricePerMeter') {
      // Keep volumetric rate in sync (~ 200 cm3 per linear meter of standard fillet weld)
      updated.weldUnitPricePerCm3 = Number((value / 400).toFixed(4));
    }
    setRates(updated);
    saveCostRates(selectedCurrency, updated);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 1500);
    if (onRatesUpdated) onRatesUpdated(updated, selectedCurrency);
  };

  const handleBoltPriceChange = (size: string, value: number) => {
    const updated = {
      ...rates,
      boltUnitPrices: {
        ...rates.boltUnitPrices,
        [size]: value
      }
    };
    setRates(updated);
    saveCostRates(selectedCurrency, updated);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 1500);
    if (onRatesUpdated) onRatesUpdated(updated, selectedCurrency);
  };

  const handleResetDefaults = () => {
    const def = resetCostRatesToDefaults(selectedCurrency);
    setRates(def);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 1500);
    if (onRatesUpdated) onRatesUpdated(def, selectedCurrency);
  };

  const curConfig = getCurrencyConfig(selectedCurrency);

  return (
    <div className="space-y-5" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Currency Switcher */}
      <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div>
            <label className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100 text-xs sm:text-sm">
              <Coins className="w-4 h-4 text-amber-500" />
              <span>
                {lang === 'fa' ? 'انتخاب واحد پولی پروژه' : (lang === 'ar' ? 'اختيار العملة للمشروع' : (lang === 'tr' ? 'Proje Para Birimi' : 'Active Project Currency'))}
              </span>
            </label>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {lang === 'fa' 
                ? 'نماد و نرخ‌های محاسباتی تمام جداول متره، نتایج بهینه‌ساز و پیش‌فاکتورها بر این مبنا تنظیم می‌شوند.' 
                : 'Selected currency will govern MTO pricing, cost optimizer calculations, and estimation exports.'}
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-xl">{curConfig.flag}</span>
            <span className="font-mono font-bold text-sm text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20">
              {curConfig.symbol} ({curConfig.code})
            </span>
          </div>
        </div>

        {/* Currency Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => {
            const item = CURRENCIES[code];
            const isSelected = selectedCurrency === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => handleCurrencySelect(code)}
                className={`flex items-center justify-between p-2.5 rounded-xl border transition-all text-xs font-bold cursor-pointer ${
                  isSelected
                    ? 'bg-amber-500/15 border-amber-500 text-amber-800 dark:text-amber-300 ring-2 ring-amber-500/20 shadow-xs'
                    : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-base">{item.flag}</span>
                  <span>{code}</span>
                </div>
                <span className="font-mono text-xs opacity-75">{item.symbol}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Base Cost Rates Section */}
      <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/70 dark:border-slate-800 pb-3">
          <div>
            <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Wrench className="w-4 h-4 text-amber-500" />
              <span>
                {lang === 'fa' ? 'نرخ‌های پایه مصالح و دستمزد کارگاهی' : (lang === 'ar' ? 'الأسعار الأساسية للمواد والعمالة' : (lang === 'tr' ? 'Temel Malzeme ve İşçilik Birim Fiyatları' : 'Base Material & Fabrication Cost Rates'))}
              </span>
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {lang === 'fa' 
                ? 'امکان ویرایش آزادانه نرخ‌ها جهت برآورد مالی دقیق متناسب با بازار روز و شرایط پروژه' 
                : 'Freely adjust local workshop rates for precise project budgeting and optimization.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {isSaved && (
              <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 bg-emerald-500/10 px-2 py-0.5 rounded">
                <Check className="w-3 h-3" />
                {lang === 'fa' ? 'ذخیره شد' : 'Saved'}
              </span>
            )}
            <button
              type="button"
              onClick={handleResetDefaults}
              className="text-[11px] font-bold text-slate-500 hover:text-amber-600 dark:text-slate-400 dark:hover:text-amber-400 flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 transition-colors cursor-pointer"
              title={lang === 'fa' ? 'بازنشانی مقادیر به نرخ‌های پیش‌فرض هوشمند بازار' : 'Reset to smart default regional rates'}
            >
              <RotateCcw className="w-3 h-3" />
              <span>{lang === 'fa' ? 'بازنشانی نرخ‌های پیش‌فرض' : 'Reset Defaults'}</span>
            </button>
          </div>
        </div>

        {/* 1. Steel Plate Rate */}
        <div className="bg-white dark:bg-[#151b2b] p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {lang === 'fa' ? 'نرخ هر کیلوگرم ورق و نبشی فولادی (Plate / Angle Steel)' : 'Structural Steel Plate Rate / kg'}
                </span>
                <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                  {lang === 'fa' ? 'قیمت خرید ورق سیاه، برش و آماده‌سازی به ازای هر کیلوگرم' : 'Steel supply, cutting, and prep cost per kg'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <input
                type="number"
                step={selectedCurrency === 'IRT' || selectedCurrency === 'PKR' ? 1000 : 0.05}
                min="0"
                value={rates.steelUnitPrice}
                onChange={(e) => handleRateChange('steelUnitPrice', parseFloat(e.target.value) || 0)}
                className="w-32 px-3 py-1.5 text-xs font-mono font-bold text-center rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-amber-500"
              />
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 w-16">
                {curConfig.symbol} / kg
              </span>
            </div>
          </div>
        </div>

        {/* 2. Fillet Weld Rate */}
        <div className="bg-white dark:bg-[#151b2b] p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-orange-500/10 text-orange-500 flex items-center justify-center shrink-0">
                <Flame className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {lang === 'fa' ? 'نرخ هر متر طول جوشکاری گوشه (Fillet Weld / Meter)' : 'Fillet Weld Rate / linear meter'}
                </span>
                <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                  {lang === 'fa' ? 'هزینه الکترود، گاز و دستمزد جوشکار به ازای هر متر خط جوش استاندارد' : 'Electrode, power, and welder labor cost per meter'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <input
                type="number"
                step={selectedCurrency === 'IRT' || selectedCurrency === 'PKR' ? 1000 : 0.1}
                min="0"
                value={rates.weldUnitPricePerMeter}
                onChange={(e) => handleRateChange('weldUnitPricePerMeter', parseFloat(e.target.value) || 0)}
                className="w-32 px-3 py-1.5 text-xs font-mono font-bold text-center rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-amber-500"
              />
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 w-16">
                {curConfig.symbol} / m
              </span>
            </div>
          </div>
        </div>

        {/* 3. Bolt Unit Prices By Size */}
        <div className="bg-white dark:bg-[#151b2b] p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {lang === 'fa' ? 'نرخ انواع پیچ و مهره پرمقاومت بر حسب سایز (Bolt Assembly Unit Price)' : 'High-Strength Bolt Assembly Unit Price by Size'}
              </span>
              <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                {lang === 'fa' ? 'شامل پیچ کامل + مهره + دو واشر سخت‌کاری شده' : 'Complete set: Bolt + Heavy Hex Nut + 2 Hardened Washers'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
            {[
              { size: '16', label: 'M16' },
              { size: '20', label: 'M20' },
              { size: '24', label: 'M24' },
              { size: '30', label: 'M30' }
            ].map(({ size, label }) => {
              const val = rates.boltUnitPrices[size as keyof typeof rates.boltUnitPrices] ?? 0;
              return (
                <div key={size} className="p-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-1.5">
                  <span className="text-xs font-mono font-black text-amber-600 dark:text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded">
                    {label}
                  </span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step={selectedCurrency === 'IRT' || selectedCurrency === 'PKR' ? 1000 : 0.05}
                      min="0"
                      value={val}
                      onChange={(e) => handleBoltPriceChange(size, parseFloat(e.target.value) || 0)}
                      className="w-18 px-1.5 py-1 text-xs font-mono text-center rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100"
                    />
                    <span className="text-[10px] text-slate-400">{curConfig.symbol}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Secondary bolt sizes (M12, M22, M27, M36) in collapsible/smaller layout */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/80">
            {[
              { size: '12', label: 'M12' },
              { size: '22', label: 'M22' },
              { size: '27', label: 'M27' },
              { size: '36', label: 'M36' }
            ].map(({ size, label }) => {
              const val = rates.boltUnitPrices[size as keyof typeof rates.boltUnitPrices] ?? 0;
              return (
                <div key={size} className="p-1.5 rounded-lg bg-slate-50/60 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between gap-1 text-[11px]">
                  <span className="font-mono text-slate-500 dark:text-slate-400">{label}</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step={selectedCurrency === 'IRT' || selectedCurrency === 'PKR' ? 1000 : 0.05}
                      min="0"
                      value={val}
                      onChange={(e) => handleBoltPriceChange(size, parseFloat(e.target.value) || 0)}
                      className="w-16 px-1 py-0.5 text-[11px] font-mono text-center rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <span className="text-[9px] text-slate-400">{curConfig.symbol}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CostRateSettings;
