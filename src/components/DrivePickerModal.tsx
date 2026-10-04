import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, RefreshCw, Download, Trash2, Folder, HardDrive, CheckCircle2, 
  AlertCircle, Search, Layers, Clock, FileCode, ExternalLink, Loader2
} from 'lucide-react';
import { Language } from '../types';
import { t } from '../locales';
import { 
  listDriveProjects, 
  loadProjectFromDrive, 
  deleteProjectFromDrive, 
  DriveProjectFile, 
  APP_DRIVE_FOLDER_NAME,
  signInWithGoogle
} from '../core/cloud/googleDriveService';
import { applyImportedXviraProject } from '../core/project/projectFileManager';
import { useAppStore } from '../store';

interface DrivePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  userEmail?: string | null;
  onProjectLoaded?: () => void;
}

export function DrivePickerModal({
  isOpen,
  onClose,
  lang,
  userEmail,
  onProjectLoaded
}: DrivePickerModalProps) {
  const isRTL = lang === 'fa' || lang === 'ar';
  const [projects, setProjects] = useState<DriveProjectFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const fetchProjects = async () => {
    setLoading(true);
    setError(null);
    try {
      const files = await listDriveProjects();
      setProjects(files);
    } catch (err: any) {
      console.error('Failed to load drive projects:', err);
      setError(err?.message || (lang === 'fa' ? 'خطا در برقراری ارتباط با گوگل‌درایو' : 'Failed to connect to Google Drive'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchProjects();
      setSearchTerm('');
      setConfirmDeleteId(null);
    }
  }, [isOpen]);

  const handleLoadProject = async (file: DriveProjectFile) => {
    setActionLoadingId(file.id);
    setError(null);
    try {
      const payload = await loadProjectFromDrive(file.id);
      applyImportedXviraProject(payload, lang);
      if (onProjectLoaded) {
        onProjectLoaded();
      }
      onClose();
    } catch (err: any) {
      console.error('Failed to load project from drive:', err);
      setError(err?.message || (lang === 'fa' ? 'خطا در بارگذاری فایل پروژه' : 'Failed to load project'));
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeleteProject = async (fileId: string) => {
    setActionLoadingId(fileId);
    setError(null);
    try {
      await deleteProjectFromDrive(fileId);
      setProjects(prev => prev.filter(p => p.id !== fileId));
      setConfirmDeleteId(null);
      const msg = lang === 'fa' ? 'پروژه با موفقیت از گوگل‌درایو حذف شد.' : 'Project deleted from Google Drive.';
      useAppStore.getState().showToast?.(msg, 'info');
    } catch (err: any) {
      console.error('Failed to delete project from drive:', err);
      setError(err?.message || (lang === 'fa' ? 'خطا در حذف پروژه از گوگل‌درایو' : 'Failed to delete project'));
    } finally {
      setActionLoadingId(null);
    }
  };

  const formatDate = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      if (lang === 'fa') {
        return new Intl.DateTimeFormat('fa-IR', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        }).format(d);
      }
      return d.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return isoStr;
    }
  };

  const filteredProjects = projects.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.projectName && p.projectName.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-md"
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 15 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] text-slate-800 dark:text-slate-100"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-850/80 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 shrink-0 shadow-xs">
              <svg className="w-5 h-5" viewBox="0 0 87.3 78" xmlns="http://www.w3.org/2000/svg">
                <path d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8h-27.5c0 1.55.4 3.1 1.2 4.5z" fill="#0066da"/>
                <path d="m43.65 25-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44c-.8 1.4-1.2 2.95-1.2 4.5h27.5z" fill="#00ac47"/>
                <path d="m73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5h-27.502l5.852 11.5z" fill="#ea4335"/>
                <path d="m43.65 25 13.75-23.8c-1.35-.8-2.9-1.2-4.5-1.2h-18.5c-1.6 0-3.15.45-4.5 1.2z" fill="#00832d"/>
                <path d="m59.8 53h-32.3l-13.75 23.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z" fill="#26842a"/>
                <path d="m73.4 26.5-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3l-13.75 23.8 16.15 28h27.45c0-1.55-.4-3.1-1.2-4.5z" fill="#ffba00"/>
              </svg>
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>{lang === 'fa' ? 'پروژه‌های ذخیره‌شده در گوگل‌درایو' : 'Google Drive Projects'}</span>
                <span className="text-[10px] font-mono font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 px-1.5 py-0.2 rounded border border-amber-500/20">
                  Cloud
                </span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                <Folder className="w-3 h-3 text-amber-500" />
                <span className="font-mono text-slate-600 dark:text-slate-300">{APP_DRIVE_FOLDER_NAME}</span>
                {userEmail && (
                  <>
                    <span className="opacity-40">•</span>
                    <span className="truncate max-w-[200px]">{userEmail}</span>
                  </>
                )}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Toolbar: Search & Refresh */}
        <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-3 shrink-0">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={lang === 'fa' ? 'جستجوی نام پروژه یا فایل...' : 'Search project or file name...'}
              className="w-full ps-8 pe-3 py-1.5 text-xs bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-500"
            />
          </div>

          <button
            onClick={fetchProjects}
            disabled={loading}
            className="h-8 px-3 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
            title={lang === 'fa' ? 'بروزرسانی لیست پروژه‌ها' : 'Refresh Projects'}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-amber-500' : ''}`} />
            <span className="hidden sm:inline">{lang === 'fa' ? 'بروزرسانی' : 'Refresh'}</span>
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="px-5 py-2.5 bg-rose-500/10 border-b border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={fetchProjects}
              className="px-2 py-0.5 bg-rose-500/20 hover:bg-rose-500/30 rounded text-[11px] font-bold transition-colors cursor-pointer shrink-0"
            >
              {lang === 'fa' ? 'تلاش مجدد' : 'Retry'}
            </button>
          </div>
        )}

        {/* Project List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2 min-h-[220px]">
          {loading && projects.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400 gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
              <p className="text-xs font-medium">
                {lang === 'fa' ? 'در حال دریافت لیست پروژه‌ها از گوگل‌درایو...' : 'Fetching projects from Google Drive...'}
              </p>
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-slate-400 gap-2">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-1">
                <Folder className="w-6 h-6 opacity-60" />
              </div>
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {searchTerm 
                  ? (lang === 'fa' ? 'پروژه‌ای با این نام یافت نشد.' : 'No projects matched your search.')
                  : (lang === 'fa' ? 'هنوز پروژه‌ای در پوشه گوگل‌درایو ذخیره نشده است.' : 'No projects found in your Google Drive folder.')
                }
              </p>
              <p className="text-[11px] text-slate-400 max-w-sm">
                {lang === 'fa' 
                  ? 'می‌توانید از منوی «مدیریت پروژه» گزینه «ذخیره در گوگل‌درایو» را انتخاب کنید تا پروژه جاری در فضای ابری نگهداری شود.' 
                  : 'You can use "Save to Google Drive" from the Project Management menu to save your current work in the cloud.'
                }
              </p>
            </div>
          ) : (
            filteredProjects.map((file) => {
              const isLoading = actionLoadingId === file.id;
              const isDeleting = confirmDeleteId === file.id;

              return (
                <div
                  key={file.id}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-850/60 hover:border-amber-500/40 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center shrink-0 mt-0.5">
                      <FileCode className="w-4.5 h-4.5" />
                    </div>

                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                          {file.projectName || file.name.replace(/\.xvira$/i, '')}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 bg-slate-200 dark:bg-slate-800 px-1 py-0.2 rounded shrink-0">
                          .xvira
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] text-slate-500 dark:text-slate-400 font-sans">
                        <span className="flex items-center gap-1 font-mono text-[10px]">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span>{formatDate(file.modifiedTime)}</span>
                        </span>

                        {file.connectionsCount !== undefined && (
                          <span className="flex items-center gap-1">
                            <Layers className="w-3 h-3 text-amber-500" />
                            <span>{file.connectionsCount} {lang === 'fa' ? 'اتصال' : 'conns'}</span>
                          </span>
                        )}

                        {file.size && (
                          <span className="font-mono text-[10px] opacity-75">
                            {file.size}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                    {isDeleting ? (
                      <div className="flex items-center gap-1 bg-rose-500/10 border border-rose-500/30 p-1 rounded-lg">
                        <span className="text-[10px] font-bold text-rose-500 px-1">
                          {lang === 'fa' ? 'حذف فایل؟' : 'Delete?'}
                        </span>
                        <button
                          onClick={() => handleDeleteProject(file.id)}
                          disabled={isLoading}
                          className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
                        >
                          {isLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : '✓'}
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          onClick={() => handleLoadProject(file)}
                          disabled={isLoading}
                          className="h-8 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-95 disabled:opacity-50"
                          title={lang === 'fa' ? 'بارگذاری این پروژه در نرم‌افزار' : 'Load this project'}
                        >
                          {isLoading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                          <span>{lang === 'fa' ? 'بارگذاری' : 'Load'}</span>
                        </button>

                        <button
                          onClick={() => setConfirmDeleteId(file.id)}
                          disabled={isLoading}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer disabled:opacity-50"
                          title={lang === 'fa' ? 'حذف از گوگل‌درایو' : 'Delete from Drive'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <span className="text-[11px] text-slate-400">
            {lang === 'fa' 
              ? `${filteredProjects.length} پروژه یافت شد` 
              : `${filteredProjects.length} projects found`}
          </span>

          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold text-xs transition-colors cursor-pointer"
          >
            {lang === 'fa' ? 'بستن' : 'Close'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
