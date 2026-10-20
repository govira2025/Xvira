import React, { useState, useMemo } from 'react';
import { 
  X, Download, Copy, Check, Terminal, FileCode2, 
  ExternalLink, Layers, Info, ShieldCheck, Sparkles, AlertCircle 
} from 'lucide-react';
import { Language } from '../types';
import { useAppStore } from '../store';
import { useProjectConnectionsStore } from '../core/store/projectConnectionsStore';
import { generateTeklaMacro, downloadTeklaMacro } from '../core/cad/teklaMacroGenerator';
import { SectionHelpButton } from './common/SectionHelpButton';

interface TeklaMacroModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang?: Language;
}

export const TeklaMacroModal: React.FC<TeklaMacroModalProps> = ({
  isOpen,
  onClose,
  lang: propLang
}) => {
  const storeLang = useAppStore(state => state.lang) || 'fa';
  const lang = propLang || storeLang;
  const isFa = lang === 'fa';
  const isRTL = lang === 'fa' || lang === 'ar';

  const appState = useAppStore();
  const { activeConnectionId, connections } = useProjectConnectionsStore();
  const [copied, setCopied] = useState(false);

  // Active connection to export
  const activeConn = connections.find(c => c.id === activeConnectionId) || appState;

  // Generate C# Code
  const csharpCode = useMemo(() => {
    if (!isOpen) return '';
    return generateTeklaMacro(activeConn, appState.projectMetadata);
  }, [isOpen, activeConn, appState.projectMetadata]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(csharpCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy', err);
    }
  };

  const handleDownload = () => {
    downloadTeklaMacro(activeConn, appState.projectMetadata);
  };

  const cat = (activeConn as any).connectionCategory || (activeConn as any).inputs?.connectionCategory;
  const momType = (activeConn as any).momentConnectionType || (activeConn as any).inputs?.momentConnectionType;
  const fam = (activeConn as any).connectionFamily || (activeConn as any).inputs?.connectionFamily;

  let connTypeTitle = '';
  if (cat === 'moment') {
    if (momType === 'RBS' || fam === 'rbs') {
      connTypeTitle = isFa ? 'اتصال لرزه‌ای مقطع کاهش‌یافته تیر (AISC 358 RBS Dog-Bone)' : 'AISC 358 RBS Dog-Bone Seismic Connection';
    } else if (momType === 'WUF-W') {
      connTypeTitle = isFa ? 'اتصال تمام‌جوشی فلنج بدون تقویت (AISC 358 WUF-W)' : 'AISC 358 WUF-W Welded Moment Connection';
    } else if (momType === 'BFP') {
      connTypeTitle = isFa ? 'اتصال لنگربَر ورق بال پیچی (AISC 358 BFP)' : 'AISC 358 BFP Bolted Flange Plate';
    } else {
      connTypeTitle = isFa ? 'اتصال صلب ورق سرتیر فلنجی (Bolted Moment End-Plate)' : 'Bolted Moment End-Plate';
    }
  } else if (cat === 'base_plate') {
    connTypeTitle = isFa ? 'صفحه ستون و میل‌مهارها (Column Base Plate)' : 'Column Base Plate';
  } else if (cat === 'bracing_gusset') {
    connTypeTitle = isFa ? 'اتصال گاست بادبند UFM (Bracing Gusset Plate)' : 'Bracing Gusset Plate';
  } else if (cat === 'member_splice') {
    connTypeTitle = isFa ? 'اتصال وصله تیر یا ستون (Member Splice)' : 'Member Splice';
  } else {
    connTypeTitle = isFa ? 'اتصال برشی جان تیر (Shear Connection)' : 'Shear Connection';
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden"
        dir={isRTL ? 'rtl' : 'ltr'}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-white text-sm">
                  {isFa ? 'ماژول تولید اسکریپت ماکروی Tekla Structures (C#)' : 'Tekla Open API C# Macro Generator'}
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  Open API
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {connTypeTitle} • {isFa ? 'تولید خودکار کد سیشارپ جهت شاپ‌دراوینگ سه‌بعدی در تکلا' : 'Auto-generated C# script for 3D Tekla modeling'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <SectionHelpButton sectionKey="tekla_cad" lang={lang} variant="pill" />
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Step-by-Step Instructions Banner */}
        <div className="px-6 py-3 bg-slate-950/40 border-b border-slate-800 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="flex items-start gap-2 p-2.5 rounded-lg bg-slate-800/50 border border-slate-700/50">
              <span className="w-5 h-5 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">1</span>
              <div>
                <strong className="text-slate-200 block">{isFa ? 'دانلود یا کپی اسکریپت' : 'Download or Copy Script'}</strong>
                <span className="text-[11px] text-slate-400">{isFa ? 'فایل .cs را با دکمه پایین دانلود نمایید.' : 'Download the .cs file.'}</span>
              </div>
            </div>

            <div className="flex items-start gap-2 p-2.5 rounded-lg bg-slate-800/50 border border-slate-700/50">
              <span className="w-5 h-5 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">2</span>
              <div>
                <strong className="text-slate-200 block">{isFa ? 'انتقال به پوشه تکلا' : 'Move to Tekla Folder'}</strong>
                <span className="text-[11px] text-slate-400">{isFa ? 'در پوشه macros/modeling مدل کپی کنید.' : 'Save to model macros/modeling dir.'}</span>
              </div>
            </div>

            <div className="flex items-start gap-2 p-2.5 rounded-lg bg-slate-800/50 border border-slate-700/50">
              <span className="w-5 h-5 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">3</span>
              <div>
                <strong className="text-slate-200 block">{isFa ? 'اجرا و انتخاب ستون/تیر' : 'Run Macro (Ctrl+F)'}</strong>
                <span className="text-[11px] text-slate-400">{isFa ? 'ماکرو را اجرا کرده و ستون و تیر را کلیک کنید.' : 'Run macro, pick column then beam.'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Code Preview Area */}
        <div className="flex-1 overflow-hidden p-6 flex flex-col min-h-[300px]">
          <div className="flex items-center justify-between pb-2 text-xs text-slate-400 font-mono">
            <span>Xvira_Tekla_Connection_Macro.cs (Tekla Structures C#)</span>
            <span>UTF-8 • {csharpCode.split('\n').length} {isFa ? 'خط کد' : 'lines'}</span>
          </div>

          <div className="flex-1 bg-slate-950 rounded-xl border border-slate-800 p-4 font-mono text-[11px] leading-relaxed text-slate-300 overflow-auto select-text shadow-inner">
            <pre className="whitespace-pre">{csharpCode}</pre>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-6 py-4 border-t border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>{isFa ? 'سازگار با Tekla Structures 2018 تا 2025+ و کامپایلر Roslyn' : 'Compatible with Tekla Structures 2018-2025+'}</span>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              onClick={handleCopy}
              className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer border ${
                copied
                  ? 'bg-emerald-600 text-white border-emerald-500'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
              }`}
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? (isFa ? 'کپی شد!' : 'Copied!') : (isFa ? 'کپی کد سی‌شارپ' : 'Copy C# Code')}</span>
            </button>

            <button
              onClick={handleDownload}
              className="flex-1 sm:flex-none px-5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 active:scale-95 text-white transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-blue-600/20"
            >
              <Download className="w-4 h-4" />
              <span>{isFa ? 'دانلود فایل ماکرو (.cs)' : 'Download Tekla Macro (.cs)'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeklaMacroModal;
