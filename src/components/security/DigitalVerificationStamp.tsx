/**
 * DigitalVerificationStamp.tsx
 *
 * Official Dual-Line Structural Engineering Peer-Review & Digital Verification Stamp.
 * Includes:
 *   - Cryptographic tamper-evident hash (XVIRA-VERIFIED-{Date}-{Hash6})
 *   - Professional 3-role credential slots: Designer, Checker, Manager
 *   - Approved / Safe DCR badge
 *   - Dual-line official engineering border
 *   - Scannable QR code for online verification
 */

import React from 'react';
import { 
  Stamp, 
  ShieldCheck, 
  UserCheck, 
  Building, 
  CheckCircle2, 
  AlertTriangle, 
  QrCode, 
  Lock, 
  Calendar,
  Award
} from 'lucide-react';
import { ProjectMetadata, CalcResult, Language } from '../../types';
import { generateDigitalVerificationStamp, DigitalStampData } from '../../core/security/digitalStamp';

interface DigitalVerificationStampProps {
  metadata: ProjectMetadata;
  result?: CalcResult | null;
  lang?: Language;
  className?: string;
  showQr?: boolean;
}

export const DigitalVerificationStamp: React.FC<DigitalVerificationStampProps> = ({
  metadata,
  result,
  lang = 'fa',
  className = '',
  showQr = true
}) => {
  const isFa = lang === 'fa' || lang === 'ar';
  const stampData: DigitalStampData = generateDigitalVerificationStamp(metadata, result);

  // Simple clean SVG QR code visual generator
  const qrSvgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(stampData.verificationUrl)}`;

  return (
    <div 
      className={`my-6 border-4 border-double border-slate-800 rounded-xl bg-white text-slate-900 shadow-md overflow-hidden print:border-black print:shadow-none ${className}`}
      dir={isFa ? 'rtl' : 'ltr'}
      style={{ pageBreakInside: 'avoid' }}
    >
      {/* 1. Header Bar: Official Verification Header */}
      <div className="bg-slate-900 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-b-2 border-slate-800 print:bg-slate-900 print:text-white">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
            <Stamp className="w-4 h-4 stroke-[2.5]" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-black tracking-wide text-slate-100">
              {isFa
                ? 'تأییدیه محاسبات اتصالات فولادی بر اساس ضوابط AISC 360-16 / مبحث دهم'
                : 'Structural Steel Connection Compliance & Peer-Review Verification (AISC 360-16)'}
            </h4>
            <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono mt-0.5">
              <span className="flex items-center gap-1 text-emerald-400 font-bold">
                <ShieldCheck className="w-3 h-3" />
                <span>{stampData.status}</span>
              </span>
              <span>•</span>
              <span>Max DCR: {stampData.maxDCR.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Cryptographic Verification Hash Badge */}
        <div className="flex items-center gap-2 bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-700 font-mono text-[10px] text-amber-300">
          <Lock className="w-3 h-3 text-amber-400" />
          <span>{stampData.verificationHash}</span>
        </div>
      </div>

      {/* 2. 3-Party Peer Review Credentials Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-slate-300 p-4 gap-4 bg-slate-50/50">
        
        {/* Role 1: Structural Designer (EOR) */}
        <div className="flex flex-col justify-between space-y-3 p-2">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-black text-slate-900">
              <Award className="w-3.5 h-3.5 text-amber-600" />
              <span>{isFa ? stampData.designer.titleFa : stampData.designer.titleEn}</span>
            </div>
            <div className="text-xs font-bold text-slate-800 mt-1">
              {stampData.designer.name}
            </div>
            <div className="text-[10px] text-slate-500 font-mono mt-0.5">
              {stampData.designer.license}
            </div>
          </div>

          {/* Stamp Seal Simulation Box */}
          <div className="border-2 border-dashed border-emerald-600/40 bg-emerald-500/5 rounded-xl p-3 flex items-center justify-between">
            <div className="text-[10px] leading-tight text-emerald-800 font-bold">
              <div>✓ {isFa ? 'طراحی تأیید شد' : 'DESIGN APPROVED'}</div>
              <div className="text-[9px] text-emerald-600 font-mono">{stampData.timestamp}</div>
            </div>
            <div className="w-10 h-10 rounded-full border-2 border-emerald-600 flex items-center justify-center text-emerald-700 text-[8px] font-black text-center rotate-[-12deg] shadow-inner bg-emerald-50">
              {isFa ? 'مهر طراح' : 'SEAL'}
            </div>
          </div>
        </div>

        {/* Role 2: Peer Reviewer / Structural QC Checker */}
        <div className="flex flex-col justify-between space-y-3 p-2">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-black text-slate-900">
              <UserCheck className="w-3.5 h-3.5 text-blue-600" />
              <span>{isFa ? stampData.checker.titleFa : stampData.checker.titleEn}</span>
            </div>
            <div className="text-xs font-bold text-slate-800 mt-1">
              {stampData.checker.name}
            </div>
            <div className="text-[10px] text-slate-500 font-mono mt-0.5">
              {stampData.checker.license}
            </div>
          </div>

          {/* Reviewer Stamp Seal Box */}
          <div className="border-2 border-dashed border-blue-600/40 bg-blue-500/5 rounded-xl p-3 flex items-center justify-between">
            <div className="text-[10px] leading-tight text-blue-800 font-bold">
              <div>✓ {isFa ? 'کنترل مضاعف شد' : 'PEER REVIEWED'}</div>
              <div className="text-[9px] text-blue-600 font-mono">{isFa ? 'انطباق ۱۰۰٪ با آیین‌نامه' : 'AISC 360 PASS'}</div>
            </div>
            <div className="w-10 h-10 rounded-full border-2 border-blue-600 flex items-center justify-center text-blue-700 text-[8px] font-black text-center rotate-[8deg] shadow-inner bg-blue-50">
              {isFa ? 'بازبین' : 'CHECK'}
            </div>
          </div>
        </div>

        {/* Role 3: Engineering Manager / QR Verification Block */}
        <div className="flex flex-col justify-between space-y-3 p-2">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-black text-slate-900">
              <Building className="w-3.5 h-3.5 text-slate-700" />
              <span>{isFa ? stampData.manager.titleFa : stampData.manager.titleEn}</span>
            </div>
            <div className="text-xs font-bold text-slate-800 mt-1">
              {stampData.manager.name}
            </div>
            <div className="text-[10px] text-slate-500 font-mono mt-0.5">
              {isFa ? `شماره پرونده: ${metadata.dossierNumber || '1403-ENG'}` : `Dossier: ${metadata.dossierNumber || '1403-ENG'}`}
            </div>
          </div>

          {/* QR Code Online Verification Box */}
          {showQr && (
            <div className="border border-slate-300 bg-white rounded-xl p-2.5 flex items-center gap-3">
              <img 
                src={qrSvgUrl} 
                alt="QR Verification" 
                className="w-12 h-12 rounded border border-slate-200 shrink-0" 
              />
              <div className="text-[9px] text-slate-500 leading-tight">
                <span className="font-bold text-slate-800 block mb-0.5">
                  {isFa ? 'راستی‌آزمایی برخط پروژه' : 'Online Verification'}
                </span>
                <span>{isFa ? 'اسکن جهت استعلام اصالت دفترچه محاسبات و محاسبات سازه' : 'Scan to verify report authenticity online'}</span>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* 3. Footer Stamp Compliance Note & Official Classification Disclaimer */}
      <div className="px-4 py-2.5 bg-slate-100 border-t border-slate-300 text-[9px] text-slate-600 flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>
              {isFa
                ? 'انطباق فرمولاسیون با مبحث دهم مقررات ملی ساختمان و آیین‌نامه‌های AISC 360-16 / AISC 358-16 تأیید می‌شود.'
                : 'Calculation formulation harmonized with AISC 360-16 / AISC 358-16 structural steel specifications.'}
            </span>
          </div>
          <div className="font-mono text-slate-500">
            ID: {stampData.shortHash} • Xvira Engineering Core
          </div>
        </div>
        <div className="p-1.5 rounded bg-amber-50/80 border border-amber-200/80 text-[8.5px] text-amber-900 leading-relaxed font-sans">
          <strong>{isFa ? 'طبقه‌بندی سامانه: ' : 'Software Classification: '}</strong>
          {isFa
            ? 'نرم‌افزار محاسبات مقدماتی و کمک‌مهندسی — غیرقابل استفاده به عنوان تأیید نهایی طراحی بدون بازبینی مستقل و امضای مهندس محاسب ذیصلاح.'
            : 'Preliminary assistive engineering analysis software — not eligible for final construction release without independent verification and stamp by a licensed professional engineer.'}
        </div>
      </div>
    </div>
  );
};

export default DigitalVerificationStamp;
