import React, { useState, useRef, useEffect } from 'react';
import { 
  Plus, ChevronDown, Building2, GitFork, Shield, Zap, UnfoldHorizontal, Sparkles
} from 'lucide-react';
import { 
  ConnectionTopology, 
  handleCreateNewConnection, 
  ProjectConnection 
} from '../../core/store/projectConnectionsStore';
import { Language } from '../../types';
import { t } from '../../locales';

export interface NewConnectionDropdownProps {
  lang: Language;
  variant?: 'switcher' | 'header' | 'modal' | 'compact';
  onCreated?: (conn: ProjectConnection) => void;
  onCloseParentModal?: () => void;
  className?: string;
  showSubtitle?: boolean;
}

interface ConnectionModelOption {
  topology: ConnectionTopology;
  titleFa: string;
  titleEn: string;
  subtitleFa: string;
  subtitleEn: string;
  badgeFa: string;
  badgeEn: string;
  icon: React.ReactNode;
  borderHoverColor: string;
  bgHoverColor: string;
}

const CONNECTION_MODELS: ConnectionModelOption[] = [
  {
    topology: 'BEAM_TO_COLUMN',
    titleFa: 'تیر به ستون (Beam-to-Column)',
    titleEn: 'Beam-to-Column Connection',
    subtitleFa: 'اتصال گیردار یا برشی تیر به بال/جان ستون',
    subtitleEn: 'Moment or shear connection to column',
    badgeFa: 'تیر به ستون',
    badgeEn: 'Beam-Column',
    icon: <Building2 className="w-4 h-4 text-sky-500 shrink-0" />,
    borderHoverColor: 'hover:border-sky-500/40',
    bgHoverColor: 'hover:bg-sky-500/5 dark:hover:bg-sky-500/10'
  },
  {
    topology: 'BEAM_TO_BEAM',
    titleFa: 'تیر به تیر (Beam-to-Beam)',
    titleEn: 'Beam-to-Beam Connection',
    subtitleFa: 'اتصال فرعی با نبشی جان به شاه‌تیر اصلی',
    subtitleEn: 'Secondary beam to main girder',
    badgeFa: 'تیر به تیر',
    badgeEn: 'Beam-Beam',
    icon: <GitFork className="w-4 h-4 shrink-0" style={{ color: '#A00A0A' }} />,
    borderHoverColor: 'hover:border-[#A00A0A]/50',
    bgHoverColor: 'hover:bg-[#A00A0A]/5 dark:hover:bg-[#A00A0A]/10'
  },
  {
    topology: 'BASE_PLATE',
    titleFa: 'کف‌ستون به پی (Column Base Plate)',
    titleEn: 'Column Base Plate',
    subtitleFa: 'صفحه زیرستون مفصلی یا گیردار با انکربولت',
    subtitleEn: 'Base plate with anchor rods & grout',
    badgeFa: 'کف‌ستون',
    badgeEn: 'Base Plate',
    icon: <Shield className="w-4 h-4 text-amber-500 shrink-0" />,
    borderHoverColor: 'hover:border-amber-500/40',
    bgHoverColor: 'hover:bg-amber-500/5 dark:hover:bg-amber-500/10'
  },
  {
    topology: 'BRACING_GUSSET',
    titleFa: 'مهاربند به قاب (Bracing Gusset Plate)',
    titleEn: 'Bracing Gusset Plate',
    subtitleFa: 'ورق لچکی گاست‌پلیت به گوشه فریم',
    subtitleEn: 'Gusset plate connection to frame',
    badgeFa: 'مهاربند',
    badgeEn: 'Bracing',
    icon: <Zap className="w-4 h-4 text-rose-500 shrink-0" />,
    borderHoverColor: 'hover:border-rose-500/40',
    bgHoverColor: 'hover:bg-rose-500/5 dark:hover:bg-rose-500/10'
  },
  {
    topology: 'MEMBER_SPLICE',
    titleFa: 'وصله تیر / ستون (Member Splice)',
    titleEn: 'Member Splice',
    subtitleFa: 'وصله پیچی با ورق‌های روکش بال و جان',
    subtitleEn: 'Cover plate splice for beams & columns',
    badgeFa: 'وصله اعضا',
    badgeEn: 'Member Splice',
    icon: <UnfoldHorizontal className="w-4 h-4 text-purple-500 shrink-0" />,
    borderHoverColor: 'hover:border-purple-500/40',
    bgHoverColor: 'hover:bg-purple-500/5 dark:hover:bg-purple-500/10'
  }
];

export const NewConnectionDropdown: React.FC<NewConnectionDropdownProps> = ({
  lang,
  variant = 'switcher',
  onCreated,
  onCloseParentModal,
  className = '',
  showSubtitle = true
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isRTL = lang === 'fa' || lang === 'ar';
  const isFa = lang === 'fa';

  // Close dropdown on outside click or escape
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
      document.addEventListener('touchstart', handleOutsideClick);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelectModel = (topology: ConnectionTopology) => {
    setIsOpen(false);
    const newConn = handleCreateNewConnection(topology, {
      lang,
      onCloseModal: onCloseParentModal
    });
    if (onCreated) {
      onCreated(newConn);
    }
  };

  // Button styling based on variant
  const getButtonClass = () => {
    if (variant === 'header') {
      return 'flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-950 font-black rounded-xl text-xs shadow-md active:scale-95 transition-all cursor-pointer border border-amber-600/40';
    }
    if (variant === 'modal') {
      return 'flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold text-xs rounded-xl shadow-sm transition-all cursor-pointer border border-amber-400/30';
    }
    if (variant === 'compact') {
      return 'flex items-center gap-1 px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-lg shadow-xs transition-all cursor-pointer';
    }
    // Default: 'switcher'
    return 'h-7 sm:h-7.5 flex items-center gap-1.5 px-2.5 sm:px-3 py-1 bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 font-bold rounded-lg shadow-xs transition-all cursor-pointer border border-amber-600/30 text-xs shrink-0 select-none';
  };

  const isFullWidth = className.includes('w-full');

  return (
    <div className={`relative ${isFullWidth ? 'block w-full' : 'inline-block'} ${className}`} ref={containerRef}>
      {/* Primary Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        className={`${getButtonClass()} ${isFullWidth ? 'w-full justify-center py-2' : ''}`}
        title={isFa ? 'افزودن اتصال جدید به پروژه (۵ مدل استاندارد سازه‌ای)' : 'Add New Connection (5 Standard Structural Models)'}
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
        <span>{t('actions.newConnection', lang, '+ اتصال جدید')}</span>
        <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* 5-Model Context Dropdown Menu */}
      {isOpen && (
        <div 
          className={`absolute top-full mt-2 w-72 sm:w-80 max-h-[min(82vh,540px)] overflow-y-auto overscroll-contain touch-pan-y bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-2 z-[100] animate-in fade-in zoom-in-95 duration-150 ${
            isRTL ? 'right-0 sm:right-0 left-auto' : 'left-0 sm:left-0 right-auto'
          }`}
          dir={isRTL ? 'rtl' : 'ltr'}
          style={{ scrollbarWidth: 'thin', overscrollBehavior: 'contain' }}
          onWheel={(e) => e.stopPropagation()}
        >
          {/* Header Banner */}
          <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800/80 mb-1 flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>{isFa ? 'انتخاب مدل اتصال جدید' : 'Select Connection Model'}</span>
            </span>
            <span className="text-[10px] font-mono font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 px-1.5 py-0.5 rounded">
              {isFa ? '۵ مدل استاندارد' : '5 Models'}
            </span>
          </div>

          {/* 5 Standard Models List */}
          <div className="space-y-1">
            {CONNECTION_MODELS.map((model) => {
              const isBeamToBeam = model.topology === 'BEAM_TO_BEAM';
              return (
                <button
                  key={model.topology}
                  type="button"
                  onClick={() => handleSelectModel(model.topology)}
                  className={`w-full text-start p-2.5 rounded-xl border border-transparent ${model.borderHoverColor} ${model.bgHoverColor} hover:shadow-xs transition-all flex items-start gap-2.5 group cursor-pointer`}
                >
                  <div 
                    className={`p-2 rounded-xl border group-hover:scale-105 transition-transform ${
                      isBeamToBeam 
                        ? '' 
                        : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700/80'
                    }`}
                    style={isBeamToBeam ? { backgroundColor: 'rgba(160, 10, 10, 0.1)', color: '#A00A0A', borderColor: 'rgba(160, 10, 10, 0.25)' } : undefined}
                  >
                    {model.icon}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className={`text-xs font-bold text-slate-800 dark:text-slate-100 ${
                        isBeamToBeam ? 'group-hover:text-[#A00A0A]' : 'group-hover:text-amber-600 dark:group-hover:text-amber-400'
                      } transition-colors truncate`}>
                        {isFa ? model.titleFa : model.titleEn}
                      </span>
                      <span 
                        className={`text-[9px] font-semibold shrink-0 ${
                          isBeamToBeam 
                            ? 'px-1.5 py-0.5 rounded border' 
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                        style={isBeamToBeam ? { backgroundColor: 'rgba(160, 10, 10, 0.1)', color: '#A00A0A', borderColor: 'rgba(160, 10, 10, 0.25)' } : undefined}
                      >
                        {isFa ? model.badgeFa : model.badgeEn}
                      </span>
                    </div>

                    {showSubtitle && (
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                        {isFa ? model.subtitleFa : model.subtitleEn}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
