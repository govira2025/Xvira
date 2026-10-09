import React, { useState } from 'react';
import { Info, BookOpen, CheckCircle, ExternalLink, X, Shield, FileText, Layers } from 'lucide-react';
import { Language, ConnectionCategory, ConnectionFamily, BasePlateLoadingType, BracingArrangement } from '../../types';
import { RegionalDesignCode, getDesignCodeDefinition } from '../../core/database/ConnectionDesignCodes';
import { getConnectionSpecificStandardInfo } from '../../core/standards/ConnectionStandardReferences';

interface DesignCodeInfoButtonProps {
  designCode?: any;
  connectionCategory?: ConnectionCategory;
  connectionFamily?: ConnectionFamily;
  momentConnectionType?: string;
  basePlateLoadingType?: BasePlateLoadingType;
  bracingArrangement?: BracingArrangement;
  spliceType?: string;
  lang?: Language;
  size?: 'sm' | 'md';
  className?: string;
}

export const DesignCodeInfoButton: React.FC<DesignCodeInfoButtonProps> = ({
  designCode,
  connectionCategory = 'shear',
  connectionFamily = 'double_angle',
  momentConnectionType = 'RBS',
  basePlateLoadingType = 'pure_axial',
  bracingArrangement = 'corner',
  spliceType = 'column_splice',
  lang = 'fa',
  size = 'md',
  className = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const codeDef: RegionalDesignCode = getDesignCodeDefinition(designCode);

  const standardInfo = getConnectionSpecificStandardInfo(
    codeDef,
    connectionCategory,
    connectionFamily,
    momentConnectionType,
    basePlateLoadingType,
    bracingArrangement,
    spliceType
  );

  const buttonSizeClasses = size === 'sm' 
    ? 'p-1 text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30' 
    : 'p-1.5 text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 border border-blue-200/80 dark:border-blue-800/80';

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={`inline-flex items-center justify-center rounded-lg transition-all duration-150 cursor-pointer shadow-2xs group ${buttonSizeClasses} ${className}`}
        title={lang === 'fa' ? 'اطلاعات استانداردهای AISC / EN اعمال‌شده برای این اتصال' : 'Applied AISC/EN standards information for this connection'}
        aria-label="Design standard information"
      >
        <Info className={`${size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} group-hover:scale-110 transition-transform`} />
        {size === 'md' && (
          <span className="hidden md:inline-block text-[11px] font-semibold ms-1 text-blue-700 dark:text-blue-300">
            {lang === 'fa' ? 'بندهای استاندارد' : 'Standards Info'}
          </span>
        )}
      </button>

      {/* MODAL DIALOG */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setIsOpen(false)}
        >
          <div 
            className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 text-slate-800 dark:text-slate-100 space-y-5"
            onClick={(e) => e.stopPropagation()}
            dir={lang === 'fa' || lang === 'ar' ? 'rtl' : 'ltr'}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-500/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400">
                  <BookOpen className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{codeDef.flag}</span>
                    <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                      {lang === 'fa' ? `استانداردهای طراحی اتصال: ${codeDef.codeTitle}` : `Applied Design Standards: ${codeDef.codeTitle}`}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {standardInfo.codeStandardRef}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Context Chips */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
                <span className="text-[10px] text-slate-400 block font-medium">
                  {lang === 'fa' ? 'ویرایش استاندارد' : 'Standard Edition'}
                </span>
                <span className="font-semibold text-slate-700 dark:text-slate-200 mt-0.5 block truncate">
                  {standardInfo.edition}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
                <span className="text-[10px] text-slate-400 block font-medium">
                  {lang === 'fa' ? 'فصل و بخش مرجع' : 'Chapter / Reference'}
                </span>
                <span className="font-semibold text-slate-700 dark:text-slate-200 mt-0.5 block truncate">
                  {standardInfo.chapterOrClause}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
                <span className="text-[10px] text-slate-400 block font-medium">
                  {lang === 'fa' ? 'نوع اتصال جاری' : 'Current Joint Category'}
                </span>
                <span className="font-semibold text-blue-600 dark:text-blue-400 mt-0.5 block capitalize truncate">
                  {connectionCategory.replace('_', ' ')}
                  {connectionCategory === 'moment' && ` (${momentConnectionType})`}
                </span>
              </div>
            </div>

            {/* Specific Clauses & Provisions */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-blue-500" />
                {lang === 'fa' ? 'بندهای آیین‌نامه‌ای اختصاصی اعمال‌شده در تحلیل این اتصال' : 'Specific Code Provisions & Formulations Applied'}
              </h4>

              <div className="space-y-2.5">
                {standardInfo.appliedProvisions.map((prov, idx) => (
                  <div 
                    key={idx}
                    className="p-3.5 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/50 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-xs text-blue-900 dark:text-blue-300">
                        {lang === 'fa' ? prov.titleFa : prov.titleEn}
                      </span>
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-200 font-semibold">
                        {prov.clause}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {lang === 'fa' ? prov.descFa : prov.descEn}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Governed Limit States Table */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-emerald-500" />
                {lang === 'fa' ? 'حالت‌های حدی و کنترل‌های شکست (Limit States)' : 'Governing Failure Modes & Limit States'}
              </h4>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {standardInfo.limitStates.map((ls, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2.5 px-3 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span className="font-medium text-slate-700 dark:text-slate-200">
                        {lang === 'fa' ? ls.stateFa : ls.stateEn}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 shrink-0 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                      {ls.reference}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Note & Footer */}
            <div className="p-3 rounded-xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 text-xs text-slate-600 dark:text-slate-400 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                {lang === 'fa' ? standardInfo.notesFa : standardInfo.notesEn}
              </p>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs shadow-xs cursor-pointer transition-colors"
              >
                {lang === 'fa' ? 'بستن' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
