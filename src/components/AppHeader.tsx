import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Moon, Sun, Globe, Sliders, BarChart3, 
  LogIn, LogOut, User as UserIcon, Check, Settings,
  Menu, X, FileSpreadsheet, FileText, QrCode,
  Save, FolderOpen, ChevronRight, ChevronLeft, ShieldCheck, Layers,
  FolderPlus, Calculator, Undo2, Redo2, Download, Upload, Building2, MoreHorizontal,
  CloudUpload, CloudDownload, Users, Briefcase, Boxes, Factory, ClipboardCheck,
  BookOpen
} from 'lucide-react';
import { UserProfile, TenantInfo } from '../services/neonProjectsService';
import { Language } from '../types';
import { t, LANGUAGES, isRtlLanguage } from '../locales';
import { XviraLogo } from './Logo';
import { ProjectToolsDropdown } from './ProjectToolsDropdown';
import { ThemeToggle } from './ThemeToggle';
import { useProjectConnectionsStore } from '../core/store/projectConnectionsStore';
import { useUndoRedoStore } from '../core/history/useUndoRedoStore';
import { useAppStore } from '../store';
import { exportProjectToXviraFile, readAndApplyXviraFile } from '../core/project/projectFileManager';

export interface AppHeaderProps {
  workflowStage: 'input' | 'results';
  setWorkflowStage: (stage: 'input' | 'results') => void;
  lang: Language;
  setLang: (lang: Language) => void;
  isDarkMode: boolean;
  setIsDarkMode: (isDark: boolean) => void;
  onToggleTheme?: () => void;
  user?: UserProfile | null;
  tenant?: TenantInfo | null;
  isSignedIn: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenTeamModal?: () => void;
  onOpenCrmModal?: () => void;
  onOpenInventoryModal?: () => void;
  onOpenFabricationModal?: () => void;
  onOpenInspectionModal?: () => void;
  onOpenCatalogModal?: () => void;
  onOpenEtabsModal: () => void;
  onOpenProjectModal: () => void;
  onOpenInspectionMode: () => void;
  onSaveProject: () => void;
  onOpenLoadModal: () => void;
  onOpenSettingsModal: () => void;
  onOpenScheduleModal?: () => void;
  onOpenCalculatorModal?: () => void;
  onSaveToGoogleDrive?: () => void;
  onOpenDrivePickerModal?: () => void;
  isSavingToDrive?: boolean;
  activeMainView?: 'landing' | 'studio';
  setActiveMainView?: (view: 'landing' | 'studio') => void;
}

export function AppHeader({
  workflowStage,
  setWorkflowStage,
  activeMainView = 'studio',
  setActiveMainView,
  lang,
  setLang,
  isDarkMode,
  setIsDarkMode,
  onToggleTheme,
  user,
  tenant,
  isSignedIn,
  onSignIn,
  onSignOut,
  onOpenTeamModal,
  onOpenCrmModal,
  onOpenInventoryModal,
  onOpenFabricationModal,
  onOpenInspectionModal,
  onOpenCatalogModal,
  onOpenEtabsModal,
  onOpenProjectModal,
  onOpenInspectionMode,
  onSaveProject,
  onOpenLoadModal,
  onOpenSettingsModal,
  onOpenScheduleModal,
  onOpenCalculatorModal,
  onSaveToGoogleDrive,
  onOpenDrivePickerModal,
  isSavingToDrive
}: AppHeaderProps) {
  const isRTL = isRtlLanguage(lang);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [overflowMenuOpen, setOverflowMenuOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [newProjectModalOpen, setNewProjectModalOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const { projects, activeProjectId, switchProject, connections, activeConnectionId } = useProjectConnectionsStore();
  const { canUndo, canRedo, undo, redo } = useUndoRedoStore();
  const { projectMetadata, designCode } = useAppStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const langMenuRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const overflowMenuRef = useRef<HTMLDivElement>(null);

  const handleExportXvira = () => {
    exportProjectToXviraFile(projectMetadata, connections, activeConnectionId, designCode);
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await readAndApplyXviraFile(file, lang);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleConfirmNewProject = () => {
    const { createNewProject } = useProjectConnectionsStore.getState();
    const name = newProjectName.trim();
    createNewProject(name || undefined);
    setNewProjectName('');
    setNewProjectModalOpen(false);
    setWorkflowStage('input');
  };

  // Click outside to auto-close desktop menus (language, profile & overflow)
  useEffect(() => {
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
      if (overflowMenuRef.current && !overflowMenuRef.current.contains(e.target as Node)) {
        setOverflowMenuOpen(false);
      }
    };
    if (langMenuOpen || profileMenuOpen || overflowMenuOpen) {
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('touchstart', handleOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [langMenuOpen, profileMenuOpen, overflowMenuOpen]);

  // Lock body scroll and listen for Escape key when mobile drawer is open
  useEffect(() => {
    if (mobileDrawerOpen) {
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setMobileDrawerOpen(false);
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = '';
        window.removeEventListener('keydown', handleKeyDown);
      };
    } else {
      document.body.style.overflow = '';
    }
  }, [mobileDrawerOpen]);

  const handleDrawerAction = (action?: () => void) => {
    setMobileDrawerOpen(false);
    if (action) {
      action();
    }
  };

  return (
    <header className="h-11 sm:h-12 steel-header-bar steel-header-adaptive text-white flex items-center justify-between px-2 sm:px-3 md:px-5 shrink-0 sticky top-0 z-40 select-none shadow-md gap-1.5 sm:gap-2.5">
      {/* ------------------------------------------------------------- */}
      {/* 1. START SECTION: Brand Logo & Unified Title */}
      {/* ------------------------------------------------------------- */}
      {/* 1. START SECTION: Logo & Version */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          onClick={() => setActiveMainView?.(activeMainView === 'landing' ? 'studio' : 'landing')}
          className="flex items-center gap-1.5 sm:gap-2 cursor-pointer group text-start focus:outline-none"
          title={lang === 'fa' ? 'سوئیچ بین صفحه معرفی و استودیوی طراحی' : 'Toggle Landing / Design Studio'}
          dir="ltr"
        >
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center filter drop-shadow-md shrink-0 group-hover:scale-105 transition-transform">
            <XviraLogo className="w-7 h-7 sm:w-8 sm:h-8" showText={false} />
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5" dir="ltr">
            <span className="text-sm sm:text-base md:text-lg font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-slate-100 via-amber-200 to-amber-400 select-none group-hover:text-amber-300 transition-colors">
              Xvira
            </span>
            <span className="text-[9px] font-mono font-black uppercase bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 border border-amber-600/40 px-1.5 py-0.2 rounded shadow-xs tracking-wider whitespace-nowrap">
              PRO V4.3
            </span>
          </div>
        </button>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 2. CENTER SECTION: Landing / Studio & Workflow Switcher */}
      {/* ------------------------------------------------------------- */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {/* Landing vs Studio Toggle Button */}
        {setActiveMainView && (
          <button
            onClick={() => setActiveMainView(activeMainView === 'landing' ? 'studio' : 'landing')}
            className={`h-7 sm:h-7.5 px-2 sm:px-2.5 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs ${
              activeMainView === 'landing'
                ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-amber-500/20'
                : 'bg-slate-800/80 hover:bg-slate-750 text-slate-300 hover:text-white border-slate-700 hover:border-amber-500/50'
            }`}
            title={lang === 'fa' ? 'صفحه فرود و معرفی قابلیت‌های سامانه' : 'Landing Page & System Overview'}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {lang === 'fa' ? (activeMainView === 'landing' ? 'صفحه معرفی' : 'معرفی نرم‌افزار') : 'Landing'}
            </span>
          </button>
        )}

        <nav 
          aria-label="Workflow Navigation"
          className="flex items-center p-0.5 bg-slate-900/90 dark:bg-slate-900 border border-slate-700/60 rounded-lg shadow-inner gap-0.5"
        >
          {/* Tab 1: Inputs */}
          <button
            onClick={() => {
              setActiveMainView?.('studio');
              setWorkflowStage('input');
            }}
            className={`flex items-center gap-1 sm:gap-1.5 py-1 px-2 sm:px-2.5 md:px-3 h-7 sm:h-7.5 rounded-md text-[11px] sm:text-xs whitespace-nowrap transition-all cursor-pointer ${
              activeMainView === 'studio' && workflowStage === 'input'
                ? 'font-bold bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-xs'
                : 'font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
            title={t('inputsTooltip', lang)}
          >
            <Sliders className="w-3.5 h-3.5 shrink-0" />
            <span className="whitespace-nowrap">{t('inputs', lang)}</span>
          </button>

          {/* Tab 2: Results */}
          <button
            onClick={() => {
              setActiveMainView?.('studio');
              setWorkflowStage('results');
            }}
            className={`flex items-center gap-1 sm:gap-1.5 py-1 px-2 sm:px-2.5 md:px-3 h-7 sm:h-7.5 rounded-md text-[11px] sm:text-xs whitespace-nowrap transition-all cursor-pointer ${
              activeMainView === 'studio' && workflowStage === 'results'
                ? 'font-bold bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-xs'
                : 'font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
            title={t('resultsTooltip', lang)}
          >
            <BarChart3 className="w-3.5 h-3.5 shrink-0" />
            <span className="whitespace-nowrap">{t('results', lang)}</span>
          </button>
        </nav>

        {/* Undo / Redo History Controls */}
        <div className="flex items-center gap-0.5 p-0.5 bg-slate-900/90 dark:bg-slate-900 border border-slate-700/60 rounded-lg shadow-inner">
          <button
            type="button"
            onClick={() => undo()}
            disabled={!canUndo}
            className={`w-6.5 h-6.5 sm:w-7 sm:h-7 rounded flex items-center justify-center transition-all ${
              canUndo
                ? 'text-slate-200 hover:text-amber-400 hover:bg-slate-800/80 active:scale-95 cursor-pointer'
                : 'text-slate-600 opacity-30 cursor-not-allowed'
            }`}
            title={t('undoTooltip', lang)}
            aria-label="Undo"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => redo()}
            disabled={!canRedo}
            className={`w-6.5 h-6.5 sm:w-7 sm:h-7 rounded flex items-center justify-center transition-all ${
              canRedo
                ? 'text-slate-200 hover:text-amber-400 hover:bg-slate-800/80 active:scale-95 cursor-pointer'
                : 'text-slate-600 opacity-30 cursor-not-allowed'
            }`}
            title={t('redoTooltip', lang)}
            aria-label="Redo"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 3. DESKTOP END SECTION (>= 768px): Unified Dropdown & Tools */}
      {/* ------------------------------------------------------------- */}
      <div className="hidden md:flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Hidden File Input for .xvira */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileSelected}
          accept=".xvira,.json"
          className="hidden"
        />

        {/* 1. Master Consolidated Project Management Dropdown */}
        <ProjectToolsDropdown
          lang={lang}
          onOpenEtabsModal={onOpenEtabsModal}
          onOpenProjectModal={onOpenProjectModal}
          onOpenInspectionMode={onOpenInspectionMode}
          onSaveProject={onSaveProject}
          onOpenLoadModal={onOpenLoadModal}
          onOpenSettingsModal={onOpenSettingsModal}
          onOpenScheduleModal={onOpenScheduleModal}
          onOpenCalculatorModal={onOpenCalculatorModal}
          onOpenNewProjectModal={() => {
            setNewProjectName('');
            setNewProjectModalOpen(true);
          }}
          onSaveToGoogleDrive={onSaveToGoogleDrive}
          onOpenDrivePickerModal={onOpenDrivePickerModal}
          isSavingToDrive={isSavingToDrive}
          onOpenCatalogModal={onOpenCatalogModal}
        />

        {/* 2. Direct Tools (Visible on Wide Desktop >= 1360px) */}
        <div className="hidden min-[1360px]:flex items-center gap-1.5 sm:gap-2">
          {/* 24-Page Engineering Catalog & User Guide Button */}
          {onOpenCatalogModal && (
            <button
              onClick={onOpenCatalogModal}
              className="h-7.5 sm:h-8 py-1.5 px-2.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 hover:text-amber-200 text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-95 group"
              title={lang === 'fa' ? 'کاتالوگ جامع و راهنمای کاربری نرم‌افزار Xvira (۲۴ صفحه)' : 'Xvira Comprehensive 24-Page Catalog & Manual'}
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-400 group-hover:scale-110 transition-transform shrink-0" />
              <span className="font-bold whitespace-nowrap">
                {lang === 'fa' ? 'کاتالوگ و راهنما (۲۴ ص)' : 'Handbook (24P)'}
              </span>
            </button>
          )}

          {/* Engineering Calculator & Unit Converter Button */}
          {onOpenCalculatorModal && (
            <button
              onClick={onOpenCalculatorModal}
              className="h-7.5 sm:h-8 py-1.5 px-2.5 rounded-lg bg-slate-800/80 hover:bg-slate-750 border border-slate-700 hover:border-amber-500/60 text-amber-400 hover:text-amber-300 text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-95 group"
              title={t('calculatorAndUnits', lang)}
            >
              <Calculator className="w-3.5 h-3.5 text-amber-400 group-hover:scale-110 transition-transform shrink-0" />
              <span className="font-bold whitespace-nowrap">
                {t('calculator', lang)}
              </span>
            </button>
          )}

          {/* Divider */}
          <div className="h-4 w-px bg-slate-700/80 mx-0.5" />

          {/* Language Selector */}
          <div className="relative" ref={langMenuRef}>
            <button
              onClick={() => setLangMenuOpen(prev => !prev)}
              className="w-7.5 sm:w-8 h-7.5 sm:h-8 rounded-lg flex items-center justify-center bg-slate-800/80 border border-slate-700 hover:bg-slate-700/80 text-slate-200 hover:text-white transition-all shadow-xs cursor-pointer"
              title={t('language', lang)}
              aria-label="Select Language"
              aria-expanded={langMenuOpen}
            >
              <span className="text-[11px] font-mono font-black uppercase text-amber-400">
                {lang}
              </span>
            </button>

            {langMenuOpen && (
              <div 
                className={`absolute top-full mt-2 w-44 max-h-[min(80vh,380px)] overflow-y-auto overscroll-contain touch-pan-y bg-slate-900/95 backdrop-blur-md border border-slate-700 rounded-xl shadow-2xl p-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150 ${
                  isRTL ? 'left-0 sm:left-1 right-auto' : 'right-0 sm:right-1 left-auto'
                }`}
                style={isRTL ? { left: 0, right: 'auto', scrollbarWidth: 'thin' } : { right: 0, left: 'auto', scrollbarWidth: 'thin' }}
                onWheel={(e) => e.stopPropagation()}
              >
                {LANGUAGES.map(item => (
                  <button
                    key={item.code}
                    onClick={() => {
                      setLang(item.code);
                      setLangMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      lang === item.code 
                        ? 'bg-amber-500/20 text-amber-300 font-black' 
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <span>{item.flag}</span>
                      <span>{item.nativeName}</span>
                    </span>
                    {lang === item.code && <Check className="w-3.5 h-3.5 text-amber-400" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Theme Toggle */}
          <ThemeToggle
            isDarkMode={isDarkMode}
            onToggle={onToggleTheme || (() => setIsDarkMode(!isDarkMode))}
            lang={lang}
          />

          {/* User Authentication: Neon Workspace Profile & Sign-In */}
          {!isSignedIn ? (
            <button
              onClick={onSignIn}
              className="h-7.5 sm:h-8 px-2.5 sm:px-3 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap active:scale-95"
              title={t('signInTooltip', lang)}
            >
              <LogIn className="w-3.5 h-3.5 text-amber-500" />
              <span>{t('signInRegister', lang)}</span>
            </button>
          ) : (
            <div className="relative" ref={profileMenuRef}>
              <button
                onClick={() => setProfileMenuOpen(prev => !prev)}
                className="h-7.5 sm:h-8 px-2 sm:px-2.5 rounded-lg bg-slate-800/90 hover:bg-slate-750 border border-slate-700 hover:border-amber-500/50 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer group"
                title={user?.name || user?.email || 'User Profile'}
              >
                <div className="w-4.5 h-4.5 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center text-[10px] font-bold">
                  {(user?.name || user?.email || 'U').charAt(0).toUpperCase()}
                </div>
                <span className="max-w-[85px] truncate text-[11px] text-slate-100">
                  {user?.name || user?.email?.split('@')[0]}
                </span>
                <ChevronRight className={`w-3 h-3 text-slate-400 transition-transform ${profileMenuOpen ? 'rotate-90 text-amber-400' : ''}`} />
              </button>

              {/* Connected Neon Workspace Popup Menu with internal scroll containment */}
              {profileMenuOpen && (
                <div 
                  className={`absolute top-full mt-2 w-72 max-w-[calc(100vw-16px)] max-h-[min(82vh,540px)] overflow-y-auto overscroll-contain touch-pan-y bg-slate-900/95 backdrop-blur-md border border-slate-700 rounded-xl shadow-2xl p-2.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150 text-slate-100 ${
                    isRTL ? 'left-0 sm:left-1 right-auto' : 'right-0 sm:right-1 left-auto'
                  }`}
                  style={isRTL ? { left: 0, right: 'auto', scrollbarWidth: 'thin' } : { right: 0, left: 'auto', scrollbarWidth: 'thin' }}
                  onWheel={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-2.5 pb-2.5 border-b border-slate-800">
                    <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center text-xs font-bold shrink-0">
                      {(user?.name || 'U').charAt(0).toUpperCase()}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="font-bold text-xs text-white truncate">
                        {user?.name || t('structuralEngineer', lang)}
                      </span>
                      <span className="text-[10px] text-slate-400 truncate">
                        {user?.email}
                      </span>
                    </div>
                  </div>

                  {/* Connected Neon DB & Workspace Info */}
                  <div className="py-2.5 border-b border-slate-800 space-y-1.5">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      {t('workspaceCloudDb', lang)}
                    </div>
                    <div className="flex items-center justify-between p-2 rounded-lg bg-slate-800/80 border border-slate-700/80">
                      <div className="flex items-center gap-2 min-w-0">
                        <Building2 className="w-4 h-4 shrink-0 text-amber-400" />
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-bold text-slate-100 truncate max-w-[160px]">
                            {tenant?.name || t('personalWorkspace', lang)}
                          </span>
                          <span className="text-[10px] text-emerald-400 font-mono flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            Neon PostgreSQL
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-medium shrink-0">
                        {tenant?.role || 'owner'}
                      </span>
                    </div>
                  </div>

                  {/* Team & Subordinates Management Button */}
                  <div className="py-2 border-b border-slate-800 space-y-1.5">
                    <button
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onOpenTeamModal?.();
                      }}
                      className="w-full py-1.5 px-2.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <Users className="w-3.5 h-3.5 text-amber-400" />
                        <span>{lang === 'fa' ? 'اعضای دفتر فنی و همکاران' : 'Team & Subordinates'}</span>
                      </div>
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-mono">RBAC</span>
                    </button>

                    <button
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onOpenCrmModal?.();
                      }}
                      className="w-full py-1.5 px-2.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-bold flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <Briefcase className="w-3.5 h-3.5 text-indigo-400" />
                        <span>{lang === 'fa' ? 'کارفرمایان و پرونده‌ها (CRM)' : 'CRM & Dossiers'}</span>
                      </div>
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 font-mono">ERP</span>
                    </button>

                    <button
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onOpenInventoryModal?.();
                      }}
                      className="w-full mt-1.5 py-1.5 px-2.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <Boxes className="w-3.5 h-3.5 text-amber-400" />
                        <span>{lang === 'fa' ? 'انبار کارگاهی و مصالح فولادی' : 'Workshop Inventory'}</span>
                      </div>
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-mono">MTO</span>
                    </button>

                    <button
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onOpenFabricationModal?.();
                      }}
                      className="w-full mt-1.5 py-1.5 px-2.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-bold flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <Factory className="w-3.5 h-3.5 text-indigo-400" />
                        <span>{lang === 'fa' ? 'خط ساخت و صورت‌وضعیت مالی' : 'Fabrication & Billing'}</span>
                      </div>
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 font-mono">PRO</span>
                    </button>

                    <button
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onOpenInspectionModal?.();
                      }}
                      className="w-full mt-1.5 py-1.5 px-2.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <ClipboardCheck className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{lang === 'fa' ? 'کنترل کیفیت و نظارت نصب (QA/QC)' : 'Site Inspection & QA/QC'}</span>
                      </div>
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-mono">NDT</span>
                    </button>
                  </div>

                  {/* Sign Out Button */}
                  <div className="pt-2">
                    <button
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onSignOut();
                      }}
                      className="w-full py-1.5 px-3 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{t('signOut', lang)}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 3. Overflow Menu (Shown on Screens < 1360px & >= 768px to prevent ANY clipping) */}
        <div className="flex min-[1360px]:hidden items-center gap-1.5 relative" ref={overflowMenuRef}>
          {/* Compact Auth button */}
          {!isSignedIn ? (
            <button
              onClick={onSignIn}
              className="h-7.5 sm:h-8 px-2 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-bold flex items-center gap-1 shadow-xs cursor-pointer active:scale-95"
              title={t('signInTooltip', lang)}
            >
              <LogIn className="w-3.5 h-3.5 text-amber-500" />
              <span className="text-[11px] hidden sm:inline">{t('signInRegister', lang)}</span>
            </button>
          ) : (
            <button
              onClick={() => setOverflowMenuOpen(prev => !prev)}
              className="w-7.5 sm:h-8 h-7.5 sm:h-8 rounded-lg bg-slate-800/90 border border-slate-700 flex items-center justify-center cursor-pointer hover:border-amber-500/50"
              title={user?.name || user?.email || 'User Account'}
            >
              <div className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center text-[10px] font-bold">
                {(user?.name || user?.email || 'U').charAt(0).toUpperCase()}
              </div>
            </button>
          )}

          {/* Overflow Button & Popover Container */}
          <div className="relative">
            {/* Overflow Trigger Button (...) */}
            <button
              onClick={() => setOverflowMenuOpen(prev => !prev)}
              className={`w-7.5 sm:w-8 h-7.5 sm:h-8 rounded-lg flex items-center justify-center transition-all cursor-pointer border ${
                overflowMenuOpen
                  ? 'bg-slate-700 text-amber-400 border-amber-500/70 shadow-xs'
                  : 'bg-slate-800/80 hover:bg-slate-750 text-slate-300 hover:text-white border-slate-700 hover:border-amber-500/50'
              }`}
              title={t('moreOptionsTooltip', lang)}
              aria-label="More Options"
              aria-expanded={overflowMenuOpen}
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {/* Overflow Popover Dropdown Panel with internal scroll containment */}
            {overflowMenuOpen && (
              <div 
                className={`absolute top-full mt-2 w-64 sm:w-72 max-w-[calc(100vw-16px)] max-h-[min(82vh,540px)] overflow-y-auto overscroll-contain touch-pan-y bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-xl shadow-2xl p-2.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150 text-slate-100 ${
                  isRTL ? 'left-0 sm:left-1 right-auto origin-top-left' : 'right-0 sm:right-1 left-auto origin-top-right'
                }`}
                style={isRTL ? { left: 0, right: 'auto', scrollbarWidth: 'thin' } : { right: 0, left: 'auto', scrollbarWidth: 'thin' }}
                onWheel={(e) => e.stopPropagation()}
              >
              {/* Header inside popover */}
              <div className="px-2 py-1 text-[11px] font-bold text-slate-400 flex items-center justify-between border-b border-slate-800 mb-2">
                <span>{t('quickTools', lang)}</span>
                <span className="text-[10px] font-mono text-amber-400 font-bold uppercase">{lang}</span>
              </div>

              {/* Calculator Action */}
              {onOpenCalculatorModal && (
                <button
                  onClick={() => {
                    setOverflowMenuOpen(false);
                    onOpenCalculatorModal();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-bold text-slate-200 hover:text-white hover:bg-slate-800/80 border border-transparent hover:border-amber-500/30 transition-all text-start cursor-pointer mb-1.5"
                >
                  <div className="w-7 h-7 rounded-md bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                    <Calculator className="w-3.5 h-3.5" />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-bold text-slate-100 truncate">
                      {t('calculatorAndUnits', lang)}
                    </span>
                    <span className="text-[10px] text-slate-400 truncate">
                      {t('calculatorQuickDesc', lang)}
                    </span>
                  </div>
                </button>
              )}

              {/* 24-Page Engineering Catalog & User Guide in Overflow */}
              {onOpenCatalogModal && (
                <button
                  onClick={() => {
                    setOverflowMenuOpen(false);
                    onOpenCatalogModal();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-bold text-slate-200 hover:text-white hover:bg-amber-500/10 border border-amber-500/30 transition-all text-start cursor-pointer mb-1.5"
                >
                  <div className="w-7 h-7 rounded-md bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                    <BookOpen className="w-3.5 h-3.5" />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-bold text-slate-100 truncate">
                      {lang === 'fa' ? 'کاتالوگ و راهنمای جامع (۲۴ صفحه)' : 'Catalog & User Guide (24P)'}
                    </span>
                    <span className="text-[10px] text-slate-400 truncate">
                      {lang === 'fa' ? 'هندبوک استانداردها، محاسبات و ERP' : 'AISC Standards, ERP & Manual'}
                    </span>
                  </div>
                </button>
              )}

              {/* Language Selection Grid */}
              <div className="space-y-1 mb-2">
                <div className="text-[10px] font-bold text-slate-400 px-1">
                  {t('language', lang)}:
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {LANGUAGES.map(item => (
                    <button
                      key={item.code}
                      onClick={() => {
                        setLang(item.code);
                        setOverflowMenuOpen(false);
                      }}
                      className={`flex items-center justify-between px-2 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        lang === item.code 
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 font-black' 
                          : 'bg-slate-800/60 border border-slate-750 text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <span>{item.flag}</span>
                        <span>{item.nativeName}</span>
                      </span>
                      {lang === item.code && <Check className="w-3 h-3 text-amber-400" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Theme Toggle inside Overflow */}
              <div className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-slate-800/60 border border-slate-750 mb-2">
                <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  {isDarkMode ? <Moon className="w-3.5 h-3.5 text-amber-400" /> : <Sun className="w-3.5 h-3.5 text-amber-400" />}
                  <span>{t('toggleTheme', lang)}</span>
                </span>
                <button
                  onClick={() => {
                    if (onToggleTheme) onToggleTheme();
                    else setIsDarkMode(!isDarkMode);
                  }}
                  className="px-2 py-1 rounded-md text-[11px] font-bold bg-slate-700 hover:bg-slate-650 text-amber-300 cursor-pointer transition-colors"
                >
                  {isDarkMode ? (lang === 'fa' ? 'حالت تاریک' : 'Dark') : (lang === 'fa' ? 'حالت روشن' : 'Light')}
                </button>
              </div>

              {/* User Account / Sign In / Sign Out */}
              <div className="pt-2 border-t border-slate-800">
                {!isSignedIn ? (
                  <button
                    onClick={() => {
                      setOverflowMenuOpen(false);
                      onSignIn();
                    }}
                    className="w-full h-8 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-xs active:scale-95 transition-all"
                  >
                    <LogIn className="w-3.5 h-3.5 text-white" />
                    <span>{lang === 'fa' ? 'ورود / عضویت مهندسان' : 'Sign In'}</span>
                  </button>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-800/60 border border-slate-750">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center text-[10px] font-bold">
                          {(user?.name || 'U').charAt(0).toUpperCase()}
                        </div>
                        <span className="text-xs font-bold text-slate-200 truncate max-w-[120px]">
                          {user?.name || user?.email?.split('@')[0]}
                        </span>
                      </div>

                      <button
                        onClick={() => {
                          setOverflowMenuOpen(false);
                          onSignOut();
                        }}
                        className="px-2 py-1 rounded bg-rose-950/50 hover:bg-rose-900/60 border border-rose-500/40 text-rose-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <LogOut className="w-3 h-3" />
                        <span>{t('signOut', lang)}</span>
                      </button>
                    </div>

                    <button
                      onClick={() => {
                        setOverflowMenuOpen(false);
                        onOpenTeamModal?.();
                      }}
                      className="w-full py-1.5 px-2 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-amber-400" />
                        <span>{lang === 'fa' ? 'اعضای دفتر فنی' : 'Team Members'}</span>
                      </div>
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-mono">RBAC</span>
                    </button>

                    <button
                      onClick={() => {
                        setOverflowMenuOpen(false);
                        onOpenCrmModal?.();
                      }}
                      className="w-full mt-1.5 py-1.5 px-2 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-bold flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5">
                        <Briefcase className="w-3.5 h-3.5 text-indigo-400" />
                        <span>{lang === 'fa' ? 'کارفرمایان و پرونده‌ها' : 'CRM & Dossiers'}</span>
                      </div>
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 font-mono">ERP</span>
                    </button>

                    <button
                      onClick={() => {
                        setOverflowMenuOpen(false);
                        onOpenInventoryModal?.();
                      }}
                      className="w-full mt-1.5 py-1.5 px-2 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5">
                        <Boxes className="w-3.5 h-3.5 text-amber-400" />
                        <span>{lang === 'fa' ? 'انبار کارگاهی و مصالح' : 'Workshop Inventory'}</span>
                      </div>
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-mono">MTO</span>
                    </button>

                    <button
                      onClick={() => {
                        setOverflowMenuOpen(false);
                        onOpenFabricationModal?.();
                      }}
                      className="w-full mt-1.5 py-1.5 px-2 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-bold flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5">
                        <Factory className="w-3.5 h-3.5 text-indigo-400" />
                        <span>{lang === 'fa' ? 'خط ساخت و صورت‌وضعیت' : 'Fabrication & Billing'}</span>
                      </div>
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 font-mono">PRO</span>
                    </button>

                    <button
                      onClick={() => {
                        setOverflowMenuOpen(false);
                        onOpenInspectionModal?.();
                      }}
                      className="w-full mt-1.5 py-1.5 px-2 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5">
                        <ClipboardCheck className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{lang === 'fa' ? 'کنترل کیفیت و نظارت نصب' : 'Inspection & QC'}</span>
                      </div>
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-mono">NDT</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 4. MOBILE HAMBURGER BUTTON (< 768px, under md) */}
      {/* ------------------------------------------------------------- */}
      <div className="flex md:hidden items-center gap-1.5 shrink-0">
        <button
          onClick={() => setMobileDrawerOpen(true)}
          className="w-8 h-8 rounded-lg flex items-center justify-center bg-slate-800/90 border border-slate-700 hover:border-amber-500/50 hover:bg-slate-750 text-amber-400 hover:text-amber-300 shadow-xs active:scale-95 transition-all cursor-pointer"
          aria-label={lang === 'fa' ? 'منوی ناوبری و ابزارهای همراه' : 'Navigation Menu'}
          title={lang === 'fa' ? 'منوی ابزارها و تنظیمات' : 'Tools & Navigation Menu'}
        >
          <Menu className="w-4 h-4 text-amber-400" />
        </button>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 5. MOBILE DRAWER / SLIDE-OVER MENU WITH BACKDROP BLUR */}
      {/* ------------------------------------------------------------- */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-50" dir={isRTL ? 'rtl' : 'ltr'}>
            {/* Backdrop Blur */}
            <motion.div
              key="mobile-drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 bg-slate-950/75 backdrop-blur-md z-40"
              aria-hidden="true"
            />

            {/* Sliding Drawer Panel (from right in RTL, from left in LTR) */}
            <motion.aside
              key="mobile-drawer-panel"
              initial={{ x: isRTL ? '100%' : '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: isRTL ? '100%' : '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className={`fixed top-0 bottom-0 z-50 w-[86vw] max-w-sm h-full bg-[#161a22] border-slate-700 shadow-2xl flex flex-col overflow-hidden text-slate-100 ${
                isRTL ? 'right-0 border-l' : 'left-0 border-r'
              }`}
              aria-label="Mobile Drawer"
            >
              {/* Drawer Top Header */}
              <div className="h-12 px-4 steel-header-bar flex items-center justify-between border-b border-slate-700/80 shrink-0">
                <div className="flex items-center gap-2.5" dir="ltr">
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0">
                    <XviraLogo className="w-7 h-7" showText={false} />
                  </div>
                  <div className="flex items-center gap-1.5" dir="ltr">
                    <span className="text-sm font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-slate-100 via-amber-200 to-amber-400">
                      Xvira
                    </span>
                    <span className="text-[9px] font-mono font-black uppercase bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 px-1.5 py-0.2 rounded shadow-xs">
                      PRO V4.2
                    </span>
                  </div>
                </div>

                {/* Close Button (×) */}
                <button
                  onClick={() => setMobileDrawerOpen(false)}
                  className="w-7.5 h-7.5 rounded-lg flex items-center justify-center bg-slate-800/80 border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
                  aria-label="Close Menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Drawer Content */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs font-sans">
                {/* 1. Workflow Stage Selector (Direct mobile switch) */}
                <div className="p-1 bg-slate-900/90 rounded-xl border border-slate-700/60 flex items-center shadow-inner gap-1">
                  <button
                    onClick={() => {
                      setWorkflowStage('input');
                      setMobileDrawerOpen(false);
                    }}
                    className={`flex-1 flex items-center justify-center gap-2 h-9 rounded-lg text-xs whitespace-nowrap transition-all cursor-pointer ${
                      workflowStage === 'input'
                        ? 'font-bold bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-md'
                        : 'font-medium text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Sliders className="w-4 h-4 shrink-0" />
                    <span className="whitespace-nowrap">{t('workflowInputs', lang)}</span>
                  </button>

                  <button
                    onClick={() => {
                      setWorkflowStage('results');
                      setMobileDrawerOpen(false);
                    }}
                    className={`flex-1 flex items-center justify-center gap-2 h-9 rounded-lg text-xs whitespace-nowrap transition-all cursor-pointer ${
                      workflowStage === 'results'
                        ? 'font-bold bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-md'
                        : 'font-medium text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <BarChart3 className="w-4 h-4 shrink-0" />
                    <span className="whitespace-nowrap">{t('workflowResults', lang)}</span>
                  </button>
                </div>

                {/* Mobile Undo / Redo & File Tools */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      undo();
                    }}
                    disabled={!canUndo}
                    className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      canUndo
                        ? 'bg-slate-800/80 border-slate-700 text-slate-200 active:scale-95'
                        : 'bg-slate-900/50 border-slate-800 text-slate-600 opacity-40 cursor-not-allowed'
                    }`}
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span>{t('undo', lang)}</span>
                  </button>

                  <button
                    onClick={() => {
                      redo();
                    }}
                    disabled={!canRedo}
                    className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      canRedo
                        ? 'bg-slate-800/80 border-slate-700 text-slate-200 active:scale-95'
                        : 'bg-slate-900/50 border-slate-800 text-slate-600 opacity-40 cursor-not-allowed'
                    }`}
                  >
                    <Redo2 className="w-3.5 h-3.5" />
                    <span>{t('redo', lang)}</span>
                  </button>
                </div>

                {/* Mobile .xvira File Operations */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      handleExportXvira();
                      setMobileDrawerOpen(false);
                    }}
                    className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold transition-all active:scale-95 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{t('exportXvira', lang)}</span>
                  </button>

                  <button
                    onClick={() => {
                      setMobileDrawerOpen(false);
                      fileInputRef.current?.click();
                    }}
                    className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold transition-all active:scale-95 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{t('openXvira', lang)}</span>
                  </button>
                </div>

                {/* Google Drive Cloud Storage in Mobile Drawer */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      setMobileDrawerOpen(false);
                      if (onSaveToGoogleDrive) onSaveToGoogleDrive();
                    }}
                    disabled={isSavingToDrive}
                    className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold transition-all active:scale-95 cursor-pointer disabled:opacity-50"
                  >
                    <CloudUpload className="w-3.5 h-3.5 text-amber-400" />
                    <span>{t('saveToDrive', lang)}</span>
                  </button>

                  <button
                    onClick={() => {
                      setMobileDrawerOpen(false);
                      if (onOpenDrivePickerModal) onOpenDrivePickerModal();
                    }}
                    className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-300 text-xs font-bold transition-all active:scale-95 cursor-pointer"
                  >
                    <CloudDownload className="w-3.5 h-3.5 text-blue-400" />
                    <span>{t('openDrive', lang)}</span>
                  </button>
                </div>

                {/* 2. + New Project Action */}
                <div className="space-y-1.5">
                  <div className="px-1 text-[11px] font-bold text-amber-400 uppercase tracking-wider flex items-center justify-between">
                    <span>{t('projectManagement', lang)}</span>
                    <span className="text-[9px] text-slate-500 font-mono">Multi-Building</span>
                  </div>
                  <button
                    onClick={() => {
                      setMobileDrawerOpen(false);
                      setNewProjectName('');
                      setNewProjectModalOpen(true);
                    }}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500/20 via-amber-500/10 to-transparent hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 font-bold text-xs shadow-md transition-all active:scale-95 cursor-pointer"
                  >
                    <FolderPlus className="w-4 h-4 text-amber-400" />
                    <span>{t('createNewProject', lang)}</span>
                  </button>

                  {/* List of projects for easy switching */}
                  {projects.length > 0 && (
                    <div className="space-y-1 pt-1">
                      {projects.map((proj) => {
                        const isActive = proj.id === activeProjectId;
                        return (
                          <button
                            key={proj.id}
                            onClick={() => {
                              switchProject(proj.id);
                              setMobileDrawerOpen(false);
                            }}
                            className={`w-full flex items-center justify-between p-2 rounded-xl text-xs transition-colors cursor-pointer text-start ${
                              isActive
                                ? 'bg-amber-500/20 border border-amber-500/50 text-amber-300 font-bold'
                                : 'bg-slate-900/60 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800'
                            }`}
                          >
                            <span className="truncate flex-1">{proj.name}</span>
                            {isActive && <Check className="w-3.5 h-3.5 text-amber-400 shrink-0 ms-1" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 3. Engineering Tools Section */}
                <div className="space-y-1.5">
                  <div className="px-1 text-[11px] font-bold text-amber-400 uppercase tracking-wider flex items-center justify-between">
                    <span>{t('engineeringTools', lang)}</span>
                    <span className="text-[9px] text-slate-500 font-mono">CAD / FEM</span>
                  </div>

                  {/* ETABS Import */}
                  <button
                    onClick={() => handleDrawerAction(onOpenEtabsModal)}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 hover:border-emerald-500/40 transition-all text-start group cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform shrink-0">
                      <FileSpreadsheet className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col flex-1 min-w-0">
                      <span className="font-bold text-slate-100 group-hover:text-emerald-300 transition-colors truncate">
                        {t('etabsImport', lang)}
                      </span>
                      <span className="text-[10px] text-slate-400 truncate">
                        {t('etabsImportSub', lang)}
                      </span>
                    </div>
                    {isRTL ? <ChevronLeft className="w-4 h-4 text-slate-600" /> : <ChevronRight className="w-4 h-4 text-slate-600" />}
                  </button>

                  {/* Project Info & Title Block */}
                  <button
                    onClick={() => handleDrawerAction(onOpenProjectModal)}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 hover:border-sky-500/40 transition-all text-start group cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 group-hover:scale-105 transition-transform shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col flex-1 min-w-0">
                      <span className="font-bold text-slate-100 group-hover:text-sky-300 transition-colors truncate">
                        {t('projectInfo', lang)}
                      </span>
                      <span className="text-[10px] text-slate-400 truncate">
                        {t('projectInfoSub', lang)}
                      </span>
                    </div>
                    {isRTL ? <ChevronLeft className="w-4 h-4 text-slate-600" /> : <ChevronRight className="w-4 h-4 text-slate-600" />}
                  </button>

                  {/* Connection Schedule & MTO Table */}
                  <button
                    onClick={() => handleDrawerAction(onOpenScheduleModal)}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 hover:border-amber-500/40 transition-all text-start group cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 group-hover:scale-105 transition-transform shrink-0">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col flex-1 min-w-0">
                      <span className="font-bold text-slate-100 group-hover:text-amber-300 transition-colors truncate">
                        {t('actions.mtoSchedule', lang)}
                      </span>
                      <span className="text-[10px] text-slate-400 truncate">
                        {lang === 'fa' ? 'ماتریس اتصالات، احجام فولاد، پیچ‌ها و جوش‌ها' : lang === 'ar' ? 'مصفوفة الوصلات وكميات الفولاذ والمسامير واللحام' : lang === 'tr' ? 'Birleşim matrisi, çelik hacimleri, cıvatalar ve kaynaklar' : 'Project-wide schedule, steel, bolts & welds'}
                      </span>
                    </div>
                    {isRTL ? <ChevronLeft className="w-4 h-4 text-slate-600" /> : <ChevronRight className="w-4 h-4 text-slate-600" />}
                  </button>

                  {/* Field Inspection & QR Code */}
                  <button
                    onClick={() => handleDrawerAction(onOpenInspectionMode)}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 hover:border-amber-500/40 transition-all text-start group cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 group-hover:scale-105 transition-transform shrink-0">
                      <QrCode className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-100 group-hover:text-amber-300 transition-colors truncate">
                          {t('fieldInspection', lang)}
                        </span>
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                      </div>
                      <span className="text-[10px] text-slate-400 truncate">
                        {t('fieldInspectionSub', lang)}
                      </span>
                    </div>
                    {isRTL ? <ChevronLeft className="w-4 h-4 text-slate-600" /> : <ChevronRight className="w-4 h-4 text-slate-600" />}
                  </button>

                  {/* Engineering Calculator & Unit Converter */}
                  {onOpenCalculatorModal && (
                    <button
                      onClick={() => handleDrawerAction(onOpenCalculatorModal)}
                      className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 hover:border-amber-500/40 transition-all text-start group cursor-pointer"
                    >
                      <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 group-hover:scale-105 transition-transform shrink-0">
                        <Calculator className="w-4 h-4" />
                      </div>
                      <div className="flex flex-col flex-1 min-w-0">
                        <span className="font-bold text-slate-100 group-hover:text-amber-300 transition-colors truncate">
                          {lang === 'fa' ? 'ماشین حساب مهندسی و مبدل واحدها' : 'Engineering Calculator & Units'}
                        </span>
                        <span className="text-[10px] text-slate-400 truncate">
                          {lang === 'fa' ? 'محاسبات علمی، تبدیل واحدها و مشخصات مقاطع' : 'Scientific math, unit conversions & section properties'}
                        </span>
                      </div>
                      {isRTL ? <ChevronLeft className="w-4 h-4 text-slate-600" /> : <ChevronRight className="w-4 h-4 text-slate-600" />}
                    </button>
                  )}
                </div>

                {/* 3. Project Storage & Actions */}
                <div className="space-y-1.5">
                  <div className="px-1 text-[11px] font-bold text-amber-400 uppercase tracking-wider">
                    {lang === 'fa' ? 'ذخیره و مدیریت پروژه' : 'Project & Storage'}
                  </div>

                  {/* Save Project */}
                  <button
                    onClick={() => handleDrawerAction(onSaveProject)}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 hover:border-amber-500/40 transition-all text-start group cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-amber-500/20 to-yellow-600/20 border border-amber-500/30 flex items-center justify-center text-amber-300 group-hover:scale-105 transition-transform shrink-0">
                      <Save className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col flex-1 min-w-0">
                      <span className="font-bold text-slate-100 group-hover:text-amber-300 transition-colors truncate">
                        {t('saveConnection', lang)}
                      </span>
                      <span className="text-[10px] text-slate-400 truncate">
                        {t('saveConnectionSub', lang)}
                      </span>
                    </div>
                    {isRTL ? <ChevronLeft className="w-4 h-4 text-slate-600" /> : <ChevronRight className="w-4 h-4 text-slate-600" />}
                  </button>

                  {/* Load Saved Projects */}
                  <button
                    onClick={() => handleDrawerAction(onOpenLoadModal)}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 hover:border-slate-700 transition-all text-start group cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400 group-hover:scale-105 transition-transform shrink-0">
                      <FolderOpen className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col flex-1 min-w-0">
                      <span className="font-bold text-slate-100 group-hover:text-white transition-colors truncate">
                        {t('openSavedProjects', lang)}
                      </span>
                      <span className="text-[10px] text-slate-400 truncate">
                        {t('openSavedProjectsSub', lang)}
                      </span>
                    </div>
                    {isRTL ? <ChevronLeft className="w-4 h-4 text-slate-600" /> : <ChevronRight className="w-4 h-4 text-slate-600" />}
                  </button>

                  {/* Settings Modal */}
                  {onOpenSettingsModal && (
                    <button
                      onClick={() => handleDrawerAction(onOpenSettingsModal)}
                      className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 hover:border-slate-700 transition-all text-start group cursor-pointer"
                    >
                      <div className="w-9 h-9 rounded-lg bg-slate-800/80 border border-slate-700 flex items-center justify-center text-slate-400 group-hover:text-slate-200 transition-colors shrink-0">
                        <Settings className="w-4 h-4" />
                      </div>
                      <div className="flex flex-col flex-1 min-w-0">
                        <span className="font-bold text-slate-200 group-hover:text-white transition-colors truncate">
                          {t('appSettings', lang)}
                        </span>
                        <span className="text-[10px] text-slate-400 truncate">
                          {t('appSettingsSub', lang)}
                        </span>
                      </div>
                      {isRTL ? <ChevronLeft className="w-4 h-4 text-slate-600" /> : <ChevronRight className="w-4 h-4 text-slate-600" />}
                    </button>
                  )}

                  {/* 24-Page Catalog & User Guide in Mobile Drawer */}
                  {onOpenCatalogModal && (
                    <button
                      onClick={() => handleDrawerAction(onOpenCatalogModal)}
                      className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 transition-all text-start group cursor-pointer"
                    >
                      <div className="w-9 h-9 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 group-hover:scale-105 transition-transform shrink-0">
                        <BookOpen className="w-4 h-4" />
                      </div>
                      <div className="flex flex-col flex-1 min-w-0">
                        <span className="font-bold text-slate-100 group-hover:text-amber-300 transition-colors truncate">
                          {lang === 'fa' ? 'کاتالوگ و راهنمای جامع (۲۴ صفحه)' : 'Catalog & User Guide (24P)'}
                        </span>
                        <span className="text-[10px] text-slate-400 truncate">
                          {lang === 'fa' ? 'هندبوک محاسبات، استانداردها و ERP' : 'AISC Standards, ERP & Manual'}
                        </span>
                      </div>
                      {isRTL ? <ChevronLeft className="w-4 h-4 text-slate-600" /> : <ChevronRight className="w-4 h-4 text-slate-600" />}
                    </button>
                  )}
                </div>

                {/* 4. Language Selection */}
                <div className="space-y-2">
                  <div className="px-1 text-[11px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-amber-400" />
                    <span>{t('language', lang)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {LANGUAGES.map(item => (
                      <button
                        key={item.code}
                        onClick={() => setLang(item.code)}
                        className={`flex items-center justify-between p-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                          lang === item.code
                            ? 'bg-amber-500/20 border-amber-500/80 text-amber-300 shadow-xs'
                            : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <span className="text-sm">{item.flag}</span>
                          <span>{item.nativeName}</span>
                        </span>
                        {lang === item.code && <Check className="w-3.5 h-3.5 text-amber-400" />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 5. Theme Mode (Dark / Light Switcher) */}
                <div className="space-y-2">
                  <div className="px-1 text-[11px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                    {isDarkMode ? <Moon className="w-3.5 h-3.5 text-amber-400" /> : <Sun className="w-3.5 h-3.5 text-amber-400" />}
                    <span>{t('toggleTheme', lang)}</span>
                  </div>
                  <div className="p-1 bg-slate-900/90 rounded-xl border border-slate-800 flex items-center gap-1">
                    <button
                      onClick={() => {
                        if (isDarkMode) {
                          if (onToggleTheme) onToggleTheme();
                          else setIsDarkMode(false);
                        }
                      }}
                      className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        !isDarkMode
                          ? 'bg-amber-500 text-slate-950 font-black shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Sun className="w-3.5 h-3.5" />
                      <span>{lang === 'fa' ? 'حالت روشن' : 'Light Mode'}</span>
                    </button>
                    <button
                      onClick={() => {
                        if (!isDarkMode) {
                          if (onToggleTheme) onToggleTheme();
                          else setIsDarkMode(true);
                        }
                      }}
                      className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        isDarkMode
                          ? 'bg-slate-800 text-amber-300 border border-slate-700 font-black shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Moon className="w-3.5 h-3.5" />
                      <span>{lang === 'fa' ? 'حالت تاریک' : 'Dark Mode'}</span>
                    </button>
                  </div>
                </div>

                {/* 6. User Authentication & Neon Workspace */}
                <div className="pt-2 border-t border-slate-800 space-y-2">
                  {!isSignedIn ? (
                    <button
                      onClick={() => handleDrawerAction(onSignIn)}
                      className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center justify-center gap-2.5 shadow-md active:scale-98 transition-all cursor-pointer"
                    >
                      <LogIn className="w-4 h-4 shrink-0 text-white" />
                      <span>{lang === 'fa' ? 'ورود / عضویت مهندسان' : 'Sign in to Neon Workspace'}</span>
                    </button>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center text-xs font-bold shrink-0">
                            {(user?.name || 'U').charAt(0).toUpperCase()}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs font-bold text-slate-200 truncate">
                              {user?.name || user?.email?.split('@')[0]}
                            </span>
                            <span className="text-[10px] text-slate-400 truncate">
                              {user?.email}
                            </span>
                          </div>
                        </div>

                        <button
                          onClick={() => handleDrawerAction(onSignOut)}
                          className="p-2 rounded-lg bg-rose-950/40 border border-rose-500/40 text-rose-300 hover:text-rose-200 hover:bg-rose-900/50 transition-colors shrink-0 cursor-pointer"
                          title={t('signOut', lang)}
                          aria-label="Sign Out"
                        >
                          <LogOut className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Neon DB & Workspace connected badge in mobile drawer */}
                      <div className="flex items-center justify-between p-2 rounded-lg bg-slate-900/60 border border-slate-800 text-[11px]">
                        <span className="text-slate-400 flex items-center gap-1.5 min-w-0">
                          <Building2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span className="text-slate-200 truncate">{tenant?.name || (lang === 'fa' ? 'دفتر فنی اختصاصی' : 'Personal Workspace')}</span>
                        </span>
                        <span className="text-[10px] text-emerald-400 font-mono flex items-center gap-1 shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          Neon DB
                        </span>
                      </div>

                      <button
                        onClick={() => handleDrawerAction(onOpenTeamModal || (() => {}))}
                        className="w-full p-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-amber-400" />
                          <span>{lang === 'fa' ? 'مدیریت اعضای دفتر فنی' : 'Manage Team & Subordinates'}</span>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono">RBAC</span>
                      </button>

                      <button
                        onClick={() => handleDrawerAction(onOpenCrmModal || (() => {}))}
                        className="w-full mt-2 p-2.5 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-bold flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <Briefcase className="w-4 h-4 text-indigo-400" />
                          <span>{lang === 'fa' ? 'کارفرمایان و پرونده‌ها (CRM)' : 'CRM & Technical Dossiers'}</span>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono">ERP</span>
                      </button>

                      <button
                        onClick={() => handleDrawerAction(onOpenInventoryModal || (() => {}))}
                        className="w-full mt-2 p-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <Boxes className="w-4 h-4 text-amber-400" />
                          <span>{lang === 'fa' ? 'انبار کارگاهی و مصالح فولادی' : 'Steel Workshop Inventory'}</span>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono">MTO</span>
                      </button>

                      <button
                        onClick={() => handleDrawerAction(onOpenFabricationModal || (() => {}))}
                        className="w-full mt-2 p-2.5 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-bold flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <Factory className="w-4 h-4 text-indigo-400" />
                          <span>{lang === 'fa' ? 'خط ساخت و صورت‌وضعیت مالی' : 'Fabrication & Billing'}</span>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono">PRO</span>
                      </button>

                      <button
                        onClick={() => handleDrawerAction(onOpenInspectionModal || (() => {}))}
                        className="w-full mt-2 p-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <ClipboardCheck className="w-4 h-4 text-emerald-400" />
                          <span>{lang === 'fa' ? 'کنترل کیفیت و نظارت نصب (QA/QC)' : 'Site Inspection & QA/QC'}</span>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono">NDT</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Drawer Footer */}
              <div className="p-3 bg-slate-950/80 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400 shrink-0">
                <span className="font-mono text-slate-400">Xvira PRO v4.3</span>
                <span className="flex items-center gap-1 text-emerald-400 font-mono">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>AISC 360-22</span>
                </span>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Quick New Project Creation Modal */}
      <AnimatePresence>
        {newProjectModalOpen && (
          <div 
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md"
            dir={isRTL ? 'rtl' : 'ltr'}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 15 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="w-full max-w-md bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden p-5 sm:p-6 space-y-4 text-slate-100"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                    <FolderPlus className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-slate-100">
                      {t('createNewProject', lang)}
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      {t('createNewProjectDesc', lang)}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setNewProjectModalOpen(false)}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="space-y-3 pt-1">
                <p className="text-xs text-slate-300 leading-relaxed font-medium">
                  {t('projectNameLabel', lang)}
                </p>

                <div className="space-y-1">
                  <input
                    type="text"
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    placeholder={t('projectNamePlaceholder', lang)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800/90 border border-slate-700 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 text-sm text-slate-100 placeholder:text-slate-500 outline-none transition-all"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        handleConfirmNewProject();
                      }
                    }}
                  />
                  <span className="text-[10px] text-slate-400 block px-1">
                    {t('projectWorkspaceNote', lang)}
                  </span>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setNewProjectModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {t('cancel', lang)}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmNewProject}
                  className="px-4 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 shadow-md hover:shadow-amber-500/20 active:scale-95 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <FolderPlus className="w-4 h-4" />
                  <span>{t('createNewProject', lang)}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </header>
  );
}

