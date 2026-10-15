import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  ShieldCheck, 
  ShieldAlert, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  FileCheck2, 
  UserCheck, 
  Lock, 
  Building2, 
  Calendar, 
  FileText, 
  QrCode, 
  Stamp, 
  Check, 
  RotateCcw, 
  ExternalLink,
  ChevronRight,
  Info
} from 'lucide-react';
import { SavedProject, Language, EngineeringWorkflowState } from '../../types';
import { UserProfile, TenantInfo, submitProjectReview, revokeVerificationStamp } from '../../services/neonProjectsService';
import { DigitalVerificationStamp } from '../security/DigitalVerificationStamp';

interface ProjectReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: SavedProject | null;
  currentUser: UserProfile | null;
  currentTenant: TenantInfo | null;
  lang: Language;
  onProjectUpdated?: (updatedProject: SavedProject) => void;
}

const WORKFLOW_STEPS: {
  id: EngineeringWorkflowState;
  labelFa: string;
  labelEn: string;
  descFa: string;
  descEn: string;
  color: string;
}[] = [
  {
    id: 'DRAFT',
    labelFa: '۱. پیش‌نویس اولیه',
    labelEn: '1. Draft',
    descFa: 'ورود مقاطع، بارها و هندسه اتصال اولیه',
    descEn: 'Initial geometry and loads modeling',
    color: 'slate',
  },
  {
    id: 'CALCULATED',
    labelFa: '۲. محاسبات تحلیلی',
    labelEn: '2. Calculated',
    descFa: 'محاسبه حالات حدی تنش و نسبت DCR آیین‌نامه‌ای',
    descEn: 'Limit states evaluation & DCR analysis',
    color: 'blue',
  },
  {
    id: 'QA_REVIEW',
    labelFa: '۳. کنترل کیفی داخلی',
    labelEn: '3. QA Review',
    descFa: 'بررسی ضوابط ساخت، آچارخوری و خطای نقشه',
    descEn: 'Constructability & clearance validation',
    color: 'indigo',
  },
  {
    id: 'PEER_REVIEW',
    labelFa: '۴. بررسی همتا (کنترل مضاعف)',
    labelEn: '4. Peer Review',
    descFa: 'بازبینی مستقل توسط مهندس محاسب کنترلر',
    descEn: 'Independent review by licensed engineer',
    color: 'amber',
  },
  {
    id: 'APPROVED',
    labelFa: '۵. تأیید نهایی و صدور مهر',
    labelEn: '5. Approved & Certified',
    descFa: 'صدور مهر دیجیتال رمزنگاری‌شده و ثبت در دفتر فنی',
    descEn: 'Digital verification stamp issued with SHA-256',
    color: 'emerald',
  },
];

export const ProjectReviewModal: React.FC<ProjectReviewModalProps> = ({
  isOpen,
  onClose,
  project,
  currentUser,
  currentTenant,
  lang,
  onProjectUpdated,
}) => {
  const isFa = lang === 'fa' || lang === 'ar' || lang === 'ku';

  const [selectedState, setSelectedState] = useState<EngineeringWorkflowState>('CALCULATED');
  const [reviewNotes, setReviewNotes] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [issuedStamp, setIssuedStamp] = useState<any>(null);

  // Revocation state
  const [showRevokeInput, setShowRevokeInput] = useState(false);
  const [revokeReason, setRevokeReason] = useState('');
  const [isRevoking, setIsRevoking] = useState(false);

  // Determine user permissions
  const userRole = currentTenant?.role || currentUser?.role || 'engineer';
  const canApproveOrReject = userRole === 'owner' || userRole === 'admin' || userRole === 'reviewer';
  const isViewer = userRole === 'viewer';

  useEffect(() => {
    if (project) {
      const currentState = (project.workflowState || project.input?.workflowState || 'CALCULATED') as EngineeringWorkflowState;
      setSelectedState(currentState);
      setReviewNotes(project.input?.reviewNotes || '');
      setLicenseNumber(
        project.input?.reviewedBy?.licenseNumber || 
        project.input?.metadata?.checkerLicense || 
        (userRole === 'reviewer' ? 'REV-1403-ENG' : '')
      );
      setErrorMsg(null);
      setSuccessMsg(null);
      setShowRevokeInput(false);
      setRevokeReason('');
    }
  }, [project, userRole]);

  if (!isOpen || !project) return null;

  const currentWfState = (project.workflowState || project.input?.workflowState || 'CALCULATED') as EngineeringWorkflowState;
  const isCurrentlyApproved = currentWfState === 'APPROVED';
  const metadata = project.input?.metadata || {
    projectName: project.name,
    engineerName: project.reviewedBy?.name || currentUser?.name || 'مهندس طراح',
    dossierNumber: 'ENG-1403-01',
    checkerName: currentUser?.name || 'مهندس کنترل مضاعف',
    checkerLicense: licenseNumber,
    date: project.date,
    showStampAndSignature: true
  };

  const handleStateTransition = async (targetState: EngineeringWorkflowState) => {
    if (isViewer) {
      setErrorMsg(isFa ? 'کاربران با نقش بیننده (Viewer) دسترسی تغییر چرخه مهندسی را ندارند.' : 'Viewers cannot modify the engineering review workflow.');
      return;
    }

    if ((targetState === 'APPROVED' || targetState === 'REJECTED') && !canApproveOrReject) {
      setErrorMsg(
        isFa
          ? 'بر اساس اصل کنترل مضاعف (۴-چشم)، فقط مهندسین با نقش بازبین (Reviewer) یا مدیران ارشد مجاز به تأیید نهایی یا رد محاسبات هستند.'
          : 'Per the 4-Eyes principle, only designated Reviewers, Admins, or Owners can grant APPROVED or REJECTED status.'
      );
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await submitProjectReview(
        project.id,
        targetState,
        reviewNotes,
        licenseNumber
      );

      setSelectedState(targetState);
      if (res.stamp) {
        setIssuedStamp(res.stamp);
      }

      setSuccessMsg(
        isFa
          ? `وضعیت پروژه با موفقیت به «${targetState}» تغییر یافت و در دیتابیس ثبت شد.`
          : `Project status successfully updated to ${targetState} in Neon database.`
      );

      // Notify parent to refresh project in memory / tables
      if (onProjectUpdated) {
        const updatedProject: SavedProject = {
          ...project,
          status: targetState.toLowerCase(),
          workflowState: targetState,
          input: {
            ...(project.input || {}),
            workflowState: targetState,
            reviewNotes,
            reviewedBy: {
              userId: currentUser?.id || 'usr_reviewer',
              name: currentUser?.name || undefined,
              email: currentUser?.email,
              role: userRole,
              licenseNumber,
              reviewedAt: new Date().toISOString(),
            }
          }
        };
        onProjectUpdated(updatedProject);
      }
    } catch (err: any) {
      setErrorMsg(err.message || (isFa ? 'خطا در ثبت وضعیت چرخه بررسی' : 'Failed to transition workflow'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRevokeStamp = async () => {
    if (!revokeReason.trim()) {
      setErrorMsg(isFa ? 'لطفاً دلیل رسمی ابطال مهر تأیید را وارد نمایید.' : 'Please enter the official reason for revocation.');
      return;
    }

    const hashToRevoke = issuedStamp?.verificationHash || project.input?.metadata?.verificationHash;
    if (!hashToRevoke) {
      setErrorMsg(isFa ? 'کد هش تأییدیه یافت نشد.' : 'Verification hash not found.');
      return;
    }

    setIsRevoking(true);
    setErrorMsg(null);
    try {
      await revokeVerificationStamp(hashToRevoke, revokeReason.trim());
      await handleStateTransition('REJECTED');
      setShowRevokeInput(false);
      setSuccessMsg(isFa ? 'مهر تأییدیه با موفقیت باطل و پروژه در وضعیت رد شده قرار گرفت.' : 'Verification stamp revoked successfully.');
    } catch (err: any) {
      setErrorMsg(err.message || (isFa ? 'خطا در ابطال مهر' : 'Failed to revoke stamp'));
    } finally {
      setIsRevoking(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      dir={isFa ? 'rtl' : 'ltr'}
      onClick={onClose}
    >
      <div 
        className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {isFa ? 'چرخه کنترل مضاعف مهندسی و صدور مهر تأیید (اصل ۴-چشم)' : 'Engineering Peer-Review & Verification Stamp (4-Eyes Principle)'}
                </h3>
                <span className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                  isCurrentlyApproved 
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                    : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
                }`}>
                  {currentWfState}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isFa 
                  ? `پروژه: ${project.name} • پایگاه‌داده امن Neon PostgreSQL • استاندارد AISC 360-16 / مبحث ۱۰`
                  : `Project: ${project.name} • Neon PostgreSQL Secured • AISC 360-16 / INBC Part 10`}
              </p>
            </div>
          </div>

          <button 
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Alerts */}
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium leading-relaxed">{errorMsg}</div>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/60 text-xs text-emerald-700 dark:text-emerald-300 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium leading-relaxed">{successMsg}</div>
            </div>
          )}

          {/* 1. Visual 5-Stage Stepper */}
          <div className="bg-slate-50 dark:bg-slate-950/50 rounded-2xl p-4 border border-slate-200 dark:border-slate-800">
            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-3 flex items-center justify-between">
              <span>{isFa ? 'مراحل گردش‌کار آیین‌نامه‌ای کنترل کیفیت اتصال' : 'Connection Quality Control Workflow Stages'}</span>
              <span className="text-[11px] font-mono text-slate-400">
                {isFa ? `نقش شما: ${userRole.toUpperCase()}` : `Your Role: ${userRole.toUpperCase()}`}
              </span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              {WORKFLOW_STEPS.map((step) => {
                const isActive = currentWfState === step.id;
                const isPassed = WORKFLOW_STEPS.findIndex(s => s.id === currentWfState) >= WORKFLOW_STEPS.findIndex(s => s.id === step.id);

                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => handleStateTransition(step.id)}
                    disabled={isSubmitting || isViewer}
                    className={`text-start p-3 rounded-xl border transition-all relative ${
                      isActive 
                        ? 'bg-white dark:bg-slate-900 border-sky-500 ring-2 ring-sky-500/20 shadow-sm'
                        : isPassed
                          ? 'bg-slate-100/70 dark:bg-slate-900/40 border-slate-300 dark:border-slate-700/60 opacity-90'
                          : 'bg-white/40 dark:bg-slate-900/20 border-slate-200 dark:border-slate-800 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-black text-slate-800 dark:text-slate-200">
                        {isFa ? step.labelFa : step.labelEn}
                      </span>
                      {isActive && (
                        <span className="w-2 h-2 rounded-full bg-sky-500 animate-pulse" />
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-tight">
                      {isFa ? step.descFa : step.descEn}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Peer Reviewer Credentials & Notes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-50 dark:bg-slate-950/40 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                <UserCheck className="w-4 h-4 text-indigo-500" />
                <span>{isFa ? 'مشخصات مهندس بازبین (Peer Reviewer)' : 'Peer Reviewer Credentials'}</span>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {isFa ? 'شماره پروانه اشتغال مهندسی (P.E. License Number):' : 'Professional Engineering License Number:'}
                </label>
                <input
                  type="text"
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  placeholder={isFa ? 'مثال: نظام مهندسی ۴۳۲۸-۱۰-۹' : 'e.g. PE-9482-CIVIL'}
                  disabled={!canApproveOrReject}
                  className="w-full text-xs font-mono p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-sky-500/50 disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {isFa ? 'یادداشت‌های کنترل مضاعف و شرایط پذیرش:' : 'Reviewer Verification Notes:'}
                </label>
                <textarea
                  rows={3}
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder={isFa ? 'ملاحظات اجرایی، کنترل فواصل لبه، کفایت بعد جوش و پیوستگی جان...' : 'Specific detailing checks, clearance compliance and design comments...'}
                  disabled={!canApproveOrReject}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-sky-500/50 disabled:opacity-60"
                />
              </div>

              {/* Action Buttons for Peer Reviewer */}
              <div className="pt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleStateTransition('APPROVED')}
                  disabled={isSubmitting || !canApproveOrReject}
                  className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-sm disabled:opacity-50"
                >
                  <Stamp className="w-4 h-4" />
                  <span>{isFa ? 'تأیید محاسبات و صدور مهر رسمی' : 'Approve & Issue Stamp'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleStateTransition('REJECTED')}
                  disabled={isSubmitting || !canApproveOrReject}
                  className="py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>{isFa ? 'عدم تأیید / بازگشت به طراح' : 'Reject'}</span>
                </button>
              </div>

              {!canApproveOrReject && (
                <p className="text-[10px] text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <Info className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isFa 
                      ? 'جهت صدور مهر نهایی نیاز به دسترسی بازبین (Reviewer) یا ادمین دفتر فنی دارید.' 
                      : 'Reviewer or Admin privileges required to grant final approval.'}
                  </span>
                </p>
              )}
            </div>

            {/* Dossier & Project Summary Card */}
            <div className="bg-slate-50 dark:bg-slate-950/40 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                <Building2 className="w-4 h-4 text-sky-500" />
                <span>{isFa ? 'پرونده فنی و شناسنامه سازه' : 'Technical Dossier & Structural ID'}</span>
              </div>

              <div className="text-xs space-y-1.5 font-sans">
                <div className="flex justify-between py-1 border-b border-slate-200/60 dark:border-slate-800/60">
                  <span className="text-slate-500 dark:text-slate-400">{isFa ? 'نام پروژه:' : 'Project Name:'}</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{project.name}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60 dark:border-slate-800/60">
                  <span className="text-slate-500 dark:text-slate-400">{isFa ? 'شماره پرونده / پروانه:' : 'Dossier No:'}</span>
                  <span className="font-mono text-slate-700 dark:text-slate-300">{metadata.dossierNumber || 'ENG-1403'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60 dark:border-slate-800/60">
                  <span className="text-slate-500 dark:text-slate-400">{isFa ? 'کارفرما / مالک:' : 'Client:'}</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{metadata.clientName || 'دفتر فنی و مهندسی'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60 dark:border-slate-800/60">
                  <span className="text-slate-500 dark:text-slate-400">{isFa ? 'مهندس طراح اولیه:' : 'Designer:'}</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{metadata.engineerName || 'مهندس محاسب'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60 dark:border-slate-800/60">
                  <span className="text-slate-500 dark:text-slate-400">{isFa ? 'نوع اتصال سازه‌ای:' : 'Joint Type:'}</span>
                  <span className="font-mono text-sky-600 dark:text-sky-400 font-semibold">{project.input?.connectionCategory || 'shear'}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500 dark:text-slate-400">{isFa ? 'تاریخ آخرین ثبت:' : 'Last Updated:'}</span>
                  <span className="font-mono text-slate-700 dark:text-slate-300">{project.date}</span>
                </div>
              </div>

              {/* Revoke Option if currently approved */}
              {isCurrentlyApproved && canApproveOrReject && (
                <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                  {!showRevokeInput ? (
                    <button
                      type="button"
                      onClick={() => setShowRevokeInput(true)}
                      className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{isFa ? 'ابطال رسمی این تأییدیه مهندسی (Revoke Stamp)' : 'Revoke this Verification Stamp'}</span>
                    </button>
                  ) : (
                    <div className="space-y-2 p-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60">
                      <label className="block text-[11px] font-bold text-rose-700 dark:text-rose-300">
                        {isFa ? 'دلیل رسمی ابطال مهر تأیید:' : 'Official Revocation Reason:'}
                      </label>
                      <input
                        type="text"
                        value={revokeReason}
                        onChange={(e) => setRevokeReason(e.target.value)}
                        placeholder={isFa ? 'تغییر بارهای طراحی، کشف خطای اجرایی در کارگاه...' : 'Design load change, detailing defect...'}
                        className="w-full text-xs p-2 rounded-lg border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleRevokeStamp}
                          disabled={isRevoking}
                          className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-colors"
                        >
                          {isRevoking ? 'در حال ابطال...' : (isFa ? 'تأیید و ابطال دائم' : 'Confirm Revocation')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowRevokeInput(false)}
                          className="px-3 py-1 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-xs"
                        >
                          {isFa ? 'انصراف' : 'Cancel'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 3. Live Digital Verification Stamp Display */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
              <Stamp className="w-4 h-4 text-amber-500" />
              <span>{isFa ? 'پیش‌نمایش مهر دیجیتال و کد رهگیری SHA-256' : 'Digital Verification Stamp & SHA-256 Digest Preview'}</span>
            </h4>

            <div className="p-3 bg-slate-100 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800">
              <DigitalVerificationStamp
                metadata={{
                  ...metadata,
                  checkerLicense: licenseNumber || metadata.checkerLicense,
                  checkerName: currentUser?.name || metadata.checkerName,
                  notes: reviewNotes || metadata.notes,
                }}
                result={project.input?.calculationResult || null}
                workflowState={currentWfState}
                lang={lang}
                showQr={true}
              />
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-900/90">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {isFa 
              ? 'تغییرات مستقیماً در پایگاه‌داده چندمستأجری Neon و جدول verification_records ثبت و همگام‌سازی می‌شوند.'
              : 'Changes are directly committed to Neon multi-tenant DB and verification_records.'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors"
          >
            {isFa ? 'بستن پنجره' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
