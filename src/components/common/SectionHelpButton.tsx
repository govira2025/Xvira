import React, { useState } from 'react';
import { HelpCircle, BookOpen } from 'lucide-react';
import { Language } from '../../types';
import { SectionHelpModal, HelpSectionKey } from './SectionHelpModal';

interface SectionHelpButtonProps {
  sectionKey: HelpSectionKey;
  lang: Language;
  onOpenCatalogPage?: (pageNumber: number) => void;
  className?: string;
  size?: 'sm' | 'md';
  variant?: 'subtle' | 'pill' | 'highlight';
}

export const SectionHelpButton: React.FC<SectionHelpButtonProps> = ({
  sectionKey,
  lang,
  onOpenCatalogPage,
  className = '',
  size = 'md',
  variant = 'pill'
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const isFa = lang === 'fa' || lang === 'ar' || lang === 'ku' || lang === 'ur';

  const label = isFa ? 'راهنمای این بخش' : 'Section Guide';

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={`inline-flex items-center gap-1.5 transition-all duration-200 cursor-pointer select-none group active:scale-95 ${
          variant === 'pill'
            ? 'px-2 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-[11px] font-bold shadow-2xs'
            : variant === 'highlight'
            ? 'px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black shadow-md'
            : 'p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-amber-500/10 transition-colors'
        } ${className}`}
        title={label}
        aria-label={label}
      >
        <HelpCircle 
          className={`${
            size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'
          } ${variant === 'highlight' ? 'text-slate-950' : 'text-amber-500'} group-hover:scale-110 transition-transform shrink-0`} 
        />
        {variant !== 'subtle' && (
          <span className="hidden sm:inline font-medium tracking-tight">
            {label}
          </span>
        )}
      </button>

      <SectionHelpModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        sectionKey={sectionKey}
        lang={lang}
        onOpenCatalogPage={onOpenCatalogPage}
      />
    </>
  );
};
