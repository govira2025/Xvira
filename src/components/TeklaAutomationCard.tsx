import React, { useState, useMemo } from 'react';
import { 
  Terminal, Download, Copy, Check, ExternalLink, 
  Sparkles, CheckCircle2, ShieldCheck, Box, Info 
} from 'lucide-react';
import { Language } from '../types';
import { useAppStore } from '../store';
import { useProjectConnectionsStore } from '../core/store/projectConnectionsStore';
import { generateTeklaMacro, downloadTeklaMacro } from '../core/cad/teklaMacroGenerator';
import { TeklaMacroModal } from './TeklaMacroModal';

interface TeklaAutomationCardProps {
  lang?: Language;
  connection?: any;
  variant?: 'compact' | 'full';
}

export const TeklaAutomationCard: React.FC<TeklaAutomationCardProps> = ({
  lang: propLang,
  connection: propConnection,
  variant = 'full'
}) => {
  const storeLang = useAppStore(state => state.lang) || 'fa';
  const lang = propLang || storeLang;
  const isFa = lang === 'fa';
  const isRTL = lang === 'fa' || lang === 'ar';

  const appState = useAppStore();
  const { activeConnectionId, connections } = useProjectConnectionsStore();
  const [copied, setCopied] = useState(false);
  const [showModal, setShowModal] = useState(false);

  // Active connection to export - merge with appState so updates in input form reflect immediately
  const activeConn = useMemo(() => {
    if (propConnection) {
      return { ...appState, ...propConnection };
    }
    const found = connections.find(c => c.id === activeConnectionId);
    return found ? { ...appState, ...found } : appState;
  }, [propConnection, connections, activeConnectionId, appState]);

  const inp = (activeConn as any).inputs ? { ...activeConn, ...(activeConn as any).inputs } : activeConn;

  const connId = activeConn?.id || 'C1';
  const suggestedFilename = `${connId}_Tekla_Macro.cs`;

  // Dynamically generated C# macro
  const csharpCode = useMemo(() => {
    return generateTeklaMacro(activeConn, appState.projectMetadata);
  }, [activeConn, appState]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(csharpCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch (err) {
      console.error('Failed to copy', err);
    }
  };

  const handleDownload = () => {
    downloadTeklaMacro(activeConn, appState.projectMetadata, suggestedFilename);
  };

  // Connection geometry highlights
  const cat = inp.connectionCategory || appState.connectionCategory || 'shear';
  const fam = inp.connectionFamily || appState.connectionFamily;
  const momType = inp.momentConnectionType || appState.momentConnectionType || 'RBS';

  const isRBS = (cat === 'moment' && momType === 'RBS') || fam === 'rbs';
  const isWUFW = cat === 'moment' && momType === 'WUF-W';
  const isBFP = cat === 'moment' && momType === 'BFP';
  const isEndPlate = (cat === 'moment' && momType === 'EndPlate') || fam === 'end_plate';
  const isBasePlate = cat === 'base_plate';
  const isGusset = cat === 'bracing_gusset';
  const isSplice = cat === 'member_splice';

  let plateDim = '';
  if (isRBS) {
    const a = inp.rbsA || appState.rbsA || 120;
    const b = inp.rbsB || appState.rbsB || 240;
    const c = inp.rbsC || appState.rbsC || 35;
    plateDim = `RBS Dog-Bone (a=${a}, b=${b}, c=${c}mm)`;
  } else if (isWUFW) {
    plateDim = `WUF-W All-Welded (CJP Flanges)`;
  } else if (isBFP) {
    plateDim = `BFP Splice PL${inp.plateThickness || 16}x${inp.beamProfile?.b || 150}mm`;
  } else if (isEndPlate) {
    const epThick = inp.endPlateThickness || appState.endPlateThickness || 25;
    const epWidth = inp.endPlateWidth || appState.endPlateWidth || 250;
    const epHeight = inp.endPlateHeight || appState.endPlateHeight || 520;
    plateDim = `PL${epThick}x${epWidth}x${epHeight}`;
  } else if (isBasePlate) {
    const B = inp.basePlateB || appState.basePlateB || 500;
    const N = inp.basePlateN || appState.basePlateN || 500;
    const tp = inp.basePlateTp || appState.basePlateTp || 30;
    plateDim = `PL${tp}x${B}x${N} Base Plate`;
  } else if (isGusset) {
    const Lb = inp.gussetBeamLength || appState.gussetBeamLength || 450;
    const Lc = inp.gussetColumnLength || appState.gussetColumnLength || 500;
    const tg = inp.gussetThickness || appState.gussetThickness || 15;
    plateDim = `Gusset PL${tg}x${Lb}x${Lc}`;
  } else if (isSplice) {
    plateDim = `Flange PL${inp.flangePlateThickness || 16} + Web PL${inp.webPlateThickness || 10}`;
  } else {
    plateDim = `L${inp.angleCustom?.h || 100}x${inp.angleCustom?.b || 100}x${inp.angleCustom?.t || 10}`;
  }

  const isWelded =
    inp.fastenerType === 'welded' ||
    inp.connectionMethod === 'welded' ||
    (inp as any).fasteningMethod === 'welded' ||
    (inp as any).connectionMethod === 'WELDED' ||
    (appState as any).fasteningMethod === 'welded' ||
    (appState as any).connectionMethod === 'WELDED' ||
    inp.detailing === 'WUF-W' ||
    inp.detailing === 'WFP' ||
    (inp as any).spliceType === 'CJP' ||
    (inp as any).spliceDetailingType === 'welded_cjp' ||
    inp.momentConnectionType === 'WUF-W' ||
    inp.momentConnectionType === 'WFP' ||
    inp.momentConnectionType === 'welded';

  const effWeldSize = inp.weldSize || appState.weldSize || inp.endPlateWebWeldSize || 6;
  const boltDia = inp.endPlateBoltDiameter || appState.endPlateBoltDiameter || inp.boltDiameter || appState.boltDiameter || 24;
  const boltGrd = inp.endPlateBoltGrade || appState.endPlateBoltGrade || inp.boltGrade || appState.boltGrade || 'A325';
  const boltInfo = isWelded
    ? (isFa ? `فاقد پیچ (اتصال تمام‌جوشی - جوش a=${effWeldSize}mm)` : `No Bolts (All-Welded - a=${effWeldSize}mm)`)
    : isBasePlate
      ? `${inp.anchorBoltCount || 4}x M${inp.anchorBoltDiameter || 24} Rods`
      : `${inp.boltRows || (isEndPlate ? 4 : 3)}×${inp.boltCols || 2} M${boltDia} Gr ${boltGrd}`;

  return (
    <div 
      className="p-5 md:p-6 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950/40 border border-blue-500/30 text-slate-100 shadow-xl space-y-5"
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 shrink-0 shadow-inner">
            <Terminal className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-white text-base">
                {isFa ? 'مدل‌سازی خودکار در Tekla Structures' : 'Tekla Structures Automatic 3D Modeling'}
              </h3>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-500/20 text-blue-300 border border-blue-400/30">
                Open API (C#)
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {isFa 
                ? 'تولید لحظه‌ای اسکریپت ماکرو با قطعات سه‌بعدی، پیچ‌ها و جوش‌ها منطبق بر خروجی طراحی' 
                : 'Instant C# macro generator for automated 3D parametric connection modeling in Tekla'}
            </p>
          </div>
        </div>

        {/* Live Sync Status */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/60 border border-slate-700 text-xs font-mono shrink-0">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-slate-300 text-[11px]">
            {isFa ? 'هماهنگ با تغییرات لحظه‌ای فرم' : 'Live Form Reactive Sync'}
          </span>
        </div>
      </div>

      {/* 2. Embedded Connection Parameters Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs font-mono">
        <div>
          <span className="text-[10px] text-slate-500 block">{isFa ? 'قطعه اتصال:' : 'Part Profile:'}</span>
          <strong className="text-blue-300">{plateDim}</strong>
        </div>
        <div>
          <span className="text-[10px] text-slate-500 block">{isFa ? 'آرایش و سایز پیچ:' : 'Fasteners:'}</span>
          <strong className="text-indigo-300">{boltInfo}</strong>
        </div>
        <div>
          <span className="text-[10px] text-slate-500 block">{isFa ? 'جوش‌های کارخانه‌ای:' : 'Shop Welds:'}</span>
          <strong className="text-amber-300">
            {inp.endPlateFlangeWeldType === 'CJP' ? 'CJP Groove' : `wf=${inp.endPlateFlangeWeldSize || appState.endPlateFlangeWeldSize || 12}mm`} • ww={inp.endPlateWebWeldSize || appState.endPlateWebWeldSize || 8}mm
          </strong>
        </div>
        <div>
          <span className="text-[10px] text-slate-500 block">{isFa ? 'متریال قطعات:' : 'Steel Grade:'}</span>
          <strong className="text-emerald-300">{inp.material?.name || 'St37-2'}</strong>
        </div>
      </div>

      {/* 3. Action Buttons */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        {/* Button 1: Download .cs Script */}
        <button
          onClick={handleDownload}
          className="flex-1 px-4 py-2.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 active:scale-98 text-white transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-blue-600/20 border border-blue-400/30"
          title={isFa ? 'دانلود فایل سیشارپ ماکرو برای اجرای مستقیم در تکلا' : 'Download C# macro file for Tekla Structures'}
        >
          <Download className="w-4 h-4" />
          <span>{isFa ? 'دانلود اسکریپت ماکرو (.cs)' : 'Download Macro (.cs)'}</span>
        </button>

        {/* Button 2: Copy Macro Code */}
        <button
          onClick={handleCopy}
          className={`flex-1 px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer border ${
            copied
              ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-600/20'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
          }`}
          title={isFa ? 'کپی مستقیم متن سورس‌کد جهت پیست در اسکریپت ادیتور تکلا' : 'Copy C# script to clipboard'}
        >
          {copied ? <Check className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4 text-slate-300" />}
          <span>{copied ? (isFa ? 'کد ماکرو کپی شد!' : 'Copied!') : (isFa ? 'کپی کد ماکرو' : 'Copy Macro Code')}</span>
        </button>

        {/* Button 3: View Full Code Modal */}
        <button
          onClick={() => setShowModal(true)}
          className="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/80 transition-colors flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>{isFa ? 'مشاهده سورس C#' : 'View Code'}</span>
        </button>
      </div>

      {/* 4. Three-Step Persian Guide Box */}
      <div className="p-4 rounded-xl bg-blue-950/30 border border-blue-800/40 space-y-2 text-xs">
        <div className="flex items-center gap-2 text-blue-300 font-bold mb-2">
          <Info className="w-4 h-4" />
          <span>{isFa ? 'راهنمای ۳ مرحله‌ای استفاده از ماکرو در Tekla Structures:' : '3-Step Guide for Tekla Structures:'}</span>
        </div>

        <ol className="space-y-2 text-slate-300">
          <li className="flex items-start gap-2">
            <span className="w-4.5 h-4.5 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">۱</span>
            <div>
              {isFa ? (
                <>در محیط تکلا به منوی <code className="px-1.5 py-0.5 rounded bg-slate-800 text-blue-200 font-mono text-[11px]">Tools &gt; Macros</code> بروید (یا کلید <kbd className="px-1 py-0.5 rounded bg-slate-800 font-mono text-[10px]">Ctrl + F</kbd> را بفشارید).</>
              ) : (
                <>In Tekla Structures, navigate to <code className="px-1.5 py-0.5 rounded bg-slate-800 text-blue-200 font-mono text-[11px]">Tools &gt; Macros</code> (or press <kbd className="px-1 py-0.5 rounded bg-slate-800 font-mono text-[10px]">Ctrl + F</kbd>).</>
              )}
            </div>
          </li>

          <li className="flex items-start gap-2">
            <span className="w-4.5 h-4.5 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">۲</span>
            <div>
              {isFa ? (
                <>فایل <code className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-200 font-mono text-[11px]">{suggestedFilename}</code> دانلود شده را داخل فولدر ماکروهای مدل (<code className="text-slate-400 font-mono text-[11px]">macros/modeling</code>) قرار دهید یا کد را در ادیتور پیست کنید.</>
              ) : (
                <>Place the downloaded <code className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-200 font-mono text-[11px]">{suggestedFilename}</code> into your model's <code className="text-slate-400 font-mono text-[11px]">macros/modeling</code> directory or paste into the macro editor.</>
              )}
            </div>
          </li>

          <li className="flex items-start gap-2">
            <span className="w-4.5 h-4.5 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">۳</span>
            <div>
              {isFa ? (
                <>ماکرو را اجرا کرده و به ترتیب ستون و تیر را با ماوس در مدل سه‌بعدی انتخاب کنید تا تمام قطعات، ورق‌ها، لچکی‌ها، پیچ‌ها و جوش‌ها به صورت خودکار ترسیم شوند.</>
              ) : (
                <>Execute the macro and pick the Column and Beam parts consecutively; plates, stiffeners, bolts, and welds will be automatically modeled in 3D.</>
              )}
            </div>
          </li>
        </ol>
      </div>

      {/* Code Modal */}
      <TeklaMacroModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        lang={lang}
      />
    </div>
  );
};

export default TeklaAutomationCard;
