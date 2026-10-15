import React, { useState, useMemo } from 'react';
import { 
  FolderOpen, Search, Grid, List, Trash2, Download, Upload, 
  X, Check, AlertCircle, Database, Layers, ArrowUpDown, Calendar,
  Sparkles, ExternalLink, ShieldCheck, Stamp
} from 'lucide-react';
import { SavedProject, Language } from '../../types';
import { t } from '../../locales';
import { ProjectThumbnail } from './ProjectThumbnail';

interface ProjectLoadModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: SavedProject[];
  onLoadProject: (project: SavedProject) => void;
  onDeleteProject: (e: React.MouseEvent, id: string) => void;
  onImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onExport: () => void;
  lang: Language;
  userEmail?: string | null;
  tenantName?: string | null;
  onOpenReviewModal?: (project: SavedProject) => void;
}

type ViewMode = 'grid' | 'list';
type CategoryFilter = 'all' | 'shear' | 'moment' | 'base_plate' | 'member_splice' | 'bracing_gusset';

export const ProjectLoadModal: React.FC<ProjectLoadModalProps> = ({
  isOpen,
  onClose,
  projects,
  onLoadProject,
  onDeleteProject,
  onImport,
  onExport,
  lang,
  userEmail,
  tenantName,
  onOpenReviewModal
}) => {
  const isRTL = lang === 'fa' || lang === 'ar';
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Filter projects by search query and category
  const filteredProjects = useMemo(() => {
    return projects.filter(p => {
      const input = p.input || {};
      const cat = input.connectionCategory || 'shear';
      const colName = input.columnProfile?.name || input.columnProfileId || '';
      const beamName = input.beamProfile?.name || input.beamProfileId || '';
      const connType = input.connectionType || '';

      // Category filter
      if (selectedCategory !== 'all' && cat !== selectedCategory) {
        return false;
      }

      // Search term
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchesName = (p.name || '').toLowerCase().includes(query);
        const matchesCol = String(colName).toLowerCase().includes(query);
        const matchesBeam = String(beamName).toLowerCase().includes(query);
        const matchesType = String(connType).toLowerCase().includes(query);
        const matchesDate = String(p.date || '').toLowerCase().includes(query);
        return matchesName || matchesCol || matchesBeam || matchesType || matchesDate;
      }

      return true;
    });
  }, [projects, selectedCategory, searchTerm]);

  if (!isOpen) return null;

  const categories: { id: CategoryFilter; labelFa: string; labelEn: string; color: string }[] = [
    { id: 'all', labelFa: 'همه اتصالات', labelEn: 'All Types', color: 'bg-slate-500' },
    { id: 'shear', labelFa: 'اتصالات برشی', labelEn: 'Shear', color: 'bg-sky-500' },
    { id: 'moment', labelFa: 'اتصالات خمشی', labelEn: 'Moment', color: 'bg-amber-500' },
    { id: 'base_plate', labelFa: 'صفحه ستون (Base Plate)', labelEn: 'Base Plate', color: 'bg-emerald-500' },
    { id: 'member_splice', labelFa: 'وصله تیر و ستون', labelEn: 'Splice', color: 'bg-rose-500' },
    { id: 'bracing_gusset', labelFa: 'گاثت بادبند', labelEn: 'Gusset', color: 'bg-purple-500' },
  ];

  const getCategoryBadge = (category?: string) => {
    switch (category) {
      case 'base_plate':
        return { label: lang === 'fa' ? 'صفحه ستون' : 'Base Plate', class: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' };
      case 'moment':
        return { label: lang === 'fa' ? 'خمشی' : 'Moment', class: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' };
      case 'bracing_gusset':
        return { label: lang === 'fa' ? 'گاثت بادبند' : 'Bracing Gusset', class: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20' };
      case 'member_splice':
        return { label: lang === 'fa' ? 'وصله سازه‌ای' : 'Member Splice', class: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20' };
      default:
        return { label: lang === 'fa' ? 'برشی' : 'Shear', class: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20' };
    }
  };

  const getFasteningLabel = (fastening?: string) => {
    if (fastening === 'welded') {
      return lang === 'fa' ? 'جوشی (Welded)' : 'Welded';
    }
    return lang === 'fa' ? 'پیچی (Bolted)' : 'Bolted';
  };

  return (
    <div 
      className="fixed inset-0 bg-slate-950/75 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-6"
      dir={isRTL ? 'rtl' : 'ltr'}
      onClick={onClose}
    >
      <div 
        className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-5xl overflow-hidden flex flex-col max-h-[88vh] animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Bar */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800/80 flex flex-wrap gap-3 justify-between items-center bg-slate-50/80 dark:bg-slate-900/90 backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 text-sky-600 dark:text-sky-400 shadow-sm">
              <FolderOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-slate-800 dark:text-white">
                  {lang === 'fa' ? 'مدیریت و بارگذاری پروژه‌های اتصالات' : 'Saved Projects & Calculations'}
                </h2>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
                  {projects.length} {lang === 'fa' ? 'پروژه' : 'projects'}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5">
                <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <Database className="w-3.5 h-3.5" />
                  {lang === 'fa' ? 'متصل به نئون (Neon PostgreSQL)' : 'Synced with Neon Cloud DB'}
                </span>
                {tenantName && (
                  <span className="text-slate-400">• {tenantName}</span>
                )}
              </p>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-2">
            <label className="cursor-pointer text-xs font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 px-3 py-1.5 rounded-xl hover:bg-emerald-100 dark:hover:bg-emerald-900/50 flex items-center gap-1.5 transition-colors shadow-sm">
              <Upload className="w-3.5 h-3.5" />
              <span>{t('import', lang)}</span>
              <input type="file" accept=".json" className="hidden" onChange={onImport} />
            </label>

            <button 
              type="button"
              onClick={onExport} 
              className="text-xs font-bold px-3 py-1.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800/60 hover:bg-sky-100 dark:hover:bg-sky-900/50 flex items-center gap-1.5 transition-colors shadow-sm"
              title="تهیه نسخه پشتیبان JSON"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('export', lang)}</span>
            </button>

            <div className="h-5 w-[1px] bg-slate-200 dark:bg-slate-800 mx-1" />

            <button 
              type="button"
              onClick={onClose} 
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5"/>
            </button>
          </div>
        </div>

        {/* Filters, Search & View Controls */}
        <div className="px-6 py-3 border-b border-slate-100 dark:border-slate-800/60 bg-white dark:bg-slate-900/50 flex flex-wrap items-center justify-between gap-3">
          {/* Search bar */}
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className={`w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 ${isRTL ? 'right-3' : 'left-3'}`} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={lang === 'fa' ? 'جستجوی نام پروژه، مقطع ستون یا تیر...' : 'Search projects, sections, type...'}
              className={`w-full text-xs rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 py-2 ${isRTL ? 'pr-9 pl-4' : 'pl-9 pr-4'} text-slate-800 dark:text-slate-100 placeholder-slate-400`}
            />
            {searchTerm && (
              <button 
                onClick={() => setSearchTerm('')}
                className={`absolute top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 ${isRTL ? 'left-2.5' : 'right-2.5'}`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Category Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto py-1 max-w-full">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg transition-all whitespace-nowrap ${
                    isSelected
                      ? 'bg-sky-600 text-white shadow-sm shadow-sky-600/20'
                      : 'bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700/60'
                  }`}
                >
                  {lang === 'fa' ? cat.labelFa : cat.labelEn}
                </button>
              );
            })}
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800/80 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-xs' : 'text-slate-400 hover:text-slate-600'}`}
              title="نمای شبکه‌ای با پیش‌نمایش بزرگ"
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-xs' : 'text-slate-400 hover:text-slate-600'}`}
              title="نمای لیست فشرده"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Project List / Grid View Area */}
        <div className="p-6 overflow-y-auto flex-1 bg-slate-50/50 dark:bg-slate-950/30">
          {filteredProjects.length === 0 ? (
            <div className="py-16 text-center flex flex-col items-center justify-center max-w-sm mx-auto">
              <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800/60 flex items-center justify-center text-slate-400 mb-3 border border-slate-200 dark:border-slate-700">
                <FolderOpen className="w-7 h-7" />
              </div>
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                {searchTerm || selectedCategory !== 'all' 
                  ? (lang === 'fa' ? 'هیچ پروژه‌ای با این مشخصات یافت نشد' : 'No matching projects found')
                  : t('noProjects', lang)}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {searchTerm || selectedCategory !== 'all'
                  ? (lang === 'fa' ? 'فیلتر جستجو را پاک کنید یا دسته‌بندی دیگری را انتخاب نمایید.' : 'Clear search query or select another category.')
                  : (lang === 'fa' ? 'پس از طراحی، با زدن دکمه «ذخیره پروژه» اتصالات خود را در دیتابیس نئون ذخیره کنید.' : 'Save your calculated connections to Neon cloud DB to view them here.')}
              </p>
            </div>
          ) : viewMode === 'grid' ? (
            /* ================= GRID VIEW ================= */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProjects.map((p) => {
                const input = p.input || {};
                const cat = input.connectionCategory || 'shear';
                const colName = input.columnProfile?.name || input.columnProfileId;
                const beamName = input.beamProfile?.name || input.beamProfileId;
                const badge = getCategoryBadge(cat);
                const isDeleting = confirmDeleteId === p.id;

                return (
                  <div
                    key={p.id}
                    className="group bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-lg hover:border-sky-500/50 dark:hover:border-sky-500/50 transition-all duration-200 overflow-hidden flex flex-col cursor-pointer"
                    onClick={() => onLoadProject(p)}
                  >
                    {/* SVG Blueprint Thumbnail Preview */}
                    <div className="relative p-2.5 pb-0 bg-slate-950/40">
                      <ProjectThumbnail 
                        thumbnailSvg={p.thumbnailSvg} 
                        inputData={input}
                        size="lg"
                        enablePreviewModal={true}
                        altText={p.name}
                      />
                      
                      {/* Top Badges overlay */}
                      <div className="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-none">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border backdrop-blur-md shadow-sm ${badge.class}`}>
                          {badge.label}
                        </span>
                        <span className="text-[9.5px] font-mono font-medium px-2 py-0.5 rounded-md bg-slate-950/80 text-slate-300 border border-slate-700/60 shadow-xs">
                          {getFasteningLabel(input.fasteningMethod)}
                        </span>
                      </div>
                    </div>

                    {/* Card Content & Metadata */}
                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <h4 className="font-bold text-sm text-slate-800 dark:text-white line-clamp-1 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors">
                          {p.name}
                        </h4>

                        {/* Profiles / Sections */}
                        {(colName || beamName) && (
                          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-2 font-mono">
                            <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] truncate max-w-[120px]">
                              {colName || 'COL'}
                            </span>
                            <span className="text-slate-300 dark:text-slate-600">/</span>
                            <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] truncate max-w-[120px]">
                              {beamName || 'BEAM'}
                            </span>
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-1.5 text-[10.5px] text-slate-400 dark:text-slate-500 mt-2.5">
                          <div className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            <span>{t('savedAt', lang)} {p.date}</span>
                          </div>
                          {(() => {
                            const wf = p.workflowState || input.workflowState || 'CALCULATED';
                            return (
                              <span className={`text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded-md border ${
                                wf === 'APPROVED' 
                                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                                  : wf === 'REJECTED'
                                    ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30'
                                    : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
                              }`}>
                                {wf}
                              </span>
                            );
                          })()}
                        </div>
                      </div>

                      {/* Card Actions */}
                      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2" onClick={(e) => e.stopPropagation()}>
                        {isDeleting ? (
                          <div className="flex items-center gap-1.5 w-full bg-red-50 dark:bg-red-950/40 p-1.5 rounded-xl border border-red-200 dark:border-red-900/50">
                            <span className="text-[11px] font-bold text-red-600 dark:text-red-400 flex-1">
                              {lang === 'fa' ? 'حذف شود؟' : 'Delete?'}
                            </span>
                            <button
                              onClick={(e) => {
                                onDeleteProject(e, p.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2 py-0.5 text-xs font-bold rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors"
                            >
                              {lang === 'fa' ? 'بله' : 'Yes'}
                            </button>
                            <button
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-0.5 text-xs font-bold rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300"
                            >
                              {lang === 'fa' ? 'خیر' : 'No'}
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmDeleteId(p.id);
                              }}
                              className="p-1.5 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                              title="حذف پروژه"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>

                            <div className="flex items-center gap-1.5">
                              {onOpenReviewModal && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenReviewModal(p);
                                  }}
                                  className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors flex items-center gap-1 shadow-xs"
                                  title="کنترل مضاعف، بازبینی و صدور مهر مهندسی"
                                >
                                  <ShieldCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                                  <span className="hidden sm:inline">{lang === 'fa' ? 'کنترل و مهر' : 'Review'}</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => onLoadProject(p)}
                                className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800/80 hover:bg-sky-600 hover:text-white dark:hover:bg-sky-600 dark:hover:text-white transition-all shadow-xs"
                              >
                                {t('load', lang)}
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* ================= LIST VIEW ================= */
            <div className="space-y-3">
              {filteredProjects.map((p) => {
                const input = p.input || {};
                const cat = input.connectionCategory || 'shear';
                const colName = input.columnProfile?.name || input.columnProfileId;
                const beamName = input.beamProfile?.name || input.beamProfileId;
                const badge = getCategoryBadge(cat);
                const isDeleting = confirmDeleteId === p.id;

                return (
                  <div
                    key={p.id}
                    className="group bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200 dark:border-slate-800 p-3 shadow-xs hover:border-sky-500/50 hover:shadow-md transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 cursor-pointer"
                    onClick={() => onLoadProject(p)}
                  >
                    {/* Thumbnail + Details */}
                    <div className="flex items-center gap-3.5 flex-1 min-w-0">
                      <ProjectThumbnail 
                        thumbnailSvg={p.thumbnailSvg} 
                        inputData={input}
                        size="md"
                        enablePreviewModal={true}
                        altText={p.name}
                        className="shrink-0"
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${badge.class}`}>
                            {badge.label}
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                            {getFasteningLabel(input.fasteningMethod)}
                          </span>
                        </div>

                        <h4 className="font-bold text-sm text-slate-800 dark:text-white mt-1 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors truncate">
                          {p.name}
                        </h4>

                        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-1 flex-wrap font-mono">
                          {(colName || beamName) && (
                            <span>{colName || 'COL'} / {beamName || 'BEAM'}</span>
                          )}
                          <span className="text-slate-300 dark:text-slate-700">•</span>
                          <span className="text-[10.5px] font-sans">{t('savedAt', lang)} {p.date}</span>
                          <span className="text-slate-300 dark:text-slate-700">•</span>
                          {(() => {
                            const wf = p.workflowState || input.workflowState || 'CALCULATED';
                            return (
                              <span className={`text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded-md border ${
                                wf === 'APPROVED' 
                                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                                  : wf === 'REJECTED'
                                    ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30'
                                    : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
                              }`}>
                                {wf}
                              </span>
                            );
                          })()}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center" onClick={(e) => e.stopPropagation()}>
                      {isDeleting ? (
                        <div className="flex items-center gap-1.5 bg-red-50 dark:bg-red-950/40 p-1.5 rounded-xl border border-red-200 dark:border-red-900/50">
                          <span className="text-[11px] font-bold text-red-600 dark:text-red-400">
                            {lang === 'fa' ? 'حذف؟' : 'Delete?'}
                          </span>
                          <button
                            onClick={(e) => {
                              onDeleteProject(e, p.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2 py-0.5 text-xs font-bold rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors"
                          >
                            {lang === 'fa' ? 'بله' : 'Yes'}
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-0.5 text-xs font-bold rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300"
                          >
                            {lang === 'fa' ? 'خیر' : 'No'}
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteId(p.id);
                            }}
                            className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                            title="حذف پروژه"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>

                          {onOpenReviewModal && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenReviewModal(p);
                              }}
                              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors flex items-center gap-1.5 shadow-xs"
                              title="کنترل مضاعف، بازبینی و صدور مهر مهندسی"
                            >
                              <ShieldCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                              <span className="hidden sm:inline">{lang === 'fa' ? 'کنترل و مهر' : 'Review'}</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onLoadProject(p)}
                            className="px-4 py-1.5 rounded-xl text-xs font-bold bg-sky-600 text-white hover:bg-sky-700 transition-colors shadow-sm"
                          >
                            {t('load', lang)}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Footer info bar */}
        <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/60 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>
              {lang === 'fa' 
                ? 'پیش‌نمایش‌های وکتور SVG به صورت خودکار در پایگاه‌داده Neon همگام‌سازی می‌شوند.'
                : 'Vector SVG thumbnails are automatically generated & synced with Neon database.'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors"
          >
            {lang === 'fa' ? 'بستن پنجره' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
