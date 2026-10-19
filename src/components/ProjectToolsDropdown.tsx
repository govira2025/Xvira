import React, { useState, useEffect, useRef } from 'react';
import { 
  FolderOpen, FolderKanban, FolderPlus, Save, FileSpreadsheet, Building, Smartphone, QrCode, 
  ChevronDown, Settings, Sparkles, Check, FileText, Layers, Briefcase, FolderCheck,
  Calculator, Download, Upload, FileCode2, Terminal, Building2,
  Cloud, CloudUpload, CloudDownload, Loader2, BookOpen
} from 'lucide-react';
import { Language } from '../types';
import { t, isRtlLanguage } from '../locales';
import { useProjectConnectionsStore } from '../core/store/projectConnectionsStore';
import { useAppStore } from '../store';
import { exportProjectToXviraFile, readAndApplyXviraFile } from '../core/project/projectFileManager';
import { TeklaMacroModal } from './TeklaMacroModal';
import { CADSheetExportModal } from './CADSheetExportModal';

interface ProjectToolsDropdownProps {
  lang: Language;
  onOpenEtabsModal: () => void;
  onOpenProjectModal: () => void;
  onOpenInspectionMode: () => void;
  onSaveProject: () => void;
  onOpenLoadModal: () => void;
  onOpenSettingsModal?: () => void;
  onOpenScheduleModal?: () => void;
  onOpenCalculatorModal?: () => void;
  onOpenCatalogModal?: () => void;
  onOpenNewProjectModal?: () => void;
  onSaveToGoogleDrive?: () => void;
  onOpenDrivePickerModal?: () => void;
  isSavingToDrive?: boolean;
}

export function ProjectToolsDropdown({
  lang,
  onOpenEtabsModal,
  onOpenProjectModal,
  onOpenInspectionMode,
  onSaveProject,
  onOpenLoadModal,
  onOpenSettingsModal,
  onOpenScheduleModal,
  onOpenCalculatorModal,
  onOpenCatalogModal,
  onOpenNewProjectModal,
  onSaveToGoogleDrive,
  onOpenDrivePickerModal,
  isSavingToDrive
}: ProjectToolsDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const isRTL = isRtlLanguage(lang);
  const { projects, activeProjectId, switchProject, connections, activeConnectionId } = useProjectConnectionsStore();
  const { projectMetadata, designCode } = useAppStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showTeklaModal, setShowTeklaModal] = useState(false);
  const [showCadSheetModal, setShowCadSheetModal] = useState(false);

  // Click outside to auto-close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isOpen]);

  const handleAction = (callback?: () => void) => {
    if (callback) callback();
    setIsOpen(false);
  };

  const handleSwitchProject = (projectId: string) => {
    switchProject(projectId);
    setIsOpen(false);
  };

  const handleExportXvira = () => {
    exportProjectToXviraFile(projectMetadata, connections, activeConnectionId, designCode);
    setIsOpen(false);
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await readAndApplyXviraFile(file, lang);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setIsOpen(false);
  };

  const activeProject = projects.find(p => p.id === activeProjectId) || projects[0];

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Hidden File Input for .xvira */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelected}
        accept=".xvira,.json"
        className="hidden"
      />

      {/* Consolidated Project Management Trigger Button */}
      <button
        onClick={() => setIsOpen(prev => !prev)}
        className={`h-7.5 sm:h-8 py-1.5 px-2.5 sm:px-3 rounded-lg text-xs font-bold transition-all duration-200 flex items-center gap-1.5 cursor-pointer shadow-xs border select-none shrink-0 ${
          isOpen
            ? 'bg-slate-700/90 text-white border-amber-500/60 shadow-amber-500/10'
            : 'bg-slate-800/80 hover:bg-slate-750 text-slate-200 border-slate-700 hover:border-amber-500/50 hover:text-white'
        }`}
        aria-expanded={isOpen}
        aria-haspopup="true"
        title={t('projectTools', lang)}
      >
        <FolderKanban className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span className="tracking-tight whitespace-nowrap">
          {t('projectManagement', lang)}
        </span>
        {activeProject && (
          <span className="hidden 2xl:inline text-[10px] font-normal text-amber-400/80 font-mono max-w-[70px] truncate">
            ({activeProject.name})
          </span>
        )}
        <ChevronDown 
          className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ms-0.5 ${
            isOpen ? 'rotate-180 text-amber-400' : ''
          }`} 
        />
      </button>

      {/* Floating Dropdown Panel with internal scroll and overscroll containment */}
      {isOpen && (
        <div 
          className={`absolute top-full mt-2 w-80 max-h-[min(82vh,560px)] overflow-y-auto overscroll-contain touch-pan-y rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-2 z-[100] animate-in fade-in slide-in-from-top-2 duration-150 text-slate-800 dark:text-slate-100 ${
            isRTL ? 'left-0 sm:left-0 right-auto' : 'right-0 sm:right-0 left-auto'
          }`}
          dir={isRTL ? 'rtl' : 'ltr'}
          style={{ scrollbarWidth: 'thin', overscrollBehavior: 'contain' }}
          onWheel={(e) => e.stopPropagation()}
        >
          {/* SECTION 1: CORE PROJECT & FILE OPERATIONS */}
          <div className="px-2 py-1 text-[11px] font-bold text-slate-400 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 mb-1">
            <span>{t('projectAndFiles', lang)}</span>
            <span className="text-[10px] text-amber-500 font-mono font-bold bg-amber-500/10 px-1.5 py-0.5 rounded">
              .xvira
            </span>
          </div>

          <div className="space-y-1 mb-2">
            {/* 1. Create New Project */}
            {onOpenNewProjectModal && (
              <button
                onClick={() => handleAction(onOpenNewProjectModal)}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white hover:bg-amber-500/10 border border-transparent hover:border-amber-500/30 transition-all text-start group cursor-pointer"
              >
                <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-500 dark:text-amber-400 group-hover:scale-105 transition-transform shrink-0">
                  <FolderPlus className="w-3.5 h-3.5" />
                </div>
                <div className="flex flex-col flex-1 min-w-0">
                  <span className="font-bold text-amber-600 dark:text-amber-300 group-hover:text-amber-500 transition-colors truncate">
                    {t('createNewProjectTitle', lang)}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {t('createNewProjectDesc', lang)}
                  </span>
                </div>
              </button>
            )}

            {/* 2. Save .xvira Project */}
            <button
              onClick={handleExportXvira}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors text-start group cursor-pointer"
            >
              <div className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 group-hover:scale-105 transition-transform shrink-0">
                <Download className="w-3.5 h-3.5" />
              </div>
              <div className="flex flex-col flex-1 min-w-0">
                <span className="font-bold text-slate-800 dark:text-slate-100 group-hover:text-amber-600 dark:group-hover:text-amber-300 transition-colors truncate">
                  {t('saveXviraTitle', lang)}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  {t('save', lang)} (.xvira)
                </span>
              </div>
            </button>

            {/* 3. Open .xvira Project */}
            <button
              onClick={() => {
                fileInputRef.current?.click();
                setIsOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors text-start group cursor-pointer"
            >
              <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:scale-105 transition-transform shrink-0">
                <Upload className="w-3.5 h-3.5" />
              </div>
              <div className="flex flex-col flex-1 min-w-0">
                <span className="font-bold text-slate-800 dark:text-slate-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-300 transition-colors truncate">
                  {t('openXviraTitle', lang)}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  {t('load', lang)} (.xvira)
                </span>
              </div>
            </button>

            {/* 4. ETABS Bridge */}
            <button
              onClick={() => handleAction(onOpenEtabsModal)}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors text-start group cursor-pointer"
            >
              <div className="w-7 h-7 rounded-lg bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-600 dark:text-blue-400 group-hover:scale-105 transition-transform shrink-0">
                <Building2 className="w-3.5 h-3.5" />
              </div>
              <div className="flex flex-col flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-800 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-300 transition-colors truncate">
                    {t('linkEtabsTitle', lang)}
                  </span>
                  <span className="text-[9px] font-mono font-bold bg-blue-500/15 text-blue-500 px-1 rounded">API</span>
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  ETABS API MDB / Excel
                </span>
              </div>
            </button>
          </div>

          {/* SECTION: GOOGLE DRIVE CLOUD STORAGE */}
          <div className="px-2 py-1 text-[11px] font-bold text-slate-400 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 mb-1">
            <span className="flex items-center gap-1.5">
              <Cloud className="w-3.5 h-3.5 text-amber-500" />
              <span>{t('googleDriveCloudTitle', lang)}</span>
            </span>
            <span className="text-[10px] text-amber-600 dark:text-amber-400 font-mono font-bold bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
              Drive API
            </span>
          </div>

          <div className="space-y-1 mb-2">
            {/* Save to Drive */}
            {onSaveToGoogleDrive && (
              <button
                onClick={() => handleAction(onSaveToGoogleDrive)}
                disabled={isSavingToDrive}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white hover:bg-amber-500/10 border border-transparent hover:border-amber-500/30 transition-all text-start group cursor-pointer disabled:opacity-50"
              >
                <div className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 group-hover:scale-105 transition-transform shrink-0">
                  {isSavingToDrive ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CloudUpload className="w-3.5 h-3.5" />}
                </div>
                <div className="flex flex-col flex-1 min-w-0">
                  <span className="font-bold text-slate-800 dark:text-slate-100 group-hover:text-amber-600 dark:group-hover:text-amber-300 transition-colors truncate">
                    {t('saveToGoogleDriveTitle', lang)}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {t('saveToGoogleDriveDesc', lang)}
                  </span>
                </div>
              </button>
            )}

            {/* Open from Drive */}
            {onOpenDrivePickerModal && (
              <button
                onClick={() => handleAction(onOpenDrivePickerModal)}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white hover:bg-blue-500/10 border border-transparent hover:border-blue-500/30 transition-all text-start group cursor-pointer"
              >
                <div className="w-7 h-7 rounded-lg bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-600 dark:text-blue-400 group-hover:scale-105 transition-transform shrink-0">
                  <CloudDownload className="w-3.5 h-3.5" />
                </div>
                <div className="flex flex-col flex-1 min-w-0">
                  <span className="font-bold text-slate-800 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-300 transition-colors truncate">
                    {t('openFromGoogleDriveTitle', lang)}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {t('openFromGoogleDriveDesc', lang)}
                  </span>
                </div>
              </button>
            )}
          </div>

          {/* SECTION 2: ACTIVE PROJECTS SWITCHER */}
          <div className="mb-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <div className="px-2 py-1 text-[11px] font-bold text-amber-500 dark:text-amber-400 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5" />
                <span>{t('projectsAndBuildings', lang)}</span>
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                {projects.length} {t('countProjects', lang)}
              </span>
            </div>
            <div 
              className="max-h-36 overflow-y-auto overscroll-contain touch-pan-y space-y-1 mt-1 px-1"
              style={{ scrollbarWidth: 'thin', overscrollBehavior: 'contain' }}
              onWheel={(e) => e.stopPropagation()}
            >
              {projects.map((proj) => {
                const isActive = proj.id === activeProjectId;
                const connsCount = proj.connections?.length || 0;
                return (
                  <button
                    key={proj.id}
                    onClick={() => handleSwitchProject(proj.id)}
                    className={`w-full flex items-center justify-between p-2 rounded-lg text-xs transition-colors cursor-pointer text-start ${
                      isActive
                        ? 'bg-amber-500/15 border border-amber-500/40 text-amber-400 font-bold'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <FolderCheck className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                      <div className="truncate">
                        <span className="block truncate leading-tight">{proj.name}</span>
                        <span className="text-[10px] text-slate-400 font-normal">
                          {connsCount} {t('countConnections', lang)}
                        </span>
                      </div>
                    </div>
                    {isActive && (
                      <Check className="w-3.5 h-3.5 text-amber-400 shrink-0 ms-1.5" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* SECTION 3: ENGINEERING TOOLS */}
          <div className="px-2 py-1 text-[11px] font-bold text-slate-400 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 mb-1">
            <span>{t('engineeringTools', lang)}</span>
            <span className="text-[10px] text-amber-500 font-mono font-bold bg-amber-500/10 px-1.5 py-0.5 rounded">
              Xvira PRO
            </span>
          </div>

          <div className="space-y-1">
            {/* Connection Schedule & MTO Table */}
            <button
              onClick={() => handleAction(onOpenScheduleModal || (() => {}))}
              className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors text-start group cursor-pointer"
            >
              <div className="w-6 h-6 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 group-hover:scale-105 transition-transform shrink-0">
                <Layers className="w-3 h-3" />
              </div>
              <div className="flex flex-col flex-1 min-w-0">
                <span className="font-bold text-slate-800 dark:text-slate-100 group-hover:text-amber-600 dark:group-hover:text-amber-300 transition-colors truncate">
                  {t('actions.mtoSchedule', lang)}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  {t('scheduleAndMtoDesc', lang)}
                </span>
              </div>
            </button>

            {/* Project Metadata */}
            <button
              onClick={() => handleAction(onOpenProjectModal)}
              className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors text-start group cursor-pointer"
            >
              <div className="w-6 h-6 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-600 dark:text-sky-400 group-hover:scale-105 transition-transform shrink-0">
                <FileText className="w-3 h-3" />
              </div>
              <div className="flex flex-col flex-1 min-w-0">
                <span className="font-bold text-slate-800 dark:text-slate-100 group-hover:text-sky-600 dark:group-hover:text-sky-300 transition-colors truncate">
                  {t('projectInfo', lang)}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  {t('projectInfoSub', lang)}
                </span>
              </div>
            </button>

            {/* Field Inspection QR */}
            <button
              onClick={() => handleAction(onOpenInspectionMode)}
              className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors text-start group cursor-pointer"
            >
              <div className="w-6 h-6 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 group-hover:scale-105 transition-transform shrink-0">
                <QrCode className="w-3 h-3" />
              </div>
              <div className="flex flex-col flex-1 min-w-0">
                <span className="font-bold text-slate-800 dark:text-slate-100 group-hover:text-amber-600 dark:group-hover:text-amber-300 transition-colors truncate">
                  {t('fieldInspection', lang)}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  {t('fieldInspectionSub', lang)}
                </span>
              </div>
            </button>

            {/* Settings Modal */}
            {onOpenSettingsModal && (
              <button
                onClick={() => handleAction(onOpenSettingsModal)}
                className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors text-start group cursor-pointer"
              >
                <div className="w-6 h-6 rounded-lg bg-slate-500/15 border border-slate-500/30 flex items-center justify-center text-slate-600 dark:text-slate-400 group-hover:scale-105 transition-transform shrink-0">
                  <Settings className="w-3 h-3" />
                </div>
                <div className="flex flex-col flex-1 min-w-0">
                  <span className="font-bold text-slate-800 dark:text-slate-100 group-hover:text-slate-950 dark:group-hover:text-white transition-colors truncate">
                    {t('settingsAndCodesTitle', lang)}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {t('settingsAndCodesDesc', lang)}
                  </span>
                </div>
              </button>
            )}
            {/* Tekla C# Macro */}
            <button
              onClick={() => {
                setShowTeklaModal(true);
                setIsOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors text-start group cursor-pointer"
            >
              <div className="w-6 h-6 rounded-lg bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-600 dark:text-blue-400 group-hover:scale-105 transition-transform shrink-0">
                <Terminal className="w-3 h-3" />
              </div>
              <div className="flex flex-col flex-1 min-w-0">
                <span className="font-bold text-slate-800 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-300 transition-colors truncate">
                  {t('teklaMacroTitle', lang)}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  {t('teklaMacroDesc', lang)}
                </span>
              </div>
            </button>

            {/* Multi-Connection CAD Sheet Layout Engine */}
            <button
              onClick={() => {
                setShowCadSheetModal(true);
                setIsOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors text-start group cursor-pointer"
            >
              <div className="w-6 h-6 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 group-hover:scale-105 transition-transform shrink-0">
                <FileCode2 className="w-3 h-3" />
              </div>
              <div className="flex flex-col flex-1 min-w-0">
                <span className="font-bold text-slate-800 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors truncate">
                  {lang === 'fa' ? 'شیت‌بندی و پیش‌نمایش زنده CAD' : 'Multi-Connection CAD Sheets'}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  {lang === 'fa' ? 'چیدمان اتوماتیک شیت DXF، جدول عنوان و MTO' : 'Auto DXF Nesting, Title Block & MTO'}
                </span>
              </div>
            </button>

            {/* 24-Page Engineering Catalog & User Guide */}
            {onOpenCatalogModal && (
              <button
                onClick={() => handleAction(onOpenCatalogModal)}
                className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white hover:bg-amber-500/10 border border-amber-500/30 transition-colors text-start group cursor-pointer mt-1"
              >
                <div className="w-6 h-6 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-600 dark:text-amber-400 group-hover:scale-105 transition-transform shrink-0">
                  <BookOpen className="w-3 h-3" />
                </div>
                <div className="flex flex-col flex-1 min-w-0">
                  <span className="font-bold text-slate-800 dark:text-slate-100 group-hover:text-amber-600 dark:group-hover:text-amber-300 transition-colors truncate">
                    {lang === 'fa' ? 'کاتالوگ و راهنمای جامع (۲۴ صفحه)' : 'Catalog & User Guide (24P)'}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {lang === 'fa' ? 'هندبوک محاسبات، استانداردها و ERP' : 'AISC Standards, ERP & Manual'}
                  </span>
                </div>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Tekla Open API C# Macro Modal */}
      <TeklaMacroModal
        isOpen={showTeklaModal}
        onClose={() => setShowTeklaModal(false)}
        lang={lang}
      />

      {/* Multi-Connection CAD Sheet Layout Engine Modal */}
      <CADSheetExportModal
        isOpen={showCadSheetModal}
        onClose={() => setShowCadSheetModal(false)}
        lang={lang}
      />
    </div>
  );
}
