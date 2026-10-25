import React, { useState, useRef, useEffect } from 'react';
import { 
  Layers, ChevronDown, Plus, Copy, Trash2, CheckCircle2, 
  AlertTriangle, FileSpreadsheet, Sparkles, Check, Edit3,
  Undo2, Redo2
} from 'lucide-react';
import { useProjectConnectionsStore, ProjectConnection, calculateLimitStates } from '../../core/store/projectConnectionsStore';
import { useUndoRedoStore } from '../../core/history/useUndoRedoStore';
import { Language, ConnectionCategory } from '../../types';
import { t } from '../../locales';
import { NewConnectionDropdown } from './NewConnectionDropdown';

interface ConnectionSwitcherBarProps {
  lang: Language;
  onOpenScheduleModal: () => void;
  onConnectionSwitched?: (conn: ProjectConnection) => void;
}

export function ConnectionSwitcherBar({
  lang,
  onOpenScheduleModal,
  onConnectionSwitched
}: ConnectionSwitcherBarProps) {
  const isRTL = lang === 'fa' || lang === 'ar';
  const { 
    connections, 
    activeConnectionId, 
    setActiveConnectionId, 
    getActiveConnection, 
    addConnection, 
    duplicateConnection, 
    deleteConnection,
    updateConnection
  } = useProjectConnectionsStore();

  const { canUndo, canRedo, undo, redo } = useUndoRedoStore();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [newMenuOpen, setNewMenuOpen] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameText, setRenameText] = useState('');
  
  const dropdownRef = useRef<HTMLDivElement>(null);
  const newMenuRef = useRef<HTMLDivElement>(null);

  const activeConn = getActiveConnection();

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
      if (newMenuRef.current && !newMenuRef.current.contains(e.target as Node)) {
        setNewMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, []);

  const handleSelect = (id: string) => {
    setActiveConnectionId(id);
    setDropdownOpen(false);
    const target = connections.find(c => c.id === id);
    if (target && onConnectionSwitched) {
      onConnectionSwitched(target);
    }
  };

  const handleCreateNew = (category: ConnectionCategory) => {
    const newConn = addConnection(category);
    setNewMenuOpen(false);
    if (onConnectionSwitched) {
      onConnectionSwitched(newConn);
    }
  };

  const handleDuplicate = () => {
    if (!activeConn) return;
    const duplicated = duplicateConnection(activeConn.id);
    if (onConnectionSwitched) {
      onConnectionSwitched(duplicated);
    }
  };

  const handleStartRename = () => {
    if (!activeConn) return;
    setRenameText(activeConn.name);
    setIsRenaming(true);
  };

  const handleSaveRename = () => {
    if (activeConn && renameText.trim()) {
      updateConnection(activeConn.id, { name: renameText.trim() });
    }
    setIsRenaming(false);
  };

  if (!activeConn) return null;

  // Single Source of Truth: derive maxDcr and isPass strictly from limitStates
  const activeLimitStates = calculateLimitStates(activeConn);
  const maxDcr = activeLimitStates.length > 0
    ? Math.max(...activeLimitStates.map(ls => (typeof ls.dcr === 'number' && !isNaN(ls.dcr)) ? ls.dcr : 0))
    : (activeConn.dcrMax ?? 0);
  const hasFailedLs = activeLimitStates.some(ls => ls.status === 'FAIL' || ls.dcr > 1.00);
  const isPass = activeLimitStates.length > 0
    ? (maxDcr <= 1.00 && !hasFailedLs)
    : (maxDcr <= 1.00 && activeConn.status !== 'FAIL');
  const dcrPercent = Math.round(maxDcr * 100);
  const isMarginal = isPass && maxDcr > 0.90;

  // Localized title for default connections
  const getConnectionDisplayName = (conn: ProjectConnection) => {
    if (conn.mark === 'CON-01') {
      return t('connection.beamWebShear', lang, conn.name);
    }
    if (conn.mark === 'BP-01') {
      return t('connection.columnBasePlate', lang, conn.name);
    }
    return conn.name;
  };

  const getBehaviorLabel = (conn: ProjectConnection) => {
    if (conn.type === 'BASE_PLATE' || conn.category === 'base_plate') {
      return t('actions.basePlate', lang, 'کف‌ستون');
    }
    if (conn.category === 'moment') {
      return t('connection.momentBehavior', lang, 'گیردار');
    }
    return t('connection.shearBehavior', lang, 'مفصلی');
  };

  return (
    <div 
      className="w-full h-9 min-h-[36px] max-h-9 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-xl px-2 sm:px-3 shadow-xs flex items-center justify-between gap-1.5 sm:gap-2.5 text-xs select-none overflow-visible relative z-30 shrink-0"
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      {/* ------------------------------------------------------------- */}
      {/* 1. START: + NEW CONNECTION, SELECTOR & DCR STATUS BADGE       */}
      {/* ------------------------------------------------------------- */}
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink-0">
        {/* + New Connection Dropdown */}
        <NewConnectionDropdown
          lang={lang}
          variant="switcher"
          onCreated={(conn) => {
            if (onConnectionSwitched) {
              onConnectionSwitched(conn);
            }
          }}
        />

        <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 shrink-0" />

        {/* Dropdown Menu for Switching Connections */}
        <div className="relative shrink-0" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(prev => !prev)}
            className="h-7 sm:h-7.5 flex items-center gap-1.5 px-2 sm:px-2.5 bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200 dark:hover:bg-slate-700/90 border border-slate-300 dark:border-slate-700 rounded-lg font-bold text-slate-800 dark:text-white transition-all cursor-pointer shadow-2xs text-xs"
            title={lang === 'fa' ? 'انتخاب و سوئیچ میان اتصالات پروژه' : 'Switch Connection'}
          >
            <Layers className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="font-mono text-amber-600 dark:text-amber-400 bg-amber-500/10 px-1 py-0.2 rounded text-[10px]">
              {activeConn.mark}
            </span>
            <span className="truncate max-w-[110px] sm:max-w-[170px] lg:max-w-[220px] text-slate-900 dark:text-slate-100 text-xs">
              {getConnectionDisplayName(activeConn)}
            </span>
            <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Floating Dropdown List */}
          {dropdownOpen && (
            <div 
              className={`absolute top-full mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150 ${
                isRTL ? 'right-0 sm:right-0 left-auto' : 'left-0 sm:left-0 right-auto'
              }`}
              style={{ overscrollBehavior: 'contain' }}
              onWheel={(e) => e.stopPropagation()}
            >
              <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 mb-1">
                <span>{lang === 'fa' ? 'اتصالات ثبت‌شده در این پروژه' : 'Connections in this Project'}</span>
                <span className="text-[10px] font-mono text-amber-500">{connections.length} {lang === 'fa' ? 'مورد' : 'total'}</span>
              </div>

              <div 
                className="max-h-64 overflow-y-auto overscroll-contain touch-pan-y space-y-1"
                style={{ scrollbarWidth: 'thin', overscrollBehavior: 'contain' }}
                onWheel={(e) => e.stopPropagation()}
              >
                {connections.map(conn => {
                  const isSelected = conn.id === activeConn.id;
                  const connLimitStates = calculateLimitStates(conn);
                  const itemMaxDcr = connLimitStates.length > 0
                    ? Math.max(...connLimitStates.map(ls => (typeof ls.dcr === 'number' && !isNaN(ls.dcr)) ? ls.dcr : 0))
                    : (conn.dcrMax ?? 0);
                  const itemHasFailedLs = connLimitStates.some(ls => ls.status === 'FAIL' || ls.dcr > 1.00);
                  const itemPass = connLimitStates.length > 0
                    ? (itemMaxDcr <= 1.00 && !itemHasFailedLs)
                    : (itemMaxDcr <= 1.00 && conn.status !== 'FAIL');
                  const itemDCR = Math.round(itemMaxDcr * 100);
                  const itemMarginal = itemPass && itemMaxDcr > 0.90;

                  return (
                    <button
                      key={conn.id}
                      onClick={() => handleSelect(conn.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-start transition-all cursor-pointer ${
                        isSelected 
                          ? 'bg-amber-500/15 border border-amber-500/30 text-slate-950 dark:text-white font-bold' 
                          : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span className="font-mono text-xs font-bold px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-amber-600 dark:text-amber-400 shrink-0">
                          {conn.mark}
                        </span>
                        <div className="flex flex-col min-w-0">
                          <span className="truncate text-xs">{getConnectionDisplayName(conn)}</span>
                          <span className="text-[10px] text-slate-400 truncate">
                            {conn.columnProfileName} {conn.beamProfileName ? `• ${conn.beamProfileName}` : ''}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 ms-2">
                        <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full ${
                          !itemPass 
                            ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400' 
                            : itemMarginal 
                            ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400' 
                            : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        }`}>
                          {itemDCR}%
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-amber-500" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-1.5 mt-1.5 flex justify-between">
                <button
                  onClick={() => {
                    setDropdownOpen(false);
                    onOpenScheduleModal();
                  }}
                  className="w-full text-center py-1.5 text-xs text-amber-600 dark:text-amber-400 font-bold hover:underline"
                >
                  {lang === 'fa' ? 'مشاهده جدول کامل تیپ‌بندی و متره →' : 'View Full Schedule & MTO Table →'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Inline Rename input if active */}
        {isRenaming ? (
          <div className="flex items-center gap-1 shrink-0">
            <input
              type="text"
              value={renameText}
              onChange={(e) => setRenameText(e.target.value)}
              className="px-2 py-0.5 bg-white dark:bg-slate-800 border border-amber-500 rounded text-xs w-36 text-slate-900 dark:text-white outline-none"
              autoFocus
            />
            <button
              onClick={handleSaveRename}
              className="px-1.5 py-0.5 bg-emerald-600 text-white font-bold rounded text-xs hover:bg-emerald-700"
            >
              ✓
            </button>
            <button
              onClick={() => setIsRenaming(false)}
              className="px-1.5 py-0.5 bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded text-xs"
            >
              ✕
            </button>
          </div>
        ) : (
          <button
            onClick={handleStartRename}
            className="text-slate-400 hover:text-amber-500 p-1 rounded transition-colors shrink-0"
            title={lang === 'fa' ? 'ویرایش نام اتصال جاری' : 'Rename Connection'}
          >
            <Edit3 className="w-3 h-3" />
          </button>
        )}

        {/* DCR & Status Badge */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${
            !isPass 
              ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30' 
              : isMarginal
              ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30'
              : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
          }`}>
            {isPass ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
            <span>{isPass ? (isMarginal ? (lang === 'fa' ? 'PASS (مرزی)' : 'PASS (Marginal)') : 'PASS') : 'FAIL'}</span>
            <span className="font-mono">({dcrPercent}%)</span>
          </span>

          <span className="text-[10px] font-bold text-slate-400 hidden xl:inline">
            {getBehaviorLabel(activeConn)}
          </span>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 2. END: DUPLICATE, MTO TABLE, UNDO/REDO, DELETE              */}
      {/* ------------------------------------------------------------- */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Quick Undo / Redo Buttons */}
        <div className="hidden sm:flex items-center gap-0.5 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0">
          <button
            type="button"
            onClick={() => undo()}
            disabled={!canUndo}
            className={`w-6 h-6 rounded flex items-center justify-center transition-all ${
              canUndo
                ? 'text-slate-700 dark:text-slate-200 hover:text-amber-500 hover:bg-white dark:hover:bg-slate-700 cursor-pointer active:scale-95'
                : 'text-slate-400 dark:text-slate-600 opacity-30 cursor-not-allowed'
            }`}
            title={lang === 'fa' ? 'واگرد تغییرات (Ctrl+Z)' : 'Undo (Ctrl+Z)'}
          >
            <Undo2 className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => redo()}
            disabled={!canRedo}
            className={`w-6 h-6 rounded flex items-center justify-center transition-all ${
              canRedo
                ? 'text-slate-700 dark:text-slate-200 hover:text-amber-500 hover:bg-white dark:hover:bg-slate-700 cursor-pointer active:scale-95'
                : 'text-slate-400 dark:text-slate-600 opacity-30 cursor-not-allowed'
            }`}
            title={lang === 'fa' ? 'تکرار تغییرات (Ctrl+Y)' : 'Redo (Ctrl+Y)'}
          >
            <Redo2 className="w-3 h-3" />
          </button>
        </div>

        {/* Duplicate Button */}
        <button
          onClick={handleDuplicate}
          className="h-7 sm:h-7.5 hidden md:flex items-center gap-1 px-2 sm:px-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-lg border border-slate-200 dark:border-slate-700 transition-all cursor-pointer text-xs shrink-0"
          title={lang === 'fa' ? 'تکثیر پارامترهای اتصال جاری جهت ساخت اتصال جدید' : 'Duplicate Current Connection'}
        >
          <Copy className="w-3 h-3 text-slate-500 shrink-0" />
          <span>{t('actions.duplicate', lang)}</span>
        </button>

        {/* Project Schedule & MTO Table Modal Button */}
        <button
          onClick={onOpenScheduleModal}
          className="h-7 sm:h-7.5 flex items-center gap-1.5 px-2.5 sm:px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg shadow-xs transition-all cursor-pointer text-xs shrink-0 active:scale-95"
          title={lang === 'fa' ? 'باز کردن جدول ماتریسی تیپ‌بندی و متره تجمیعی پروژه' : 'Open Schedule & Material Takeoff'}
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-100 shrink-0" />
          <span className="whitespace-nowrap">{t('actions.mtoSchedule', lang)}</span>
        </button>

        {/* Delete Connection (if > 1) */}
        {connections.length > 1 && (
          <button
            onClick={() => {
              if (confirm(lang === 'fa' ? `آیا از حذف اتصال ${activeConn.mark} مطمئن هستید؟` : `Delete ${activeConn.mark}?`)) {
                deleteConnection(activeConn.id);
              }
            }}
            className="w-7 h-7 flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors shrink-0"
            title={lang === 'fa' ? 'حذف این اتصال از پروژه' : 'Delete'}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
