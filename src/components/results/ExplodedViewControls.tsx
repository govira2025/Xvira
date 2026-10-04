import React from 'react';
import { Layers, Play, Pause, RotateCcw, Maximize2, Minimize2, Sparkles, Box } from 'lucide-react';
import { Language } from '../../types';

export interface ExplodedViewControlsProps {
  explodedPercent: number; // 0 to 100
  onChangeExplodedPercent: (percent: number) => void;
  isAutoAnimating: boolean;
  onToggleAutoAnimate: () => void;
  lang?: Language;
  className?: string;
  isCompact?: boolean;
}

export const ExplodedViewControls: React.FC<ExplodedViewControlsProps> = ({
  explodedPercent,
  onChangeExplodedPercent,
  isAutoAnimating,
  onToggleAutoAnimate,
  lang = 'fa',
  className = '',
  isCompact = false,
}) => {
  const percentInt = Math.round(explodedPercent);

  return (
    <div
      className={`bg-slate-950/90 backdrop-blur-md border border-slate-700/70 shadow-2xl rounded-2xl p-2.5 sm:px-4 sm:py-3 text-slate-200 transition-all ${className}`}
      dir={lang === 'fa' ? 'rtl' : 'ltr'}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Icon & Label */}
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shadow-inner">
            <Layers className="w-4 h-4 sm:w-4.5 sm:h-4.5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs sm:text-sm font-bold text-white tracking-wide">
                {lang === 'fa' ? 'نمای انفجاری و شبیه‌سازی مونتاژ' : 'Exploded View & Assembly'}
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-slate-800 text-amber-400 font-mono border border-slate-700">
                <Sparkles className="w-2.5 h-2.5" />
                3D SIM
              </span>
            </div>
            <div className="text-[11px] text-slate-400 font-medium">
              {lang === 'fa' ? (
                <>
                  تفکیک قطعات: <span className="font-mono font-bold text-amber-400 text-xs">{percentInt}٪</span>
                </>
              ) : (
                <>
                  Exploded Ratio: <span className="font-mono font-bold text-amber-400 text-xs">{percentInt}%</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Center: Interactive Slider */}
        <div className="flex-1 min-w-[140px] max-w-xs sm:max-w-md flex items-center gap-2">
          <span className="text-[10px] font-mono text-slate-400 select-none">0%</span>
          <div className="relative w-full flex items-center">
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={percentInt}
              onChange={(e) => onChangeExplodedPercent(Number(e.target.value))}
              className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
              title={lang === 'fa' ? 'تنظیم درصد باز شدن قطعات' : 'Adjust Explosion Factor'}
            />
          </div>
          <span className="text-[10px] font-mono text-slate-400 select-none">100%</span>
        </div>

        {/* Right: Quick Action Buttons & Auto-Play */}
        <div className="flex items-center gap-1.5">
          {/* Quick 0% (Fully Assembled) */}
          <button
            type="button"
            onClick={() => onChangeExplodedPercent(0)}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-medium transition flex items-center gap-1.5 cursor-pointer border ${
              percentInt === 0
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white border-slate-700/60'
            }`}
            title={lang === 'fa' ? 'مونتاژ کامل قطعات (۰٪)' : 'Fully Assembled (0%)'}
          >
            <Minimize2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{lang === 'fa' ? 'مونتاژ (۰٪)' : 'Assembled'}</span>
          </button>

          {/* Quick 100% (Max Exploded) */}
          <button
            type="button"
            onClick={() => onChangeExplodedPercent(100)}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-medium transition flex items-center gap-1.5 cursor-pointer border ${
              percentInt === 100
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                : 'bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white border-slate-700/60'
            }`}
            title={lang === 'fa' ? 'انفجار حداکثر قطعات (۱۰۰٪)' : 'Max Exploded (100%)'}
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{lang === 'fa' ? 'انفجار (۱۰۰٪)' : 'Exploded'}</span>
          </button>

          {/* Auto-Assembly Animation (Sine easing oscillation) */}
          <button
            type="button"
            onClick={onToggleAutoAnimate}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer shadow-md ${
              isAutoAnimating
                ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white animate-pulse shadow-amber-500/25 ring-2 ring-amber-400/50'
                : 'bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white shadow-indigo-600/25'
            }`}
            title={
              lang === 'fa'
                ? isAutoAnimating
                  ? 'توقف شبیه‌سازی خودکار'
                  : 'پخش شبیه‌سازی پیوسته مونتاژ اتصال'
                : isAutoAnimating
                ? 'Pause Auto-Assembly'
                : 'Play Auto-Assembly Animation'
            }
          >
            {isAutoAnimating ? (
              <>
                <Pause className="w-3.5 h-3.5 fill-current" />
                <span>{lang === 'fa' ? 'توقف' : 'Pause'}</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{lang === 'fa' ? 'شبیه‌سازی خودکار' : 'Auto Play'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ExplodedViewControls;
