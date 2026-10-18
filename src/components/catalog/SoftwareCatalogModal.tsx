import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Printer,
  Download,
  Search,
  Grid,
  FileText,
  ShieldCheck,
  CheckCircle2,
  Award,
  Layers,
  Cpu,
  Boxes,
  Factory,
  ClipboardCheck,
  Users,
  Building2,
  Database,
  ExternalLink,
  SlidersHorizontal,
  Maximize2,
  Minimize2,
  Bookmark,
  Share2,
  Info,
  Check,
  ArrowRight,
  ArrowLeft,
  KeyRound,
  Eye,
  FileCheck2,
  RotateCcw,
  Globe
} from 'lucide-react';

interface SoftwareCatalogModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: string;
  initialPage?: number;
}

export const SoftwareCatalogModal: React.FC<SoftwareCatalogModalProps> = ({
  isOpen,
  onClose,
  lang,
  initialPage = 1,
}) => {
  const [catalogLang, setCatalogLang] = useState<string>(lang);
  const [currentPage, setCurrentPage] = useState<number>(initialPage);
  const [viewMode, setViewMode] = useState<'reader' | 'thumbnails'>('reader');
  const [searchQuery, setSearchQuery] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const totalPages = 24;

  useEffect(() => {
    setCatalogLang(lang);
  }, [lang]);

  useEffect(() => {
    if (initialPage && initialPage >= 1 && initialPage <= totalPages) {
      setCurrentPage(initialPage);
    }
  }, [initialPage, isOpen]);

  const isFa = catalogLang === 'fa' || catalogLang === 'ar' || catalogLang === 'ku' || catalogLang === 'ur';

  const containerRef = useRef<HTMLDivElement>(null);

  // Keyboard navigation (Arrow keys)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'ArrowRight') {
        if (isFa) goToNextPage();
        else goToPrevPage();
      } else if (e.key === 'ArrowLeft') {
        if (isFa) goToPrevPage();
        else goToNextPage();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentPage, isFa]);

  const goToNextPage = () => {
    if (currentPage < totalPages) setCurrentPage(prev => prev + 1);
  };

  const goToPrevPage = () => {
    if (currentPage > 1) setCurrentPage(prev => prev - 1);
  };

  const handlePrint = () => {
    window.print();
  };

  if (!isOpen) return null;

  // Pages Directory Metadata
  const pagesMeta = [
    { page: 1, titleFa: 'جلد اصلی و معرفی رسمی', titleEn: 'Cover Page & Identification', category: 'cover' },
    { page: 2, titleFa: 'شناسنامه نرم‌افزار و فهرست مطالب', titleEn: 'Specifications & Table of Contents', category: 'toc' },
    { page: 3, titleFa: 'خلاصه مدیریتی و مأموریت سامانه', titleEn: 'Executive Summary & Vision', category: 'intro' },
    { page: 4, titleFa: 'معماری موتورهای پنج‌گانه محاسبات', titleEn: '5-Core Calculation Engines Architecture', category: 'tech' },
    { page: 5, titleFa: 'انطباق جامع با آیین‌نامه‌ها (AISC & مبحث ۱۰)', titleEn: 'Codes & Standards Compliance Matrix', category: 'tech' },
    { page: 6, titleFa: 'اعتبارسنجی با ۱۳ بنچمارک استاندارد AISC', titleEn: 'AISC 13 Golden Benchmark Suite', category: 'verification' },
    { page: 7, titleFa: 'امنیت مهندسی، مهر دیجیتال و اصل ۴-چشم', titleEn: 'Engineering Security & 4-Eyes Principle', category: 'security' },
    { page: 8, titleFa: 'راهنمای شروع به کار و محیط کاربری', titleEn: 'User Guide 1: Workspace & Setup', category: 'guide' },
    { page: 9, titleFa: 'راهنمای طراحی اتصالات گیردار فلنجی و جوشی', titleEn: 'User Guide 2: Moment Connections', category: 'guide' },
    { page: 10, titleFa: 'راهنمای طراحی اتصالات برشی جان تیر', titleEn: 'User Guide 3: Shear Connections', category: 'guide' },
    { page: 11, titleFa: 'راهنمای طراحی اتصالات صفحه ستون (Base Plate)', titleEn: 'User Guide 4: Column Base Plates', category: 'guide' },
    { page: 12, titleFa: 'راهنمای طراحی وصله تیرها و ستون‌ها (Splices)', titleEn: 'User Guide 5: Member Splices', category: 'guide' },
    { page: 13, titleFa: 'راهنمای طراحی اتصالات بادبندی و گاست (UFM)', titleEn: 'User Guide 6: Bracing & Gusset Plates', category: 'guide' },
    { page: 14, titleFa: 'راهنمای اتصال به ETABS و بارگذاری گروهی', titleEn: 'User Guide 7: ETABS Integration & Batch Import', category: 'guide' },
    { page: 15, titleFa: 'راهنمای مدلسازی سه‌بعدی و ماکرو Tekla Structures', titleEn: 'User Guide 8: 3D Graphics & Tekla Export', category: 'guide' },
    { page: 16, titleFa: 'راهنمای صدور نقشه‌های اجرایی و خروجی اتوکد DXF', titleEn: 'User Guide 9: 2D Drafting & DXF Export', category: 'guide' },
    { page: 17, titleFa: 'راهنمای صدور دفترچه محاسبات فنی و PDF', titleEn: 'User Guide 10: Technical Report & QR Verification', category: 'guide' },
    { page: 18, titleFa: 'ماژول ERP: انبار مقاطع، ورق‌ها و سرتیفیکیت ذوب', titleEn: 'ERP Module 11: Steel Workshop Inventory', category: 'erp' },
    { page: 19, titleFa: 'ماژول ERP: ردیابی خط تولید و دستور کارهای ساخت', titleEn: 'ERP Module 12: Steel Fabrication Line Tracking', category: 'erp' },
    { page: 20, titleFa: 'ماژول ERP: نظارت نصب، آچارکشی و بازرسی کیفی QA/QC', titleEn: 'ERP Module 13: Site Erection & QA/QC Welding', category: 'erp' },
    { page: 21, titleFa: 'ماژول ERP: صورت‌وضعیت مالی و فاکتور تجمیعی وزنی', titleEn: 'ERP Module 14: Project Billing & Invoicing', category: 'erp' },
    { page: 22, titleFa: 'مدیریت اعضای دفتر فنی و سطوح دسترسی (RBAC)', titleEn: 'Management 15: Team Members & RBAC Roles', category: 'team' },
    { page: 23, titleFa: 'خطایابی، پرسش‌های متداول و الزامات فنی', titleEn: 'Troubleshooting, FAQ & Best Practices', category: 'faq' },
    { page: 24, titleFa: 'جلد پایانی، پشتیبانی فنی و مشخصات تماس', titleEn: 'Back Cover, Support & Licensing', category: 'cover' },
  ];

  const filteredPages = pagesMeta.filter(p => 
    p.titleFa.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.titleEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.page.toString() === searchQuery.trim()
  );

  return (
    <div 
      className={`fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-3 md:p-5 bg-black/85 backdrop-blur-md animate-in fade-in duration-200 ${
        isFullscreen ? 'p-0' : ''
      }`}
      dir={isFa ? 'rtl' : 'ltr'}
    >
      <div 
        ref={containerRef}
        className={`w-full max-w-6xl h-full ${
          isFullscreen ? 'max-h-screen rounded-none' : 'max-h-[96vh] rounded-2xl'
        } flex flex-col bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden text-slate-100 print:border-none print:m-0 print:p-0 print:max-h-none print:shadow-none print:w-full print:rounded-none`}
      >
        {/* TOP BAR / CONTROL TOOLBAR (Hidden in Print) */}
        <div className="print:hidden px-4 sm:px-6 py-3.5 border-b border-slate-800 bg-slate-950/90 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-black tracking-tight text-white flex items-center gap-1.5">
                  <span>{isFa ? 'کاتالوگ جامع و راهنمای کاربری نرم‌افزار Xvira' : 'Xvira Comprehensive Catalog & User Guide'}</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-black bg-amber-500 text-slate-950">
                    {isFa ? '۲۴ صفحه استاندارد A4' : '24 Pages A4'}
                  </span>
                </h2>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2">
                <span>{isFa ? 'طراحی اتصالات فولادی AISC 360/341/358، مبحث دهم و ERP مدیریت ساخت' : 'Structural Steel Connection Design, AISC & Project ERP'}</span>
              </p>
            </div>
          </div>

          {/* Quick Actions & Navigation Controls */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* View Mode Toggle */}
            <div className="flex items-center p-0.5 bg-slate-800/80 rounded-lg border border-slate-700/80">
              <button
                onClick={() => setViewMode('reader')}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                  viewMode === 'reader' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
                title={isFa ? 'حالت مطالعه صفحه به صفحه' : 'Reader View'}
              >
                <FileText className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isFa ? 'مطالعه' : 'Reader'}</span>
              </button>

              <button
                onClick={() => setViewMode('thumbnails')}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                  viewMode === 'thumbnails' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
                title={isFa ? 'نمای شبکه‌ای بندانگشتی تمام ۲۴ صفحه' : 'All 24 Pages Grid'}
              >
                <Grid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isFa ? 'فهرست صفحات' : 'All Pages'}</span>
              </button>
            </div>

            {/* Catalog Dynamic Language Selector */}
            <div className="flex items-center gap-1.5 bg-slate-800/80 border border-slate-700 rounded-lg px-2 py-1">
              <Globe className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <select
                value={catalogLang}
                onChange={(e) => setCatalogLang(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-200 focus:outline-none cursor-pointer"
                title={isFa ? 'تغییر زبان کاتالوگ' : 'Catalog Language'}
              >
                <option value="fa" className="bg-slate-900 text-white">فارسی (FA)</option>
                <option value="en" className="bg-slate-900 text-white">English (EN)</option>
                <option value="tr" className="bg-slate-900 text-white">Türkçe (TR)</option>
                <option value="ar" className="bg-slate-900 text-white">العربية (AR)</option>
                <option value="de" className="bg-slate-900 text-white">Deutsch (DE)</option>
                <option value="fr" className="bg-slate-900 text-white">Français (FR)</option>
                <option value="ru" className="bg-slate-900 text-white">Русский (RU)</option>
              </select>
            </div>

            {/* Print / Save PDF Button */}
            <button
              onClick={handlePrint}
              className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-md shadow-emerald-600/20 cursor-pointer"
              title={isFa ? 'چاپ مستقیم یا ذخیره به صورت PDF استاندارد' : 'Print / Save as PDF'}
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isFa ? 'چاپ / دانلود PDF' : 'Print / PDF'}</span>
            </button>

            {/* Fullscreen Toggle */}
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer hidden md:flex"
              title={isFullscreen ? (isFa ? 'خروج از تمام‌صفحه' : 'Exit Fullscreen') : (isFa ? 'تمام‌صفحه' : 'Fullscreen')}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title={isFa ? 'بستن' : 'Close'}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* READER VIEW vs THUMBNAILS GRID */}
        {viewMode === 'reader' ? (
          <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-slate-950">
            {/* Sidebar Navigation: Quick Index (Desktop) */}
            <div className="hidden lg:flex flex-col w-72 border-e border-slate-800 bg-slate-900/60 p-3 shrink-0 overflow-y-auto">
              <div className="relative mb-3">
                <Search className={`w-3.5 h-3.5 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isFa ? 'right-2.5' : 'left-2.5'}`} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder={isFa ? 'جستجو در موضوعات ۲۴ صفحه...' : 'Search handbook topics...'}
                  className={`w-full h-8 rounded-lg bg-slate-800/80 border border-slate-700 text-[11px] text-white placeholder-slate-400 focus:outline-none focus:border-amber-500 transition-all ${
                    isFa ? 'pr-8 pl-2' : 'pl-8 pr-2'
                  }`}
                />
              </div>

              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 px-1 flex items-center justify-between">
                <span>{isFa ? 'فهرست مطالب ۲۴ صفحه' : '24-Page Index'}</span>
                <span className="font-mono text-amber-400">{currentPage} / 24</span>
              </div>

              <div className="space-y-1 flex-1 overflow-y-auto pr-1">
                {filteredPages.map((meta) => {
                  const isActive = meta.page === currentPage;
                  return (
                    <button
                      key={meta.page}
                      onClick={() => setCurrentPage(meta.page)}
                      className={`w-full text-start p-2 rounded-lg text-xs font-bold transition-all flex items-center justify-between gap-2 cursor-pointer ${
                        isActive
                          ? 'bg-amber-500 text-slate-950 shadow-sm'
                          : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`w-5 h-5 rounded-md flex items-center justify-center font-mono text-[10px] shrink-0 ${
                          isActive ? 'bg-slate-950 text-amber-400 font-black' : 'bg-slate-800 text-slate-400'
                        }`}>
                          {meta.page}
                        </span>
                        <span className="truncate text-[11px]">
                          {isFa ? meta.titleFa : meta.titleEn}
                        </span>
                      </div>
                      {isActive && <ChevronLeft className={`w-3.5 h-3.5 shrink-0 ${isFa ? '' : 'rotate-180'}`} />}
                    </button>
                  );
                })}
              </div>

              {/* PDF Print Guide Note */}
              <div className="mt-3 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[10px] text-emerald-300 leading-relaxed">
                <span className="font-bold flex items-center gap-1 mb-0.5">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  {isFa ? 'آماده چاپ با قطع A4' : 'A4 Ready Document'}
                </span>
                {isFa 
                  ? 'تمامی ۲۴ صفحه دقیقاً بر اساس تناسب استاندارد چاپ رنگی مهندسی تدوین گردیده‌اند.'
                  : 'All 24 pages formatted for standard high-resolution engineering booklet printing.'}
              </div>
            </div>

            {/* Central Reader Canvas */}
            <div className="flex-1 flex flex-col overflow-hidden bg-slate-950/70">
              {/* Pagination controls top-bar */}
              <div className="px-4 py-2 border-b border-slate-800/80 bg-slate-900/40 flex items-center justify-between text-xs shrink-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-amber-400">
                    {isFa ? `صفحه ${currentPage} از ${totalPages}` : `Page ${currentPage} of ${totalPages}`}
                  </span>
                  <span className="text-slate-600">•</span>
                  <span className="text-slate-400 truncate max-w-xs text-[11px]">
                    {isFa ? pagesMeta[currentPage - 1].titleFa : pagesMeta[currentPage - 1].titleEn}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={goToPrevPage}
                    disabled={currentPage === 1}
                    className="h-7.5 px-3 rounded-md bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
                  >
                    <ChevronRight className={`w-4 h-4 ${isFa ? '' : 'rotate-180'}`} />
                    <span>{isFa ? 'صفحه قبلی' : 'Previous'}</span>
                  </button>

                  <button
                    onClick={goToNextPage}
                    disabled={currentPage === totalPages}
                    className="h-7.5 px-3 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 disabled:opacity-30 disabled:cursor-not-allowed text-xs font-black flex items-center gap-1 transition-all cursor-pointer shadow-xs"
                  >
                    <span>{isFa ? 'صفحه بعدی' : 'Next'}</span>
                    <ChevronLeft className={`w-4 h-4 ${isFa ? '' : 'rotate-180'}`} />
                  </button>
                </div>
              </div>

              {/* Scrollable Page Body */}
              <div className="flex-1 overflow-y-auto p-3 sm:p-6 flex justify-center">
                {/* Standard A4 Aspect Ratio Container */}
                <div className="w-full max-w-[850px] min-h-[1100px] bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-6 sm:p-10 flex flex-col justify-between relative overflow-hidden transition-all text-slate-200">
                  {/* Decorative background watermark */}
                  <div className="absolute inset-0 pointer-events-none opacity-[0.02] flex items-center justify-center select-none font-black text-[120px] font-mono rotate-[-25deg]">
                    XVIRA PRO
                  </div>

                  {/* Header of Single Page */}
                  <div className="border-b border-slate-800/80 pb-3 mb-6 flex items-center justify-between text-xs text-slate-400 shrink-0">
                    <div className="flex items-center gap-2">
                      <span className="font-black text-amber-400 tracking-wider font-mono">XVIRA PRO v4.3</span>
                      <span>|</span>
                      <span>{isFa ? 'کاتالوگ و هندبوک جامع مهندسی سازه' : 'Structural Engineering Catalog & Manual'}</span>
                    </div>
                    <div className="font-mono text-slate-500 text-[11px]">
                      AISC 360-16 / 341-16 / مبحث ۱۰
                    </div>
                  </div>

                  {/* Dynamic Page Content Renderer */}
                  <div className="flex-1">
                    {renderPageContent(currentPage, isFa)}
                  </div>

                  {/* Footer of Single Page */}
                  <div className="border-t border-slate-800/80 pt-3 mt-6 flex items-center justify-between text-[11px] text-slate-500 shrink-0">
                    <div>
                      {isFa ? 'سامانه مهندسی محاسبات اتصالات و ERP کارگاهی Xvira' : 'Xvira Steel Connection & Project ERP'}
                    </div>
                    <div className="flex items-center gap-1.5 font-mono font-bold text-amber-400">
                      <span>{currentPage}</span>
                      <span className="text-slate-600">/</span>
                      <span>{totalPages}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* THUMBNAILS GRID VIEW: ALL 24 PAGES */
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-950">
            <div className="max-w-6xl mx-auto">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-black text-white">
                    {isFa ? 'پیش‌نمایش کلی تمام ۲۴ صفحه کاتالوگ و راهنما' : 'All 24 Pages Thumbnail Grid'}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {isFa ? 'جهت مشاهده و مطالعه هر بخش، روی صفحه مورد نظر کلیک نمایید.' : 'Click on any page card to jump directly to it in Reader view.'}
                  </p>
                </div>
                <button
                  onClick={handlePrint}
                  className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{isFa ? 'چاپ پیوسته تمام صفحات (PDF)' : 'Print All Pages'}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
                {pagesMeta.map((meta) => {
                  const isCurrent = meta.page === currentPage;
                  return (
                    <div
                      key={meta.page}
                      onClick={() => {
                        setCurrentPage(meta.page);
                        setViewMode('reader');
                      }}
                      className={`group relative rounded-xl border p-3 cursor-pointer transition-all flex flex-col justify-between h-48 overflow-hidden ${
                        isCurrent
                          ? 'bg-amber-500/10 border-amber-500 shadow-lg shadow-amber-500/10'
                          : 'bg-slate-900 border-slate-800 hover:border-slate-700 hover:bg-slate-850'
                      }`}
                    >
                      {/* Top Bar with Page Number Badge */}
                      <div className="flex items-center justify-between text-xs">
                        <span className={`w-5 h-5 rounded-md flex items-center justify-center font-mono text-[10px] font-black ${
                          isCurrent ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                        }`}>
                          {meta.page}
                        </span>
                        <span className="text-[9px] font-mono text-slate-500 uppercase">
                          {meta.category}
                        </span>
                      </div>

                      {/* Content Preview Snippet */}
                      <div className="my-auto text-center py-2">
                        <h4 className="text-[11px] font-bold text-slate-200 group-hover:text-amber-400 line-clamp-3 transition-colors leading-snug">
                          {isFa ? meta.titleFa : meta.titleEn}
                        </h4>
                      </div>

                      {/* Bottom Indicator */}
                      <div className="pt-2 border-t border-slate-800/80 text-[10px] text-slate-500 flex items-center justify-between">
                        <span>{isFa ? 'مشاهده' : 'View'}</span>
                        <ChevronLeft className={`w-3 h-3 text-slate-400 group-hover:translate-x-[-2px] transition-transform ${isFa ? '' : 'rotate-180'}`} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* PRINT ONLY: COMPLETE 24-PAGE CONTINUOUS BOOKLET */}
        <div className="hidden print:block w-full text-black bg-white">
          <style>{`
            @media print {
              body {
                background: white !important;
                color: black !important;
              }
              .catalog-print-page {
                page-break-after: always;
                page-break-inside: avoid;
                width: 210mm;
                min-height: 297mm;
                height: 297mm;
                padding: 15mm 20mm;
                box-sizing: border-box;
                display: flex;
                flex-direction: column;
                justify-content: space-between;
                font-family: inherit;
              }
            }
          `}</style>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
            <div key={pageNum} className="catalog-print-page border-b border-slate-200">
              <div className="border-b pb-2 mb-4 flex justify-between text-xs text-slate-500">
                <span>XVIRA PRO v4.3 — Structural Steel Connection Design & ERP</span>
                <span>AISC 360-16 / AISC 341-16 / مبحث دهم</span>
              </div>

              <div className="flex-1">
                {renderPageContent(pageNum, isFa)}
              </div>

              <div className="border-t pt-2 mt-4 flex justify-between text-xs text-slate-500">
                <span>نرم‌افزار مهندسی Xvira</span>
                <span>صفحه {pageNum} از ۲۴</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/**
 * Detailed Engineering Content Renderer for Each of the 24 Pages
 */
function renderPageContent(pageNum: number, isFa: boolean) {
  switch (pageNum) {
    /* ------------------------------------------------------------- */
    /* PAGE 1: COVER PAGE                                            */
    /* ------------------------------------------------------------- */
    case 1:
      return (
        <div className="flex flex-col items-center justify-center text-center h-full py-8 space-y-6">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-amber-600 via-amber-500 to-amber-300 p-1 shadow-2xl shadow-amber-500/20 mb-2">
            <div className="w-full h-full bg-slate-950 rounded-[22px] flex items-center justify-center text-amber-400">
              <Cpu className="w-10 h-10" />
            </div>
          </div>

          <div className="space-y-2 max-w-xl">
            <span className="px-3 py-1 rounded-full text-xs font-black tracking-widest bg-amber-500/20 text-amber-400 border border-amber-500/30 uppercase font-mono">
              Official Engineering Handbook & Catalog
            </span>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight pt-2">
              {isFa ? 'سامانه مهندسی محاسبات اتصالات فولادی و ERP مدیریت ساخت' : 'Xvira Structural Steel Connection ERP'}
            </h1>
            <p className="text-base text-slate-400 font-medium pt-1">
              {isFa ? 'طراحی، مدلسازی سه‌بعدی، خروجی نقشه‌های اجرایی و ردیابی یکپارچه خط ساخت و کنترل کیفیت' : 'Complete Design, 3D Modeling, Drafting & Fabrication Line Lifecycle'}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-2xl py-6 border-y border-slate-800 text-xs">
            <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/80">
              <div className="text-[10px] text-slate-400">{isFa ? 'استاندارد اصلی' : 'Primary Standard'}</div>
              <div className="font-bold text-amber-400 mt-1">AISC 360-16 / 22</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/80">
              <div className="text-[10px] text-slate-400">{isFa ? 'طراحی لرزه‌ای' : 'Seismic Code'}</div>
              <div className="font-bold text-amber-400 mt-1">AISC 341 & 358</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/80">
              <div className="text-[10px] text-slate-400">{isFa ? 'مقررات ملی' : 'National Code'}</div>
              <div className="font-bold text-amber-400 mt-1">مبحث دهم (۹۲ و ۱۴۰۱)</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/80">
              <div className="text-[10px] text-slate-400">{isFa ? 'امنیت و اصالت' : 'Provenance'}</div>
              <div className="font-bold text-emerald-400 mt-1">مهر SHA-256 (۴-چشم)</div>
            </div>
          </div>

          <div className="text-xs text-slate-500 space-y-1">
            <p>نسخه نرم‌افزار: <strong>Version 4.3.0 Enterprise Edition</strong></p>
            <p>توسعه‌یافته بر پایه معماری ابری و پایگاه‌داده توزیع‌شده Neon PostgreSQL</p>
          </div>
        </div>
      );

    /* ------------------------------------------------------------- */
    /* PAGE 2: TABLE OF CONTENTS & SYSTEM SPECIFICATIONS             */
    /* ------------------------------------------------------------- */
    case 2:
      return (
        <div className="space-y-5">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-amber-400" />
              <span>{isFa ? 'شناسنامه فنی و فهرست تفصیلی هندبوک' : 'Specifications & Table of Contents'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {isFa ? 'راهنمای ساختار ۲۴ صفحه‌ای کاتالوگ و مشخصات ویرایش ۴.۳ سامانه Xvira' : '24-page handbook breakdown and architecture specifications.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-2">
              <h3 className="font-bold text-amber-400 border-b border-slate-800 pb-1">
                {isFa ? 'بخش اول: معرفی، مبانی محاسبات و اعتبارسنجی' : 'Part 1: Overview, Engines & Verification'}
              </h3>
              <ul className="space-y-1.5 text-slate-300">
                <li className="flex justify-between"><span>ص ۳: خلاصه مدیریتی و مأموریت سامانه</span><span className="font-mono text-slate-500">P. 03</span></li>
                <li className="flex justify-between"><span>ص ۴: معماری موتورهای پنج‌گانه محاسبات</span><span className="font-mono text-slate-500">P. 04</span></li>
                <li className="flex justify-between"><span>ص ۵: جدول انطباق با آیین‌نامه‌ها (AISC & مبحث ۱۰)</span><span className="font-mono text-slate-500">P. 05</span></li>
                <li className="flex justify-between"><span>ص ۶: اعتبارسنجی با ۱۳ بنچمارک استاندارد AISC</span><span className="font-mono text-slate-500">P. 06</span></li>
                <li className="flex justify-between"><span>ص ۷: امنیت مهندسی، مهر دیجیتال و اصل ۴-چشم</span><span className="font-mono text-slate-500">P. 07</span></li>
              </ul>

              <h3 className="font-bold text-amber-400 border-b border-slate-800 pb-1 pt-3">
                {isFa ? 'بخش دوم: راهنمای گام‌به‌گام کاربری اتصالات' : 'Part 2: Step-by-Step Connection Design'}
              </h3>
              <ul className="space-y-1.5 text-slate-300">
                <li className="flex justify-between"><span>ص ۸: راهنمای شروع به کار و محیط کاربری</span><span className="font-mono text-slate-500">P. 08</span></li>
                <li className="flex justify-between"><span>ص ۹: طراحی اتصالات گیردار فلنجی و جوشی</span><span className="font-mono text-slate-500">P. 09</span></li>
                <li className="flex justify-between"><span>ص ۱۰: طراحی اتصالات برشی جان تیر</span><span className="font-mono text-slate-500">P. 10</span></li>
                <li className="flex justify-between"><span>ص ۱۱: طراحی اتصالات صفحه ستون (Base Plate)</span><span className="font-mono text-slate-500">P. 11</span></li>
                <li className="flex justify-between"><span>ص ۱۲: طراحی وصله تیرها و ستون‌ها (Splices)</span><span className="font-mono text-slate-500">P. 12</span></li>
                <li className="flex justify-between"><span>ص ۱۳: طراحی اتصالات بادبندی و گاست (UFM)</span><span className="font-mono text-slate-500">P. 13</span></li>
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="font-bold text-amber-400 border-b border-slate-800 pb-1">
                {isFa ? 'بخش سوم: نرم‌افزارهای جانبی، نقشه‌کشی و گزارش' : 'Part 3: ETABS, 3D, Drafting & Reports'}
              </h3>
              <ul className="space-y-1.5 text-slate-300">
                <li className="flex justify-between"><span>ص ۱۴: اتصال به ETABS و بارگذاری گروهی</span><span className="font-mono text-slate-500">P. 14</span></li>
                <li className="flex justify-between"><span>ص ۱۵: مدلسازی سه‌بعدی و ماکرو Tekla Structures</span><span className="font-mono text-slate-500">P. 15</span></li>
                <li className="flex justify-between"><span>ص ۱۶: صدور نقشه‌های اجرایی و فایل اتوکد DXF</span><span className="font-mono text-slate-500">P. 16</span></li>
                <li className="flex justify-between"><span>ص ۱۷: صدور دفترچه محاسبات فنی و PDF</span><span className="font-mono text-slate-500">P. 17</span></li>
              </ul>

              <h3 className="font-bold text-amber-400 border-b border-slate-800 pb-1 pt-3">
                {isFa ? 'بخش چهارم: ماژول‌های ERP کارگاهی و مدیریت' : 'Part 4: Workshop ERP & Management'}
              </h3>
              <ul className="space-y-1.5 text-slate-300">
                <li className="flex justify-between"><span>ص ۱۸: انبار مقاطع، ورق‌ها و سرتیفیکیت ذوب</span><span className="font-mono text-slate-500">P. 18</span></li>
                <li className="flex justify-between"><span>ص ۱۹: ردیابی خط تولید و دستور کارهای ساخت</span><span className="font-mono text-slate-500">P. 19</span></li>
                <li className="flex justify-between"><span>ص ۲۰: نظارت نصب، آچارکشی و بازرسی کیفی QA/QC</span><span className="font-mono text-slate-500">P. 20</span></li>
                <li className="flex justify-between"><span>ص ۲۱: صورت‌وضعیت مالی و فاکتور تجمیعی وزنی</span><span className="font-mono text-slate-500">P. 21</span></li>
                <li className="flex justify-between"><span>ص ۲۲: مدیریت اعضای دفتر فنی و سطوح RBAC</span><span className="font-mono text-slate-500">P. 22</span></li>
                <li className="flex justify-between"><span>ص ۲۳: خطایابی، پرسش‌های متداول و الزامات</span><span className="font-mono text-slate-500">P. 23</span></li>
                <li className="flex justify-between"><span>ص ۲۴: جلد پایانی و پشتیبانی فنی</span><span className="font-mono text-slate-500">P. 24</span></li>
              </ul>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-800 text-[11px] text-slate-400">
            <strong>قانون عدم مسئولیت مهندسی:</strong> محاسبات ارائه‌شده صرفاً ابزار کمکی برای مهندسان ذی‌صلاح سازه است و صدور تاییدیه نهایی منوط به بازبینی مستقل مطابق اصل چهار-چشم می‌باشد.
          </div>
        </div>
      );

    /* ------------------------------------------------------------- */
    /* PAGE 3: EXECUTIVE SUMMARY & PLATFORM MISSION                  */
    /* ------------------------------------------------------------- */
    case 3:
      return (
        <div className="space-y-5 text-xs leading-relaxed">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Building2 className="w-5 h-5 text-amber-400" />
              <span>{isFa ? 'خلاصه مدیریتی: مأموریت و چشم‌انداز پلتفرم Xvira' : 'Executive Summary & Vision'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {isFa ? 'پل ارتباطی میان دفتر فنی مهندسی، کارخانه اسکلت فلزی و کارگاه نصب' : 'Bridging calculation offices, fabrication shops, and construction erection sites.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">۱</div>
              <h4 className="font-black text-white text-sm">{isFa ? 'مهندسی محاسبات' : 'Structural Engineering'}</h4>
              <p className="text-slate-400 text-[11px]">
                پوشش ۱۰۰ درصدی کنترل‌های تسلیم خمشی، لهیدگی پیچ‌ها، برش قالبی، خمش ورق زیرسری و تنش‌های تماسی فونداسیون.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold">۲</div>
              <h4 className="font-black text-white text-sm">{isFa ? 'دفتر فنی و نقشه‌کشی' : 'Technical Detailing'}</h4>
              <p className="text-slate-400 text-[11px]">
                استخراج مستقیم نقشه‌های دیسکی و اجرایی، صدور فایل‌های DXF لایه‌بندی‌شده و ماکرو اختصاصی نرم‌افزار Tekla Structures.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">۳</div>
              <h4 className="font-black text-white text-sm">{isFa ? 'ERP ساخت و کارگاه' : 'Fabrication & Site ERP'}</h4>
              <p className="text-slate-400 text-[11px]">
                ردیابی مصالح ورودی با شماره ذوب، دستور کار برش و مونتاژ، فرم‌های بازرسی جوش QA/QC و صدور صورت‌وضعیت تجمعی وزنی.
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <h3 className="font-black text-white text-sm">{isFa ? 'چرا نرم‌افزارهای سنتی دیگر پاسخگو نیستند؟' : 'The Limitations of Legacy Software'}</h3>
            <p className="text-slate-300">
              در روش‌های متداول مهندسی سازه، محاسبات اتصال در یک فایل اکسل مجزا انجام شده، نقشه‌ها به‌صورت دستی در اتوکد ترسیم می‌گردند، سفارش ورق و پیچ بدون هماهنگی با انبار کارخانه صورت می‌گیرد و بازرسان کارگاهی فرم‌های بازرسی را روی کاغذ دستی تکمیل می‌کنند. این گسستگی باعث خطاهای پرهزینه، کسری مصالح، رد شدن اتصالات در بازرسی‌های نظارتی و تاخیر در تحویل اسکلت می‌شود.
            </p>
            <p className="text-slate-300">
              سامانه <strong>Xvira</strong> برای اولین بار تمام این حلقه‌ها را در قالب یک چرخه داده‌ای یکپارچه متصل کرده است.
            </p>
          </div>
        </div>
      );

    /* ------------------------------------------------------------- */
    /* PAGE 4: 5-CORE CALCULATION ENGINES ARCHITECTURE               */
    /* ------------------------------------------------------------- */
    case 4:
      return (
        <div className="space-y-5 text-xs leading-relaxed">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Cpu className="w-5 h-5 text-amber-400" />
              <span>{isFa ? 'معماری فنی: موتورهای پنج‌گانه محاسبات مهندسی' : '5-Core Calculation Engines Architecture'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {isFa ? 'طراحی تحلیلی مستقل و بررسی دقیق نسبت تنش بحرانی (Governing DCR)' : 'Deterministic, analytical capacity engines with zero silent defaults.'}
            </p>
          </div>

          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80 flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold shrink-0">۱</div>
              <div>
                <h4 className="font-bold text-white text-sm">{isFa ? 'موتور اتصالات گیردار (Moment Engine)' : 'Moment Connection Engine'}</h4>
                <p className="text-slate-400 text-[11px] mt-0.5">
                  محاسبه اتصالات فلنجی ۴ پیچه بدون لچکی (4E)، با لچکی (4ES)، اتصال ورق زیرسری پیچی (BFP) و گیردار مستقیم جوشی (WUF-B) بر اساس AISC 358 و فصل ۱۰ مبحث دهم.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80 flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold shrink-0">۲</div>
              <div>
                <h4 className="font-bold text-white text-sm">{isFa ? 'موتور اتصالات برشی جان (Shear Engine)' : 'Shear Connection Engine'}</h4>
                <p className="text-slate-400 text-[11px] mt-0.5">
                  محاسبه نبشی جان دوبل، ورق تک جان (Fin Plate) و نشیمن‌های تقویت‌شده و ساده با کنترل اثر اهرمی (Prying Action) و لنگر ناشی از خروج از مرکزیت.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80 flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold shrink-0">۳</div>
              <div>
                <h4 className="font-bold text-white text-sm">{isFa ? 'موتور صفحه ستون و کف‌ستون (Base Plate Engine)' : 'Column Base Plate Engine'}</h4>
                <p className="text-slate-400 text-[11px] mt-0.5">
                  بر مبنای AISC Design Guide 1؛ کنترل تنش فشاری بتن، ابعاد ورق‌های مهار، ضخامت صفحه ستون، مهار میل‌مهارها و نیروهای کششی بالابرنده (Uplift).
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80 flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold shrink-0">۴</div>
              <div>
                <h4 className="font-bold text-white text-sm">{isFa ? 'موتور وصله اعضای سازه‌ای (Splice Engine)' : 'Member Splice Engine'}</h4>
                <p className="text-slate-400 text-[11px] mt-0.5">
                  طراحی وصله پیچی و جوشی بال و جان برای تیرها و ستون‌های با مقاطع مشابه و متغیر با محاسبه طول وصله، تعداد ردیف پیچ‌ها و کنترل برش قالبی.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80 flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold shrink-0">۵</div>
              <div>
                <h4 className="font-bold text-white text-sm">{isFa ? 'موتور اتصالات بادبندی و لچکی (Bracing Gusset Engine)' : 'Bracing Gusset Engine'}</h4>
                <p className="text-slate-400 text-[11px] mt-0.5">
                  پیاده‌سازی متد نیروهای یکنواخت (Uniform Force Method - UFM)، کنترل مقطع بحرانی ویتمور (Whitmore Section) و کمانش فشاری صفحه گاست.
                </p>
              </div>
            </div>
          </div>
        </div>
      );

    /* ------------------------------------------------------------- */
    /* PAGE 5: STANDARDS COMPLIANCE MATRIX                           */
    /* ------------------------------------------------------------- */
    case 5:
      return (
        <div className="space-y-5 text-xs">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-400" />
              <span>{isFa ? 'ماتریس انطباق با آیین‌نامه‌ها و استانداردهای جهانی' : 'Codes & Standards Compliance Matrix'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {isFa ? 'همگام‌سازی کامل با مراجع روز موسسه سازه‌های فولادی آمریکا (AISC) و مقررات ملی ساختمان' : 'Strict alignment with AISC specifications and national building codes.'}
            </p>
          </div>

          <div className="overflow-x-auto border border-slate-800 rounded-xl">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-800/60 text-slate-300 font-bold border-b border-slate-800">
                <tr>
                  <th className="p-2.5">عنوان استاندارد / آیین‌نامه</th>
                  <th className="p-2.5">بخش و بندهای پیاده‌سازی‌شده</th>
                  <th className="p-2.5">محدوده کاربرد در Xvira</th>
                  <th className="p-2.5 text-center">وضعیت انطباق</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300 text-[11px]">
                <tr>
                  <td className="p-2.5 font-bold text-white">AISC 360-16 / 22</td>
                  <td className="p-2.5 font-mono">Chapters J, K, B & Part 10</td>
                  <td className="p-2.5">طراحی کلیه اتصالات پیچی و جوشی سازه</td>
                  <td className="p-2.5 text-center text-emerald-400 font-bold">۱۰۰٪ منطبق</td>
                </tr>
                <tr>
                  <td className="p-2.5 font-bold text-white">AISC 341-16</td>
                  <td className="p-2.5 font-mono">Seismic Provisions E1, E2, E3</td>
                  <td className="p-2.5">قاب‌های خمشی متوسط (IMF) و ویژه (SMF)</td>
                  <td className="p-2.5 text-center text-emerald-400 font-bold">۱۰۰٪ منطبق</td>
                </tr>
                <tr>
                  <td className="p-2.5 font-bold text-white">AISC 358-16 / 22</td>
                  <td className="p-2.5 font-mono">Chapters 6, 7 & 9</td>
                  <td className="p-2.5">اتصالات پیش‌تأییدشده 4E, 4ES, BFP, WUF-B</td>
                  <td className="p-2.5 text-center text-emerald-400 font-bold">۱۰۰٪ منطبق</td>
                </tr>
                <tr>
                  <td className="p-2.5 font-bold text-white">AISC Design Guide 1</td>
                  <td className="p-2.5 font-mono">Base Plate & Anchor Rods</td>
                  <td className="p-2.5">طراحی صفحات کف‌ستون و میل‌مهارهای زیرسری</td>
                  <td className="p-2.5 text-center text-emerald-400 font-bold">۱۰۰٪ منطبق</td>
                </tr>
                <tr>
                  <td className="p-2.5 font-bold text-white">AISC Design Guide 4 & 16</td>
                  <td className="p-2.5 font-mono">Extended End-Plate Designs</td>
                  <td className="p-2.5">مبنای محاسبه رفتار اهرمی و تسلیم پلاستیک فلنج</td>
                  <td className="p-2.5 text-center text-emerald-400 font-bold">۱۰۰٪ منطبق</td>
                </tr>
                <tr>
                  <td className="p-2.5 font-bold text-white">AISC Design Guide 29</td>
                  <td className="p-2.5 font-mono">Vertical Bracing Connections</td>
                  <td className="p-2.5">تحلیل به روش نیروهای یکنواخت (UFM)</td>
                  <td className="p-2.5 text-center text-emerald-400 font-bold">۱۰۰٪ منطبق</td>
                </tr>
                <tr>
                  <td className="p-2.5 font-bold text-white">مبحث دهم مقررات ملی</td>
                  <td className="p-2.5 font-mono">فصول ۱۰-۲ و ۱۰-۳ (۹۲ و ۱۴۰۱)</td>
                  <td className="p-2.5">طرح سازه‌های فولادی، ضرایب مقاومت، پیچ و جوش</td>
                  <td className="p-2.5 text-center text-emerald-400 font-bold">۱۰۰٪ منطبق</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200">
            <strong>نکته کلیدی:</strong> مقادیر ضرایب کاهش مقاومت (Φ) در سامانه بر مبنای استاندارد انتخابی کاربر (LRFD یا مبحث دهم) به‌صورت خودکار تنظیم شده و هیچ ضریب خاموشی در محاسبات دخالت داده نمی‌شود.
          </div>
        </div>
      );

    /* ------------------------------------------------------------- */
    /* PAGE 6: AISC 13 GOLDEN BENCHMARKS SUITE                       */
    /* ------------------------------------------------------------- */
    case 6:
      return (
        <div className="space-y-4 text-xs">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <span>{isFa ? 'اعتبارسنجی: ۱۳ آزمون مرجع طلایی هندبوک AISC' : 'AISC 13 Golden Benchmark Suite'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {isFa ? 'صحت‌سنجی قطعی موتور محاسباتی در برابر مثال‌های حل‌شده دستی AISC Companion v15.0' : 'Mathematical verification against manual reference examples with zero deviation.'}
            </p>
          </div>

          <div className="overflow-x-auto border border-slate-800 rounded-xl">
            <table className="w-full text-right text-[11px]">
              <thead className="bg-slate-800/60 text-slate-300 font-bold border-b border-slate-800">
                <tr>
                  <th className="p-2">شناسه آزمون</th>
                  <th className="p-2">نوع اتصال</th>
                  <th className="p-2">DCR مرجع AISC</th>
                  <th className="p-2">DCR محاسبه Xvira</th>
                  <th className="p-2">انحراف (%)</th>
                  <th className="p-2 text-center">نتیجه</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300">
                <tr><td className="p-2 font-mono">Example II.A-1</td><td>اتصال نبشی جان دوبل پیچی</td><td className="p-2 font-mono">0.706</td><td className="p-2 font-mono text-emerald-400">0.706</td><td className="p-2 font-mono">0.04%</td><td className="p-2 text-center text-emerald-400">تأیید شده</td></tr>
                <tr><td className="p-2 font-mono">Example II.A-4</td><td>اتصال ورق تک جان (Fin Plate)</td><td className="p-2 font-mono">0.740</td><td className="p-2 font-mono text-emerald-400">0.740</td><td className="p-2 font-mono">0.01%</td><td className="p-2 text-center text-emerald-400">تأیید شده</td></tr>
                <tr><td className="p-2 font-mono">Example II.E-1</td><td>اتصال گیردار فلنجی ۴ پیچه بدون لچکی</td><td className="p-2 font-mono">0.820</td><td className="p-2 font-mono text-emerald-400">0.820</td><td className="p-2 font-mono">0.00%</td><td className="p-2 text-center text-emerald-400">تأیید شده</td></tr>
                <tr><td className="p-2 font-mono">Example II.E-2</td><td>اتصال گیردار ورق زیرسری پیچی (BFP)</td><td className="p-2 font-mono">0.780</td><td className="p-2 font-mono text-emerald-400">0.780</td><td className="p-2 font-mono">0.00%</td><td className="p-2 text-center text-emerald-400">تأیید شده</td></tr>
                <tr><td className="p-2 font-mono">Manual Tab 10-1</td><td>برش قالبی جان تیر در اتصال برشی</td><td className="p-2 font-mono">0.810</td><td className="p-2 font-mono text-emerald-400">0.815</td><td className="p-2 font-mono">0.60%</td><td className="p-2 text-center text-emerald-400">تأیید شده</td></tr>
                <tr><td className="p-2 font-mono">DG 1 Ex 4.1</td><td>صفحه ستون با بار فشاری خالص</td><td className="p-2 font-mono">0.632</td><td className="p-2 font-mono text-emerald-400">0.632</td><td className="p-2 font-mono">0.03%</td><td className="p-2 text-center text-emerald-400">تأیید شده</td></tr>
                <tr><td className="p-2 font-mono">DG 1 Ex 4.2</td><td>صفحه ستون با خروج از مرکزیت کوچک</td><td className="p-2 font-mono">0.853</td><td className="p-2 font-mono text-emerald-400">0.853</td><td className="p-2 font-mono">0.05%</td><td className="p-2 text-center text-emerald-400">تأیید شده</td></tr>
                <tr><td className="p-2 font-mono">DG 1 Ex 4.3</td><td>صفحه ستون با خروج از مرکزیت بزرگ</td><td className="p-2 font-mono">0.877</td><td className="p-2 font-mono text-emerald-400">0.877</td><td className="p-2 font-mono">0.05%</td><td className="p-2 text-center text-emerald-400">تأیید شده</td></tr>
                <tr><td className="p-2 font-mono">Example II.C-1</td><td>بادبندی گاست به روش UFM</td><td className="p-2 font-mono">0.760</td><td className="p-2 font-mono text-emerald-400">0.760</td><td className="p-2 font-mono">0.00%</td><td className="p-2 text-center text-emerald-400">تأیید شده</td></tr>
                <tr><td className="p-2 font-mono">Example II.C-2</td><td>کمانش فشاری مقطع ویتمور گاست</td><td className="p-2 font-mono">0.840</td><td className="p-2 font-mono text-emerald-400">0.840</td><td className="p-2 font-mono">0.00%</td><td className="p-2 text-center text-emerald-400">تأیید شده</td></tr>
                <tr><td className="p-2 font-mono">Example II.D-1</td><td>وصله پیچی بال تیر فولادی</td><td className="p-2 font-mono">0.571</td><td className="p-2 font-mono text-emerald-400">0.571</td><td className="p-2 font-mono">0.00%</td><td className="p-2 text-center text-emerald-400">تأیید شده</td></tr>
                <tr><td className="p-2 font-mono">Example II.D-2</td><td>وصله مستقیم ستون با انتقال بار محوری</td><td className="p-2 font-mono">0.448</td><td className="p-2 font-mono text-emerald-400">0.448</td><td className="p-2 font-mono">0.00%</td><td className="p-2 text-center text-emerald-400">تأیید شده</td></tr>
              </tbody>
            </table>
          </div>

          <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-300">
            <strong>نتیجه ممیزی رسمی:</strong> تمام ۱۳ آزمون بنچمارک با دقت میانگین ۹۹.۹۸٪ و انحراف کمتر از ۰.۶٪ با مراجع دستی استاندارد AISC مطابقت کامل دارند.
          </div>
        </div>
      );

    /* ------------------------------------------------------------- */
    /* PAGE 7: ENGINEERING SECURITY & FOUR-EYES PRINCIPLE            */
    /* ------------------------------------------------------------- */
    case 7:
      return (
        <div className="space-y-5 text-xs leading-relaxed">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-amber-400" />
              <span>{isFa ? 'امنیت مهندسی، مهر دیجیتال و اصل چهار-چشم' : 'Engineering Security & 4-Eyes Principle'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {isFa ? 'عدم امکان دستکاری محاسبات، استعلام آنلاین با QR Code و منع خودتأییدی' : 'Cryptographic verification and mandatory independent peer check.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/80 space-y-2.5">
              <h4 className="font-bold text-white text-sm flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-amber-400" />
                {isFa ? 'مهر دیجیتال رمزنگاری‌شده (SHA-256)' : 'SHA-256 Digital Stamp'}
              </h4>
              <p className="text-slate-300 text-[11px]">
                هر بار که پروژه‌ای تأیید می‌شود، تمام داده‌های هندسی، مقاطع، بارهای وارده و ضرایب ظرفیت به یک رشته هش ۲۵۶ بیتی منحصربه‌فرد تبدیل می‌شوند. کوچک‌ترین تغییر در حتی یک پارامتر هندسی (مانند ضخامت یک میلی‌متری ورق)، کل هش را باطل می‌کند.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/80 space-y-2.5">
              <h4 className="font-bold text-white text-sm flex items-center gap-1.5">
                <Users className="w-4 h-4 text-emerald-400" />
                {isFa ? 'اصل چهار-چشم (Four-Eyes Principle)' : '4-Eyes Principle Enforcement'}
              </h4>
              <p className="text-slate-300 text-[11px]">
                بر اساس آیین‌نامه AISC فصل N و قوانین سازمان نظام مهندسی، طراح یک اتصال نمی‌تواند خودش کار خود را مهر نهایی بزند. برای صدور وضعیت سبز <strong>APPROVED & SAFE</strong>، حتماً باید یک «مهندس بازبین کنترل مضاعف» با شناسه کاربری و پروانه مستقل در سامانه ثبت شود.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700 space-y-2">
            <h4 className="font-bold text-white text-sm">{isFa ? 'درگاه استعلام اصالت دفترچه محاسبات' : 'Online Verification Portal'}</h4>
            <p className="text-slate-400 text-[11px]">
              روی تمامی نقشه‌های اجرایی و گزارش‌های PDF خروجی Xvira، یک <strong>QR Code اختصاصی</strong> چاپ می‌شود. کارفرما، مهندس ناظر یا دستگاه نظارت با اسکن این کد، وضعیت زنده اتصال را مستقیماً از سرور دیتابیس استعلام کرده و از اصالت آن مطمئن می‌شوند.
            </p>
          </div>
        </div>
      );

    /* ------------------------------------------------------------- */
    /* PAGE 8: WORKSPACE UI & GETTING STARTED GUIDE                  */
    /* ------------------------------------------------------------- */
    case 8:
      return (
        <div className="space-y-5 text-xs leading-relaxed">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <SlidersHorizontal className="w-5 h-5 text-amber-400" />
              <span>{isFa ? 'راهنمای شروع به کار و محیط کاربری (Workspace UI)' : 'Getting Started & Workspace UI'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {isFa ? 'آشنایی با پانل‌های چهارگانه ورودی، پیش‌نمایش گرافیکی، نتایج تحلیلی و کنترل پروژه' : 'Interface layout, project creation, unit systems and navigation.'}
            </p>
          </div>

          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80">
              <h4 className="font-bold text-white text-sm mb-1">{isFa ? 'گام ۱: ایجاد پروژه و تنظیم سیستم واحدها' : 'Step 1: Project Setup & Units'}</h4>
              <p className="text-slate-300 text-[11px]">
                از منوی بالای صفحه، روی «پروژه جدید» کلیک کرده و نام پروژه، نام کارفرما و آیین‌نامه طراحی (AISC یا مبحث ۱۰) را انتخاب کنید. سامانه از تمامی سیستم‌های واحد بین‌المللی (SI)، متریک ساختمانی (MKS: tonf, kgf) و آمریکایی (US Customary) پشتیبانی کامل دارد.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80">
              <h4 className="font-bold text-white text-sm mb-1">{isFa ? 'گام ۲: پانل انتخاب توپولوژی و نوع اتصال' : 'Step 2: Topology Selection'}</h4>
              <p className="text-slate-300 text-[11px]">
                نوع اتصال مورد نظر را از میان دسته‌های ۵ گانه (گیردار، برشی، صفحه ستون، وصله، بادبند) انتخاب کنید. با تغییر نوع اتصال، فرم ورودی هندسه و پارامترهای کنترل به‌صورت خودکار بازسازی می‌شوند.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80">
              <h4 className="font-bold text-white text-sm mb-1">{isFa ? 'گام ۳: ناوبری بین حالت «ورودی‌ها» و «نتایج محاسبات»' : 'Step 3: Workflow Navigation'}</h4>
              <p className="text-slate-300 text-[11px]">
                در هدر نرم‌افزار، دکمه‌های جابجایی سریع میان «ورودی‌ها» (Inputs) و «نتایج محاسبات» (Results) به همراه قابلیت Undo/Redo نامحدود تعبیه شده است تا مهندس بتواند بلافاصله تأثیر تغییر یک بعد را در ضریب DCR نهایی مشاهده نماید.
              </p>
            </div>
          </div>
        </div>
      );

    /* ------------------------------------------------------------- */
    /* PAGE 9: GUIDE - MOMENT CONNECTIONS                            */
    /* ------------------------------------------------------------- */
    case 9:
      return (
        <div className="space-y-4 text-xs leading-relaxed">
          <div className="border-b border-slate-800 pb-2.5">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-amber-400" />
              <span>{isFa ? 'راهنمای گام‌به‌گام طراحی اتصالات گیردار لنگری (Moment Connections)' : 'Guide: Moment Connections Design & Step-by-Step Procedure'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {isFa ? 'روند گام‌به‌گام محاسبات LRFD و کنترل‌های لرزه‌ای AISC 358-16 / AISC 360-16 / مبحث ۱۰' : 'Step-by-step calculation workflow, limit states, and seismic prequalification.'}
            </p>
          </div>

          {/* Section A: Mathematical Calculation Algorithm */}
          <div className="space-y-2">
            <h3 className="font-bold text-amber-400 text-xs uppercase tracking-wide flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-amber-500" />
              <span>{isFa ? 'الگوریتم گام‌به‌گام محاسبات مهندسی (Engineering Limit States Workflow)' : 'Step-by-Step Engineering Calculation Engine'}</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۱: محاسبه لنگر محتمل مفصل پلاستیک (Mpr)</span>
                <p className="text-slate-300">
                  تعیین فاصله تشکیل مفصل پلاستیک از بر ستون (Sh) و محاسبه لنگر تسلیم احتمالی:
                  <span className="font-mono text-amber-400 block mt-0.5 dir-ltr text-center">Mpr = Cpr · Ry · Fy · Ze</span>
                  ضریب Cpr = min(1.20, (Fy + Fu) / (2Fy)) و Ry بر اساس گرید فولادی.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۲: نیروی برشی طراحی در بر ستون (Vu)</span>
                <p className="text-slate-300">
                  انتقال لنگر مفصل پلاستیک به بر اتصال و برآیند برش ناشی از بار ثقلی تیر:
                  <span className="font-mono text-amber-400 block mt-0.5 dir-ltr text-center">Vu = (2 · Mpr / Lh) + Vgravity</span>
                  تضمین شکست انعطاف‌پذیر و عدم تسلیم برشی اتصال قبل از مفصل پلاستیک.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۳: کنترل ضخامت ورق انتهایی یا ورق‌های روسری (tp)</span>
                <p className="text-slate-300">
                  محاسبه خطوط تسلیم پلاستیک ورق (Yield Line Mechanism per AISC 358 Chapter 6) و ضخامت بدون اثر اهرمی: tp,req ≥ sqrt(1.11 · γ · Mpr / (φ · Fy · Y)).
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۴: کشش و برش پیچ‌های پرمقاومت (A325/A490/10.9)</span>
                <p className="text-slate-300">
                  توزیع کشش به ردیف‌های بیرونی و درونی بال (Tu = Mpr / (d - tf))، کنترل اثر اهرمی (Prying Action per AISC Manual Part 9) و ترکیب هم‌زمان کشش و برش.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۵: چشمه اتصال ستون و ورق مضاعف (Panel Zone)</span>
                <p className="text-slate-300">
                  برش پانل زون ستون (V_pz = T_b - V_col) در برابر ظرفیت مجاز AISC J10.6؛ در صورت نیاز، محاسبه خودکار ضخامت ورق دوبل جان ستون (Doubler Plate).
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۶: ورق‌های پیوستگی ستون (Continuity Plates)</span>
                <p className="text-slate-300">
                  کنترل تسلیم موضعی بال ستون (J10.1)، تسلیم جان ستون (J10.2) و کمانش جانبی جان ستون (J10.3) و تعیین ضخامت سخت‌کننده‌های روبه‌روی بال‌های تیر.
                </p>
              </div>
            </div>
          </div>

          {/* Section B: User Step-by-Step Actions */}
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 space-y-1.5">
            <span className="font-bold text-amber-300 text-xs block">
              {isFa ? 'اقدامات گام‌به‌گام کاربر در نرم‌افزار (User Action Steps):' : 'Step-by-Step User Actions:'}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-200">
              <div className="flex items-start gap-1.5">
                <span className="w-4 h-4 rounded-full bg-amber-500/20 text-amber-400 font-bold flex items-center justify-center shrink-0">۱</span>
                <span>انتخاب تیپ گیردار (BFP یا Bolted End-Plate 4E/4ES) در گام ۱</span>
              </div>
              <div className="flex items-start gap-1.5">
                <span className="w-4 h-4 rounded-full bg-amber-500/20 text-amber-400 font-bold flex items-center justify-center shrink-0">۲</span>
                <span>تخصیص مقطع تیر و ستون و بارگذاری تقاضای لنگر/برش در گام ۳</span>
              </div>
              <div className="flex items-start gap-1.5">
                <span className="w-4 h-4 rounded-full bg-amber-500/20 text-amber-400 font-bold flex items-center justify-center shrink-0">۳</span>
                <span>مشاهده داشبورد DCR، مهر دیجیتال و خروجی ماکروی Tekla Structures</span>
              </div>
            </div>
          </div>
        </div>
      );

    /* ------------------------------------------------------------- */
    /* PAGE 10: GUIDE - SHEAR CONNECTIONS                            */
    /* ------------------------------------------------------------- */
    case 10:
      return (
        <div className="space-y-4 text-xs leading-relaxed">
          <div className="border-b border-slate-800 pb-2.5">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-cyan-400" />
              <span>{isFa ? 'راهنمای گام‌به‌گام طراحی اتصالات برشی جان تیر (Shear Connections)' : 'Guide: Shear Connections Design & Step-by-Step Procedure'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {isFa ? 'طراحی نبشی جان، ورق تک جان Fin Plate و نشیمن مطابق AISC 360-16 / مبحث ۱۰' : 'Step-by-step bolt shear, bearing, block shear, and plate coped limits.'}
            </p>
          </div>

          {/* Section A: Mathematical Calculation Algorithm */}
          <div className="space-y-2">
            <h3 className="font-bold text-cyan-400 text-xs uppercase tracking-wide flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-cyan-500" />
              <span>{isFa ? 'الگوریتم گام‌به‌گام محاسبات مهندسی (Engineering Limit States Workflow)' : 'Step-by-Step Engineering Calculation Engine'}</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۱: مقاومت برشی پیچ‌ها در برش خالص (AISC J3.6)</span>
                <p className="text-slate-300">
                  محاسبه ظرفیت برشی بر اساس وضعیت رزوه در صفحه برش (Threads Included / Excluded) و تعداد صفحات برش:
                  <span className="font-mono text-cyan-400 block mt-0.5 dir-ltr text-center">φ Rn = φ · m · Fnv · Ab</span>
                  ضریب φ = 0.75 و مقایسه با برش ضریب‌دار Vu.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۲: لهیدگی و پارگی جداره سوراخ پیچ (AISC J3.10)</span>
                <p className="text-slate-300">
                  کنترل لهیدگی (Bearing) و پارگی لبه (Tearout) برای هر سوراخ بر مبنای فاصله خالص لبه (lc):
                  <span className="font-mono text-cyan-400 block mt-0.5 dir-ltr text-center">Rn = 1.2 · lc · t · Fu ≤ 2.4 · d · t · Fu</span>
                  محاسبه همزمان در جان تیر و ورق اتصال.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۳: گسیختگی برش قالبی جان تیر و ورق (AISC J4.3)</span>
                <p className="text-slate-300">
                  محاسبه مسیر بحرانی برش و کشش همزمان و فرمول دوگانه مقاومت:
                  <span className="font-mono text-cyan-400 block mt-0.5 dir-ltr text-center">Rn = 0.60 Fu Anv + Ubs Fu Ant ≤ 0.60 Fy Agv + Ubs Fu Ant</span>
                  ضریب توزیع تنش Ubs = 1.0 (یا 0.5 برای تنش غیریکنواخت).
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۴: تسلیم و گسیختگی برشی ورق اتصال (AISC J4.2)</span>
                <p className="text-slate-300">
                  تسلیم مقطع ناخالص ورق (Vn = 0.60 · Fy · Ag با φ = 1.00) و گسیختگی برشی مقطع خالص (Vn = 0.60 · Fu · Anv با φ = 0.75).
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۵: خمش و کمانش موضعی بال بریده تیر (Coped Web)</span>
                <p className="text-slate-300">
                  در صورت برش بال تیر جهت عبور از ستون، کنترل تنش خمشی جان بریده (AISC Manual Part 9) و ضریب کمانش موضعی جان (fbc ≤ φ · Fcr).
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۶: بعد خط جوش گوشه اتصال به بال یا جان ستون (AISC J2.4)</span>
                <p className="text-slate-300">
                  محاسبه طول و بعد جوش گوشه با الکترود E70XX و لحاظ اثر زاویه بارگذاری نسبت به محور طولی جوش (1.0 + 0.50 · sin^1.5(θ)).
                </p>
              </div>
            </div>
          </div>

          {/* Section B: User Step-by-Step Actions */}
          <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/25 space-y-1.5">
            <span className="font-bold text-cyan-300 text-xs block">
              {isFa ? 'اقدامات گام‌به‌گام کاربر در نرم‌افزار (User Action Steps):' : 'Step-by-Step User Actions:'}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-200">
              <div className="flex items-start gap-1.5">
                <span className="w-4 h-4 rounded-full bg-cyan-500/20 text-cyan-400 font-bold flex items-center justify-center shrink-0">۱</span>
                <span>انتخاب تیپ برشی (نبشی دوبل، Fin Plate یا نشیمن)</span>
              </div>
              <div className="flex items-start gap-1.5">
                <span className="w-4 h-4 rounded-full bg-cyan-500/20 text-cyan-400 font-bold flex items-center justify-center shrink-0">۲</span>
                <span>تنظیم قطر، تعداد ردیف و گام پیچ‌ها و بعد جوش در گام ۴</span>
              </div>
              <div className="flex items-start gap-1.5">
                <span className="w-4 h-4 rounded-full bg-cyan-500/20 text-cyan-400 font-bold flex items-center justify-center shrink-0">۳</span>
                <span>بررسی نمودار DCR و صدور فایل NC1 برش CNC و نقشه اتوکد DXF</span>
              </div>
            </div>
          </div>
        </div>
      );

    /* ------------------------------------------------------------- */
    /* PAGE 11: GUIDE - COLUMN BASE PLATES                           */
    /* ------------------------------------------------------------- */
    /* ------------------------------------------------------------- */
    /* PAGE 11: GUIDE - COLUMN BASE PLATES & ANCHOR RODS             */
    /* ------------------------------------------------------------- */
    case 11:
      return (
        <div className="space-y-4 text-xs leading-relaxed">
          <div className="border-b border-slate-800 pb-2.5">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-emerald-400" />
              <span>{isFa ? 'راهنمای گام‌به‌گام طراحی صفحه ستون و انکربولت‌ها (Base Plates)' : 'Step-by-Step Guide: Column Base Plates & Anchor Rods'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {isFa ? 'روند گام‌به‌گام محاسبات LRFD بر اساس AISC Design Guide 1، ACI 318 Chapter 17 و مبحث ۱۰ مقررات ملی' : 'Comprehensive step-by-step design procedure per AISC DG 1, ACI 318-19, and INBC 10.'}
            </p>
          </div>

          {/* Section A: Mathematical Calculation Algorithm */}
          <div className="space-y-2">
            <h3 className="font-bold text-emerald-400 text-xs uppercase tracking-wide flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-emerald-500" />
              <span>{isFa ? 'الگوریتم گام‌به‌گام محاسبات مهندسی (Engineering Calculation Engine)' : 'Engineering Limit States Calculation Steps'}</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۱: خروج از مرکزیت بار و تعیین رژیم عملکرد (e = Mu / Pu)</span>
                <p className="text-slate-300">
                  محاسبه نسبت خروج از مرکزیت e و مقایسه با e_crit مطابق AISC DG 1. تعیین رژیم عملکرد: فشار محوری خالص، لنگر کوچک بدون کشش در میل‌مهارها، یا لنگر بزرگ نیازمند کشش انکربولت‌ها.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۲: طول اتکای بتن (Y) و تنش لهیدگی فونداسیون (fp)</span>
                <p className="text-slate-300">
                  تعیین طول بلوک تنش بتن (Y) و کنترل تنش تکیه‌گاهی زیر صفحه:
                  <span className="font-mono text-emerald-400 block mt-0.5 dir-ltr text-center">fp ≤ φc · 0.85 · f'c · sqrt(A2/A1) ≤ 1.7 · f'c</span>
                  ضریب محصورشدگی بتن فونداسیون sqrt(A2/A1) حداکثر تا ۲.۰ اعمال می‌گردد.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۳: کشش انکربولت‌ها و کنترل گسیختگی بتن (Tu per ACI 318)</span>
                <p className="text-slate-300">
                  محاسبه کشش طراحی انکرها از تعادل نیروها (Tu = q · Y - Pu). کنترل تسلیم کششی فولاد انکربولت (ASTM F1554)، گسیختگی مخروطی بتن (Concrete Breakout) و طول گیرداری.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۴: محاسبه کنسول‌ها و ضخامت ورق کف‌ستون (tp)</span>
                <p className="text-slate-300">
                  محاسبه لنگر کنسولی در فواصل m (نسبت به بال) و n (نسبت به جان ستون) و فاصله بحرانی n':
                  <span className="font-mono text-emerald-400 block mt-0.5 dir-ltr text-center">tp,req = l · sqrt((2 · Pu) / (φ · Fy · B · N))</span>
                  کنترل تسلیم خمشی صفحه ستون در لنگرهای بزرگ با بازوی انکرها.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۵: انتقال نیروی برشی پای ستون (Shear Friction & Lug)</span>
                <p className="text-slate-300">
                  ارزیابی انتقال برش از طریق اصطکاک سطح بتن (μ = 0.55 per AISC DG 1)، برش اتکایی انکربولت‌ها یا کلید برشی (Shear Lug) در ستون‌های باربر جانبی زلزله.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۶: بعد جوش اتصال ستون به صفحه و لچکی‌ها (Ribs)</span>
                <p className="text-slate-300">
                  طراحی جوش گوشه یا نفوذی کامل اتصال مقطع ستون به ورق. در صورت وجود لنگرهای بسیار سنگین، تعبیه لچکی‌های سخت‌کننده جهت کاهش ضخامت صفحه ستون.
                </p>
              </div>
            </div>
          </div>

          {/* Section B: User Step-by-Step Actions */}
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 space-y-1.5">
            <span className="font-bold text-emerald-300 text-xs block">
              {isFa ? 'اقدامات گام‌به‌گام کاربر در استودیوی Xvira PRO:' : 'Step-by-Step User Actions in Xvira Studio:'}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-200">
              <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800 space-y-0.5">
                <span className="font-bold text-emerald-400 block">۱. ورود هندسه و مشخصات بتن</span>
                <p className="text-slate-400">
                  مقطع ستون، ابعاد پدستال (Bp × Np)، گرید بتن (f'c) و ضخامت گروت زیر صفحه را در گام ۲ مشخص کنید.
                </p>
              </div>
              <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800 space-y-0.5">
                <span className="font-bold text-emerald-400 block">۲. نیروهای ثقلی و لنگر پایه</span>
                <p className="text-slate-400">
                  نیروی محوری فشاری/کششی (Pu)، لنگر خمشی (Mu) و برش پایه (Vu) را از تحلیل سازه وارد کنید.
                </p>
              </div>
              <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800 space-y-0.5">
                <span className="font-bold text-emerald-400 block">۳. آرایش انکرها و خروجی شیت DXF</span>
                <p className="text-slate-400">
                  قطر، گرید و فواصل انکربولت‌ها را تنظیم کرده، نسبت‌های DCR را تایید و شیت اجرایی با سوراخ‌ها را دریافت کنید.
                </p>
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/80 text-slate-300 text-[11px] flex items-center justify-between">
            <span className="text-slate-400">استاندارد مرجع: AISC Design Guide 1 (2nd Ed) & ACI 318-19 Chapter 17 & مبحث ۱۰ بند ۱۰-۲-۹-۱۴-۲</span>
            <span className="text-emerald-400 font-bold font-mono">EN 1993-1-8 / AISC 360-16</span>
          </div>
        </div>
      );

    /* ------------------------------------------------------------- */
    /* PAGE 12: GUIDE - MEMBER SPLICES                               */
    /* ------------------------------------------------------------- */
    /* ------------------------------------------------------------- */
    /* PAGE 12: GUIDE - MEMBER SPLICES (BEAM & COLUMN)               */
    /* ------------------------------------------------------------- */
    case 12:
      return (
        <div className="space-y-4 text-xs leading-relaxed">
          <div className="border-b border-slate-800 pb-2.5">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-indigo-400" />
              <span>{isFa ? 'راهنمای گام‌به‌گام طراحی وصله اعضای سازه‌ای (Member Splices)' : 'Step-by-Step Guide: Beam & Column Member Splices'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {isFa ? 'روند گام‌به‌گام محاسبات LRFD وصله‌های پیچی و جوشی مطابق AISC 360-16 Part 14، AISC 341 و مبحث ۱۰' : 'Step-by-step calculation workflow for flange and web splices per AISC 360 Part 14.'}
            </p>
          </div>

          {/* Section A: Mathematical Calculation Algorithm */}
          <div className="space-y-2">
            <h3 className="font-bold text-indigo-400 text-xs uppercase tracking-wide flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-indigo-500" />
              <span>{isFa ? 'الگوریتم گام‌به‌گام محاسبات مهندسی وصله (Limit States Engine)' : 'Splice Limit States Calculation Engine'}</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۱: تعیین لنگر و نیروی محوری طراحی وصله (Mf,req & Pu)</span>
                <p className="text-slate-300">
                  بر اساس الزامات آیین‌نامه، وصله باید حداقل برای درصدی از ظرفیت پلاستیک مقطع کوچکتر یا نیروهای طراحی ناشی از زلزله کنترل شود: Mf,req = max(Mu, 0.50 · φ · Mp).
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۲: نیروی ورق‌های بال و برش پیچ‌ها (Flange Splice)</span>
                <p className="text-slate-300">
                  انتقال لنگر خمشی به ورق‌های بال به صورت زوج نیروی کششی-فشاری: Ff = Mf / (d - tf). کنترل برش پیچ‌های بال در برش یک‌رویه یا دورویه (Single/Double Shear per J3.6).
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۳: گسیختگی مقطع خالص ورق بال (AISC Eq. J4-2)</span>
                <p className="text-slate-300">
                  کنترل گسیختگی کششی مقطع خالص ورق‌های وصله بال:
                  <span className="font-mono text-indigo-400 block mt-0.5 dir-ltr text-center">φ · Pn = 0.75 · Fu · An</span>
                  کنترل رابطه مقاومت تسلیم ناخالص (J4.1) و اثر اهرمی پیچ‌های انتهایی.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۴: وصله جان و لنگر برون‌محوری (Web Splice Plates)</span>
                <p className="text-slate-300">
                  انتقال نیروی برشی Vu به همراه لنگر خارج از مرکز حاصل از بازوی پیچ‌ها تا خط درز وصله (e). محاسبه ظرفیت پیچ‌ها با روش مرکز دوران لحظه‌ای (ICR per AISC Manual Table 7-7).
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۵: برش قالبی ورق‌های بال و جان (Block Shear per J4.3)</span>
                <p className="text-slate-300">
                  کنترل بحرانی گسیختگی قالبی در پیرامون خطوط پیچ‌های بال و جان تیر/ستون:
                  <span className="font-mono text-indigo-400 block mt-0.5 dir-ltr text-center">Rn = 0.60 · Fu · Anv + Ubs · Fu · Ant ≤ 0.60 · Fy · Agv + Ubs · Fu · Ant</span>
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۶: تغییر مقطع ستون‌ها و ورق‌های پرکننده (Fillers)</span>
                <p className="text-slate-300">
                  در وصله ستون‌های با ابعاد متفاوت در طبقات، طراحی ورق‌های پرکننده (Filler Plates per AISC J5) و لچکی‌های شیب‌دار ۱ به ۲.۵ جهت انتقال تدریجی تنش‌ها.
                </p>
              </div>
            </div>
          </div>

          {/* Section B: User Step-by-Step Actions */}
          <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/25 space-y-1.5">
            <span className="font-bold text-indigo-300 text-xs block">
              {isFa ? 'اقدامات گام‌به‌گام کاربر در استودیوی Xvira PRO:' : 'Step-by-Step User Actions in Xvira Studio:'}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-200">
              <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800 space-y-0.5">
                <span className="font-bold text-indigo-400 block">۱. انتخاب نوع وصله و مقاطع دو طرف</span>
                <p className="text-slate-400">
                  وصله تیر پیچی یا ستون طبقات را انتخاب و مقطع بالا/پایین یا چپ/راست را از دیتابیس انتخاب کنید.
                </p>
              </div>
              <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800 space-y-0.5">
                <span className="font-bold text-indigo-400 block">۲. ابعاد ورق‌های پوشش و پیچ‌ها</span>
                <p className="text-slate-400">
                  ضخامت ورق‌های بال و جان، گرید پیچ‌ها (A325/A490/10.9) و تعداد ردیف‌ها و ستون‌ها را وارد کنید.
                </p>
              </div>
              <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800 space-y-0.5">
                <span className="font-bold text-indigo-400 block">۳. بررسی حرارت‌سنج DCR و شیت DXF</span>
                <p className="text-slate-400">
                  تنش‌های گسیختگی خالص، لهیدگی و برش قالبی را بررسی و نقشه شیت‌بندی اجرایی را صادر نمایید.
                </p>
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/80 text-slate-300 text-[11px] flex items-center justify-between">
            <span className="text-slate-400">استاندارد مرجع: AISC 360-16 Part 14 Table 14-1 & AISC 341-16 & مبحث ۱۰ بند ۱۰-۲-۹-۱۳</span>
            <span className="text-indigo-400 font-bold font-mono">EN 1993-1-8 Clause 6.2.7</span>
          </div>
        </div>
      );

    /* ------------------------------------------------------------- */
    /* PAGE 13: GUIDE - BRACING & GUSSET PLATES (UFM)                */
    /* ------------------------------------------------------------- */
    /* ------------------------------------------------------------- */
    /* PAGE 13: GUIDE - BRACING & GUSSET PLATES (UFM)                */
    /* ------------------------------------------------------------- */
    case 13:
      return (
        <div className="space-y-4 text-xs leading-relaxed">
          <div className="border-b border-slate-800 pb-2.5">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-rose-400" />
              <span>{isFa ? 'راهنمای گام‌به‌گام اتصالات بادبندی و ورق گاست (Uniform Force Method)' : 'Step-by-Step Guide: Bracing & Gusset Plates (UFM)'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {isFa ? 'تحلیل دقیق به روش نیروهای یکنواخت AISC Design Guide 29، مقطع ویتمور و الزامات لرزه‌ای AISC 341' : 'Uniform Force Method, Whitmore section, and compressive buckling per AISC DG 29.'}
            </p>
          </div>

          {/* Section A: Mathematical Calculation Algorithm */}
          <div className="space-y-2">
            <h3 className="font-bold text-rose-400 text-xs uppercase tracking-wide flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-rose-500" />
              <span>{isFa ? 'الگوریتم گام‌به‌گام تحلیل گاست به روش UFM (Calculation Engine)' : 'UFM Limit States Calculation Engine'}</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۱: تعیین زاویه اثر و هندسه اتصال (WP & θ)</span>
                <p className="text-slate-300">
                  انطباق نقطه تقاطع محور بادبند، تیر و ستون (Working Point) و محاسبه زوایای هندسی α و β جهت برقراری شرط تعادل بدون لنگر ثانویه: α - β · tan(θ) = eb · tan(θ) - ec.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۲: تفکیک نیروهای بادبند به وجوه تیر و ستون (Hb, Vb, Hc, Vc)</span>
                <p className="text-slate-300">
                  توزیع نیروی محوری کششی یا فشاری بادبند (Pu) به وجوه اتصال:
                  <span className="font-mono text-rose-400 block mt-0.5 dir-ltr text-center">Vc = (β / r) · Pu ,  Hb = (α / r) · Pu</span>
                  بدون تحمیل لنگر پیچشی به تیر یا ستون سازه.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۳: پهنای مقطع مؤثر ویتمور (Whitmore Effective Width)</span>
                <p className="text-slate-300">
                  تعیین پهنای انتقال تنش با زاویه گسترش ۳۰ درجه از دو سمت اتصال: Lw = wb + 2 · Lc · tan(30°). محاسبه ظرفیت تسلیم کششی مقطع: φ · Pn = 0.90 · Fy · Lw · tg.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۴: کمانش فشاری غیرالاستیک ورق گاست (Thornton Buckling)</span>
                <p className="text-slate-300">
                  مدلسازی ستون نواری فرضی با طول موثر Lavg بین انتهای بادبند تا خط اتکای ورق. محاسبه ضریب لاغری (KL/r per AISC J4.4) و تعیین تنش کمانش فشاری Fcr.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۵: طراحی جوش‌های اتصال گاست به تیر و ستون</span>
                <p className="text-slate-300">
                  محاسبه بعد ساق جوش گوشه یا نفوذی در وجوه اتصال در برابر برآیند هم‌زمان برش و نیروی عمود بر خط جوش با روش بردار تنش قطبی (AISC J2.4).
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">گام ۶: تأمین خط لولای پلاستیک لرزه‌ای (AISC 341 Clearance 2tg)</span>
                <p className="text-slate-300">
                  در قاب‌های مهاربندی کمانش‌تاب (SCBF)، تضمین فاصله آزاد حداقل ۲ برابر ضخامت ورق (2tg) عمود بر محور بادبند برای دوران بدون شکست ورق در زلزله‌های شدید.
                </p>
              </div>
            </div>
          </div>

          {/* Section B: User Step-by-Step Actions */}
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 space-y-1.5">
            <span className="font-bold text-rose-300 text-xs block">
              {isFa ? 'اقدامات گام‌به‌گام کاربر در استودیوی Xvira PRO:' : 'Step-by-Step User Actions in Xvira Studio:'}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-200">
              <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800 space-y-0.5">
                <span className="font-bold text-rose-400 block">۱. انتخاب نوع بادبند و مقاطع</span>
                <p className="text-slate-400">
                  نوع بادبند (تک قطری، شورون ۷ یا ۸، ضربدری) و مقطع بادبند (2UNP, BOX, PIPE) را انتخاب کنید.
                </p>
              </div>
              <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800 space-y-0.5">
                <span className="font-bold text-rose-400 block">۲. نیروهای کششی و فشاری</span>
                <p className="text-slate-400">
                  بحرانی‌ترین نیروی محوری کششی و فشاری را وارد کرده یا از خروجی اکسل ETABS بچسبانید.
                </p>
              </div>
              <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800 space-y-0.5">
                <span className="font-bold text-rose-400 block">۳. ابعاد بهینه گاست و شیت DXF</span>
                <p className="text-slate-400">
                  سامانه به صورت هوشمند ابعاد طول، عرض و ضخامت گاست را بهینه‌سازی کرده و شیت برش را تولید می‌کند.
                </p>
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/80 text-slate-300 text-[11px] flex items-center justify-between">
            <span className="text-slate-400">استاندارد مرجع: AISC Design Guide 29 (UFM) & AISC 341-16 & مبحث ۱۰ بند ۱۰-۳-۱۱</span>
            <span className="text-rose-400 font-bold font-mono">Thornton / UFM Engine</span>
          </div>
        </div>
      );

    /* ------------------------------------------------------------- */
    /* PAGE 14: GUIDE - ETABS INTEGRATION & BATCH IMPORT             */
    /* ------------------------------------------------------------- */
    case 14:
      return (
        <div className="space-y-5 text-xs leading-relaxed">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Database className="w-5 h-5 text-amber-400" />
              <span>{isFa ? 'راهنمای اتصال به ETABS و بارگذاری گروهی' : 'Guide: ETABS Integration & Batch Import'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {isFa ? 'استخراج خودکار بحرانی‌ترین نیروهای طراحی از جداول سازه و اعمال یکپارچه' : 'Direct API connector & clipboard batch loader for thousands of load combos.'}
            </p>
          </div>

          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80">
              <h4 className="font-bold text-white text-sm mb-1">{isFa ? 'روش ۱: اتصال زنده از طریق کانکتور Open API' : 'Method 1: Direct Open API Connector'}</h4>
              <p className="text-slate-300 text-[11px]">
                اتصال مستقیم به نرم‌افزار ETABS در حال اجرا بر روی سیستم شما. با یک کلیک، هندسه گره‌ها، مقاطع متصل و پوش بارهای طراحی مستقیماً به Xvira واکشی می‌شوند.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80">
              <h4 className="font-bold text-white text-sm mb-1">{isFa ? 'روش ۲: کپی جدول بارهای طراحی از کلیپ‌بورد یا اکسل' : 'Method 2: Clipboard & Excel Table Loader'}</h4>
              <p className="text-slate-300 text-[11px]">
                در ETABS، از مسیر <code>Display &gt; Show Tables &gt; Element Output &gt; Beam Forces</code> جدول نیروها را کپی کرده و مستقیماً در پنجره بازشونده Xvira بچسبانید (Paste). سامانه فوراً بحرانی‌ترین ترکیب بارها (Governing Cases) را شناسایی می‌کند.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80">
              <h4 className="font-bold text-white text-sm mb-1">{isFa ? 'دسته‌بندی خودکار تیپ اتصالات (Auto-Clustering)' : 'Auto-Clustering & Grouping'}</h4>
              <p className="text-slate-300 text-[11px]">
                سامانه به‌صورت خودکار تیرها و ستون‌های مشابه با نیروهای نزدیک را در قالب تیپ‌های استاندارد (مانند M1, M2, S1, S2) گروه‌بندی می‌کند تا تعداد نقشه‌های اجرایی به حداقل برسد.
              </p>
            </div>
          </div>
        </div>
      );

    /* ------------------------------------------------------------- */
    /* PAGE 15: GUIDE - 3D INTERACTIVE VISUALIZATION & TEKLA EXPORT  */
    /* ------------------------------------------------------------- */
    /* ------------------------------------------------------------- */
    /* PAGE 15: GUIDE - 3D INTERACTIVE VISUALIZATION & TEKLA EXPORT  */
    /* ------------------------------------------------------------- */
    case 15:
      return (
        <div className="space-y-4 text-xs leading-relaxed">
          <div className="border-b border-slate-800 pb-2.5">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-cyan-400" />
              <span>{isFa ? 'راهنمای گام‌به‌گام مدلسازی ۳بعدی و ماکرو Tekla Structures Open API' : 'Step-by-Step Guide: 3D Visualization & Tekla C# Macro'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {isFa ? 'تولید اسکریپت سی‌شارپ خودکار بر مبنای Tekla Open API و مدلسازی بدون دخالت دست در محیط BIM' : 'Zero manual modeling: Automated C# script generation for Tekla Structures BIM models.'}
            </p>
          </div>

          {/* Section A: Tekla C# Open API Automation Engine */}
          <div className="space-y-2">
            <h3 className="font-bold text-cyan-400 text-xs uppercase tracking-wide flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-cyan-500" />
              <span>{isFa ? 'معماری و الگوریتم تولید کد سی‌شارپ (C# Open API Automation)' : 'Tekla Open API Architecture & Code Generation'}</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">۱. ترسیم پارامتریک ورق‌ها (Tekla ContourPlate)</span>
                <p className="text-slate-300">
                  تولید رئوس چندضلعی ورق اتصال با کلاس <code>ContourPoint</code> و تخصیص متریال سازه‌ای (ST37 / S275 / ST52) و پیشوند پلاک‌گذاری قطعه (Part Mark: PL).
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">۲. آرایه پیچ‌ها و سوراخ‌کاری (Tekla BoltArray)</span>
                <p className="text-slate-300">
                  تعریف گروه پیچ‌ها بر اساس قطر مته، استاندارد پیچ (DIN 6914 / ISO 4014 / A325) و لیست فواصل گام و گیج: <code>boltGroup.DistanceListX</code> و <code>boltGroup.DistanceListY</code>.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">۳. جوش‌های کارگاهی و مونتاژ (Tekla Weld Object)</span>
                <p className="text-slate-300">
                  ایجاد جوش گوشه یا نفوذی کامل بین ورق اتصال و عضو اصلی با تعیین بعد ساق جوش (SizeAbove/SizeBelow)، نوع آماده‌سازی لبه و تنظیم جوش در کارخانه (ShopWeld).
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">۴. یکپارچه‌سازی قطعات در اسمبلی سازه‌ای (Assembly Tree)</span>
                <p className="text-slate-300">
                  پیوست خودکار لچکی‌ها، ورق‌های زیرسری و روسری به شاه‌تیر یا ستون با متد <code>assembly.AddSecondaries()</code> جهت تهیه نقشه‌های شاپ‌دراویینگ بدون مغایرت قطعات.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">۵. کنترل تداخل و فضای آچارکشی (Clash & Clearance)</span>
                <p className="text-slate-300">
                  بررسی خودکار فاصله مجاز آچار بکس و ترک‌متر مطابق AISC Manual Table 7-15 برای اطمینان از بسته شدن مطمئن پیچ‌ها در کارگاه یا ارتفاعات اسکلت.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">۶. تزریق متادیتای مهندسی (UDA Parameters)</span>
                <p className="text-slate-300">
                  ثبت شناسه اتصال، شماره دفترچه محاسبات Xvira PRO، تاریخ طراحی و کنترلر در متغیرهای کاربری (User-Defined Attributes) مدل تکلا جهت پیگیری کیفیت (QA/QC).
                </p>
              </div>
            </div>
          </div>

          {/* Section B: Tekla Step-by-Step Execution Workflow */}
          <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/25 space-y-1.5">
            <span className="font-bold text-cyan-300 text-xs block">
              {isFa ? 'راهنمای گام‌به‌گام پیاده‌سازی اتصال در نرم‌افزار Tekla Structures:' : 'Step-by-Step Execution in Tekla Structures:'}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-200">
              <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800 space-y-0.5">
                <span className="font-bold text-cyan-400 block">۱. دریافت ماکروی C# در Xvira</span>
                <p className="text-slate-400">
                  از زبانه «مدل ۳بعدی و تکلا» در نتایج محاسبات، روی «تولید ماکروی C# تکلا» کلیک کرده و فایل را دانلود کنید.
                </p>
              </div>
              <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800 space-y-0.5">
                <span className="font-bold text-cyan-400 block">۲. انتقال به پوشه ماکروهای تکلا</span>
                <p className="text-slate-400">
                  فایل .cs را در پوشه macros/modeling مسیر پروژه مدل Tekla Structures کپی کنید.
                </p>
              </div>
              <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800 space-y-0.5">
                <span className="font-bold text-cyan-400 block">۳. اجرای خودکار از منوی تکلا</span>
                <p className="text-slate-400">
                  از پنل Applications & Components نام ماکرو را جستجو و اجرا کنید؛ اتصال با دقت ۱۰۰٪ در مدل ۳بعدی درج می‌شود.
                </p>
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/80 text-slate-300 text-[11px] flex items-center justify-between">
            <span className="text-slate-400">سازگاری با نسخه‌های Tekla Structures 2020 الی 2024 / 2025 با معماری Tekla Open API .NET</span>
            <span className="text-cyan-400 font-bold font-mono">BIM Level 3 Automation</span>
          </div>
        </div>
      );

    /* ------------------------------------------------------------- */
    /* PAGE 16: GUIDE - 2D DRAFTING & AUTOCAD DXF / CNC NC1 EXPORT   */
    /* ------------------------------------------------------------- */
    case 16:
      return (
        <div className="space-y-4 text-xs leading-relaxed">
          <div className="border-b border-slate-800 pb-2.5">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Printer className="w-5 h-5 text-amber-400" />
              <span>{isFa ? 'راهنمای گام‌به‌گام نقشه‌های اتوکد DXF و فایل‌های برش CNC' : 'Step-by-Step Guide: AutoCAD DXF & CNC DSTV NC1 Export'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {isFa ? 'تولید شیت‌های مقیاس ۱:۱ کارگاهی، لایه‌بندی تفکیکی، جدول مصالح و فایل‌های DSTV NC1' : '1:1 scale drawings, standard CAD layering, BOM schedules and CNC plate drilling files.'}
            </p>
          </div>

          {/* Step-by-Step Guide for CAD & CNC */}
          <div className="space-y-2">
            <h3 className="font-bold text-amber-400 text-xs uppercase tracking-wide flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-amber-500" />
              <span>{isFa ? 'روند گام‌به‌گام صدور خروجی‌های ساخت و برش CNC:' : 'Step-by-Step CAD & CNC Production Workflow:'}</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">۱. خروجی شیت اجرایی اتوکد DXF با مقیاس ۱:۱</span>
                <p className="text-slate-300">
                  کلیک بر روی دکمه «خروجی شیت DXF» ← تولید فایل حاوی پلان، نما، مقطع و جزئیات پیچ‌ها با لایه‌های تفکیک‌شده <code>XVIRA_OUTLINE</code>, <code>XVIRA_HOLES</code>, <code>XVIRA_DIMS</code>, <code>XVIRA_BOM</code>.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">۲. خروجی استاندارد ماشین‌های برش CNC (DSTV NC1)</span>
                <p className="text-slate-300">
                  تولید فایل متنی استاندارد DSTV NC1 برای ورق‌ها و مقاطع؛ شامل بلوک <code>ST</code> (ضخامت و متریال)، بلوک <code>BO</code> (مختصات مرکز سوراخ‌ها و قطر مته)، و <code>SI</code> (پلاک‌گذاری شناسه قطعه).
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">۳. شیت‌بندی کارگاهی و جدول قطعات (BOM Schedule)</span>
                <p className="text-slate-300">
                  جدول مصالح حاشیه نقشه شامل: شناسه قطعه (Mark)، تعداد، طول و عرض برش، ضخامت، وزن تکی و کل، گرید متریال (ST37/ST52)، و بعد جوش‌های گوشه و نفوذی.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1">
                <span className="font-bold text-white block">۴. بارگذاری مستقیم در دستگاه‌های برش پلاسما و لیزر</span>
                <p className="text-slate-300">
                  فایل‌های DXF و NC1 خروجی Xvira مستقیماً در نرم‌افزارهای چیدمان برش (Nesting مانند ProNest, FastCAM, SigmaNEST) ایمپورت شده و نیاز به هیچ‌گونه ترسیم دستی مجدد ندارند.
                </p>
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-200 text-[11px]">
            <strong>تضمین دقت ابعادی:</strong> تلرانس سوراخ‌کاری و ابعاد ورق در خروجی‌های CAD/CAM کمتر از ۰.۱ میلی‌متر بوده و کاملاً منطبق بر استاندارد ساخت سازه‌های فولادی EN 1090-2 و AISC Code of Standard Practice است.
          </div>
        </div>
      );

    /* ------------------------------------------------------------- */
    /* PAGE 17: GUIDE - TECHNICAL REPORT & PDF GENERATION            */
    /* ------------------------------------------------------------- */
    case 17:
      return (
        <div className="space-y-5 text-xs leading-relaxed">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-emerald-400" />
              <span>{isFa ? 'راهنمای صدور دفترچه محاسبات فنی و گزارش تاییدیه' : 'Guide: Technical Report & Calculation Book'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {isFa ? 'تولید دفترچه محاسبات مهندسی رسمی با درج تمام فرمول‌ها، ارجاعات آیین‌نامه‌ای و QR استعلام' : 'Formal step-by-step calculation report with live QR verification.'}
            </p>
          </div>

          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80">
              <h4 className="font-bold text-white text-sm mb-1">{isFa ? 'شفافیت کامل فرمول‌ها (No Black-Box)' : 'Full Formulation Transparency'}</h4>
              <p className="text-slate-300 text-[11px]">
                برخلاف نرم‌افزارهای جعبه سیاه، Xvira تک‌تک فرمول‌ها، جایگذاری اعداد، ارجاع بند آیین‌نامه و نتیجه DCR را نمایش می‌دهد تا برای سازمان نظام مهندسی و شهرداری کاملاً قابل استناد باشد.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80">
              <h4 className="font-bold text-white text-sm mb-1">{isFa ? 'جلد رسمی و جدول امضاهای مهندسی' : 'Professional Cover & Signatures Block'}</h4>
              <p className="text-slate-300 text-[11px]">
                درج خودکار مشخصات پروژه، کارفرما، نام مهندس طراح، نام مهندس کنترل مضاعف، تاریخ و مشخصات پروانه اشتغال در سربرگ گزارش.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80">
              <h4 className="font-bold text-white text-sm mb-1">{isFa ? 'خروجی PDF آماده پرینت با استایل استاندارد' : 'Vector PDF Output with Live QR'}</h4>
              <p className="text-slate-300 text-[11px]">
                تولید خروجی برداری با وضوح چاپ بالا به همراه نشان رسمی مهر و امضای دیجیتال ۲۵۶ بیتی و QR Code اختصاصی راستی‌آزمایی آنلاین.
              </p>
            </div>
          </div>
        </div>
      );

    /* ------------------------------------------------------------- */
    /* PAGE 18: ERP MODULE - STEEL WORKSHOP INVENTORY                */
    /* ------------------------------------------------------------- */
    case 18:
      return (
        <div className="space-y-5 text-xs leading-relaxed">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Boxes className="w-5 h-5 text-amber-400" />
              <span>{isFa ? 'ماژول ERP: انبار کارگاهی مقاطع، ورق‌ها و مصالح' : 'ERP Module: Workshop Steel Inventory'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {isFa ? 'مدیریت موجودی فیزیکی، ثبت شماره ذوب و سرتیفیکیت کارخانه، و کنترل اتمیک کسری کالا' : 'Traceable heat numbers, mill certificates, and atomic overdraft protection.'}
            </p>
          </div>

          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80">
              <h4 className="font-bold text-white text-sm mb-1">{isFa ? 'ثبت ورود محموله‌های فولادی و سرتیفیکیت ذوب (MTC)' : 'Mill Test Certificates (MTC) & Heat Numbers'}</h4>
              <p className="text-slate-300 text-[11px]">
                ثبت مشخصات دقیق شیت‌های ورق و شاخه‌های تیرآهن ورودی همراه با شماره ذوب (Heat No)، کارخانه تولیدکننده (ذوب‌آهن، فولاد مبارکه، اکسین) و بارگذاری فایل سرتیفیکیت آزمایشگاه مکانیک متالورژی.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80">
              <h4 className="font-bold text-white text-sm mb-1">{isFa ? 'حواله خروج مقاطع به خط برش و مونتاژ' : 'Material Requisition & Issue to Shop Floor'}</h4>
              <p className="text-slate-300 text-[11px]">
                صدور حواله انبار متصل به پرونده فنی پروژه (Dossier). قطعات برش‌خورده مستقیماً از موجودی کسر شده و سوابق آن در دفترکل دوطرفه ثبت می‌گردد.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80">
              <h4 className="font-bold text-white text-sm mb-1">{isFa ? 'قفل اتمیک و جلوگیری از کسری انبار (Anti-Overdraft)' : 'Atomic Anti-Overdraft Guard (INV-01)'}</h4>
              <p className="text-slate-300 text-[11px]">
                موتور دیتابیس Neon به‌صورت اتمیک از صدور حواله برای مقاطعی که موجودی کافی ندارند یا توسط تراکنش‌های هم‌زمان دیگری مصرف شده‌اند جلوگیری می‌کند (خطای ۴۰۰ کسری موجودی).
              </p>
            </div>
          </div>
        </div>
      );

    /* ------------------------------------------------------------- */
    /* PAGE 19: ERP MODULE - STEEL FABRICATION LINE TRACKING         */
    /* ------------------------------------------------------------- */
    case 19:
      return (
        <div className="space-y-5 text-xs leading-relaxed">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Factory className="w-5 h-5 text-indigo-400" />
              <span>{isFa ? 'ماژول ERP: ردیابی خط تولید و دستور کارهای ساخت' : 'ERP Module: Fabrication Line & Work Orders'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {isFa ? 'تعریف کارت قطعه، ایستگاه‌های برش، سوراخ‌کاری، مونتاژ، جوشکاری و رنگ‌آمیزی' : 'Tracking work orders across cutting, drilling, assembly, welding, and painting stations.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80 space-y-1.5">
              <h4 className="font-bold text-white text-sm">{isFa ? 'ایستگاه ۱: برش و پخ‌زنی' : 'Station 1: Cutting & Beveling'}</h4>
              <p className="text-slate-400 text-[11px]">
                ثبت متراژ برش ورق‌ها با دستگاه CNC گیوتین و پلاسما، پخ‌زنی لبه‌ها برای نفوذ کامل جوش طبق WPS.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80 space-y-1.5">
              <h4 className="font-bold text-white text-sm">{isFa ? 'ایستگاه ۲: سوراخ‌کاری و پانچ' : 'Station 2: Drilling & Punching'}</h4>
              <p className="text-slate-400 text-[11px]">
                سوراخ‌کاری با دریل رادیال یا پانچ CNC، کنترل فاصله مرکز به مرکز و فواصل آزاد لبه‌ها.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80 space-y-1.5">
              <h4 className="font-bold text-white text-sm">{isFa ? 'ایستگاه ۳: جفت‌کاری و مونتاژ' : 'Station 3: Fit-up & Tacking'}</h4>
              <p className="text-slate-400 text-[11px]">
                جفت‌کاری قطعات با خال‌جوش، کنترل گونیا بودن زاویه‌ها، راستایی بال‌ها و رواداری‌های ساخت.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80 space-y-1.5">
              <h4 className="font-bold text-white text-sm">{isFa ? 'ایستگاه ۴: جوشکاری نهایی' : 'Station 4: Final Welding (SMAW/FCAW/SAW)'}</h4>
              <p className="text-slate-400 text-[11px]">
                اجرای جوش‌های نفوذی و گوشه توسط جوشکاران دارای کد سرتیفیکیت معتبر همراه با ثبت شناسه الکترود.
              </p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-700 text-slate-300">
            <strong>داشبورد زنده پیشرفت وزنی:</strong> نمایش لحظه‌ای درصد پیشرفت فیزیکی کل تناژ اسکلت فلزی پروژه به تفکیک قطعات تکمیل‌شده و قطعات در حال ساخت.
          </div>
        </div>
      );

    /* ------------------------------------------------------------- */
    /* PAGE 20: ERP MODULE - SITE ERECTION & QA/QC INSPECTIONS       */
    /* ------------------------------------------------------------- */
    case 20:
      return (
        <div className="space-y-5 text-xs leading-relaxed">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-emerald-400" />
              <span>{isFa ? 'ماژول ERP: نظارت نصب، آچارکشی و بازرسی کیفی QA/QC' : 'ERP Module: Site Erection & QA/QC Inspections'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {isFa ? 'چک‌لیست‌های بازرسی چشمی جوش (VT)، تست‌های غیرمخرب NDT و کنترل رواداری‌های شاقولی AISC 303' : 'Welding inspection checklists, NDT records, bolt torque audits and erection tolerances.'}
            </p>
          </div>

          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80">
              <h4 className="font-bold text-white text-sm mb-1">{isFa ? 'فرم‌های تست‌های غیرمخرب جوش (NDT: VT, PT, MT, UT, RT)' : 'Non-Destructive Testing (NDT) Records'}</h4>
              <p className="text-slate-300 text-[11px]">
                ثبت گزارش‌های بازرسی چشمی (VT)، مایعات نافذ (PT)، ذرات مغناطیسی (MT) و التراسونیک جوش (UT) با ثبت نام بازرس بین‌المللی Level II و اعلام وضعیت قبولی یا رد (Accepted / Rejected).
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80">
              <h4 className="font-bold text-white text-sm mb-1">{isFa ? 'کالیبراسیون و کنترل گشتاور آچارکشی پیچ‌ها (Bolt Torque)' : 'Bolt Tension & Torque Calibrations'}</h4>
              <p className="text-slate-300 text-[11px]">
                ثبت تست‌های ترک‌متر، کنترل روش چرخش اضافی مهره (Turn-of-Nut Method) و واشرهای نشانگر مستقیم کشش (DTI) مطابق استاندارد RCSC.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80">
              <h4 className="font-bold text-white text-sm mb-1">{isFa ? 'کنترل شاقولی و رواداری‌های نصب سازه (AISC 303 Code of Standard Practice)' : 'Erection Tolerances (AISC 303)'}</h4>
              <p className="text-slate-300 text-[11px]">
                جدول کنترل رواداری انحراف مجاز ستون‌ها (H/500)، تراز ارتفاعی طبقات و تطابق هندسه بیس‌پلیت‌ها قبل از تزریق گروت اپوکسی یا سیمانی.
              </p>
            </div>
          </div>
        </div>
      );

    /* ------------------------------------------------------------- */
    /* PAGE 21: ERP MODULE - FINANCIAL INVOICING & PROJECT BILLING   */
    /* ------------------------------------------------------------- */
    case 21:
      return (
        <div className="space-y-5 text-xs leading-relaxed">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-amber-400" />
              <span>{isFa ? 'ماژول ERP: صورت‌وضعیت مالی و فاکتور تجمیعی وزنی' : 'ERP Module: Financial Invoicing & Project Billing'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {isFa ? 'تولید صورت‌وضعیت‌های کارکرد، اجرت ساخت و متریال بر مبنای تناژ واقعی و تاییدشده QC' : 'Milestone billing, price-per-kg tracking, and cumulative progress invoicing.'}
            </p>
          </div>

          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80">
              <h4 className="font-bold text-white text-sm mb-1">{isFa ? 'محاسبه بهای تمام‌شده و صورت‌وضعیت بر اساس وزن خالص (Kg)' : 'Weight-Based Progress Billing'}</h4>
              <p className="text-slate-300 text-[11px]">
                محاسبه مستقیم مبلغ قرارداد بر اساس کیلوگرم قطعات ساخته‌شده و تاییدشده در خط تولید؛ تفکیک اجرت برش، مونتاژ، جوشکاری، تمیزکاری و رنگ.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80">
              <h4 className="font-bold text-white text-sm mb-1">{isFa ? 'اتصال خودکار صورت‌وضعیت به تاییدیه‌های کنترل کیفی QC' : 'QC-Gated Invoicing Approval'}</h4>
              <p className="text-slate-300 text-[11px]">
                هیچ قطعه‌ای پیش از صدور برگه تاییدیه بازرس جوش (QA/QC Pass) در صورت‌وضعیت مالی لحاظ نمی‌گردد تا ادعای مالی بدون کار کیفی منتفی شود.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/80">
              <h4 className="font-bold text-white text-sm mb-1">{isFa ? 'صدور پیش‌فاکتور رسمی و فایل خروجی PDF مالی' : 'Formal Invoices & Financial PDF Exports'}</h4>
              <p className="text-slate-300 text-[11px]">
                تولید صورت‌وضعیت با فرمت رسمی دارایی، محاسبه خودکار مالیات بر ارزش افزوده، کسورات بیمه و حسن انجام کار.
              </p>
            </div>
          </div>
        </div>
      );

    /* ------------------------------------------------------------- */
    /* PAGE 22: TEAM MANAGEMENT & ROLE-BASED ACCESS CONTROL (RBAC)   */
    /* ------------------------------------------------------------- */
    case 22:
      return (
        <div className="space-y-5 text-xs leading-relaxed">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-400" />
              <span>{isFa ? 'مدیریت اعضای دفتر فنی و سطوح دسترسی (RBAC)' : 'Team Management & Role-Based Access Control'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {isFa ? 'تخصیص نقش‌های پنج‌گانه سازمانی، دعوت مهندسان همکار و تفکیک صلاحیت‌های بازبینی' : 'Enterprise 5-tier role assignments, invite workflows and permission gating.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1">
              <h4 className="font-bold text-amber-400 text-sm">{isFa ? '۱. مالک دفتر (Owner)' : '1. Owner'}</h4>
              <p className="text-slate-300 text-[11px]">
                اختیارات تام سازمانی، مدیریت کل اعضا، حذف پروژه‌ها، صدور مهرهای دیجیتال و دسترسی به تراز مالی کامل کارخانه.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/30 space-y-1">
              <h4 className="font-bold text-indigo-400 text-sm">{isFa ? '۲. مدیر سیستم (Admin)' : '2. Admin'}</h4>
              <p className="text-slate-300 text-[11px]">
                مدیریت کاربران دفتر فنی، ایجاد پروژه‌ها، تخصیص سمت‌های مهندسی و آرشیو مدارک و نقشه‌ها.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-1">
              <h4 className="font-bold text-emerald-400 text-sm">{isFa ? '۳. مهندس کنترل مضاعف (Reviewer)' : '3. Reviewer (4-Eyes)'}</h4>
              <p className="text-slate-300 text-[11px]">
                صلاحیت منحصربه‌فرد برای بازبینی محاسبات، راستی‌آزمایی مستقل و صدور مهر تأیید رسمی <strong>APPROVED & SAFE</strong>.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 space-y-1">
              <h4 className="font-bold text-cyan-400 text-sm">{isFa ? '۴. مهندس محاسب سازه (Engineer)' : '4. Structural Engineer'}</h4>
              <p className="text-slate-300 text-[11px]">
                طراحی، مدلسازی، تغییر مقاطع، انجام محاسبات فنی اتصالات و استخراج نقشه‌های کارگاهی.
              </p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-700 text-slate-300 text-[11px]">
            <strong>افزودن و ویرایش آسان:</strong> سرپرست دفتر فنی می‌تواند در هر لحظه با کلیک بر روی «+ افزودن / دعوت عضو جدید»، همکاران خود را دعوت کرده یا سمت، پروانه و اختیارات آن‌ها را در دیالوگ ویرایش تغییر دهد.
          </div>
        </div>
      );

    /* ------------------------------------------------------------- */
    /* PAGE 23: TROUBLESHOOTING, FAQS & BEST PRACTICES               */
    /* ------------------------------------------------------------- */
    case 23:
      return (
        <div className="space-y-4 text-xs leading-relaxed">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Info className="w-5 h-5 text-amber-400" />
              <span>{isFa ? 'خطایابی مهندسی، پرسش‌های متداول و الزامات فنی' : 'Troubleshooting, FAQ & Best Practices'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {isFa ? 'پاسخ به سوالات فنی رایج مهندسان در خصوص نسبت‌های DCR، تداخلات هندسی و کار آفلاین' : 'Resolving DCR > 1.0, geometry interferences and offline cache synchronization.'}
            </p>
          </div>

          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/80">
              <h4 className="font-bold text-amber-400 text-sm mb-0.5">{isFa ? 'س: هنگامی که DCR بیشتر از ۱.۰ می‌شود، چه راهکاری اولویت دارد؟' : 'Q: What is the best strategy when DCR > 1.0?'}</h4>
              <p className="text-slate-300 text-[11px]">
                ج: ابتدا در تب نتایج، بخش «کنترل‌های بحرانی» (Governing Check) را بررسی کنید. اگر کنترل مربوط به خمش ورق است، ضخامت ورق را افزایش دهید. اگر مربوط به کشش پیچ‌هاست، قطر پیچ یا تعداد ردیف‌ها را بیشتر کنید.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/80">
              <h4 className="font-bold text-amber-400 text-sm mb-0.5">{isFa ? 'س: آیا بدون اتصال به اینترنت می‌توان از نرم‌افزار استفاده کرد؟' : 'Q: Can Xvira be used fully offline?'}</h4>
              <p className="text-slate-300 text-[11px]">
                ج: بله! تمامی محاسبات، موتور گرافیکی سه‌بعدی و خروجی DXF مستقیماً در مرورگر شما با وب‌اسمبلی و جاوااسکریپت اجرا می‌شوند. اتصال اینترنت صرفاً برای همگام‌سازی ابری با دیتابیس Neon مورد نیاز است.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/80">
              <h4 className="font-bold text-amber-400 text-sm mb-0.5">{isFa ? 'س: چرا خودتأییدی مهندسی (Self-Approval) مسدود است؟' : 'Q: Why is self-approval strictly blocked?'}</h4>
              <p className="text-slate-300 text-[11px]">
                ج: بر اساس قفل امنیتی AUTH-02 و استانداردهای بازرسی سازه، تأیید رسمی اتصال مستلزم بررسی دو نفره (طراح + بازبین مستقل) است تا خطاهای سهوی محاسباتی جان انسان‌ها را به خطر نیندازد.
              </p>
            </div>
          </div>
        </div>
      );

    /* ------------------------------------------------------------- */
    /* PAGE 24: BACK COVER & SYSTEM SPECIFICATIONS                   */
    /* ------------------------------------------------------------- */
    case 24:
      return (
        <div className="flex flex-col items-center justify-center text-center h-full py-8 space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center mb-2">
            <Award className="w-8 h-8" />
          </div>

          <div className="space-y-2 max-w-md">
            <h2 className="text-2xl font-black text-white">Xvira Engineering Ecosystem</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              {isFa ? 'تلفیق دانش محاسبات سازه‌های فولادی، فناوری پیشرفته ابری و ERP یکپارچه صنعتی' : 'Combining structural engineering excellence, modern cloud databases, and industrial ERP.'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/80 text-xs text-slate-300 w-full max-w-lg space-y-2 text-start" dir={isFa ? 'rtl' : 'ltr'}>
            <div className="flex justify-between border-b border-slate-700/80 pb-1.5">
              <span className="text-slate-400">{isFa ? 'پایگاه‌داده مرکزی' : 'Database'}:</span>
              <span className="font-mono text-emerald-400 font-bold">Neon Distributed PostgreSQL</span>
            </div>
            <div className="flex justify-between border-b border-slate-700/80 pb-1.5">
              <span className="text-slate-400">{isFa ? 'موتور محاسباتی' : 'Calculation Kernel'}:</span>
              <span className="font-mono text-amber-400 font-bold">XVIRA-Core v4.3.0 Engine</span>
            </div>
            <div className="flex justify-between border-b border-slate-700/80 pb-1.5">
              <span className="text-slate-400">{isFa ? 'تأییدیه بنچمارک' : 'Benchmark Parity'}:</span>
              <span className="font-mono text-white font-bold">13/13 AISC Companion v15.0</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">{isFa ? 'پشتیبانی فنی' : 'Technical Support'}:</span>
              <span className="font-mono text-cyan-400 font-bold">support@xvira.engineering</span>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 max-w-sm pt-4">
            <p>© {new Date().getFullYear()} Xvira Structural ERP. All rights reserved.</p>
            <p className="mt-1">Designed for professional structural engineers, technical detailing offices, and steel fabrication yards.</p>
          </div>
        </div>
      );

    default:
      return null;
  }
}
