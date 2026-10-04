import React, { useState, useEffect } from 'react';
import { 
  X, Settings, Calculator, FileText, SunMoon, Check, RotateCcw, 
  Save, AlertTriangle, ShieldCheck, Scale, QrCode, Stamp, Layers, 
  Info, CheckCircle2, Moon, Sun, Coins
} from 'lucide-react';
import { Language, XviraPreferences, DesignMethod } from '../types';
import { useTheme } from '../hooks/useTheme';
import { CostRateSettings } from './CostRateSettings';

export const PREFERENCES_STORAGE_KEY = 'xvira-preferences';

export const DEFAULT_PREFERENCES: XviraPreferences = {
  dcrThreshold: 0.90,
  defaultDesignMethod: 'LRFD',
  unitSystem: 'metric',
  detailedLatexFormulas: true,
  autoEmbedQrCode: true,
  showStampAndSignature: true,
  theme: 'dark',
};

export function loadXviraPreferences(): XviraPreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFERENCES;
  try {
    const raw = localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw);
    return {
      dcrThreshold: [0.80, 0.85, 0.90, 0.95].includes(parsed.dcrThreshold) ? parsed.dcrThreshold : 0.90,
      defaultDesignMethod: parsed.defaultDesignMethod === 'ASD' ? 'ASD' : 'LRFD',
      unitSystem: 'metric',
      detailedLatexFormulas: parsed.detailedLatexFormulas !== false,
      autoEmbedQrCode: parsed.autoEmbedQrCode !== false,
      showStampAndSignature: parsed.showStampAndSignature !== false,
      theme: parsed.theme === 'light' ? 'light' : 'dark',
    };
  } catch (err) {
    console.warn('Failed to parse xvira-preferences:', err);
    return DEFAULT_PREFERENCES;
  }
}

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  currentDesignMethod?: DesignMethod;
  onUpdateDesignMethod?: (method: DesignMethod) => void;
  showStampAndSignature?: boolean;
  onUpdateStampAndSignature?: (show: boolean) => void;
}

type TabKey = 'design' | 'currency' | 'report' | 'display';

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  lang,
  currentDesignMethod,
  onUpdateDesignMethod,
  showStampAndSignature,
  onUpdateStampAndSignature,
}) => {
  const { theme, setTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<TabKey>('design');
  const [prefs, setPrefs] = useState<XviraPreferences>(() => loadXviraPreferences());
  const [isSavedNotice, setIsSavedNotice] = useState(false);

  const isRTL = lang === 'fa' || lang === 'ar';

  // Sync with localStorage when modal opens
  useEffect(() => {
    if (isOpen) {
      const loaded = loadXviraPreferences();
      // keep in sync with current state if passed
      if (currentDesignMethod) loaded.defaultDesignMethod = currentDesignMethod;
      if (showStampAndSignature !== undefined) loaded.showStampAndSignature = showStampAndSignature;
      loaded.theme = theme;
      setPrefs(loaded);
      setIsSavedNotice(false);
    }
  }, [isOpen, currentDesignMethod, showStampAndSignature, theme]);

  if (!isOpen) return null;

  const handleSave = () => {
    try {
      localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(prefs));
      
      // Apply theme change
      if (prefs.theme !== theme) {
        setTheme(prefs.theme);
      }

      // Apply design method if callback exists
      if (onUpdateDesignMethod && prefs.defaultDesignMethod) {
        onUpdateDesignMethod(prefs.defaultDesignMethod);
      }

      // Apply stamp and signature if callback exists
      if (onUpdateStampAndSignature && prefs.showStampAndSignature !== undefined) {
        onUpdateStampAndSignature(prefs.showStampAndSignature);
      }

      setIsSavedNotice(true);
      setTimeout(() => {
        setIsSavedNotice(false);
        onClose();
      }, 600);
    } catch (e) {
      console.error('Error saving settings:', e);
    }
  };

  const handleResetDefaults = () => {
    setPrefs({
      ...DEFAULT_PREFERENCES,
      theme: 'dark',
    });
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-md animate-in fade-in duration-200"
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      <div 
        className="bg-white dark:bg-[#111622] text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh] transition-all"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800/90 flex justify-between items-center bg-slate-50/80 dark:bg-[#151b2b] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 shadow-xs shrink-0">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white">
                  {lang === 'fa' ? 'تنظیمات مهندسی Xvira PRO' : (lang === 'ar' ? 'إعدادات Xvira PRO الهندسية' : (lang === 'tr' ? 'Xvira PRO Mühendislik Ayarları' : 'Xvira PRO Engineering Settings'))}
                </h2>
                <span className="text-[10px] font-mono font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 px-1.5 py-0.5 rounded">
                  v4.2
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {lang === 'fa' 
                  ? 'پیکربندی پارامترهای تحلیل، استانداردهای محاسباتی و گزارش‌گیری' 
                  : 'Configure calculation criteria, documentation parameters & preferences'}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-[#131826] p-1.5 gap-1.5 shrink-0 overflow-x-auto">
          {/* Tab 1 */}
          <button
            onClick={() => setActiveTab('design')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'design'
                ? 'bg-white dark:bg-[#1a2133] text-amber-600 dark:text-amber-400 shadow-sm border border-slate-200/80 dark:border-slate-700/80'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-white/40 dark:hover:bg-slate-800/40'
            }`}
          >
            <Calculator className="w-4 h-4" />
            <span>
              {lang === 'fa' ? 'طراحی و محاسبات' : (lang === 'ar' ? 'التصميم والحسابات' : (lang === 'tr' ? 'Tasarım ve Hesaplamalar' : 'Design & Calculation'))}
            </span>
          </button>

          {/* Tab 2: Currency & Cost Rates */}
          <button
            onClick={() => setActiveTab('currency')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'currency'
                ? 'bg-white dark:bg-[#1a2133] text-amber-600 dark:text-amber-400 shadow-sm border border-slate-200/80 dark:border-slate-700/80'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-white/40 dark:hover:bg-slate-800/40'
            }`}
          >
            <Coins className="w-4 h-4" />
            <span>
              {lang === 'fa' ? 'واحد پول و نرخ‌ها' : (lang === 'ar' ? 'العملة والأسعار' : (lang === 'tr' ? 'Para ve Fiyatlar' : 'Currency & Rates'))}
            </span>
          </button>

          {/* Tab 3 */}
          <button
            onClick={() => setActiveTab('report')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'report'
                ? 'bg-white dark:bg-[#1a2133] text-amber-600 dark:text-amber-400 shadow-sm border border-slate-200/80 dark:border-slate-700/80'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-white/40 dark:hover:bg-slate-800/40'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>
              {lang === 'fa' ? 'گزارش‌گیری' : (lang === 'ar' ? 'التقارير' : (lang === 'tr' ? 'Raporlar' : 'Report'))}
            </span>
          </button>

          {/* Tab 4 */}
          <button
            onClick={() => setActiveTab('display')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'display'
                ? 'bg-white dark:bg-[#1a2133] text-amber-600 dark:text-amber-400 shadow-sm border border-slate-200/80 dark:border-slate-700/80'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-white/40 dark:hover:bg-slate-800/40'
            }`}
          >
            <SunMoon className="w-4 h-4" />
            <span>
              {lang === 'fa' ? 'ظاهر و پوسته' : (lang === 'ar' ? 'المظهر' : (lang === 'tr' ? 'Görünüm' : 'Appearance'))}
            </span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 text-sm">
          {/* TAB 1: DESIGN & CALCULATION */}
          {activeTab === 'design' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              {/* 1. DCR Threshold */}
              <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div>
                    <label className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100 text-xs sm:text-sm">
                      <Scale className="w-4 h-4 text-amber-500" />
                      <span>{lang === 'fa' ? 'آستانه هشدار نسبت تنش (DCR Warning Threshold)' : 'DCR Warning Threshold Limit'}</span>
                    </label>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                      {lang === 'fa' 
                        ? 'مقداری که فراتر از آن نسبت تنش المان‌های اتصال به عنوان وضعیت بحرانی یا هشدار هایلایت می‌شود.'
                        : 'Utilization threshold beyond which connection checks are highlighted as critical warning.'}
                    </p>
                  </div>
                  <div className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 font-mono font-black text-sm">
                    {prefs.dcrThreshold.toFixed(2)} ({Math.round(prefs.dcrThreshold * 100)}%)
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-2">
                  {[
                    { val: 0.80, labelFa: '۰.۸۰ (محافظه‌کارانه)', labelEn: '0.80 (Conservative)' },
                    { val: 0.85, labelFa: '۰.۸۵ (ایمن)', labelEn: '0.85 (Standard Safe)' },
                    { val: 0.90, labelFa: '۰.۹۰ (پیش‌فرض مهندسی)', labelEn: '0.90 (Recommended)' },
                    { val: 0.95, labelFa: '۰.۹۵ (مرزی و سخت‌گیرانه)', labelEn: '0.95 (Marginal)' },
                  ].map(item => (
                    <button
                      key={item.val}
                      type="button"
                      onClick={() => setPrefs(prev => ({ ...prev, dcrThreshold: item.val as any }))}
                      className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all cursor-pointer ${
                        prefs.dcrThreshold === item.val
                          ? 'bg-amber-500/15 border-amber-500 text-amber-700 dark:text-amber-300 font-black shadow-xs ring-2 ring-amber-500/20'
                          : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <span className="text-base font-black font-mono">{item.val.toFixed(2)}</span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {lang === 'fa' ? item.labelFa : item.labelEn}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Default Design Method */}
              <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800">
                <div className="mb-3">
                  <label className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100 text-xs sm:text-sm">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                    <span>{lang === 'fa' ? 'روش طراحی پیش‌فرض (Design Method)' : 'Default Design Philosophy'}</span>
                  </label>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {lang === 'fa'
                      ? 'تعیین متدولوژی استاندارد تحلیل اتصالات بر پایه ضرایب بار و مقاومت یا تنش مجاز.'
                      : 'Governing standard design methodology for structural steel connection checks.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPrefs(prev => ({ ...prev, defaultDesignMethod: 'LRFD' }))}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border text-start transition-all cursor-pointer ${
                      prefs.defaultDesignMethod === 'LRFD'
                        ? 'bg-emerald-500/15 border-emerald-500 text-slate-900 dark:text-white font-bold ring-2 ring-emerald-500/20'
                        : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full border-2 mt-0.5 flex items-center justify-center shrink-0 ${
                      prefs.defaultDesignMethod === 'LRFD' ? 'border-emerald-500 bg-emerald-500' : 'border-slate-400'
                    }`}>
                      {prefs.defaultDesignMethod === 'LRFD' && <Check className="w-3 h-3 text-white" />}
                    </div>
                    <div>
                      <div className="text-xs font-black flex items-center gap-1.5">
                        <span>LRFD</span>
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-normal">
                          ({lang === 'fa' ? 'حالت حدی مقاومت' : 'Load & Resistance Factor'})
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-normal">
                        {lang === 'fa' ? 'طراحی بر مبنای مبحث دهم و AISC 360 با ترکیب بارهای نهایی ΦRn' : 'Ultimate limit state design with resistance factor Φ'}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPrefs(prev => ({ ...prev, defaultDesignMethod: 'ASD' }))}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border text-start transition-all cursor-pointer ${
                      prefs.defaultDesignMethod === 'ASD'
                        ? 'bg-emerald-500/15 border-emerald-500 text-slate-900 dark:text-white font-bold ring-2 ring-emerald-500/20'
                        : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full border-2 mt-0.5 flex items-center justify-center shrink-0 ${
                      prefs.defaultDesignMethod === 'ASD' ? 'border-emerald-500 bg-emerald-500' : 'border-slate-400'
                    }`}>
                      {prefs.defaultDesignMethod === 'ASD' && <Check className="w-3 h-3 text-white" />}
                    </div>
                    <div>
                      <div className="text-xs font-black flex items-center gap-1.5">
                        <span>ASD</span>
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-normal">
                          ({lang === 'fa' ? 'تنش‌های مجاز' : 'Allowable Strength'})
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-normal">
                        {lang === 'fa' ? 'طراحی بر مبنای بارهای بهره‌برداری و ضریب اطمینان Ω' : 'Service load design utilizing safety factors Ω'}
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* 3. Unit System */}
              <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800">
                <div className="mb-3">
                  <label className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100 text-xs sm:text-sm">
                    <Layers className="w-4 h-4 text-sky-500" />
                    <span>{lang === 'fa' ? 'سیستم واحدهای اندازه‌گیری (Unit System)' : 'Measurement Unit System'}</span>
                  </label>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {lang === 'fa' ? 'واحدهای هندسی، نیروها، گشتاورها و تنش‌ها در محیط کاربری و دفترچه محاسبات.' : 'Standard units for geometry, forces, moments and material stresses.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* SI Metric (Active) */}
                  <div className="p-3.5 rounded-xl border border-sky-500 bg-sky-500/10 text-slate-900 dark:text-white flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold flex items-center gap-2">
                        <span>{lang === 'fa' ? 'سیستم متریک SI (استاندارد ایران و اروپا)' : 'Metric SI Units'}</span>
                        <span className="text-[10px] bg-sky-500 text-white font-bold px-1.5 py-0.5 rounded">
                          {lang === 'fa' ? 'فعال' : 'Active'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        kN, kN·m, mm, MPa, kg
                      </p>
                    </div>
                    <CheckCircle2 className="w-5 h-5 text-sky-500 shrink-0" />
                  </div>

                  {/* Imperial US (Disabled / Coming soon) */}
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/40 opacity-60 flex items-center justify-between cursor-not-allowed">
                    <div>
                      <div className="text-xs font-bold text-slate-600 dark:text-slate-400 flex items-center gap-2">
                        <span>{lang === 'fa' ? 'سیستم آمریکایی US Imperial' : 'US Imperial Units'}</span>
                        <span className="text-[10px] bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold px-1.5 py-0.5 rounded">
                          {lang === 'fa' ? 'به‌زودی' : 'Coming Soon'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        kips, kip·ft, in, ksi, lbs
                      </p>
                    </div>
                    <Info className="w-4 h-4 text-slate-400 shrink-0" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CURRENCY & COST RATES */}
          {activeTab === 'currency' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <CostRateSettings lang={lang} />
            </div>
          )}

          {/* TAB 3: REPORT & DOCUMENTATION */}
          {activeTab === 'report' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                {lang === 'fa' 
                  ? 'شخصی‌سازی مندرجات خروجی PDF دفترچه محاسبات مهندسی و اسناد نظارتی کارگاهی:' 
                  : 'Customize calculation report content, detailed formulas, and supervisory documentation:'}
              </div>

              {/* Option 1: Detailed LaTeX Formulas */}
              <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 hover:bg-slate-100/60 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group">
                <input
                  type="checkbox"
                  checked={prefs.detailedLatexFormulas}
                  onChange={e => setPrefs(prev => ({ ...prev, detailedLatexFormulas: e.target.checked }))}
                  className="mt-1 w-4 h-4 rounded text-amber-500 focus:ring-amber-400 cursor-pointer accent-amber-500"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100 text-xs sm:text-sm">
                    <FileText className="w-4 h-4 text-amber-500" />
                    <span>{lang === 'fa' ? 'درج کامل مراحل و فرمول‌های تشریحی ریاضی (Detailed LaTeX Formulas)' : 'Detailed Mathematical LaTeX Formulas'}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {lang === 'fa' 
                      ? 'ارائه دقیق فرمول‌های آیین‌نامه‌ای (AISC 360 / مبحث ۱۰) به همراه جایگذاری متغیرهای عددی و مراحل گام‌به‌گام در دفترچه محاسبات.'
                      : 'Render complete mathematical derivations, code equation citations, and numerical substitutions in the engineering dossier.'}
                  </p>
                </div>
              </label>

              {/* Option 2: Auto-embed QR Code */}
              <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 hover:bg-slate-100/60 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group">
                <input
                  type="checkbox"
                  checked={prefs.autoEmbedQrCode}
                  onChange={e => setPrefs(prev => ({ ...prev, autoEmbedQrCode: e.target.checked }))}
                  className="mt-1 w-4 h-4 rounded text-amber-500 focus:ring-amber-400 cursor-pointer accent-amber-500"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100 text-xs sm:text-sm">
                    <QrCode className="w-4 h-4 text-sky-500" />
                    <span>{lang === 'fa' ? 'درج خودکار QR Code نظارت کارگاهی در صفحه اول گزارش' : 'Auto-embed Field Inspection QR Code on Cover Sheet'}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {lang === 'fa'
                      ? 'الصاق بارکد پاسخ سریع (QR) در صفحه اول برای اسکن با گوشی در کارگاه جهت استعلام آنلاین ابعاد، مشخصات پیچ و نقشه‌های سه‌بعدی.'
                      : 'Generate and embed dynamic verification QR code for instant mobile inspection & fabrication QA on construction sites.'}
                  </p>
                </div>
              </label>

              {/* Option 3: Stamp & Signature Block */}
              <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 hover:bg-slate-100/60 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group">
                <input
                  type="checkbox"
                  checked={prefs.showStampAndSignature}
                  onChange={e => setPrefs(prev => ({ ...prev, showStampAndSignature: e.target.checked }))}
                  className="mt-1 w-4 h-4 rounded text-amber-500 focus:ring-amber-400 cursor-pointer accent-amber-500"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100 text-xs sm:text-sm">
                    <Stamp className="w-4 h-4 text-emerald-500" />
                    <span>{lang === 'fa' ? 'نمایش کادر رسمی مهر و امضای طراح و کنترلر (Engineering Stamp)' : 'Display Official Engineering Stamp & Signature Block'}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {lang === 'fa'
                      ? 'افزودن جدول استاندارد تاییدیه مهندس طراح، محاسب ارشد، تاریخ و کادر مهر نظام مهندسی در انتهای گزارش و نقشه‌های کارگاهی.'
                      : 'Include standard title block with spaces for structural designer signature, peer review approval stamp, and issue dates.'}
                  </p>
                </div>
              </label>
            </div>
          )}

          {/* TAB 3: DISPLAY PREFERENCES */}
          {activeTab === 'display' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800">
                <div className="mb-3">
                  <label className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100 text-xs sm:text-sm">
                    <SunMoon className="w-4 h-4 text-amber-500" />
                    <span>{lang === 'fa' ? 'پوسته ظاهری نرم‌افزار (Interface Theme)' : 'Interface Theme Palette'}</span>
                  </label>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {lang === 'fa'
                      ? 'سوئیچ استاندارد میان حالت تاریک (Dark Mode) و حالت روشن (Light Mode) منطبق بر استانداردهای مهندسی.'
                      : 'Choose between high-contrast dark industrial theme and clean light drafting workspace.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Dark Mode */}
                  <button
                    type="button"
                    onClick={() => setPrefs(prev => ({ ...prev, theme: 'dark' }))}
                    className={`flex items-center gap-3.5 p-4 rounded-2xl border text-start transition-all cursor-pointer ${
                      prefs.theme === 'dark'
                        ? 'bg-[#151b28] border-amber-500 text-white font-bold ring-2 ring-amber-500/20 shadow-md'
                        : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center text-amber-400 shrink-0">
                      <Moon className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <div className="text-xs font-black flex items-center justify-between">
                        <span>{lang === 'fa' ? 'حالت شب (تاریک / Dark)' : 'Dark Mode (Default)'}</span>
                        {prefs.theme === 'dark' && <Check className="w-4 h-4 text-amber-400" />}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 font-normal">
                        {lang === 'fa' ? 'پوسته پیش‌فرض و استاندارد صنعتی Xvira PRO' : 'Industrial high-contrast engineering dark UI'}
                      </p>
                    </div>
                  </button>

                  {/* Light Mode */}
                  <button
                    type="button"
                    onClick={() => setPrefs(prev => ({ ...prev, theme: 'light' }))}
                    className={`flex items-center gap-3.5 p-4 rounded-2xl border text-start transition-all cursor-pointer ${
                      prefs.theme === 'light'
                        ? 'bg-amber-50/80 border-amber-500 text-slate-900 font-bold ring-2 ring-amber-500/20 shadow-md'
                        : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-600 shrink-0">
                      <Sun className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <div className="text-xs font-black flex items-center justify-between">
                        <span>{lang === 'fa' ? 'حالت روز (روشن / Light)' : 'Light Mode'}</span>
                        {prefs.theme === 'light' && <Check className="w-4 h-4 text-amber-600" />}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 font-normal">
                        {lang === 'fa' ? 'پوسته روشن جهت کار در محیط‌های باز و پرنور' : 'Crisp daylight paper theme for high-brightness'}
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Design System Notice */}
              <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/60 flex items-start gap-2.5 text-xs text-slate-500 dark:text-slate-400">
                <Info className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span>
                  {lang === 'fa'
                    ? 'رنگ‌بندی نرم‌افزار مهندسی Xvira PRO بر اساس دیزاین سیستم استاندارد صنعتی و مقاطع فولادی تثبیت شده و نیازی به انتخاب پالت رنگ متفرقه ندارد.'
                    : 'The visual styling of Xvira PRO is locked to the unified industrial steel standard design system.'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="px-5 sm:px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#151b2b] flex items-center justify-between gap-3 shrink-0">
          {/* Reset to defaults */}
          <button
            type="button"
            onClick={handleResetDefaults}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title={lang === 'fa' ? 'بازنشانی مقادیر به حالت پیش‌فرض' : 'Reset all settings to default values'}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'fa' ? 'بازنشانی به پیش‌فرض' : 'Reset to Defaults'}</span>
          </button>

          {/* Action buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {lang === 'fa' ? 'انصراف' : 'Cancel'}
            </button>

            <button
              type="button"
              onClick={handleSave}
              className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-black transition-all shadow-md cursor-pointer ${
                isSavedNotice
                  ? 'bg-emerald-600 text-white'
                  : 'bg-gradient-to-r from-[#F4E2A6] via-[#d6b659] to-[#A68832] text-slate-950 hover:brightness-105 active:scale-95 border border-[#8C7326]'
              }`}
            >
              {isSavedNotice ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>{lang === 'fa' ? 'تنظیمات ذخیره شد' : 'Settings Saved'}</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>{lang === 'fa' ? 'ذخیره تنظیمات' : 'Save Settings'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
