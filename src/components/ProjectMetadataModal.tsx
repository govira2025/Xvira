import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store';
import { ProjectMetadata } from '../types';
import { 
  Building, FileText, UserCheck, Shield, Calendar, Edit3, Check, X, 
  CheckSquare, Square, Info, Sparkles, Stamp, Briefcase
} from 'lucide-react';
import { t } from '../locales';
import { DigitalVerificationStamp } from './security/DigitalVerificationStamp';
import { fetchTenantDossiers, DossierRecord, getStoredTenant } from '../services/neonProjectsService';

interface ProjectMetadataModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ProjectMetadataModal: React.FC<ProjectMetadataModalProps> = ({ isOpen, onClose }) => {
  const { lang, projectMetadata, setProjectMetadata } = useAppStore();

  const [formData, setFormData] = useState<ProjectMetadata>({
    ...projectMetadata,
  });

  const [savedToast, setSavedToast] = useState(false);
  const [dossiers, setDossiers] = useState<DossierRecord[]>([]);

  useEffect(() => {
    if (isOpen) {
      const activeTenant = getStoredTenant();
      fetchTenantDossiers(activeTenant?.id || 1).then(data => setDossiers(data)).catch(() => {});
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleChange = (field: keyof ProjectMetadata, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSave = () => {
    setProjectMetadata(formData);
    setSavedToast(true);
    setTimeout(() => {
      setSavedToast(false);
      onClose();
    }, 600);
  };

  const handleLoadPreset = (type: 'residential' | 'commercial' | 'industrial') => {
    const today = new Date().toLocaleDateString(lang === 'fa' ? 'fa-IR' : 'en-US');
    if (type === 'residential') {
      setFormData({
        projectName: lang === 'fa' ? 'پروژه مسکونی ۶ طبقه آسمان' : 'Skyline 6-Story Residential Tower',
        dossierNumber: 'ENG-1403-8542',
        clientName: lang === 'fa' ? 'آقای مهندس حسینی و شرکا' : 'Hosseini & Partners Dev Corp',
        engineerName: lang === 'fa' ? 'دکتر محمد رضایی (محاسب پایه یک نظام مهندسی)' : 'M. Rezaei, P.E. (Structural)',
        checkerName: lang === 'fa' ? 'مهندس علی کمالی (ناظر هماهنگ‌کننده)' : 'A. Kamali, P.E. (Peer Reviewer)',
        managerName: lang === 'fa' ? 'مهندسین مشاور سازه پایدار پارس' : 'Pars Structural Consulting Engineers',
        licenseNumber: 'نظام مهندسی: ۴۳۲۸-۱۰-۹',
        checkerLicense: 'نظام مهندسی: ۶۷۱۲-۱۰-۴',
        date: today,
        notes: lang === 'fa' ? 'طراحی اتصالات گیردار فلنجی و برشی طبق مبحث دهم ویرایش جدید' : 'Moment & shear connection design per AISC 360-16',
        showStampAndSignature: true,
      });
    } else if (type === 'industrial') {
      setFormData({
        projectName: lang === 'fa' ? 'سوله صنعتی و کارخانه فولادی کاوه' : 'Kaveh Industrial Portal Frame Facility',
        dossierNumber: 'IND-1403-1290',
        clientName: lang === 'fa' ? 'شرکت صنایع سنگین البرز' : 'Alborz Heavy Industries',
        engineerName: lang === 'fa' ? 'مهندس داود رحمانی (طراح سازه‌های صنعتی)' : 'D. Rahmani, P.E.',
        checkerName: lang === 'fa' ? 'مهندس مهدی صالحی' : 'M. Salehi',
        managerName: lang === 'fa' ? 'مدیریت فنی هلدینگ کاوه' : 'Kaveh Technical Directorate',
        licenseNumber: 'نظام مهندسی: ۸۱۹۰-۱۲-۳',
        checkerLicense: 'نظام مهندسی: ۵۴۳۱-۱۲-۱',
        date: today,
        notes: lang === 'fa' ? 'طراحی اتصال تیر به ستون زیر بار جرثقیل سقفی ۱۰ تن' : 'Crane girder to column connection design',
        showStampAndSignature: true,
      });
    } else {
      setFormData({
        projectName: lang === 'fa' ? 'مجتمع تجاری اداری پارس' : 'Pars Commercial & Office Complex',
        dossierNumber: 'COM-1403-4977',
        clientName: lang === 'fa' ? 'شرکت سرمایه‌گذاری سپهر' : 'Sepehr Investment Corp',
        engineerName: lang === 'fa' ? 'مهندس سامان شریفی' : 'S. Sharifi, P.E.',
        checkerName: lang === 'fa' ? 'مهندس بهزاد نادری' : 'B. Naderi',
        managerName: lang === 'fa' ? 'شرکت سرمایه‌گذاری سپهر' : 'Sepehr Investment Engineering',
        licenseNumber: 'نظام مهندسی: ۵۱۴۲-۱۰-۱',
        checkerLicense: 'نظام مهندسی: ۷۲۹۵-۱۰-۲',
        date: today,
        notes: lang === 'fa' ? 'سیستم قاب خمشی ویژه با اتصال WUF-W و ورق‌های پیوستگی' : 'SMF Moment Frames with WUF-W Connections',
        showStampAndSignature: true,
      });
    }
  };

  const inputClass = "w-full text-xs font-semibold p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-[#d6b659]/50 transition-all";
  const labelClass = "block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        className="bg-white dark:bg-slate-900 w-full max-w-2xl max-h-[92vh] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden text-slate-800 dark:text-slate-100"
        dir={lang === 'fa' ? 'rtl' : 'ltr'}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#282d36] via-[#1f232b] to-[#171a20] text-white p-5 border-b-2 border-[#d6b659] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#d6b659] to-[#8C7326] p-0.5 flex items-center justify-center shadow-md">
              <Building className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <h3 className="text-base font-black tracking-tight text-white flex items-center gap-2">
                <span>{lang === 'fa' ? 'تنظیمات مشخصات و سربرگ پروژه' : 'Project Information & Title Block'}</span>
                <span className="text-[10px] font-mono text-[#F4E2A6] bg-[#d6b659]/20 border border-[#d6b659]/40 px-2 py-0.5 rounded">
                  PDF & DXF
                </span>
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                {lang === 'fa' 
                  ? 'اطلاعات درج شونده در سربرگ دفترچه محاسبات PDF و کادر نقشه DXF اتوکد' 
                  : 'Metadata displayed in PDF Calculation Report and AutoCAD DXF Title Block'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-5">
          {/* Quick Preset Buttons */}
          <div className="flex items-center gap-2 flex-wrap pb-2 border-b border-slate-100 dark:border-slate-800">
            <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-[#d6b659]" />
              <span>{lang === 'fa' ? 'الگوهای آماده:' : 'Presets:'}</span>
            </span>
            <button
              type="button"
              onClick={() => handleLoadPreset('residential')}
              className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
            >
              {lang === 'fa' ? 'ساختمان مسکونی' : 'Residential'}
            </button>
            <button
              type="button"
              onClick={() => handleLoadPreset('commercial')}
              className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
            >
              {lang === 'fa' ? 'مجتمع اداری/تجاری' : 'Commercial'}
            </button>
            <button
              type="button"
              onClick={() => handleLoadPreset('industrial')}
              className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
            >
              {lang === 'fa' ? 'سوله صنعتی' : 'Industrial'}
            </button>
          </div>

          {/* CRM Dossiers Quick Selector */}
          {dossiers.length > 0 && (
            <div className="p-3 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/60 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                  {lang === 'fa' ? 'بارگذاری از پرونده‌های CRM دفتر فنی:' : 'Select from CRM Dossiers:'}
                </span>
              </div>
              <select
                onChange={(e) => {
                  const selected = dossiers.find(d => d.dossierNumber === e.target.value);
                  if (selected) {
                    setFormData(prev => ({
                      ...prev,
                      dossierNumber: selected.dossierNumber,
                      projectName: selected.title,
                      clientName: selected.client?.name || selected.title,
                      notes: selected.notes || prev.notes,
                    }));
                  }
                }}
                className="text-xs font-semibold py-1.5 px-2.5 rounded-xl border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-indigo-500/50"
              >
                <option value="">{lang === 'fa' ? '— انتخاب پرونده جهت بارگذاری اطلاعات —' : '— Load CRM Dossier —'}</option>
                {dossiers.map(d => (
                  <option key={d.id} value={d.dossierNumber}>
                    {d.dossierNumber} | {d.title} ({d.client?.name || 'کارفرما'})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Project Name */}
            <div className="md:col-span-2">
              <label className={labelClass}>
                <span className="flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 text-[#d6b659]" />
                  <span>{lang === 'fa' ? 'نام پروژه سازه‌ای:' : 'Project Name:'}</span>
                </span>
              </label>
              <input
                type="text"
                value={formData.projectName}
                onChange={(e) => handleChange('projectName', e.target.value)}
                placeholder={lang === 'fa' ? 'مثال: برج مسکونی ۲۰ طبقه آریا' : 'e.g. Aria Residential Tower'}
                className={inputClass}
              />
            </div>

            {/* Dossier / Engineering License No. */}
            <div>
              <label className={labelClass}>
                <span className="flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#d6b659]" />
                  <span>{lang === 'fa' ? 'شماره پرونده / پروانه ساختمانی:' : 'Dossier / License No.:'}</span>
                </span>
              </label>
              <input
                type="text"
                value={formData.dossierNumber}
                onChange={(e) => handleChange('dossierNumber', e.target.value)}
                placeholder="ENG-1403-9821"
                className={inputClass}
              />
            </div>

            {/* Date */}
            <div>
              <label className={labelClass}>
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#d6b659]" />
                  <span>{lang === 'fa' ? 'تاریخ تهیه گزارش:' : 'Report Date:'}</span>
                </span>
              </label>
              <input
                type="text"
                value={formData.date}
                onChange={(e) => handleChange('date', e.target.value)}
                placeholder="1403/07/01"
                className={inputClass}
              />
            </div>

            {/* Client / Owner Name */}
            <div>
              <label className={labelClass}>
                <span className="flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-[#d6b659]" />
                  <span>{lang === 'fa' ? 'نام کارفرما / مالک:' : 'Client / Owner:'}</span>
                </span>
              </label>
              <input
                type="text"
                value={formData.clientName}
                onChange={(e) => handleChange('clientName', e.target.value)}
                placeholder={lang === 'fa' ? 'شرکت ساختمانی / شخص حقیقی' : 'Owner / Developer Company'}
                className={inputClass}
              />
            </div>

            {/* Structural Engineer Name */}
            <div>
              <label className={labelClass}>
                <span className="flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-[#d6b659]" />
                  <span>{lang === 'fa' ? 'نام مهندس محاسب / طراح سازه:' : 'Structural Engineer:'}</span>
                </span>
              </label>
              <input
                type="text"
                value={formData.engineerName}
                onChange={(e) => handleChange('engineerName', e.target.value)}
                placeholder={lang === 'fa' ? 'نام و پروانه اشتغال مهندس محاسب' : 'Licensed Structural Engineer'}
                className={inputClass}
              />
            </div>

            {/* Checker / Reviewer */}
            <div>
              <label className={labelClass}>
                <span className="flex items-center gap-1.5">
                  <Edit3 className="w-3.5 h-3.5 text-[#d6b659]" />
                  <span>{lang === 'fa' ? 'مهندس بازبین / کنترل‌کننده مضاعف:' : 'Peer Reviewer / QC Checker:'}</span>
                </span>
              </label>
              <input
                type="text"
                value={formData.checkerName || ''}
                onChange={(e) => handleChange('checkerName', e.target.value)}
                placeholder={lang === 'fa' ? 'مهندس علی کمالی (ناظر هماهنگ‌کننده)' : 'Lead QC Checker'}
                className={inputClass}
              />
            </div>

            {/* Engineering Manager / Project Director */}
            <div>
              <label className={labelClass}>
                <span className="flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 text-[#d6b659]" />
                  <span>{lang === 'fa' ? 'ناظر عالیه یا مدیر پروژه مهندسی:' : 'Engineering Manager / Director:'}</span>
                </span>
              </label>
              <input
                type="text"
                value={formData.managerName || ''}
                onChange={(e) => handleChange('managerName', e.target.value)}
                placeholder={lang === 'fa' ? 'دفتر مهندسین مشاور / مدیر فنی پروژه' : 'Project Director / Consulting Firm'}
                className={inputClass}
              />
            </div>

            {/* Designer License / PE Number */}
            <div>
              <label className={labelClass}>
                <span className="flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-[#d6b659]" />
                  <span>{lang === 'fa' ? 'شماره پروانه مهندس طراح / محاسب:' : 'Designer PE License No.:'}</span>
                </span>
              </label>
              <input
                type="text"
                value={formData.licenseNumber || ''}
                onChange={(e) => handleChange('licenseNumber', e.target.value)}
                placeholder="نظام مهندسی: ۴۳۲۸-۱۰-۹"
                className={inputClass}
              />
            </div>

            {/* Checker License / Peer Reviewer PE Number */}
            <div>
              <label className={labelClass}>
                <span className="flex items-center gap-1.5">
                  <Stamp className="w-3.5 h-3.5 text-amber-500" />
                  <span>{lang === 'fa' ? 'شماره پروانه مهندس بازبین مستقل:' : 'Peer Reviewer PE License No.:'}</span>
                </span>
              </label>
              <input
                type="text"
                value={formData.checkerLicense || ''}
                onChange={(e) => handleChange('checkerLicense', e.target.value)}
                placeholder="نظام مهندسی: ۶۷۱۲-۱۰-۴"
                className={inputClass}
              />
            </div>

            {/* Design Notes */}
            <div className="md:col-span-2">
              <label className={labelClass}>
                <span className="flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-[#d6b659]" />
                  <span>{lang === 'fa' ? 'یادداشت‌های فنی سربرگ:' : 'Technical Notes / Remarks:'}</span>
                </span>
              </label>
              <textarea
                value={formData.notes || ''}
                onChange={(e) => handleChange('notes', e.target.value)}
                rows={2}
                placeholder={lang === 'fa' ? 'توضیحات و فرضیات آیین‌نامه‌ای اتصال' : 'Connection assumptions and design notes'}
                className="w-full text-xs font-semibold p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-[#d6b659]/50 transition-all"
              />
            </div>
          </div>

          {/* Stamp & Signature Checkbox Option */}
          <div 
            onClick={() => handleChange('showStampAndSignature', !formData.showStampAndSignature)}
            className="flex items-center gap-3 p-4 rounded-xl border border-[#d6b659]/40 bg-[#d6b659]/5 hover:bg-[#d6b659]/10 cursor-pointer transition-colors select-none"
          >
            <div className="text-[#8C7326] dark:text-[#d6b659]">
              {formData.showStampAndSignature ? (
                <CheckSquare className="w-5 h-5 text-emerald-600" />
              ) : (
                <Square className="w-5 h-5 text-slate-400" />
              )}
            </div>
            <div>
              <div className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Stamp className="w-4 h-4 text-[#8C7326] dark:text-[#d6b659]" />
                <span>{lang === 'fa' ? 'درج کادر مهر و امضای رسمی در گزارش و نقشه‌ها' : 'Include Official Stamp & Signature Block'}</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {lang === 'fa' 
                  ? 'کادر مخصوص مهر نظام مهندسی و امضای طراح و کنترلر در انتهای دفترچه محاسبات و کادر نقشه اتوکد رسم می‌شود.' 
                  : 'Render formal stamp & signature box for engineer & checker in PDF report & DXF layout.'}
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500">
            {savedToast ? (
              <span className="text-emerald-600 font-bold flex items-center gap-1">
                <Check className="w-4 h-4" />
                {lang === 'fa' ? 'اطلاعات ذخیره شد.' : 'Saved successfully.'}
              </span>
            ) : (
              <span>{lang === 'fa' ? 'تغییرات بلافاصله در PDF و DXF اعمال می‌شوند.' : 'Changes sync automatically with PDF & DXF.'}</span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
            >
              {lang === 'fa' ? 'انصراف' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex items-center gap-2 px-5 py-2 text-xs font-extrabold rounded-xl btn-tactile-gold text-slate-950 shadow-md transition-all active:scale-95"
            >
              <Check className="w-4 h-4" />
              <span>{lang === 'fa' ? 'ذخیره و بستن' : 'Save & Apply'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
