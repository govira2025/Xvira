import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Building2, ShieldCheck, Cpu, Layers, BookOpen, ArrowRight, ArrowLeft,
  CheckCircle2, Award, Zap, FileCode2, Terminal, Database, Factory,
  ClipboardCheck, Users, Sparkles, ChevronRight, Boxes, Play
} from 'lucide-react';
import { Language, ConnectionCategory } from '../../types';
import { isRtlLanguage } from '../../locales';
import { XviraLogo } from '../Logo';

interface LandingHeroViewProps {
  lang: Language;
  onEnterStudio: (preferredCategory?: ConnectionCategory) => void;
  onOpenCatalog: (initialPage?: number) => void;
  onOpenTeamModal?: () => void;
  onOpenEtabsModal?: () => void;
}

export const LandingHeroView: React.FC<LandingHeroViewProps> = ({
  lang,
  onEnterStudio,
  onOpenCatalog,
  onOpenTeamModal,
  onOpenEtabsModal
}) => {
  const isFa = lang === 'fa' || lang === 'ar' || lang === 'ku' || lang === 'ur';
  const [dontShowAgain, setDontShowAgain] = useState(() => {
    return localStorage.getItem('xvira_skip_landing') === 'true';
  });

  const handleToggleSkip = (e: React.ChangeEvent<HTMLInputElement>) => {
    const checked = e.target.checked;
    setDontShowAgain(checked);
    localStorage.setItem('xvira_skip_landing', checked ? 'true' : 'false');
  };

  const handleLaunch = (category?: ConnectionCategory) => {
    onEnterStudio(category);
  };

  return (
    <div 
      className="min-h-[calc(100vh-64px)] w-full bg-radial from-slate-900 via-slate-950 to-black text-slate-100 flex flex-col justify-between overflow-x-hidden"
      dir={isFa ? 'rtl' : 'ltr'}
    >
      {/* Background Subtle Engineering Grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b15_1px,transparent_1px),linear-gradient(to_bottom,#1e293b15_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />

      {/* Main Hero Container */}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 flex-1 flex flex-col justify-center z-10">
        
        {/* Top Feature Badges */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mb-6">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>XVIRA PRO v4.3</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-500/15 text-blue-300 border border-blue-500/30">
            <Cpu className="w-3.5 h-3.5 text-blue-400" />
            <span>AISC 360-16 / 358-16 & مبحث دهم</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>۱۳ بنچمارک استاندارد طلایی (100% Pass)</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-purple-500/15 text-purple-300 border border-purple-500/30">
            <Database className="w-3.5 h-3.5 text-purple-400" />
            <span>Cloud Neon PostgreSQL & 4-Eyes Stamp</span>
          </span>
        </div>

        {/* Hero Title & Subtitle */}
        <div className="text-center max-w-4xl mx-auto space-y-4 sm:space-y-6">
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-tight sm:leading-none">
            {isFa ? (
              <>
                سامانه یکپارچه <span className="bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 bg-clip-text text-transparent">طراحی محاسباتی اتصالات</span> و خط تولید اسکلت فلزی
              </>
            ) : (
              <>
                Next-Gen <span className="bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 bg-clip-text text-transparent">Steel Connection Design</span> & Workshop ERP
              </>
            )}
          </h1>

          <p className="text-sm sm:text-base lg:text-lg text-slate-300 leading-relaxed font-normal max-w-3xl mx-auto">
            {isFa ? (
              'محاسبات بلادرنگ حالات حدی مقاومت، اعتبارسنجی قطعی با آزمون‌های طلایی AISC، مهر دیجیتال ضدجعل با اصل چهار چشم، صدور ماکروی Tekla Structures، نقشه‌های اجرایی اتوکد DXF و زنجیره کامل انبار و کارخانه اسکلت فولادی.'
            ) : (
              'Real-time limit states evaluation compliant with AISC 360-16, certified by 13 golden benchmarks, tamper-proof 4-eyes digital stamp, Tekla Structures Open API integration, and full structural steel ERP.'
            )}
          </p>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 pt-3">
            <button
              onClick={() => handleLaunch()}
              className="h-12 px-6 sm:px-8 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 text-sm sm:text-base font-black transition-all shadow-lg shadow-amber-500/25 flex items-center gap-2 cursor-pointer group"
            >
              <Play className="w-4 h-4 fill-slate-950 group-hover:scale-110 transition-transform" />
              <span>{isFa ? 'ورود به استودیوی طراحی و محاسبات' : 'Launch Design Studio'}</span>
              <ChevronRight className={`w-4 h-4 ${isFa ? 'rotate-180' : ''}`} />
            </button>

            <button
              onClick={() => onOpenCatalog(1)}
              className="h-12 px-5 sm:px-6 rounded-xl bg-slate-800/80 hover:bg-slate-750 active:scale-95 text-slate-200 hover:text-white border border-slate-700 hover:border-amber-500/50 text-sm font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-amber-400" />
              <span>{isFa ? 'مشاهده کاتالوگ و راهنمای ۲۴ صفحه‌ای' : 'Open 24-Page Catalog & Manual'}</span>
            </button>

            {onOpenEtabsModal && (
              <button
                onClick={onOpenEtabsModal}
                className="h-12 px-4 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 border border-blue-500/30 text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer"
              >
                <Building2 className="w-4 h-4 text-blue-400" />
                <span>{isFa ? 'اتصال مستقیم به ETABS' : 'ETABS Frame Bridge'}</span>
              </button>
            )}
          </div>
        </div>

        {/* 5 Connection Engine Cards */}
        <div className="mt-12 sm:mt-16">
          <div className="text-center mb-6">
            <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">
              {isFa ? 'موتورهای محاسباتی پنج‌گانه تخصصی' : '5 Specialized Calculation Engines'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {/* 1. Moment Connections */}
            <div 
              onClick={() => handleLaunch('moment')}
              className="p-4 rounded-2xl bg-slate-800/40 hover:bg-slate-800/80 border border-slate-800 hover:border-amber-500/50 transition-all cursor-pointer group shadow-sm flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 group-hover:scale-105 transition-transform">
                    <Zap className="w-4 h-4" />
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenCatalog(9);
                    }}
                    title={isFa ? 'مشاهده راهنمای محاسباتی گام‌به‌گام در کاتالوگ' : 'View calculation guide in catalog'}
                    className="p-1 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-amber-500/10 transition-colors text-[10px] font-bold flex items-center gap-1"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                    <span>{isFa ? 'ص ۹' : 'p.9'}</span>
                  </button>
                </div>
                <h3 className="font-bold text-white text-sm group-hover:text-amber-400 transition-colors">
                  {isFa ? 'اتصالات گیردار لنگری' : 'Moment Connections'}
                </h3>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {isFa ? 'طراحی BFP, RBS, WUF-B و فلنج‌های پیچی ۴E/۴ES/۸ES مطابق AISC 358' : 'Prequalified 4E/4ES/8ES bolted end-plates & BFP/RBS.'}
                </p>
              </div>
              <div className="mt-4 pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] text-amber-400 font-bold">
                <span>{isFa ? 'شروع طراحی گیردار' : 'Design Moment'}</span>
                <ChevronRight className={`w-3 h-3 ${isFa ? 'rotate-180' : ''}`} />
              </div>
            </div>

            {/* 2. Shear Connections */}
            <div 
              onClick={() => handleLaunch('shear')}
              className="p-4 rounded-2xl bg-slate-800/40 hover:bg-slate-800/80 border border-slate-800 hover:border-cyan-500/50 transition-all cursor-pointer group shadow-sm flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 group-hover:scale-105 transition-transform">
                    <Layers className="w-4 h-4" />
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenCatalog(10);
                    }}
                    title={isFa ? 'مشاهده راهنمای محاسباتی گام‌به‌گام در کاتالوگ' : 'View calculation guide in catalog'}
                    className="p-1 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10 transition-colors text-[10px] font-bold flex items-center gap-1"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{isFa ? 'ص ۱۰' : 'p.10'}</span>
                  </button>
                </div>
                <h3 className="font-bold text-white text-sm group-hover:text-cyan-400 transition-colors">
                  {isFa ? 'اتصالات برشی جان تیر' : 'Shear Connections'}
                </h3>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {isFa ? 'نبشی جان دوبل، ورق تک جان Fin Plate و نشیمن‌های سخت‌شده' : 'Double angles, single shear tabs, and seated connections.'}
                </p>
              </div>
              <div className="mt-4 pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] text-cyan-400 font-bold">
                <span>{isFa ? 'شروع طراحی برشی' : 'Design Shear'}</span>
                <ChevronRight className={`w-3 h-3 ${isFa ? 'rotate-180' : ''}`} />
              </div>
            </div>

            {/* 3. Base Plates */}
            <div 
              onClick={() => handleLaunch('base_plate')}
              className="p-4 rounded-2xl bg-slate-800/40 hover:bg-slate-800/80 border border-slate-800 hover:border-emerald-500/50 transition-all cursor-pointer group shadow-sm flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenCatalog(11);
                    }}
                    title={isFa ? 'مشاهده راهنمای محاسباتی گام‌به‌گام در کاتالوگ' : 'View calculation guide in catalog'}
                    className="p-1 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10 transition-colors text-[10px] font-bold flex items-center gap-1"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{isFa ? 'ص ۱۱' : 'p.11'}</span>
                  </button>
                </div>
                <h3 className="font-bold text-white text-sm group-hover:text-emerald-400 transition-colors">
                  {isFa ? 'اتصالات صفحه ستون' : 'Column Base Plates'}
                </h3>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {isFa ? 'محاسبه لنگر بزرگ و کوچک، کشش انکرها و اتکای بتن طبق AISC DG 1' : 'Large & small moments, anchor rod tension and bearing.'}
                </p>
              </div>
              <div className="mt-4 pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] text-emerald-400 font-bold">
                <span>{isFa ? 'طراحی صفحه ستون' : 'Design Base Plate'}</span>
                <ChevronRight className={`w-3 h-3 ${isFa ? 'rotate-180' : ''}`} />
              </div>
            </div>

            {/* 4. Splices */}
            <div 
              onClick={() => handleLaunch('member_splice')}
              className="p-4 rounded-2xl bg-slate-800/40 hover:bg-slate-800/80 border border-slate-800 hover:border-indigo-500/50 transition-all cursor-pointer group shadow-sm flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 group-hover:scale-105 transition-transform">
                    <Boxes className="w-4 h-4" />
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenCatalog(12);
                    }}
                    title={isFa ? 'مشاهده راهنمای محاسباتی گام‌به‌گام در کاتالوگ' : 'View calculation guide in catalog'}
                    className="p-1 rounded-lg text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 transition-colors text-[10px] font-bold flex items-center gap-1"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                    <span>{isFa ? 'ص ۱۲' : 'p.12'}</span>
                  </button>
                </div>
                <h3 className="font-bold text-white text-sm group-hover:text-indigo-400 transition-colors">
                  {isFa ? 'وصله تیرها و ستون‌ها' : 'Member Splices'}
                </h3>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {isFa ? 'وصله پیچی و جوشی بال و جان برای تیرهای ممتد و ستون‌های طبقات' : 'Beam-to-beam and column-to-column splice joints.'}
                </p>
              </div>
              <div className="mt-4 pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] text-indigo-400 font-bold">
                <span>{isFa ? 'طراحی وصله' : 'Design Splice'}</span>
                <ChevronRight className={`w-3 h-3 ${isFa ? 'rotate-180' : ''}`} />
              </div>
            </div>

            {/* 5. Bracing & Gussets */}
            <div 
              onClick={() => handleLaunch('bracing_gusset')}
              className="p-4 rounded-2xl bg-slate-800/40 hover:bg-slate-800/80 border border-slate-800 hover:border-orange-500/50 transition-all cursor-pointer group shadow-sm flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-400 group-hover:scale-105 transition-transform">
                    <Cpu className="w-4 h-4" />
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenCatalog(13);
                    }}
                    title={isFa ? 'مشاهده راهنمای محاسباتی گام‌به‌گام در کاتالوگ' : 'View calculation guide in catalog'}
                    className="p-1 rounded-lg text-slate-400 hover:text-orange-400 hover:bg-orange-500/10 transition-colors text-[10px] font-bold flex items-center gap-1"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-orange-400" />
                    <span>{isFa ? 'ص ۱۳' : 'p.13'}</span>
                  </button>
                </div>
                <h3 className="font-bold text-white text-sm group-hover:text-orange-400 transition-colors">
                  {isFa ? 'بادبند و ورق گاست' : 'Bracing & Gusset'}
                </h3>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {isFa ? 'روش نیروی یکنواخت (UFM)، کنترل مقطع ویتمور و کمانش گاست' : 'Uniform Force Method (UFM) & Whitmore buckling.'}
                </p>
              </div>
              <div className="mt-4 pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] text-orange-400 font-bold">
                <span>{isFa ? 'طراحی گاست' : 'Design Gusset'}</span>
                <ChevronRight className={`w-3 h-3 ${isFa ? 'rotate-180' : ''}`} />
              </div>
            </div>
          </div>
        </div>

        {/* Technical Highlights Bar */}
        <div className="mt-12 p-4 sm:p-6 rounded-2xl bg-slate-900/60 border border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div className="space-y-1">
            <div className="text-xl sm:text-2xl font-black text-amber-400 font-mono">13 / 13</div>
            <div className="text-xs text-slate-400">{isFa ? 'بنچمارک‌های تاییدشده AISC' : 'Certified Benchmarks'}</div>
          </div>
          <div className="space-y-1">
            <div className="text-xl sm:text-2xl font-black text-emerald-400 font-mono">18+</div>
            <div className="text-xs text-slate-400">{isFa ? 'کنترل حالات حدی بلادرنگ' : 'Simultaneous Limit States'}</div>
          </div>
          <div className="space-y-1">
            <div className="text-xl sm:text-2xl font-black text-blue-400 font-mono">1:1 DXF & C#</div>
            <div className="text-xs text-slate-400">{isFa ? 'خروجی تکلا و برش CNC' : 'Tekla & CNC Fabrication'}</div>
          </div>
          <div className="space-y-1">
            <div className="text-xl sm:text-2xl font-black text-purple-400 font-mono">SHA-256</div>
            <div className="text-xs text-slate-400">{isFa ? 'مهر دیجیتال اصل چهار چشم' : '4-Eyes Digital Verification'}</div>
          </div>
        </div>
      </div>

      {/* Footer / Skip Checkbox */}
      <div className="border-t border-slate-800/80 bg-slate-950/90 py-3.5 px-4 sm:px-8 z-10">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <label className="flex items-center gap-2 cursor-pointer select-none hover:text-slate-200 transition-colors">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={handleToggleSkip}
              className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 focus:ring-offset-slate-900 bg-slate-800 border-slate-700 cursor-pointer"
            />
            <span>{isFa ? 'در مراجعات بعدی مستقیماً وارد محیط طراحی شو (بدون نمایش این صفحه)' : 'Open Design Studio directly on startup'}</span>
          </label>

          <div className="flex items-center gap-4">
            <button
              onClick={() => onOpenCatalog(1)}
              className="hover:text-amber-400 transition-colors cursor-pointer"
            >
              {isFa ? 'هندبوک و راهنمای کاربری (۲۴ صفحه)' : '24-Page User Guide'}
            </button>
            <span>•</span>
            <span className="font-mono text-slate-500">Xvira Enterprise v4.3.0</span>
          </div>
        </div>
      </div>
    </div>
  );
};
