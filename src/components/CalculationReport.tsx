import { useAppStore } from '../store';
import React, { useState, useMemo } from 'react';
import { CalcResult, CalcInput, Language } from '../types';
import { materials, electrodes } from '../data';
import { BlockMath } from 'react-katex';
import 'katex/dist/katex.min.css';
import { 
  CheckCircle, XCircle, Lightbulb, BookOpen, Download, Loader2, Check, X, 
  CheckCircle2, Building, Stamp, Calendar, User, FileText, Edit2, Compass, 
  Activity, QrCode, Smartphone, Layers, Printer 
} from 'lucide-react';
import { calculateJointRotationalStiffness } from '../utils/stiffnessCalculator';
import { generateFieldInspectionUrl } from '../utils/projectShare';
import { QRCodeSVG } from 'qrcode.react';
import { FieldShareModal } from './FieldShareModal';
import { ConnectionScheduleSheet } from './schedule/ConnectionScheduleSheet';
import { useProjectConnectionsStore } from '../core/store/projectConnectionsStore';
import { t } from '../locales';
import ConnectionSpecs from './ConnectionSpecs';
import { DigitalVerificationStamp } from './security/DigitalVerificationStamp';
import ConnectionDetailing from './ConnectionDetailing';
import Connection2D from './Connection2D';
import { Logo } from './Logo';
import { loadXviraPreferences } from './SettingsModal';
import { getDesignCodeDefinition } from '../core/database/ConnectionDesignCodes';
import { SectionHelpButton } from './common/SectionHelpButton';


// INBC Mapper Function
const mapToINBC = (text: string, lang: Language) => {
  if (!text) return text;
  let t = text;
  
  // Base replacements
  t = t.replace(/AISC 360-16/g, lang === 'fa' ? 'مبحث دهم' : 'INBC 10');
  t = t.replace(/AISC 360/g, lang === 'fa' ? 'مبحث دهم' : 'INBC 10');
  t = t.replace(/AISC 341-16/g, lang === 'fa' ? 'مبحث دهم (لرزه‌ای)' : 'INBC 10 (Seismic)');
  t = t.replace(/AISC 341/g, lang === 'fa' ? 'مبحث دهم (لرزه‌ای)' : 'INBC 10 (Seismic)');
  t = t.replace(/AISC 358-16/g, lang === 'fa' ? 'مبحث دهم (اتصالات)' : 'INBC 10 (Connections)');
  t = t.replace(/AISC 358/g, lang === 'fa' ? 'مبحث دهم (اتصالات)' : 'INBC 10 (Connections)');
  t = t.replace(/AISC Manual Part 9/gi, lang === 'fa' ? 'مبحث دهم (طراحی اتصالات)' : 'INBC 10 (Design of Connections)');
  t = t.replace(/AISC DG4/g, 'INBC 10');
  
  // Chapter mappings
  t = t.replace(/J10\.1/g, '10-2-9-8-1');
  t = t.replace(/J10\.2/g, '10-2-9-8-2');
  t = t.replace(/J10\.6/g, '10-2-9-8-6');
  t = t.replace(/J10/g, '10-2-9-8');
  
  t = t.replace(/J2\.2b/g, '10-2-9-1-2');
  t = t.replace(/J2\.2/g, '10-2-9-1-2');
  t = t.replace(/J2\.4/g, '10-2-9-1-4');
  t = t.replace(/J2/g, '10-2-9-1');
  
  t = t.replace(/J3\.3/g, '10-2-9-2-3');
  t = t.replace(/J3\.4/g, '10-2-9-2-4');
  t = t.replace(/J3\.5/g, '10-2-9-2-5');
  t = t.replace(/J3\.6/g, '10-2-9-2-6');
  t = t.replace(/J3\.10/g, '10-2-9-2-10');
  t = t.replace(/J3/g, '10-2-9-2');
  
  t = t.replace(/J4\.2/g, '10-2-9-3-2');
  t = t.replace(/J4\.3/g, '10-2-9-3-3');
  t = t.replace(/J4/g, '10-2-9-3');
  
  t = t.replace(/G2\.1/g, '10-2-6-2-1');
  t = t.replace(/G2/g, '10-2-6-2');

  return t;
};

interface Props {
  result: CalcResult | null;
  input: CalcInput;
  lang: Language;
  hideTopBar?: boolean;
  connectionMark?: string;
  connectionName?: string;
  includeScheduleSheetOverride?: boolean;
}

export default function CalculationReport({ 
  result, 
  input, 
  lang,
  hideTopBar = false,
  connectionMark,
  connectionName,
  includeScheduleSheetOverride
}: Props) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [internalIncludeSchedule, setInternalIncludeSchedule] = useState(true);
  const includeScheduleSheet = includeScheduleSheetOverride !== undefined ? includeScheduleSheetOverride : internalIncludeSchedule;
  const setIncludeScheduleSheet = setInternalIncludeSchedule;
  const colors = useAppStore(state => state.colors);
  const projectMetadata = useAppStore(state => state.projectMetadata);
  const setShowProjectModal = useAppStore(state => state.setShowProjectModal);
  const connectionsCount = useProjectConnectionsStore(state => state.connections.length);
  const { shearForce, momentForce, materialId, electrodeId, boltStandard, boltGrade, fasteningMethod, connectionCategory } = input;
  const applyCode = (text: string) => input.designCode === 'INBC' ? mapToINBC(text, lang) : text;
  const preferences = useMemo(() => loadXviraPreferences(), []);

  const fieldInspectionUrl = useMemo(() => {
    return generateFieldInspectionUrl(input, projectMetadata);
  }, [input, projectMetadata]);

  const stiffnessData = React.useMemo(() => {
    return calculateJointRotationalStiffness(input);
  }, [input]);

  const handlePrintOrSavePDF = () => {
    const element = document.getElementById('print-area');
    const header = element?.querySelector('.print-header');
    if (header) header.classList.remove('hidden');
    window.print();
  };

  const handlePrint = async () => {
    // Standard high-fidelity native print/save as PDF (bypasses CORS/html2canvas freezing)
    handlePrintOrSavePDF();
  };

  if (!result || !result.steps) {
    return (
      <div className="flex h-full items-center justify-center text-slate-400 p-8 text-center bg-slate-50/50 rounded-xl border border-slate-200 border-dashed">
        <p>{t('clickCalculate', lang)}</p>
      </div>
    );
  }

  return (
    <div className="w-full bg-white flex flex-col">
      {!hideTopBar && (
        <div className="sticky top-0 bg-slate-50/90 backdrop-blur border-b border-slate-200 p-4 z-10 flex justify-between items-center shrink-0">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-emerald-600" />
            {t('engineeringReport', lang)}
          </h3>
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setShowQrModal(true)}
              className="text-xs px-3 py-2 bg-[#d6b659]/15 hover:bg-[#d6b659]/25 border border-[#d6b659]/50 rounded-md transition-colors font-bold text-[#8C7326] flex items-center gap-1.5 shadow-xs"
              title={lang === 'fa' ? 'نمایش QR Code نظارت کارگاهی' : 'Show Field Verification QR Code'}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>{lang === 'fa' ? 'QR نظارت کارگاهی' : 'Field QR'}</span>
            </button>
            {connectionsCount > 0 && (
              <button
                onClick={() => setIncludeScheduleSheet(prev => !prev)}
                className={`text-xs px-3 py-2 border rounded-md transition-colors font-bold flex items-center gap-1.5 shadow-xs ${
                  includeScheduleSheet 
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-900' 
                    : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-500'
                }`}
                title={lang === 'fa' ? 'نمایش / عدم نمایش شیت تیپ‌بندی و متره اتصالات در دفترچه محاسبات' : 'Toggle Connection Schedule Sheet in Report'}
              >
                <Layers className="w-3.5 h-3.5 text-amber-600" />
                <span>{lang === 'fa' ? 'شیت تیپ‌بندی و متره' : 'Schedule Sheet'}</span>
                <span className={`text-[10px] px-1 rounded ${includeScheduleSheet ? 'bg-amber-500/20 text-amber-800' : 'bg-slate-200 text-slate-600'}`}>
                  {includeScheduleSheet ? (lang === 'fa' ? 'فعال' : 'ON') : (lang === 'fa' ? 'خاموش' : 'OFF')}
                </span>
              </button>
            )}
            <SectionHelpButton sectionKey="calc_report" lang={lang} variant="pill" />
            <button
              onClick={() => setShowProjectModal(true)}
              className="text-xs px-3 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md transition-colors font-bold text-slate-700 flex items-center gap-1.5 shadow-xs"
              title={lang === 'fa' ? 'تنظیمات مشخصات پروژه و سربرگ' : 'Project Info & Title Block'}
            >
              <Building className="w-3.5 h-3.5 text-[#8C7326]" />
              <span>{lang === 'fa' ? 'مشخصات سربرگ پروژه' : 'Project Header'}</span>
            </button>
            <button 
              className="text-sm px-4 py-2 bg-slate-800 border border-slate-700 rounded-md hover:bg-slate-700 transition-colors font-medium text-white flex items-center gap-2 shadow-sm cursor-pointer"
              onClick={handlePrintOrSavePDF}
              title={lang === 'fa' ? 'چاپ استاندارد یا ذخیره به صورت PDF مهندسی' : 'Print or Save as Engineering PDF'}
            >
              <Printer className="w-4 h-4 text-emerald-400" />
              <span>{lang === 'fa' ? 'چاپ / ذخیره PDF' : 'Print / Save PDF'}</span>
            </button>
          </div>
        </div>
      )}

      <div className="p-6 space-y-8" id="print-area">
        {/* Cover Page / Header for PDF */}
        <div className="print-header hidden mb-6" style={{ pageBreakAfter: 'avoid' }}>
          <div className="flex justify-between items-start border-b-4 border-slate-900 pb-4 mb-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl flex items-center justify-center shadow-md bg-linear-to-b from-[#b59948] via-[#d6b659] to-[#8C7326] p-1.5">
                <Logo className="w-full h-full" />
              </div>
              <div>
                <h1 className="text-3xl font-extrabold text-[#333333] tracking-tight uppercase flex items-center gap-2">
                  <span>Xvira</span>
                  <span className="text-[#8C7326] font-bold">PRO</span>
                  <span className="text-xs font-mono font-bold bg-amber-500/20 text-amber-700 border border-amber-500/30 px-1.5 py-0.5 rounded">
                    v4.3
                  </span>
                </h1>
                <h2 className="text-xs text-slate-500 font-bold tracking-widest uppercase mt-0.5 flex items-center gap-1.5">
                  <span>{t('engineeringReport', lang)}</span>
                  <span className="w-1 h-1 rounded-full bg-slate-400 inline-block" />
                  <span>Steel Connection Design</span>
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-end text-xs text-slate-600 font-mono">
                <div>{projectMetadata.date || new Date().toLocaleDateString('fa-IR')}</div>
                <div className="font-bold text-slate-800 mt-1">{projectMetadata.dossierNumber || 'ENG-1403-9821'}</div>
              </div>

              {/* Dedicated QR Code in top corner of PDF first page */}
              {preferences.autoEmbedQrCode && (
                <div className="flex flex-col items-center bg-white p-1.5 rounded-lg border border-slate-300 shadow-xs shrink-0">
                  <QRCodeSVG
                    value={fieldInspectionUrl}
                    size={58}
                    level="M"
                    fgColor="#0f172a"
                    bgColor="#ffffff"
                  />
                  <span className="text-[7px] font-black text-slate-800 mt-1 uppercase tracking-tighter text-center">
                    {lang === 'fa' ? 'نظارت کارگاهی' : 'Field Verify'}
                  </span>
                  <span className="text-[6px] font-mono text-slate-500">Scan QR</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Formal Engineering Title Block (Displayed in both web report and PDF print) */}
        <div className="border-2 border-slate-800 rounded-xl overflow-hidden bg-slate-50/70 text-slate-900 shadow-xs mb-6" dir={lang === 'fa' ? 'rtl' : 'ltr'}>
          <div className="bg-slate-900 text-white px-4 py-2.5 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-[#d6b659] p-1 flex items-center justify-center">
                <Logo className="w-full h-full text-slate-950" />
              </div>
              <div className="flex items-center gap-2 text-xs flex-wrap">
                <span className="font-extrabold text-sm tracking-wide text-white">Xvira PRO</span>
                <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-400/15 border border-amber-400/30 px-1 py-0.2 rounded">v4.3</span>
                <span className="text-slate-400">|</span>
                <span className="text-slate-300 font-bold">{lang === 'fa' ? 'دفترچه محاسبات فنی اتصال فولادی' : 'Steel Joint Calculation Report'}</span>
                {connectionMark && (
                  <span className="text-xs font-mono font-black text-amber-300 bg-amber-500/25 border border-amber-400/50 px-2 py-0.5 rounded-md">
                    {connectionMark} {connectionName ? `• ${connectionName}` : ''}
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowQrModal(true)}
                className="text-[11px] text-[#F4E2A6] hover:underline flex items-center gap-1 font-bold no-print"
              >
                <QrCode className="w-3 h-3" />
                <span>{lang === 'fa' ? 'کد نظارت زنده' : 'Live Field QR'}</span>
              </button>
              <button
                onClick={() => setShowProjectModal(true)}
                className="text-[11px] text-[#F4E2A6] hover:underline flex items-center gap-1 font-bold no-print"
              >
                <Edit2 className="w-3 h-3" />
                <span>{lang === 'fa' ? 'ویرایش مشخصات سربرگ' : 'Edit Header'}</span>
              </button>
            </div>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-y divide-slate-300 text-xs">
            <div className="p-3">
              <div className="text-[10px] text-slate-500 font-bold uppercase">{lang === 'fa' ? 'نام پروژه:' : 'Project Name:'}</div>
              <div className="font-extrabold text-slate-900 mt-0.5 truncate" title={projectMetadata.projectName}>{projectMetadata.projectName || '—'}</div>
            </div>
            <div className="p-3">
              <div className="text-[10px] text-slate-500 font-bold uppercase">{lang === 'fa' ? 'شماره پرونده / پروانه:' : 'Dossier / License No.:'}</div>
              <div className="font-extrabold font-mono text-slate-900 mt-0.5">{projectMetadata.dossierNumber || '—'}</div>
            </div>
            <div className="p-3">
              <div className="text-[10px] text-slate-500 font-bold uppercase">{lang === 'fa' ? 'کارفرما / مالک:' : 'Client / Owner:'}</div>
              <div className="font-extrabold text-slate-900 mt-0.5 truncate" title={projectMetadata.clientName}>{projectMetadata.clientName || '—'}</div>
            </div>
            <div className="p-3">
              <div className="text-[10px] text-slate-500 font-bold uppercase">{lang === 'fa' ? 'تاریخ تهیه:' : 'Date:'}</div>
              <div className="font-extrabold font-mono text-slate-900 mt-0.5">{projectMetadata.date || new Date().toLocaleDateString('fa-IR')}</div>
            </div>
            <div className="p-3">
              <div className="text-[10px] text-slate-500 font-bold uppercase">{lang === 'fa' ? 'مهندس محاسب سازه:' : 'Structural Engineer:'}</div>
              <div className="font-extrabold text-slate-900 mt-0.5 truncate" title={projectMetadata.engineerName}>{projectMetadata.engineerName || '—'}</div>
            </div>
            <div className="p-3">
              <div className="text-[10px] text-slate-500 font-bold uppercase">{lang === 'fa' ? 'مهندس ناظر / کنترلر:' : 'Checker / Reviewer:'}</div>
              <div className="font-extrabold text-slate-900 mt-0.5 truncate" title={projectMetadata.checkerName}>{projectMetadata.checkerName || '—'}</div>
            </div>
            <div className="p-3">
              <div className="text-[10px] text-slate-500 font-bold uppercase">{lang === 'fa' ? 'آیین‌نامه طراحی:' : 'Standard:'}</div>
              <div className="font-extrabold font-mono text-slate-900 mt-0.5">
                {(() => {
                  const def = getDesignCodeDefinition(input.designCode);
                  return `${def.codeTitle} (${lang === 'fa' ? def.countryFa : def.countryEn})`;
                })()}
              </div>
            </div>
            <div className="p-3">
              <div className="text-[10px] text-slate-500 font-bold uppercase">{lang === 'fa' ? 'نوع اتصال:' : 'Connection Type:'}</div>
              <div className="font-extrabold text-slate-900 mt-0.5">
                {input.connectionCategory === 'moment' 
                  ? `گیردار (${input.momentConnectionType})` 
                  : input.connectionCategory === 'base_plate'
                  ? (lang === 'fa' ? 'کف‌ستون و میل‌مهارها (Base Plate)' : 'Column Base Plate & Anchors')
                  : `ساده برشی (${input.connectionFamily})`}
              </div>
            </div>
          </div>

          {/* Integrated Field Verification Bar in Title Block */}
          <div className="p-2.5 bg-slate-100/90 border-t border-slate-300 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <div className="p-1 bg-white rounded-md border border-slate-300 shadow-2xs shrink-0">
                <QRCodeSVG
                  value={fieldInspectionUrl}
                  size={46}
                  level="M"
                  fgColor="#0f172a"
                  bgColor="#ffffff"
                />
              </div>
              <div>
                <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
                  <span>{lang === 'fa' ? 'بارکد نظارت و انطباق کارگاهی (Live Field Verification QR)' : 'Live Field Verification QR Code'}</span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  {lang === 'fa' ? 'اسکن جهت رویت مشخصات قطعات، گرید پیچ‌ها و نقشه تعاملی در تلفن همراه مهندس ناظر' : 'Scan to inspect live dimensions, bolt grades, and interactive 2D drawing on site'}
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowQrModal(true)}
              className="no-print text-[11px] font-bold px-2.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg text-slate-700 flex items-center gap-1.5 shadow-2xs shrink-0 transition-colors"
            >
              <QrCode className="w-3.5 h-3.5 text-[#8C7326]" />
              <span>{lang === 'fa' ? 'اشتراک QR' : 'Share QR'}</span>
            </button>
          </div>

          {projectMetadata.notes && (
            <div className="p-2.5 bg-slate-100 border-t border-slate-300 text-[11px] text-slate-600 flex items-center gap-2">
              <span className="font-bold text-slate-700 shrink-0">{lang === 'fa' ? 'فرضیات فنی:' : 'Notes:'}</span>
              <span>{projectMetadata.notes}</span>
            </div>
          )}
        </div>

        {/* Project-Wide Connection Schedule & MTO Sheet (Printed at start of PDF report) */}
        {includeScheduleSheet && (
          <ConnectionScheduleSheet lang={lang} />
        )}

        {/* Live Vector CAD Drawing (Rendered on Page 1/2 of calculation report) */}
        <div 
          className="border-2 border-slate-700 rounded-xl overflow-hidden shadow-sm bg-white mb-6"
          style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}
        >
          <div className="bg-slate-900 text-white px-4 py-2 flex items-center justify-between text-xs font-bold">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              {lang === 'fa' ? 'نقشه وکتور مقیاس‌دار دوبعدی اتصال (Live CAD Drawing)' : 'Live Vector 2D Engineering Connection Drawing'}
            </span>
            <span className="text-[11px] text-slate-400 font-mono">
              AISC 360-16 / INBC 10
            </span>
          </div>
          <div style={{ height: '380px', position: 'relative' }}>
            <Connection2D input={input} lang={lang} colors={colors} result={result} />
          </div>
        </div>

        {/* ROW 2: Calculation Control */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-300 overflow-hidden flex flex-col xl:flex-row mb-8">
          {/* Summary & Applied Loads */}
          <div className="w-full xl:w-1/3 bg-slate-50 border-b xl:border-b-0 xl:border-e border-slate-200 p-6 flex flex-col gap-8 shrink-0">
            {/* Design Summary Ring */}
            <div className={`border rounded-2xl p-6 shadow-sm relative overflow-hidden transition-all duration-300 ${result.isPass ? 'bg-white border-emerald-200 shadow-emerald-100/50' : 'bg-white border-rose-200 shadow-rose-100/50'}`}>
              <div className={`absolute -top-12 -end-12 w-32 h-32 rounded-full blur-3xl opacity-20 ${result.isPass ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
              
              <h3 className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-4 tracking-widest relative z-10">{t('designSummary', lang)}</h3>
              <div className="flex items-center justify-between relative z-10">
                <div>
                  <div className={`text-5xl font-bold font-mono tracking-tight ${result.isPass ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {result.utilization.toFixed(2)}
                  </div>
                  <div className="text-[11px] uppercase font-bold text-slate-400 tracking-widest mt-2">
                    {t('utilizationRatio', lang)}
                  </div>
                </div>
                
                <div className="w-20 h-20 relative flex items-center justify-center">
                  <svg viewBox="0 0 36 36" className="w-full h-full transform -rotate-90">
                    <circle cx="18" cy="18" r="15" fill="none" className="stroke-slate-100" strokeWidth="3"></circle>
                    <circle 
                      cx="18" cy="18" r="15" fill="none" 
                      className={`${result.isPass ? 'stroke-emerald-500' : 'stroke-rose-500'} transition-all duration-1000 ease-out`}
                      strokeWidth="3" 
                      strokeDasharray={`${Math.min(result.utilization * 100, 100)}, 100`} 
                      strokeLinecap="round"
                    ></circle>
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    {result.isPass ? <Check className="w-6 h-6 text-emerald-500" /> : <X className="w-6 h-6 text-rose-500" />}
                  </div>
                </div>
              </div>
            </div>

            {/* Applied Loads Table */}
            <div>
              <h3 className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-3 tracking-wider">{t('appliedLoads', lang)}</h3>
              <table className="w-full text-sm">
                <tbody>
                  {connectionCategory === 'base_plate' ? (
                    <>
                      <tr className="border-b border-slate-200">
                        <td className="py-1.5 text-slate-500">{lang === 'fa' ? 'بار محوری (Pu)' : 'Axial Demand (Pu)'}</td>
                        <td className="py-1.5 font-mono text-end font-medium">{input.axialForce || 0} kN</td>
                      </tr>
                      <tr className="border-b border-slate-200">
                        <td className="py-1.5 text-slate-500">{lang === 'fa' ? 'لنگر محور قوی (Mux)' : 'Strong Moment (Mux)'}</td>
                        <td className="py-1.5 font-mono text-end font-medium">{momentForce} kN.m</td>
                      </tr>
                      <tr className="border-b border-slate-200">
                        <td className="py-1.5 text-slate-500">{lang === 'fa' ? 'لنگر محور ضعیف (Muy)' : 'Weak Moment (Muy)'}</td>
                        <td className="py-1.5 font-mono text-end font-medium">{input.basePlateMomentY || 0} kN.m</td>
                      </tr>
                      <tr className="border-b border-slate-200">
                        <td className="py-1.5 text-slate-500">{t('shearForce', lang)} (Vu)</td>
                        <td className="py-1.5 font-mono text-end font-medium">{shearForce} kN</td>
                      </tr>
                      <tr className="border-b border-slate-200">
                        <td className="py-1.5 text-slate-500">{lang === 'fa' ? 'مقاومت بتن فونداسیون' : 'Concrete fc\''}</td>
                        <td className="py-1.5 font-mono text-end font-medium">{input.basePlateConcreteFc || 25} MPa</td>
                      </tr>
                      <tr className="border-b border-slate-200">
                        <td className="py-1.5 text-slate-500">{lang === 'fa' ? 'ابعاد صفحه ستون' : 'Base Plate'}</td>
                        <td className="py-1.5 font-mono text-end font-medium">PL {input.basePlateB}x{input.basePlateN}x{input.basePlateTp} mm</td>
                      </tr>
                      <tr className="border-b border-slate-200">
                        <td className="py-1.5 text-slate-500">{lang === 'fa' ? 'مشخصات میل‌مهارها' : 'Anchor Bolts'}</td>
                        <td className="py-1.5 font-mono text-end font-medium">{input.anchorBoltCount}x M{input.anchorBoltDiameter} ({input.anchorBoltGrade})</td>
                      </tr>
                    </>
                  ) : (
                    <>
                      <tr className="border-b border-slate-200">
                        <td className="py-2 text-slate-500">{t('shearForce', lang)}</td>
                        <td className="py-2 font-mono text-end font-medium">{shearForce} kN</td>
                      </tr>
                      {connectionCategory === 'moment' && (
                      <tr className="border-b border-slate-200">
                        <td className="py-2 text-slate-500">{t('momentForce', lang)}</td>
                        <td className="py-2 font-mono text-end font-medium">{momentForce} kN.m</td>
                      </tr>
                      )}
                      <tr className="border-b border-slate-200">
                        <td className="py-2 text-slate-500">{t('materialFu', lang)}</td>
                        <td className="py-2 font-mono text-end font-medium">{materials.find(m => m.id === materialId)?.fu} MPa</td>
                      </tr>
                      {fasteningMethod === 'bolted' ? (
                        <tr className="border-b border-slate-200">
                          <td className="py-2 text-slate-500">{t('boltSpec', lang)}</td>
                          <td className="py-2 font-mono text-end font-medium">{boltStandard} Gr {boltGrade}</td>
                        </tr>
                      ) : (
                        <tr className="border-b border-slate-200">
                          <td className="py-2 text-slate-500">{t('electrodeSpec', lang)}</td>
                          <td className="py-2 font-mono text-end font-medium">{electrodes.find(e => e.id === electrodeId)?.name}</td>
                        </tr>
                      )}
                    </>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Design Checks List */}
          <div className="flex-1 p-6 flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-blue-500" />
                {t('results', lang)}
              </h2>
              {result.isPass ? (
                <span className="text-[11px] bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full font-bold uppercase border border-emerald-200 tracking-widest">{t('passed', lang)}</span>
              ) : (
                <span className="text-[11px] bg-rose-100 text-rose-700 px-3 py-1 rounded-full font-bold uppercase border border-rose-200 tracking-widest">{t('failed', lang)}</span>
              )}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
              {result.messages.map((msg, idx) => {
                const capacityStr = msg.text.match(/phi\*Rn = ([\d.]+) kN/)?.[1] || "0";
                const capacity = parseFloat(capacityStr);
                const vuStr = msg.text.match(/Vu = ([\d.]+) kN/)?.[1] || shearForce.toString();
                const vu = parseFloat(vuStr);
                const ratio = capacity > 0 ? (vu / capacity) : 0;
                const ratioPercent = Math.min(ratio * 100, 100);
                
                const checkTitles: Record<string, Partial<Record<Language, string>>> = {
                  max_shear: { fa: 'حداکثر برش جان تیر', en: 'Maximum Beam Web Shear', tr: 'Maksimum Kiriş Gövdesi Kesmesi', ar: 'أقصى قص لجذع الجائز', ur: 'بیم ویب کی زیادہ سے زیادہ قینچی', hi: 'अधिकतम बीम वेब कर्तन', ru: 'Максимальный сдвиг стенки балки', hy: 'Հեծանի պատի առավելագույն կտրում' },
                  protrusion: { fa: 'کنترل بیرون‌زدگی نبشی', en: 'Angle Protrusion Check', tr: 'Köşebent Çıkıntı Kontrolü', ar: 'فحص بروز الزاوية', ur: 'اینگل کے باہر نکلنے کی جانچ', hi: 'कोण उभार जाँच', ru: 'Проверка выступания уголков', hy: 'Անկյունակի ցցվածության ստուգում' },
                  angle_shear_yield: { fa: 'ظرفیت تسلیم برشی نبشی', en: 'Angle Shear Yielding', tr: 'Köşebent Kesme Akması', ar: 'خضوع القص للزاوية', ur: 'اینگل کی قینچی ییلڈنگ', hi: 'कोण कर्तन पराभव', ru: 'Сдвиговая текучесть уголка', hy: 'Անկյունակի կտրման հոսունություն' },
                  geom: { fa: 'کنترل‌های هندسی و ابعادی', en: 'Geometric & Dimensional Checks', tr: 'Geometrik Kontroller', ar: 'الفحوصات الهندسية والأبعاد', ur: 'جیومیٹرک اور ابعادی چیکس', hi: 'ज्यामितीय और आयामी जाँच', ru: 'Геометрические проверки и расстановка', hy: 'Երկրաչափական և չափսային ստուգումներ' },
                  bolt_shear: { fa: 'ظرفیت برشی پیچ‌ها', en: 'Bolt Shear Capacity', tr: 'Cıvata Kesme Kapasitesi', ar: 'سعة قص المسامير', ur: 'بولٹ کی قینچی صلاحیت', hi: 'बोल्ट कर्तन क्षमता', ru: 'Несущая способность болтов на срез', hy: 'Հեղյուսի կտրման կրողունակություն' },
                  angle_bearing: { fa: 'ظرفیت اتکایی نبشی', en: 'Angle Bearing Capacity', tr: 'Köşebent Ezilme Kapasitesi', ar: 'سعة ارتكاز الزاوية', ur: 'اینگل کی بیئرنگ صلاحیت', hi: 'एंगल बेयरिंग क्षमता', ru: 'Несущая способность уголка на смятие', hy: 'Անկյունակի հենման կրողունակություն' },
                  beam_bearing: { fa: 'ظرفیت اتکایی جان تیر', en: 'Beam Web Bearing Capacity', tr: 'Kiriş Gövdesi Ezilme Kapasitesi', ar: 'سعة ارتكاز جذع الجائز', ur: 'بیم ویب کی بیئرنگ صلاحیت', hi: 'बीम वेब बेयरिंग क्षमता', ru: 'Смятие стенки балки', hy: 'Հեծանի պատի հենման կրողունակություն' },
                  col_bearing: { fa: 'ظرفیت اتکایی بال ستون', en: 'Column Flange Bearing', tr: 'Kolon Başlığı Ezilme Kapasitesi', ar: 'سعة ارتكاز شفة العمود', ur: 'کالم فلانج بیئرنگ', hi: 'कॉलम निकला हुआ किनारा असर', ru: 'Смятие полки колонны', hy: 'Սյան գոտու հենման կրողունակություն' },
                  block_shear: { fa: 'ظرفیت بلوک برشی نبشی', en: 'Angle Block Shear', tr: 'Köşebent Blok Kesme', ar: 'سعة القص الكتلي للزاوية', ur: 'اینگل بلاک شیئر', hi: 'कोण ब्लॉक कर्तन', ru: 'Блочный сдвиг уголка', hy: 'Անկյունակի բլոկային կտրում' },
                  bw_block_shear: { fa: 'ظرفیت بلوک برشی جان تیر', en: 'Beam Web Block Shear', tr: 'Kiriş Gövdesi Blok Kesme', ar: 'سعة القص الكتلي لجذع الجائز', ur: 'بیم ویب بلاک شیئر', hi: 'बीम वेब ब्लॉक कर्तन', ru: 'Блочный сдвиг стенки балки', hy: 'Հեծանի պատի բլոկային կտրում' },
                  weld_size_limits: { fa: 'محدودیت بعد جوش', en: 'Weld Size Limits', tr: 'Kaynak Boyutu Limitleri', ar: 'حدود مقاس اللحام', ur: 'ویلڈ سائز کی حدود', hi: 'वेल्ड आकार सीमाएं', ru: 'Предельные размеры сварного шва', hy: 'Եռակցման կարի սահմանային չափսեր' },
                  weld_base_metal: { fa: 'کنترل فلز پایه جوش', en: 'Weld Base Metal Check', tr: 'Kaynak Esas Metal Kontrolü', ar: 'فحص المعدن الأساسي للحام', ur: 'ویلڈ بیس میٹل چیک', hi: 'वेल्ड बेस मेटल जाँच', ru: 'Прочность основного металла по линии сплавления', hy: 'Հիմնական մետաղի ստուգում' },
                  weld_beam_stress: { fa: 'تنش جوش به جان تیر', en: 'Weld Stress (Beam Web)', tr: 'Kiriş Gövdesi Kaynak Gerilmesi', ar: 'إجهاد لحام جذع الجائز', ur: 'بیم ویب پر ویلڈ تناؤ', hi: 'वेल्ड तनाव (बीम वेब)', ru: 'Напряжение в шве приварки к стенке', hy: 'Լարումներ հեծանի պատի զոդակարում' },
                  weld_col_stress: { fa: 'تنش جوش به ستون', en: 'Weld Stress (Column)', tr: 'Kolon Kaynak Gerilmesi', ar: 'إجهاد لحام العمود', ur: 'کالم پر ویلڈ تناؤ', hi: 'वेल्ड तनाव (कॉलम)', ru: 'Напряжение в шве приварки к полке колонны', hy: 'Լարումներ սյան զոդակարում' },
                  weld_return: { fa: 'طول برگشت جوش', en: 'Weld End Returns', tr: 'Kaynak Dönüş Uzunluğu', ar: 'طول ارتداد اللحام', ur: 'ویلڈ اینڈ ریٹرنز', hi: 'वेल्ड एंड रिटर्न', ru: 'Заварка концов сварного шва', hy: 'Զոդակարի վերադարձի երկարություն' },
                  seat_geom: { fa: 'ابعاد نبشی نشیمن', en: 'Seat Angle Dimensions', tr: 'Oturma Köşebenti Boyutları', ar: 'أبعاد نبشي الجلوس', ur: 'سیٹ اینگل کے طول و عرض', hi: 'सीट कोण आयाम', ru: 'Размеры опорного столика', hy: 'Նստեցման անկյունակի չափսեր' },
                  seat_bending: { fa: 'خمش بال افقی نشیمن', en: 'Seat Angle Flexure', tr: 'Oturma Köşebenti Eğilmesi', ar: 'انحناء نبشي الجلوس', ur: 'سیٹ اینگل فلیگژر', hi: 'सीट कोण बंकन', ru: 'Изгиб полки опорного столика', hy: 'Նստեցման անկյունակի ծռում' },
                  seat_shear: { fa: 'برش بال قائم نشیمن', en: 'Seat Angle Vertical Shear', tr: 'Oturma Köşebenti Kesmesi', ar: 'خضوع قص بال قائم نبشي الجلوس', ur: 'سیٹ اینگل عمودی قینچی', hi: 'सीट कोण ऊर्ध्वाधर कर्तन', ru: 'Вертикальный сдвиг столика', hy: 'Նստեցման անկյունակի ուղղաձիգ կտրում' },
                  beam_wly: { fa: 'تسلیم موضعی جان تیر (WLY)', en: 'Beam Web Local Yielding', tr: 'Kiriş Gövdesi Yerel Akması', ar: 'خضوع موضعي لجذع الجائز', ur: 'بیم ویب لوکل ییلڈنگ (WLY)', hi: 'बीम वेब स्थानीय पराभव (WLY)', ru: 'Местная текучесть стенки балки (WLY)', hy: 'Հեծանի պատի տեղային հոսունություն (WLY)' },
                  beam_wc: { fa: 'چروکیدگی جان تیر (WC)', en: 'Beam Web Crippling', tr: 'Kiriş Gövdesi Ezilmesi', ar: 'انبعاج موضعي لجذع الجائز', ur: 'بیم ویب کرپلنگ (WC)', hi: 'बीम वेब क्रिपलिंग (WC)', ru: 'Потеря устойчивости стенки балки (WC)', hy: 'Հեծանի պատի տեղային ծալքավորում (WC)' },
                  seat_weld: { fa: 'مقاومت جوش نبشی نشیمن', en: 'Seat Angle Weld Capacity', tr: 'Oturma Köşebenti Kaynak Kapasitesi', ar: 'سعة لحام نبشي الجلوس', ur: 'سیٹ اینگل ویلڈ کی صلاحیت', hi: 'सीट कोण वेल्ड क्षमता', ru: 'Прочность шва опорного столика', hy: 'Նստեցման անկյունակի զոդակարի կրողունակություն' },
                  top_angle: { fa: 'کنترل نبشی روسری (Top Angle)', en: 'Top Angle Stability', tr: 'Üst Köşebent Kontrolü', ar: 'فحص نبشي الرأسي', ur: 'ٹاپ اینگل استحکام', hi: 'शीर्ष कोण स्थिरता', ru: 'Устойчивость верхнего удерживающего уголка', hy: 'Վերին անկյունակի կայունություն' },
                  constructability_clearance: { fa: 'فضای آچارخوری و دسترسی بکس (Constructability)', en: 'Socket Wrench Clearance & Constructability', tr: 'Lokma Anahtar Açıklığı ve İmalat Kolaylığı', ar: 'خلوص مفتاح الربط وقابلية التنفيذ', ur: 'ساکٹ رنچ کلیئرنس اور تعمیراتی آسانی', hi: 'सॉकेट रिंच क्लीयरेंस और निर्माण क्षमता', ru: 'Зазор для затяжки гайковертом и технологичность', hy: 'Բանալիի հասանելիություն և կառուցելիություն' },
                  column_plates: { fa: 'ورق‌های تقویت ستون (پیوستگی/مضاعف)', en: 'Column Reinforcement (Continuity/Doubler)', tr: 'Kolon Takviye Plakaları', ar: 'ألواح تقوية العمود', ur: 'کالم کو مضبوط بنانے والی پلیٹس', hi: 'कॉलम सुदृढीकरण प्लेटें', ru: 'Усиление колонны (поясные и стенные планки)', hy: 'Սյան ուժեղացման թիթեղներ' },
                  bp_bearing: { fa: 'ظرفیت اتکایی بتن فونداسیون', en: 'Concrete Bearing Capacity', tr: 'Beton Ezilme Kapasitesi', ar: 'سعة ارتكاز الخرسانة', ur: 'کنکریٹ بیئرنگ کی صلاحیت', hi: 'कंक्रीट असर क्षमता', ru: 'Несущая способность бетона фундамента на смятие', hy: 'Բետոնե հիմքի հենման կրողունակություն' },
                  bp_bending: { fa: 'خمش صفحه ستون و ضخامت مورد نیاز', en: 'Base Plate Bending & Thickness', tr: 'Taban Plakası Eğilme ve Kalınlık', ar: 'انحناء لوح القاعدة والسماكة', ur: 'بیس پلیٹ موڑ اور موٹائی', hi: 'बेस प्लेट बंकन और मोटाई', ru: 'Изгиб опорной плиты и требуемая толщина', hy: 'Հենասալի ծռում և պահանջվող հաստություն' },
                  anchor_tension: { fa: 'کشش میل‌مهارها (Anchor Bolts)', en: 'Anchor Bolts Tension', tr: 'Ankraj Cıvataları Çekme', ar: 'شد مسامير التثبيت', ur: 'اینکر بولٹس تناؤ', hi: 'एंकर बोल्ट तनाव', ru: 'Растяжение анкерных болтов', hy: 'Անկերային հեղյուսների ձգում' },
                  anchor_shear: { fa: 'برش میل‌مهارها (Anchor Bolts)', en: 'Anchor Bolts Shear', tr: 'Ankraj Cıvataları Kesme', ar: 'قص مسامير التثبيت', ur: 'اینکر بولٹس قینچی', hi: 'एंकर बोल्ट कर्तन', ru: 'Срез анкерных болтов', hy: 'Անկերային հեղյուսների կտրում' },
                  anchor_interaction: { fa: 'اندرکنش کشش و برش میل‌مهارها', en: 'Anchor Tension-Shear Interaction', tr: 'Çekme-Kesme Etkileşimi', ar: 'تفاعل الشد والقص للمسامير', ur: 'اینکر تناؤ-قینچی تعامل', hi: 'एंकर तनाव-कर्तन परस्पर क्रिया', ru: 'Взаимодействие растяжения и среза анкеров', hy: 'Անկերների ձգման և կտրման փոխազդեցություն' },
                  col_base_weld: { fa: 'مقاومت جوش ستون به صفحه ستون', en: 'Column-to-Base Plate Weld', tr: 'Kolon Taban Kaynağı', ar: 'لحام العمود باللوح', ur: 'کالم سے بیس پلیٹ ویلڈ', hi: 'कॉलम से बेस प्लेट वेल्ड', ru: 'Прочность шва приварки колонны к плите', hy: 'Սյան և հենասալի զոդակարի ամրություն' }
                };
                const title = checkTitles[msg.id]?.[lang] || checkTitles[msg.id]?.['en'] || msg.id;
                
                return (
                  <div key={idx} className="space-y-2 p-3 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors" style={{ pageBreakInside: 'avoid' }}>
                    <div className="flex justify-between text-xs items-center">
                      <span className="text-slate-700 font-medium">{title}</span>
                      <span className="font-mono font-bold text-slate-800">{capacity.toFixed(1)} kN</span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div className={`h-full ${ratio > 1 ? 'bg-rose-500' : (ratio > 0.8 ? 'bg-amber-500' : 'bg-emerald-500')}`} style={{ width: `${ratioPercent}%` }}></div>
                    </div>
                    <div className="flex justify-between items-center text-[10px]">
                      <span className={`uppercase font-bold ${msg.isPass ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {msg.isPass ? t('okStatus', lang) : t('ngStatus', lang)}
                      </span>
                      <span className="text-slate-400 font-mono tracking-wider" dir="ltr">
                        UR: {ratio.toFixed(2)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div style={{ pageBreakInside: 'avoid' }}>
          <ConnectionSpecs input={input} lang={lang} />
        </div>

        {/* Rotational Stiffness & Boundary Classification Section (Beam-to-Column) */}
        {connectionCategory !== 'base_plate' && (
          <div className="border border-slate-200 rounded-lg overflow-hidden bg-white" style={{ pageBreakInside: 'avoid', marginBottom: '1.5rem' }}>
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
              <h4 className="font-bold text-slate-800 flex items-center gap-2 text-sm">
                <Compass className="w-4 h-4 text-amber-600" />
                <span>
                  {lang === 'fa' 
                    ? 'تحلیل سختی دورانی و طبقه‌بندی اتصال (EN 1993-1-8 / مبحث دهم)' 
                    : 'Rotational Stiffness & Joint Classification (EN 1993-1-8 / INBC 10)'}
                </span>
              </h4>
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                stiffnessData.classification === 'rigid'
                  ? 'bg-emerald-100 text-emerald-800'
                  : stiffnessData.classification === 'semi-rigid'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-sky-100 text-sky-800'
              }`}>
                {lang === 'fa' ? stiffnessData.statusTitleFa : stiffnessData.statusTitleEn}
              </span>
            </div>

            <div className="p-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="text-[10px] uppercase text-slate-400 font-bold">S_j,ini</div>
                  <div className="text-sm font-bold font-mono text-slate-800">{stiffnessData.s_j_ini.toLocaleString()}</div>
                  <div className="text-[9px] text-slate-500">kN.m/rad</div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="text-[10px] uppercase text-slate-400 font-bold">M_j,Rd</div>
                  <div className="text-sm font-bold font-mono text-emerald-700">{stiffnessData.m_j_rd}</div>
                  <div className="text-[9px] text-slate-500">kN.m</div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="text-[10px] uppercase text-slate-400 font-bold">{lang === 'fa' ? 'ضریب صلبیت' : 'Fixity Factor'}</div>
                  <div className="text-sm font-bold font-mono text-blue-700">{stiffnessData.fixityFactor}%</div>
                  <div className="text-[9px] text-slate-500">γ = Sj / (Sj + 4EI/L)</div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="text-[10px] uppercase text-slate-400 font-bold">DCR (M_u / M_j,Rd)</div>
                  <div className={`text-sm font-bold font-mono ${stiffnessData.workingPoint.isSafe ? 'text-slate-800' : 'text-rose-600'}`}>
                    {stiffnessData.dcr_moment}
                  </div>
                  <div className="text-[9px] text-slate-500">{stiffnessData.workingPoint.isSafe ? 'PASSED' : 'CHECK'}</div>
                </div>
              </div>

              <div className="p-3 bg-slate-50/70 rounded-md text-[11px] text-slate-600 space-y-1">
                <div><strong>{lang === 'fa' ? 'معیار صلبیت:' : 'Rigidity Boundary:'}</strong> S_rigid = {stiffnessData.boundaryMultiplier}·EIb/Lb = {stiffnessData.s_j_rigid_boundary.toLocaleString()} kN.m/rad</div>
                <div><strong>{lang === 'fa' ? 'معیار مفصلی:' : 'Nominally Pinned:'}</strong> S_pinned = 0.5·EIb/Lb = {stiffnessData.s_j_pinned_boundary.toLocaleString()} kN.m/rad</div>
                <div><strong>{lang === 'fa' ? 'اجزای موثر:' : 'Effective Flexibility:'}</strong> 1/k_eff = Σ(1/ki) = {(1 / stiffnessData.k_eff).toFixed(4)} mm⁻¹ | بازوی لنگر z = {stiffnessData.leverArm_z} mm</div>
              </div>
            </div>
          </div>
        )}


        {result.steps.map((step, index) => (
          <div key={index} className="border border-slate-200 rounded-lg overflow-hidden" style={{ pageBreakInside: 'avoid', marginBottom: '1.5rem' }}>
            <div className={`px-4 py-3 border-b flex justify-between items-center ${step.isPass === undefined ? 'bg-slate-50 border-slate-200' : step.isPass ? 'bg-emerald-50 border-emerald-100' : 'bg-rose-50 border-rose-100'}`}>
              <h4 className="font-semibold text-slate-800 flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-slate-800 text-white flex items-center justify-center text-xs">{index + 1}</span>
                {applyCode(step.title)}
              </h4>
              {step.isPass !== undefined && (
                <div className="flex items-center gap-1.5">
                  {step.isPass ? (
                    <span className="text-emerald-700 font-medium text-sm flex items-center gap-1"><CheckCircle className="w-4 h-4" /> {t('passed', lang)}</span>
                  ) : (
                    <span className="text-rose-700 font-medium text-sm flex items-center gap-1"><XCircle className="w-4 h-4" /> {t('failed', lang)}</span>
                  )}
                </div>
              )}
            </div>
            
            <div className="p-5 space-y-4">
              {step.description && (
                <p className="text-sm text-slate-600">{applyCode(step.description)}</p>
              )}
              {step.suggestion && step.isPass === false && (
                <div className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded p-3 flex items-start gap-2">
                  <Lightbulb className="w-4 h-4 mt-0.5 shrink-0" />
                  <div>
                    <strong className="block mb-1">{t("suggestion", lang)}</strong>
                    {step.suggestion}
                  </div>
                </div>
              )}
              {step.codeReference && (
                <div className="text-xs font-mono text-slate-500 bg-slate-50 px-2 py-1 rounded inline-block">
                  Ref: {applyCode(step.codeReference)}
                </div>
              )}

              <div className="bg-slate-50 rounded-md p-4 overflow-x-auto">
                {preferences.detailedLatexFormulas !== false && step.formula && (
                  <div className="mb-2 text-slate-700">
                    <BlockMath math={step.formula} />
                  </div>
                )}
                {preferences.detailedLatexFormulas !== false && step.substitution && (
                  <div className="mb-2 text-slate-600 text-sm">
                    <BlockMath math={step.substitution} />
                  </div>
                )}
                {step.result && (
                  <div className={`${preferences.detailedLatexFormulas !== false && (step.formula || step.substitution) ? 'mt-4 pt-4 border-t border-slate-200' : ''} text-slate-900 font-semibold`}>
                    <BlockMath math={step.result} />
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}

        <div className="mt-8 p-6 bg-slate-50 rounded-lg border border-slate-200" style={{ pageBreakInside: 'avoid' }}>
          <h4 className="font-semibold text-slate-800 mb-4">{t('summary', lang)}</h4>
          <div className="flex items-center justify-between">
            <span className="text-slate-600">{t('maxUtilization', lang)}</span>
            <span className={`text-xl font-bold ${result.isPass ? 'text-emerald-600' : 'text-rose-600'}`}>
              {(result.utilization * 100).toFixed(1)}%
            </span>
          </div>
          <div className="w-full bg-slate-200 h-2 rounded-full mt-3 overflow-hidden">
            <div 
              className={`h-full ${result.isPass ? 'bg-emerald-500' : 'bg-rose-500'}`} 
              style={{ width: `${Math.min(result.utilization * 100, 100)}%` }}
            />
          </div>
        </div>

        <div style={{ pageBreakInside: 'avoid' }}>
          <ConnectionDetailing input={input} lang={lang} />
        </div>

        {/* Official Dual-Line Engineering Stamp & Digital Verification Block */}
        {projectMetadata.showStampAndSignature !== false && preferences.showStampAndSignature !== false && (
          <DigitalVerificationStamp
            metadata={projectMetadata}
            result={result}
            lang={lang}
          />
        )}
      </div>

      {/* Field Inspection QR Code Modal */}
      <FieldShareModal
        isOpen={showQrModal}
        onClose={() => setShowQrModal(false)}
        input={input}
        metadata={projectMetadata}
        lang={lang}
      />
    </div>
  );
}
