/**
 * DigitalVerificationStamp.tsx
 *
 * Official Structural Engineering Peer-Review & Digital Verification Stamp.
 * Includes:
 *   - Cryptographic tamper-evident SHA-256 hash (XVIRA-VERIFIED-{Year}-{Hash8})
 *   - Real engineer credentials (flags unassigned slots instead of fake hardcoded names)
 *   - Status based on formal backend workflow state and limit state criteria
 *   - Scannable QR code resolving to verifiable record endpoint
 */

import React from 'react';
import { 
  Stamp, 
  ShieldCheck, 
  ShieldAlert,
  UserCheck, 
  Building, 
  CheckCircle2, 
  AlertTriangle, 
  Lock, 
  Award
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { ProjectMetadata, CalcResult, Language, EngineeringWorkflowState } from '../../types';
import { generateDigitalVerificationStamp, DigitalStampData } from '../../core/security/digitalStamp';

interface DigitalVerificationStampProps {
  metadata: ProjectMetadata;
  result?: CalcResult | null;
  workflowState?: EngineeringWorkflowState;
  lang?: Language;
  className?: string;
  showQr?: boolean;
}

export const DigitalVerificationStamp: React.FC<DigitalVerificationStampProps> = ({
  metadata,
  result,
  workflowState = 'CALCULATED',
  lang = 'fa',
  className = '',
  showQr = true
}) => {
  const isFa = lang === 'fa' || lang === 'ar';
  const stampData: DigitalStampData = generateDigitalVerificationStamp(
    metadata,
    result,
    undefined,
    workflowState
  );

  const qrSvgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(stampData.verificationUrl)}`;

  const isApproved = stampData.status === 'APPROVED & SAFE' && !stampData.isRevoked;

  return (
    <div 
      className={`my-6 border-4 border-double border-slate-800 rounded-xl bg-white text-slate-900 shadow-md overflow-hidden print:border-black print:shadow-none ${className}`}
      dir={isFa ? 'rtl' : 'ltr'}
      style={{ pageBreakInside: 'avoid' }}
    >
      {/* 1. Header Bar: Official Verification Header */}
      <div className={`px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-b-2 ${
        isApproved ? 'bg-slate-900 border-slate-800 text-white' : 'bg-amber-950 border-amber-900 text-amber-50'
      }`}>
        <div className="flex items-center gap-2.5">
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
            isApproved 
              ? 'bg-amber-500/20 border border-amber-500/40 text-amber-400' 
              : 'bg-amber-500/30 border border-amber-400 text-amber-300'
          }`}>
            <Stamp className="w-4 h-4 stroke-[2.5]" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-black tracking-wide">
              {isFa
                ? 'تأییدیه محاسبات اتصالات فولادی بر اساس ضوابط AISC 360-16 / مبحث دهم'
                : 'Structural Steel Connection Compliance & Peer-Review Verification (AISC 360-16)'}
            </h4>
            <div className="flex items-center gap-2 text-[10px] opacity-80 font-mono mt-0.5">
              <span className={`flex items-center gap-1 font-bold ${
                isApproved ? 'text-emerald-400' : 'text-amber-300'
              }`}>
                {isApproved ? <ShieldCheck className="w-3 h-3" /> : <ShieldAlert className="w-3 h-3" />}
                <span>{stampData.status}</span>
              </span>
              <span>•</span>
              <span>چرخه کاری: {stampData.workflowState}</span>
              <span>•</span>
              <span>Max DCR: {stampData.maxDCR.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Cryptographic Verification Hash Badge */}
        <div className="flex items-center gap-2 bg-black/50 px-3 py-1.5 rounded-lg border border-amber-500/30 font-mono text-[10px] text-amber-300">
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
            <div className={`text-xs font-bold mt-1 ${stampData.designer.isSpecified ? 'text-slate-800' : 'text-rose-600 italic'}`}>
              {stampData.designer.name}
            </div>
            <div className="text-[10px] text-slate-500 font-mono mt-0.5">
              {stampData.designer.license}
            </div>
          </div>

          {/* Stamp Seal Simulation Box */}
          <div className={`border-2 border-dashed rounded-xl p-3 flex items-center justify-between ${
            isApproved 
              ? 'border-emerald-600/40 bg-emerald-500/5 text-emerald-800' 
              : 'border-amber-600/40 bg-amber-500/5 text-amber-800'
          }`}>
            <div className="text-[10px] leading-tight font-bold">
              <div>{isApproved ? (isFa ? '✓ طراحی تأیید شد' : 'DESIGN APPROVED') : (isFa ? '⚠ در حال بازبینی' : 'REVIEW PENDING')}</div>
              <div className="text-[9px] opacity-75 font-mono">{stampData.timestamp}</div>
            </div>
            <div className={`w-10 h-10 rounded-full border-2 flex items-center justify-center text-[8px] font-black text-center rotate-[-12deg] shadow-inner ${
              isApproved 
                ? 'border-emerald-600 text-emerald-700 bg-emerald-50' 
                : 'border-amber-600 text-amber-700 bg-amber-50'
            }`}>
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
            <div className={`text-xs font-bold mt-1 ${stampData.checker.isSpecified ? 'text-slate-800' : 'text-slate-500 italic'}`}>
              {stampData.checker.name}
            </div>
            <div className="text-[10px] text-slate-500 font-mono mt-0.5">
              {stampData.checker.license}
            </div>
          </div>

          {/* Reviewer Stamp Seal Box */}
          <div className="border-2 border-dashed border-blue-600/40 bg-blue-500/5 rounded-xl p-3 flex items-center justify-between">
            <div className="text-[10px] leading-tight text-blue-800 font-bold">
              <div>{stampData.workflowState === 'PEER_REVIEW' || isApproved ? (isFa ? '✓ کنترل مضاعف' : 'PEER REVIEWED') : (isFa ? '⏳ در انتظار کنترل' : 'AWAITING QC')}</div>
              <div className="text-[9px] text-blue-600 font-mono">{isFa ? 'بررسی مهندس کنترلر' : 'Independent QC'}</div>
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
              {isFa ? `شماره پرونده: ${metadata.dossierNumber || 'ثبت‌نشده'}` : `Dossier: ${metadata.dossierNumber || 'N/A'}`}
            </div>
          </div>

          {/* QR Code Online Verification Box */}
          {showQr && (
            <div className="border border-slate-300 bg-white rounded-xl p-2.5 flex items-center gap-3">
              <div className="p-1 bg-white rounded border border-slate-200 shrink-0">
                <QRCodeSVG
                  value={stampData.verificationUrl}
                  size={48}
                  level="M"
                  fgColor="#0f172a"
                  bgColor="#ffffff"
                />
              </div>
              <div className="text-[9px] text-slate-500 leading-tight">
                <span className="font-bold text-slate-800 block mb-0.5">
                  {isFa ? 'استعلام برخط اصالت محاسبات' : 'Online Verification'}
                </span>
                <span>{isFa ? 'اسکن جهت بررسی عدم ابطال و اعتبار سنجی هش SHA-256' : 'Scan to verify SHA-256 integrity and revocation status'}</span>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* 3. Footer Stamp Compliance Note & Official Classification Disclaimer */}
      <div className="px-4 py-2.5 bg-slate-100 border-t border-slate-300 text-[9px] text-slate-600 flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-medium">
            {isApproved ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            )}
            <span>
              {isApproved
                ? (isFa
                  ? 'محاسبات دارای تأییدیه رسمی بازبین و منطبق با AISC 360-16 / مبحث دهم است.'
                  : 'Calculations verified by licensed peer review per AISC 360-16 / INBC Part 10.')
                : (isFa
                  ? 'این محاسبات در وضعیت پیش‌نویس/بررسی است و نیازمند کنترل و تأیید نهایی مهندس محاسب می‌باشد.'
                  : 'This record is in DRAFT/REVIEW status and requires formal peer sign-off before construction release.')}
            </span>
          </div>
          <div className="font-mono text-slate-500">
            ID: {stampData.shortHash} • SHA-256
          </div>
        </div>
        <div className="p-1.5 rounded bg-amber-50/80 border border-amber-200/80 text-[8.5px] text-amber-900 leading-relaxed font-sans">
          <strong>{isFa ? 'طبقه‌بندی سامانه: ' : 'Software Classification: '}</strong>
          {isFa
            ? 'سامانه محاسبات مقدماتی و کمک‌مهندسی اتصالات فولادی — غیرقابل استفاده به عنوان تأیید نهایی طراحی بدون بازبینی مستقل و امضای مهندس محاسب ذیصلاح.'
            : 'Assistive engineering analysis software — not eligible for final construction release without independent verification and stamp by a licensed professional engineer.'}
        </div>
      </div>
    </div>
  );
};

export default DigitalVerificationStamp;
