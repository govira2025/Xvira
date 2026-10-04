import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { Language } from '../types';

export interface ThemeToggleProps {
  isDarkMode: boolean;
  onToggle: () => void;
  lang?: Language;
  className?: string;
  id?: string;
}

export function ThemeToggle({
  isDarkMode,
  onToggle,
  lang = 'fa',
  className = '',
  id = 'theme-toggle-btn'
}: ThemeToggleProps) {
  // Localized tooltip and accessibility label
  const getTooltip = () => {
    if (isDarkMode) {
      switch (lang) {
        case 'fa':
          return 'تغییر به حالت روز (تم روشن)';
        case 'ar':
          return 'التبديل إلى الوضع النهاري (فاتح)';
        case 'tr':
          return 'Açık Temaya Geç';
        case 'en':
        default:
          return 'Switch to Light Mode';
      }
    } else {
      switch (lang) {
        case 'fa':
          return 'تغییر به حالت شب (تم تاریک)';
        case 'ar':
          return 'التبديل إلى الوضع الليلي (داكن)';
        case 'tr':
          return 'Koyu Temaya Geç';
        case 'en':
        default:
          return 'Switch to Dark Mode';
      }
    }
  };

  const tooltipText = getTooltip();

  return (
    <button
      id={id}
      type="button"
      onClick={onToggle}
      aria-label={tooltipText}
      title={tooltipText}
      className={`relative w-9 h-9 min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center 
        bg-slate-800/85 hover:bg-slate-700/90 active:scale-95 
        border border-slate-700/90 hover:border-slate-600 
        text-slate-200 hover:text-white transition-all duration-200 
        shadow-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400/40 
        overflow-hidden group ${className}`}
    >
      {/* Icon with rotational and opacity animation */}
      <div className="relative w-4 h-4 flex items-center justify-center">
        <Sun
          className={`w-4 h-4 text-amber-400 absolute transition-all duration-300 transform ${
            isDarkMode
              ? 'opacity-100 rotate-0 scale-100'
              : 'opacity-0 -rotate-90 scale-50 pointer-events-none'
          }`}
        />
        <Moon
          className={`w-4 h-4 text-slate-300 absolute transition-all duration-300 transform ${
            isDarkMode
              ? 'opacity-0 rotate-90 scale-50 pointer-events-none'
              : 'opacity-100 rotate-0 scale-100'
          }`}
        />
      </div>

      {/* Subtle hover backlight glow */}
      <span
        aria-hidden="true"
        className={`absolute inset-0 rounded-xl transition-opacity duration-300 pointer-events-none ${
          isDarkMode
            ? 'bg-amber-400/5 group-hover:bg-amber-400/10'
            : 'bg-indigo-400/5 group-hover:bg-indigo-400/10'
        }`}
      />
    </button>
  );
}
