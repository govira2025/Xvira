import React from 'react';
import { XviraLogo } from '../Logo';
import { Sparkles, CheckCircle2 } from 'lucide-react';
import { Language } from '../../types';
import { t } from '../../locales';

interface AutoSelectionStatusBannerProps {
  isConfiguring: boolean;
  selectedSummary?: string;
  lang?: Language;
  className?: string;
}

/**
 * AutoSelectionStatusBanner
 *
 * Live visual feedback component with Xvira brand animation notifying the user
 * when the background intelligent auto-selection engine selects/optimizes
 * the connecting element based on beam/column geometry and applied demands.
 */
export const AutoSelectionStatusBanner: React.FC<AutoSelectionStatusBannerProps> = ({
  isConfiguring,
  selectedSummary,
  lang = 'fa',
  className = ''
}) => {
  const isRTL = lang === 'fa' || lang === 'ar' || lang === 'ur' || lang === 'ku';

  if (!isConfiguring && !selectedSummary) {
    return null;
  }

  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      className={`relative overflow-hidden rounded-xl border transition-all duration-300 ${
        isConfiguring
          ? 'bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border-amber-500/30 text-amber-900 dark:text-amber-200'
          : 'bg-gradient-to-r from-emerald-500/10 via-emerald-500/5 to-transparent border-emerald-500/30 text-emerald-900 dark:text-emerald-200'
      } ${className}`}
    >
      {/* Animated glowing border effect during background calculation */}
      {isConfiguring && (
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 bottom-0 left-0 w-24 bg-gradient-to-r from-transparent via-amber-400/20 to-transparent animate-pulse" />
        </div>
      )}

      <div className="p-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {/* Xvira Brand Icon with subtle mechanical pulse */}
          <div className="relative shrink-0 flex items-center justify-center">
            <XviraLogo className={`w-6 h-6 ${isConfiguring ? 'animate-spin' : ''}`} showText={false} />
            {isConfiguring ? (
              <span className="absolute -top-1 -right-1 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
              </span>
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 absolute -bottom-1 -right-1 bg-white dark:bg-slate-900 rounded-full" />
            )}
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <Sparkles className={`w-3.5 h-3.5 ${isConfiguring ? 'text-amber-500 animate-spin' : 'text-emerald-500'}`} />
              <span>
                {isConfiguring
                  ? (lang === 'fa'
                    ? 'سامانه هوشمند Xvira در حال محاسبه و انتخاب بهینه‌ترین مقطع اتصال...'
                    : 'Xvira Engine is selecting optimal connection geometry per applied loads...')
                  : (lang === 'fa'
                    ? 'مقطع بهینه اتصال به صورت خودکار تعیین و تطبیق داده شد'
                    : 'Optimal connection section auto-selected & matched')}
              </span>
            </div>
            {selectedSummary && !isConfiguring && (
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300 mt-0.5">
                {selectedSummary}
              </div>
            )}
          </div>
        </div>

        <div className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/5 dark:bg-white/10 shrink-0 font-semibold">
          {isConfiguring ? 'AISC PART 10 / AUTO' : 'MATCHED & SAFE'}
        </div>
      </div>
    </div>
  );
};

export default AutoSelectionStatusBanner;
