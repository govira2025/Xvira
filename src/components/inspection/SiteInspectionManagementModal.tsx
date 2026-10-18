import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  ClipboardCheck, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  Plus, 
  Search, 
  Filter, 
  Download, 
  RefreshCw, 
  FileText, 
  Calendar, 
  Building2, 
  Tag, 
  Edit3, 
  Trash2, 
  Smartphone, 
  QrCode, 
  Sliders, 
  Wrench, 
  Compass, 
  Layers, 
  ExternalLink,
  Printer,
  Sparkles,
  Share2,
  Check,
  Eye,
  AlertCircle
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { 
  fetchTenantInspections, 
  createTenantInspection, 
  updateTenantInspection, 
  deleteTenantInspection,
  fetchTenantDossiers,
  fetchTenantWorkOrders,
  InspectionRecord,
  InspectionType,
  InspectionStatus,
  DossierRecord,
  WorkOrderRecord,
  UserProfile,
  TenantInfo
} from '../../services/neonProjectsService';
import { useAppStore } from '../../store';
import { Language } from '../../types';
import { SectionHelpButton } from '../common/SectionHelpButton';

interface SiteInspectionManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  currentUser?: UserProfile | null;
  currentTenant?: TenantInfo | null;
  onOpenMobileInspection?: () => void;
}

export const SiteInspectionManagementModal: React.FC<SiteInspectionManagementModalProps> = ({
  isOpen,
  onClose,
  lang,
  currentUser,
  currentTenant,
  onOpenMobileInspection,
}) => {
  const isRTL = lang === 'fa' || lang === 'ar';
  const tenantId = currentTenant?.id || 1;
  const isViewer = currentUser?.role === 'viewer';
  const isAdmin = currentUser?.role === 'owner' || currentUser?.role === 'admin';
  const { projectMetadata } = useAppStore();

  // Tabs
  const [activeTab, setActiveTab] = useState<'inspections' | 'tolerances' | 'field_sync'>('inspections');

  // State
  const [inspections, setInspections] = useState<InspectionRecord[]>([]);
  const [dossiers, setDossiers] = useState<DossierRecord[]>([]);
  const [workOrders, setWorkOrders] = useState<WorkOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('ALL');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('ALL');

  // Modals inside inspection
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingInspection, setEditingInspection] = useState<InspectionRecord | null>(null);
  const [viewingCertificate, setViewingCertificate] = useState<InspectionRecord | null>(null);

  // Plumbness calculator state
  const [columnHeightM, setColumnHeightM] = useState<number>(12);
  const [measuredDeviationMm, setMeasuredDeviationMm] = useState<number>(8);

  // Form State for Create/Edit
  const [formInspectionNumber, setFormInspectionNumber] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formDossierId, setFormDossierId] = useState<string>('');
  const [formWorkOrderId, setFormWorkOrderId] = useState<string>('');
  const [formType, setFormType] = useState<InspectionType>('visual_vt');
  const [formLocation, setFormLocation] = useState<'workshop' | 'site_erection'>('workshop');
  const [formInspectorName, setFormInspectorName] = useState('');
  const [formInspectorOrg, setFormInspectorOrg] = useState('');
  const [formLicenseNumber, setFormLicenseNumber] = useState('');
  const [formStatus, setFormStatus] = useState<InspectionStatus>('passed');
  const [formDefects, setFormDefects] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formChecklist, setFormChecklist] = useState({
    profilesMatch: true,
    weldQuality: true,
    boltsTorque: true,
    plumbness: true,
    surfaceCleaning: true,
  });

  // Load Data
  const loadData = async () => {
    setLoading(true);
    try {
      const [fetchedInspections, fetchedDossiers, fetchedOrders] = await Promise.all([
        fetchTenantInspections(tenantId),
        fetchTenantDossiers(tenantId),
        fetchTenantWorkOrders(tenantId),
      ]);
      setInspections(fetchedInspections);
      setDossiers(fetchedDossiers);
      setWorkOrders(fetchedOrders);
    } catch (err) {
      console.error('Failed to load inspections data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen, tenantId]);

  // Plumbness Calculation according to AISC 303 Code of Standard Practice
  // Tolerance = H / 500, but not to exceed 25mm for columns up to 20 stories.
  const plumbnessToleranceMm = useMemo(() => {
    const rawTol = (columnHeightM * 1000) / 500;
    return Math.min(25, Math.max(6, Math.round(rawTol * 10) / 10));
  }, [columnHeightM]);

  const isPlumbnessPassed = useMemo(() => {
    return measuredDeviationMm <= plumbnessToleranceMm;
  }, [measuredDeviationMm, plumbnessToleranceMm]);

  // Filtered Inspections
  const filteredInspections = useMemo(() => {
    return inspections.filter(item => {
      if (selectedTypeFilter !== 'ALL' && item.inspectionType !== selectedTypeFilter) return false;
      if (selectedStatusFilter !== 'ALL' && item.status !== selectedStatusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const num = item.inspectionNumber.toLowerCase();
        const title = item.title.toLowerCase();
        const inspector = item.inspectorName.toLowerCase();
        const dossierTitle = item.dossier?.title?.toLowerCase() || '';
        return num.includes(q) || title.includes(q) || inspector.includes(q) || dossierTitle.includes(q);
      }
      return true;
    });
  }, [inspections, selectedTypeFilter, selectedStatusFilter, searchQuery]);

  // Statistics
  const stats = useMemo(() => {
    const total = inspections.length;
    const passed = inspections.filter(i => i.status === 'passed').length;
    const conditional = inspections.filter(i => i.status === 'conditional').length;
    const rejected = inspections.filter(i => i.status === 'rejected').length;
    const passRate = total > 0 ? Math.round((passed / total) * 100) : 100;
    return { total, passed, conditional, rejected, passRate };
  }, [inspections]);

  // Open Create Modal
  const handleOpenCreate = () => {
    const nextSeq = inspections.length + 801;
    setFormInspectionNumber(`QC-1403-${nextSeq}`);
    setFormTitle('بازرسی ابعادی و آزمون کیفی اتصالات سازه');
    setFormDossierId(dossiers.length > 0 ? String(dossiers[0].id) : '');
    setFormWorkOrderId(workOrders.length > 0 ? String(workOrders[0].id) : '');
    setFormType('visual_vt');
    setFormLocation('workshop');
    setFormInspectorName(currentUser?.name || 'مهندس ناظر کنترل کیفیت');
    setFormInspectorOrg('واحد کنترل کیفیت (QC) سازه');
    setFormLicenseNumber('ASNT-VT-84920');
    setFormStatus('passed');
    setFormDefects('');
    setFormNotes('تمامی مراحل ساخت و مونتاژ طبق نقشه‌های مصوب شاپ‌دراویینگ و استاندارد AWS D1.1 ارزیابی گردید.');
    setFormChecklist({
      profilesMatch: true,
      weldQuality: true,
      boltsTorque: true,
      plumbness: true,
      surfaceCleaning: true,
    });
    setEditingInspection(null);
    setShowAddModal(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (item: InspectionRecord) => {
    setFormInspectionNumber(item.inspectionNumber);
    setFormTitle(item.title);
    setFormDossierId(item.dossierId ? String(item.dossierId) : '');
    setFormWorkOrderId(item.workOrderId ? String(item.workOrderId) : '');
    setFormType(item.inspectionType);
    setFormLocation(item.location);
    setFormInspectorName(item.inspectorName);
    setFormInspectorOrg(item.inspectorOrg || '');
    setFormLicenseNumber(item.licenseNumber || '');
    setFormStatus(item.status);
    setFormDefects(item.defectsSummary || '');
    setFormNotes(item.notes || '');
    setFormChecklist({
      profilesMatch: item.checklist?.profilesMatch !== false,
      weldQuality: item.checklist?.weldQuality !== false,
      boltsTorque: item.checklist?.boltsTorque !== false,
      plumbness: item.checklist?.plumbness !== false,
      surfaceCleaning: item.checklist?.surfaceCleaning !== false,
    });
    setEditingInspection(item);
    setShowAddModal(true);
  };

  // Save Form (Create or Update)
  const handleSaveInspection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formInspectionNumber.trim() || !formTitle.trim() || !formInspectorName.trim()) {
      alert('لطفاً شماره بازرسی، عنوان و نام بازرس را تکمیل نمایید.');
      return;
    }

    try {
      const payload: Partial<InspectionRecord> = {
        inspectionNumber: formInspectionNumber.trim(),
        title: formTitle.trim(),
        dossierId: formDossierId ? parseInt(formDossierId) : null,
        workOrderId: formWorkOrderId ? parseInt(formWorkOrderId) : null,
        inspectionType: formType,
        location: formLocation,
        inspectorName: formInspectorName.trim(),
        inspectorOrg: formInspectorOrg.trim() || null,
        licenseNumber: formLicenseNumber.trim() || null,
        status: formStatus,
        checklist: formChecklist,
        defectsSummary: formDefects.trim() || null,
        notes: formNotes.trim() || null,
      };

      if (editingInspection) {
        await updateTenantInspection(tenantId, editingInspection.id, payload);
      } else {
        await createTenantInspection(tenantId, payload);
      }
      setShowAddModal(false);
      await loadData();
    } catch (err: any) {
      alert(err?.message || 'خطا در ثبت گزارش بازرسی');
    }
  };

  // Delete Inspection
  const handleDeleteInspection = async (id: number) => {
    if (!confirm('آیا از حذف این گزارش بازرسی کیفی اطمینان دارید؟')) return;
    try {
      await deleteTenantInspection(tenantId, id);
      await loadData();
    } catch (err: any) {
      alert(err?.message || 'خطا در حذف گزارش');
    }
  };

  // Helper for Type labels & styling
  const getTypeBadge = (type: InspectionType) => {
    switch (type) {
      case 'visual_vt':
        return { label: 'VT چشمی', bg: 'bg-blue-500/10 text-blue-400 border-blue-500/30' };
      case 'ultrasonic_ut':
        return { label: 'UT التراسونیک', bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' };
      case 'penetrant_pt':
        return { label: 'PT مایع نافذ', bg: 'bg-purple-500/10 text-purple-400 border-purple-500/30' };
      case 'magnetic_mt':
        return { label: 'MT ذرات مغناطیسی', bg: 'bg-amber-500/10 text-amber-400 border-amber-500/30' };
      case 'torque_test':
        return { label: 'تست گشتاور پیچ', bg: 'bg-rose-500/10 text-rose-400 border-rose-500/30' };
      case 'erection_plumb':
        return { label: 'شاقولی نصب سازه', bg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30' };
      case 'paint_dft':
        return { label: 'ضخامت رنگ DFT', bg: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30' };
      case 'dimensional':
        return { label: 'کنترل ابعادی', bg: 'bg-slate-500/10 text-slate-300 border-slate-500/30' };
      default:
        return { label: type, bg: 'bg-slate-500/10 text-slate-400 border-slate-500/30' };
    }
  };

  // Helper for Status Badge
  const getStatusBadge = (status: InspectionStatus) => {
    switch (status) {
      case 'passed':
        return { label: 'تأیید شد (Passed)', icon: CheckCircle2, cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' };
      case 'conditional':
        return { label: 'مشروط / رفع نقص', icon: AlertTriangle, cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' };
      case 'rejected':
        return { label: 'مردود (Rejected)', icon: XCircle, cls: 'bg-rose-500/15 text-rose-300 border-rose-500/30' };
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-md overflow-hidden"
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-6xl max-h-[92vh] flex flex-col bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden text-slate-100"
      >
        {/* Top Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-400 p-0.5 flex items-center justify-center shadow-lg shadow-emerald-500/20 text-slate-950 font-bold">
              <ClipboardCheck className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-white">
                  {lang === 'fa' ? 'سامانه نظارت کارگاهی، بازرسی کیفیت (QA/QC) و نصب سازه' : 'Site Erection & Quality Inspection System'}
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  AISC 303 & AWS D1.1
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {lang === 'fa' 
                  ? 'ثبت گزارش‌های NDT، بازرسی جوش و اتصالات، تست ترکمتر پیچ‌ها و کنترل رواداری‌های نصب سازه' 
                  : 'NDT inspection reports, weld & bolt QC, torque audits, and AISC erection plumbness tolerances'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadData}
              disabled={loading}
              title={lang === 'fa' ? 'بارگذاری مجدد' : 'Refresh'}
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer border border-slate-700"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
            </button>
            <SectionHelpButton sectionKey="site_inspection" lang={lang} variant="pill" />
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer border border-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Switcher & Navigation */}
        <div className="px-4 sm:px-6 pt-3 pb-2 border-b border-slate-800 bg-slate-900/50 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveTab('inspections')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'inspections'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{lang === 'fa' ? 'گزارش‌های بازرسی و تست NDT' : 'NDT & QC Reports'}</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-800 text-emerald-300 font-mono">
                {inspections.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('tolerances')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'tolerances'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Compass className="w-4 h-4" />
              <span>{lang === 'fa' ? 'رواداری‌های شاقولی و نصب (AISC 303)' : 'Erection Tolerances'}</span>
            </button>

            <button
              onClick={() => setActiveTab('field_sync')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'field_sync'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              <span>{lang === 'fa' ? 'نظارت سر صحنه و QR موبایل' : 'Live Field Mobile'}</span>
            </button>
          </div>

          {activeTab === 'inspections' && (
            <button
              onClick={handleOpenCreate}
              disabled={isViewer}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-2 shadow-lg transition-all cursor-pointer ${
                isViewer 
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>{lang === 'fa' ? 'ثبت گزارش بازرسی جدید' : 'New Inspection Report'}</span>
            </button>
          )}
        </div>

        {/* Tab 1: Inspections List */}
        {activeTab === 'inspections' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            {/* Stat Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-slate-400">{lang === 'fa' ? 'کل گزارش‌های بازرسی' : 'Total Reports'}</div>
                  <div className="text-xl font-black text-white font-mono mt-0.5">{stats.total}</div>
                </div>
                <div className="w-9 h-9 rounded-lg bg-slate-800 flex items-center justify-center text-slate-300">
                  <FileText className="w-4 h-4" />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-900/40 flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-emerald-400">{lang === 'fa' ? 'تأیید نهایی (Passed)' : 'Passed'}</div>
                  <div className="text-xl font-black text-emerald-300 font-mono mt-0.5">{stats.passed}</div>
                </div>
                <div className="w-9 h-9 rounded-lg bg-emerald-900/40 flex items-center justify-center text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-950/20 border border-amber-900/40 flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-amber-400">{lang === 'fa' ? 'مشروط / نیازمند رفع عیب' : 'Conditional'}</div>
                  <div className="text-xl font-black text-amber-300 font-mono mt-0.5">{stats.conditional}</div>
                </div>
                <div className="w-9 h-9 rounded-lg bg-amber-900/40 flex items-center justify-center text-amber-400">
                  <AlertTriangle className="w-4 h-4" />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-rose-950/20 border border-rose-900/40 flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-rose-400">{lang === 'fa' ? 'مردود (Rejected)' : 'Rejected'}</div>
                  <div className="text-xl font-black text-rose-300 font-mono mt-0.5">{stats.rejected}</div>
                </div>
                <div className="w-9 h-9 rounded-lg bg-rose-900/40 flex items-center justify-center text-rose-400">
                  <XCircle className="w-4 h-4" />
                </div>
              </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex-1 min-w-[200px] relative">
                <Search className="w-4 h-4 text-slate-500 absolute top-1/2 -translate-y-1/2 left-3 rtl:left-auto rtl:right-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={lang === 'fa' ? 'جستجو بر اساس شماره گزارش، عنوان یا نام بازرس...' : 'Search reports, inspector, code...'}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 rtl:pl-3 rtl:pr-9 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={selectedTypeFilter}
                  onChange={(e) => setSelectedTypeFilter(e.target.value)}
                  className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                >
                  <option value="ALL">{lang === 'fa' ? 'همه روش‌های بازرسی' : 'All Inspection Types'}</option>
                  <option value="visual_vt">VT - چشمی</option>
                  <option value="ultrasonic_ut">UT - التراسونیک</option>
                  <option value="penetrant_pt">PT - مایع نافذ</option>
                  <option value="magnetic_mt">MT - ذرات مغناطیسی</option>
                  <option value="torque_test">Torque - تست گشتاور پیچ</option>
                  <option value="erection_plumb">Plumbness - شاقولی نصب</option>
                  <option value="paint_dft">DFT - ضخامت رنگ</option>
                  <option value="dimensional">Dimensional - کنترل ابعادی</option>
                </select>

                <select
                  value={selectedStatusFilter}
                  onChange={(e) => setSelectedStatusFilter(e.target.value)}
                  className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                >
                  <option value="ALL">{lang === 'fa' ? 'همه وضعیت‌ها' : 'All Statuses'}</option>
                  <option value="passed">{lang === 'fa' ? 'تأیید شده (Passed)' : 'Passed'}</option>
                  <option value="conditional">{lang === 'fa' ? 'مشروط (Conditional)' : 'Conditional'}</option>
                  <option value="rejected">{lang === 'fa' ? 'مردود (Rejected)' : 'Rejected'}</option>
                </select>
              </div>
            </div>

            {/* Inspections Grid / Cards */}
            {filteredInspections.length === 0 ? (
              <div className="p-12 text-center border border-dashed border-slate-800 rounded-2xl bg-slate-950/20">
                <ClipboardCheck className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                <h4 className="text-sm font-bold text-slate-300">
                  {lang === 'fa' ? 'هیچ گزارش بازرسی کیفی یافت نشد' : 'No inspection reports found'}
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  {lang === 'fa' ? 'می‌توانید با دکمه بالا یک بازرسی جدید ثبت کنید.' : 'Click "New Inspection Report" to create one.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredInspections.map((item) => {
                  const typeBadge = getTypeBadge(item.inspectionType);
                  const statusBadge = getStatusBadge(item.status);
                  const StatusIcon = statusBadge.icon;

                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/90 hover:border-slate-700 transition-all space-y-3 flex flex-col justify-between"
                    >
                      <div>
                        {/* Top Meta */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-black text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                              {item.inspectionNumber}
                            </span>
                            <span className={`text-[10px] px-2 py-0.5 rounded font-bold border ${typeBadge.bg}`}>
                              {typeBadge.label}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                              {item.location === 'site_erection' 
                                ? (lang === 'fa' ? 'سایت نصب' : 'Erection Site') 
                                : (lang === 'fa' ? 'کارگاه ساخت' : 'Workshop')}
                            </span>
                          </div>

                          <div className={`flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border ${statusBadge.cls}`}>
                            <StatusIcon className="w-3.5 h-3.5" />
                            <span>{statusBadge.label}</span>
                          </div>
                        </div>

                        {/* Title */}
                        <h3 className="text-sm font-extrabold text-white mt-2 leading-relaxed">
                          {item.title}
                        </h3>

                        {/* Associated Dossier or Work Order */}
                        {(item.dossier || item.workOrder) && (
                          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                            {item.dossier && (
                              <span className="flex items-center gap-1 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                                <Building2 className="w-3 h-3 text-indigo-400" />
                                <span>{item.dossier.title} ({item.dossier.dossierNumber})</span>
                              </span>
                            )}
                            {item.workOrder && (
                              <span className="flex items-center gap-1 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                                <Wrench className="w-3 h-3 text-amber-400" />
                                <span>{item.workOrder.orderNumber}</span>
                              </span>
                            )}
                          </div>
                        )}

                        {/* Defects or Findings */}
                        {item.defectsSummary && (
                          <p className="mt-2 text-xs text-slate-300 bg-slate-900/60 p-2 rounded-lg border border-slate-800/80 leading-relaxed">
                            <span className="font-bold text-slate-400">{lang === 'fa' ? 'شرح مشاهدات و عیوب: ' : 'Findings: '}</span>
                            {item.defectsSummary}
                          </p>
                        )}

                        {/* Inspector Info & Digital Hash */}
                        <div className="mt-2 pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between text-[11px] text-slate-400 gap-2">
                          <div>
                            <span className="text-slate-300 font-semibold">{item.inspectorName}</span>
                            {item.inspectorOrg && <span className="text-slate-500"> | {item.inspectorOrg}</span>}
                            {item.licenseNumber && <span className="font-mono text-slate-500"> ({item.licenseNumber})</span>}
                          </div>

                          {item.digitalHash && (
                            <span className="font-mono text-[9px] text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800" title={item.digitalHash}>
                              {item.digitalHash.substring(0, 18)}...
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Card Actions */}
                      <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between">
                        <span className="text-[10px] text-slate-500 font-mono">
                          {new Date(item.signedOffAt).toLocaleDateString(isRTL ? 'fa-IR' : 'en-US')}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setViewingCertificate(item)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{lang === 'fa' ? 'مشاهده گواهی QC' : 'Certificate'}</span>
                          </button>

                          {!isViewer && (
                            <button
                              onClick={() => handleOpenEdit(item)}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                              title={lang === 'fa' ? 'ویرایش' : 'Edit'}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {isAdmin && (
                            <button
                              onClick={() => handleDeleteInspection(item.id)}
                              className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors cursor-pointer"
                              title={lang === 'fa' ? 'حذف' : 'Delete'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: AISC 303 Erection Tolerances & Plumbness */}
        {activeTab === 'tolerances' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
            {/* Plumbness Calculator Card */}
            <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 flex items-center justify-center">
                    <Compass className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-white">
                      {lang === 'fa' ? 'محاسبه‌گر انحراف شاقولی ستون‌ها (Column Plumbness Calculator)' : 'AISC 303 Plumbness Calculator'}
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      {lang === 'fa' 
                        ? 'بر اساس استاندارد AISC 303 Code of Standard Practice for Steel Buildings and Bridges' 
                        : 'Permissible erection tolerance: H/500 capped at 25mm'}
                    </p>
                  </div>
                </div>

                <div className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center gap-1.5 ${
                  isPlumbnessPassed 
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' 
                    : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                }`}>
                  {isPlumbnessPassed ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                  <span>{isPlumbnessPassed ? (lang === 'fa' ? 'در محدوده مجاز AISC' : 'Within Tolerance') : (lang === 'fa' ? 'انحراف غیرمجاز' : 'Out of Tolerance')}</span>
                </div>
              </div>

              {/* Input Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    {lang === 'fa' ? 'ارتفاع ستون یا تراز نصب (متر):' : 'Column Height (meters):'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    step="0.5"
                    value={columnHeightM}
                    onChange={(e) => setColumnHeightM(parseFloat(e.target.value) || 1)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-cyan-500"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    {lang === 'fa' ? 'فرمول رواداری مجاز: H / 500 (حداکثر ۲۵ میلی‌متر)' : 'Standard limit: H/500 (Max 25 mm)'}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    {lang === 'fa' ? 'انحراف اندازه‌گیری‌شده با توتال استیشن / شاقول (میلی‌متر):' : 'Measured Field Deviation (mm):'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={measuredDeviationMm}
                    onChange={(e) => setMeasuredDeviationMm(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-cyan-500"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    {lang === 'fa' ? 'ثبت‌شده در برگه نقشه‌برداری نصب' : 'Surveyor measured offset'}
                  </span>
                </div>
              </div>

              {/* Result Summary Bar */}
              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-[11px] text-slate-400">{lang === 'fa' ? 'حداکثر رواداری مجاز انحراف (Tolerance Limit):' : 'Allowable Tolerance:'}</div>
                  <div className="text-base font-black text-cyan-400 font-mono">
                    {plumbnessToleranceMm} <span className="text-xs text-slate-400 font-sans">میلی‌متر (mm)</span>
                  </div>
                </div>

                <div className="space-y-0.5">
                  <div className="text-[11px] text-slate-400">{lang === 'fa' ? 'انحراف واقعی ثبت‌شده (Actual Offset):' : 'Actual Offset:'}</div>
                  <div className={`text-base font-black font-mono ${isPlumbnessPassed ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {measuredDeviationMm} <span className="text-xs text-slate-400 font-sans">میلی‌متر (mm)</span>
                  </div>
                </div>

                <div className="space-y-0.5">
                  <div className="text-[11px] text-slate-400">{lang === 'fa' ? 'حاشیه اطمینان (Margin):' : 'Margin:'}</div>
                  <div className="text-base font-black text-white font-mono">
                    {(plumbnessToleranceMm - measuredDeviationMm).toFixed(1)} <span className="text-xs text-slate-400 font-sans">میلی‌متر</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Standard Tolerances Reference Table */}
            <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3">
              <h4 className="text-xs font-black text-slate-200 flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-400" />
                <span>{lang === 'fa' ? 'جدول راهنمای جامع رواداری‌های نصب سازه فولادی طبق AISC 303 & مبحث دهم مقررات ملی' : 'Steel Erection Tolerances Reference'}</span>
              </h4>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-slate-300">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 bg-slate-900/80">
                      <th className="py-2.5 px-3 text-start">{lang === 'fa' ? 'المان و نوع کنترل' : 'Item & Check'}</th>
                      <th className="py-2.5 px-3 text-start">{lang === 'fa' ? 'حد رواداری مجاز (AISC 303)' : 'Permissible Limit'}</th>
                      <th className="py-2.5 px-3 text-start">{lang === 'fa' ? 'روش اندازه‌گیری و تست' : 'Test Method'}</th>
                      <th className="py-2.5 px-3 text-start">{lang === 'fa' ? 'اقدام در صورت عدم انطباق' : 'Corrective Action'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-medium">
                    <tr className="hover:bg-slate-900/40">
                      <td className="py-2.5 px-3 font-bold text-white">تراز صفحه ستون (Base Plate Elevation)</td>
                      <td className="py-2.5 px-3 font-mono text-cyan-400">±3 mm</td>
                      <td className="py-2.5 px-3">نیوو و شیلنگ تراز دقیق</td>
                      <td className="py-2.5 px-3 text-amber-300">تنظیم مهره تراز و ضخامت ملات گروت</td>
                    </tr>
                    <tr className="hover:bg-slate-900/40">
                      <td className="py-2.5 px-3 font-bold text-white">انحراف محور ستون‌ها از آکس (Column Alignment)</td>
                      <td className="py-2.5 px-3 font-mono text-cyan-400">±6 mm</td>
                      <td className="py-2.5 px-3">توتال استیشن نقشه‌برداری</td>
                      <td className="py-2.5 px-3 text-amber-300">گشاد کردن سوراخ یا شیم‌گذاری طبق تایید محاسب</td>
                    </tr>
                    <tr className="hover:bg-slate-900/40">
                      <td className="py-2.5 px-3 font-bold text-white">شاقولی ستون تا ۲۰ طبقه (Plumbness)</td>
                      <td className="py-2.5 px-3 font-mono text-cyan-400">H / 500 (حداکثر 25mm)</td>
                      <td className="py-2.5 px-3">شاقول لیزری / دوربین زاویه‌سنج</td>
                      <td className="py-2.5 px-3 text-rose-300">مهارکش، کابل‌کشی و اصلاح بادبندها قبل از سفت‌کاری</td>
                    </tr>
                    <tr className="hover:bg-slate-900/40">
                      <td className="py-2.5 px-3 font-bold text-white">گپ اتصال فلنجی گیردار (Flange Plate Gap)</td>
                      <td className="py-2.5 px-3 font-mono text-cyan-400">حداکثر 2 mm</td>
                      <td className="py-2.5 px-3">فیلر اندازه‌گیری گپ جوش</td>
                      <td className="py-2.5 px-3 text-amber-300">شیم فولادی پرکننده یا سنگ‌زنی موضعی</td>
                    </tr>
                    <tr className="hover:bg-slate-900/40">
                      <td className="py-2.5 px-3 font-bold text-white">پیش‌تنیدگی پیچ‌های اصطکاکی رده 10.9</td>
                      <td className="py-2.5 px-3 font-mono text-cyan-400">حداقل 70% مقاومت کششی نهایی</td>
                      <td className="py-2.5 px-3">ترکمتر کالیبره / واشر DTI</td>
                      <td className="py-2.5 px-3 text-rose-300">آچارکشی مجدد پیچ‌ها تا رسیدن به گشتاور مصوب</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Field Mobile Sync & QR */}
        {activeTab === 'field_sync' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
              {/* Left Column: QR Code */}
              <div className="p-6 rounded-2xl bg-slate-950/70 border border-slate-800 flex flex-col items-center text-center space-y-4">
                <div className="p-4 bg-white rounded-2xl shadow-inner">
                  <QRCodeSVG 
                    value={window.location.origin + '/?mode=inspection&tenant=' + tenantId}
                    size={190}
                    level="H"
                  />
                </div>

                <div>
                  <h4 className="text-sm font-extrabold text-white">
                    {lang === 'fa' ? 'بارکد نظارت و تأیید سر صحنه (Live Field Sign-Off)' : 'Live Mobile Inspection QR'}
                  </h4>
                  <p className="text-xs text-slate-400 mt-1 max-w-xs">
                    {lang === 'fa' 
                      ? 'دوربین گوشی یا تبلت کارگاهی خود را مقابل این بارکد قرار دهید تا فرم نظارت لمسی باز شود.' 
                      : 'Scan with mobile to open the touch-optimized field inspection tool.'}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    onClick={() => {
                      if (onOpenMobileInspection) {
                        onClose();
                        onOpenMobileInspection();
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20 cursor-pointer"
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>{lang === 'fa' ? 'باز کردن حالت موبایل هم‌اکنون' : 'Open Mobile Inspection View'}</span>
                  </button>
                </div>
              </div>

              {/* Right Column: Features and Instructions */}
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{lang === 'fa' ? 'امضای دیجیتال و کنترل کیفیت آفلاین' : 'Offline Field Sign-Off'}</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {lang === 'fa' 
                      ? 'مهندسان ناظر مقیم می‌توانند حتی در نقاط بدون پوشش اینترنت در پای ستون‌ها، چک‌لیست‌های تطابق مقاطع، سفت‌کاری پیچ‌ها و تست‌های جوش را بررسی و امضا کنند.' 
                      : 'Field inspectors can audit profiles, torque wrenches, and welds offline with instant device caching.'}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800 space-y-2">
                  <div className="flex items-center gap-2 text-cyan-400 font-bold text-xs">
                    <ShieldCheck className="w-4 h-4" />
                    <span>{lang === 'fa' ? 'کد هش رمزنگاری ضد جعل (Anti-Tamper Hash)' : 'Cryptographic Verification Stamp'}</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {lang === 'fa' 
                      ? 'تمامی تأییدیه‌ها بلافاصله با الگوریتم SHA-256 هش‌گذاری شده و غیرقابل دستکاری یا تغییر تاریخ می‌شوند.' 
                      : 'Every approved record generates a SHA-256 tamper-proof engineering verification hash.'}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800 space-y-2">
                  <div className="flex items-center gap-2 text-amber-400 font-bold text-xs">
                    <Wrench className="w-4 h-4" />
                    <span>{lang === 'fa' ? 'اتصال مستقیم به پرونده‌های فنی و خط ساخت' : 'Full ERP Pipeline Connection'}</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {lang === 'fa' 
                      ? 'گزارش‌های بازرسی مستقیماً به دستور کارهای ساخت و صورت‌وضعیت‌های مالی پروژه متصل هستند و از پرداخت صورت‌وضعیت پیش از تأییدیه QC جلوگیری می‌کنند.' 
                      : 'Quality approvals gate invoice releases and work order sign-offs across your shop floor.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Create/Edit Inspection Form */}
        <AnimatePresence>
          {showAddModal && (
            <div className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-md">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden p-5 sm:p-6 space-y-4 max-h-[90vh] flex flex-col"
              >
                <div className="flex items-center justify-between pb-3 border-b border-slate-800 shrink-0">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                      <ClipboardCheck className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm sm:text-base font-extrabold text-white">
                      {editingInspection 
                        ? (lang === 'fa' ? 'ویرایش گزارش بازرسی کیفی' : 'Edit Inspection Report') 
                        : (lang === 'fa' ? 'ثبت گزارش بازرسی و آزمون NDT جدید' : 'New Quality Inspection Report')}
                    </h3>
                  </div>
                  <button
                    onClick={() => setShowAddModal(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveInspection} className="flex-1 overflow-y-auto space-y-4 pr-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        {lang === 'fa' ? 'شماره گزارش بازرسی:' : 'Inspection Number:'}
                      </label>
                      <input
                        type="text"
                        required
                        value={formInspectionNumber}
                        onChange={(e) => setFormInspectionNumber(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                        placeholder="QC-1403-805"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        {lang === 'fa' ? 'نوع بازرسی و آزمون:' : 'Inspection Type:'}
                      </label>
                      <select
                        value={formType}
                        onChange={(e) => setFormType(e.target.value as InspectionType)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                      >
                        <option value="visual_vt">VT - بازرسی چشمی جوش</option>
                        <option value="ultrasonic_ut">UT - آزمون التراسونیک جوش نفوذی</option>
                        <option value="penetrant_pt">PT - آزمون مایع نافذ</option>
                        <option value="magnetic_mt">MT - آزمون ذرات مغناطیسی</option>
                        <option value="torque_test">Torque - تست گشتاور پیچ‌های اصطکاکی</option>
                        <option value="erection_plumb">Plumbness - شاقولی و رواداری نصب سازه</option>
                        <option value="paint_dft">DFT - ضخامت‌سنجی رنگ و پوشش</option>
                        <option value="dimensional">Dimensional - کنترل ابعادی و شاپ</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      {lang === 'fa' ? 'عنوان گزارش بازرسی:' : 'Report Title:'}
                    </label>
                    <input
                      type="text"
                      required
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                      placeholder="تست جوش نفوذی اتصال گیردار تیر به ستون طبقه سوم"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        {lang === 'fa' ? 'پرونده فنی / پروژه مرتبط:' : 'Associated Dossier:'}
                      </label>
                      <select
                        value={formDossierId}
                        onChange={(e) => setFormDossierId(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                      >
                        <option value="">{lang === 'fa' ? '-- انتخاب پرونده فنی --' : '-- None --'}</option>
                        {dossiers.map(d => (
                          <option key={d.id} value={d.id}>{d.title} ({d.dossierNumber})</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        {lang === 'fa' ? 'دستور کار خط ساخت مرتبط:' : 'Work Order:'}
                      </label>
                      <select
                        value={formWorkOrderId}
                        onChange={(e) => setFormWorkOrderId(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                      >
                        <option value="">{lang === 'fa' ? '-- انتخاب دستور کار --' : '-- None --'}</option>
                        {workOrders.map(wo => (
                          <option key={wo.id} value={wo.id}>{wo.orderNumber} - {wo.title.substring(0, 30)}...</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        {lang === 'fa' ? 'محل بازرسی:' : 'Location:'}
                      </label>
                      <select
                        value={formLocation}
                        onChange={(e) => setFormLocation(e.target.value as any)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                      >
                        <option value="workshop">{lang === 'fa' ? 'کارگاه ساخت اسکلت' : 'Fabrication Workshop'}</option>
                        <option value="site_erection">{lang === 'fa' ? 'سایت نصب پروژه' : 'Erection Site'}</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        {lang === 'fa' ? 'نام بازرس / مهندس ناظر:' : 'Inspector Name:'}
                      </label>
                      <input
                        type="text"
                        required
                        value={formInspectorName}
                        onChange={(e) => setFormInspectorName(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        {lang === 'fa' ? 'شماره پروانه / سرتیفیکیت:' : 'License / Cert #:'}
                      </label>
                      <input
                        type="text"
                        value={formLicenseNumber}
                        onChange={(e) => setFormLicenseNumber(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                        placeholder="ASNT-UT-55219"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        {lang === 'fa' ? 'سازمان ناظر / آزمایشگاه بازرسی:' : 'Inspector Org / Lab:'}
                      </label>
                      <input
                        type="text"
                        value={formInspectorOrg}
                        onChange={(e) => setFormInspectorOrg(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                        placeholder="واحد کنترل کیفیت QC / آزمایشگاه جوش"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        {lang === 'fa' ? 'نتیجه و وضعیت نهایی:' : 'Inspection Status:'}
                      </label>
                      <select
                        value={formStatus}
                        onChange={(e) => setFormStatus(e.target.value as InspectionStatus)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-bold"
                      >
                        <option value="passed">{lang === 'fa' ? 'تأیید شد (Passed)' : 'Passed'}</option>
                        <option value="conditional">{lang === 'fa' ? 'مشروط / نیازمند اصلاح و بازرسی مجدد' : 'Conditional / Rework'}</option>
                        <option value="rejected">{lang === 'fa' ? 'مردود و ابطال (Rejected)' : 'Rejected'}</option>
                      </select>
                    </div>
                  </div>

                  {/* Checklist Toggles */}
                  <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                    <span className="text-xs font-bold text-slate-300 block mb-1">
                      {lang === 'fa' ? 'چک‌لیست استانداردهای بازرسی:' : 'Quality Audit Checklist:'}
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formChecklist.profilesMatch}
                          onChange={(e) => setFormChecklist({ ...formChecklist, profilesMatch: e.target.checked })}
                          className="rounded text-emerald-500 focus:ring-0"
                        />
                        <span className="text-slate-300">{lang === 'fa' ? 'تطابق مقاطع و ورق‌ها با نقشه‌ها' : 'Profile & Plate Match'}</span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formChecklist.weldQuality}
                          onChange={(e) => setFormChecklist({ ...formChecklist, weldQuality: e.target.checked })}
                          className="rounded text-emerald-500 focus:ring-0"
                        />
                        <span className="text-slate-300">{lang === 'fa' ? 'کیفیت بعد و نفوذ جوش (AWS D1.1)' : 'Weld Size & Penetration'}</span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formChecklist.boltsTorque}
                          onChange={(e) => setFormChecklist({ ...formChecklist, boltsTorque: e.target.checked })}
                          className="rounded text-emerald-500 focus:ring-0"
                        />
                        <span className="text-slate-300">{lang === 'fa' ? 'گشتاور و پیش‌تنیدگی پیچ‌های اصطکاکی' : 'Bolts Torque Audit'}</span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formChecklist.plumbness}
                          onChange={(e) => setFormChecklist({ ...formChecklist, plumbness: e.target.checked })}
                          className="rounded text-emerald-500 focus:ring-0"
                        />
                        <span className="text-slate-300">{lang === 'fa' ? 'شاقولی و رواداری نصب (AISC 303)' : 'Erection Plumbness'}</span>
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      {lang === 'fa' ? 'شرح مشاهدات، عیوب و دستورات رفع نقص:' : 'Defects Summary & Instructions:'}
                    </label>
                    <textarea
                      rows={2}
                      value={formDefects}
                      onChange={(e) => setFormDefects(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                      placeholder="در صورت وجود عیب، ترک جوش یا عدم سفت‌کاری، در این قسمت درج فرمایید..."
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      {lang === 'fa' ? 'یادداشت‌های فنی و مجوزهای صادره:' : 'Technical Notes & Permits:'}
                    </label>
                    <textarea
                      rows={2}
                      value={formNotes}
                      onChange={(e) => setFormNotes(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                      placeholder="مجوز بتن‌ریزی سقف یا ادامه ساخت صادر گردید..."
                    />
                  </div>

                  <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowAddModal(false)}
                      className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
                    >
                      {lang === 'fa' ? 'انصراف' : 'Cancel'}
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold shadow-lg shadow-emerald-500/20 cursor-pointer"
                    >
                      {editingInspection 
                        ? (lang === 'fa' ? 'ذخیره تغییرات' : 'Save Changes') 
                        : (lang === 'fa' ? 'صدور و ثبت نهایی گزارش' : 'Issue & Sign Report')}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Modal: View QC Certificate with Digital Stamp & QR */}
        <AnimatePresence>
          {viewingCertificate && (
            <div className="fixed inset-0 z-70 flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-md">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-2xl bg-white text-slate-950 border border-slate-300 rounded-2xl shadow-2xl overflow-hidden p-6 sm:p-8 space-y-5 max-h-[92vh] flex flex-col"
              >
                {/* Certificate Printable Header */}
                <div className="border-b-2 border-slate-900 pb-4 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center font-black text-xl">
                      QC
                    </div>
                    <div>
                      <h2 className="text-base sm:text-lg font-black tracking-tight text-slate-900">
                        {lang === 'fa' ? 'گواهی‌نامه بازرسی کیفیت و آزمون‌های غیرمخرب سازه' : 'Structural Quality & NDT Inspection Certificate'}
                      </h2>
                      <p className="text-xs text-slate-600 font-medium">
                        {lang === 'fa' ? 'سامانه یکپارچه مدیریت مهندسی سازه‌های فولادی XVIRA ERP' : 'XVIRA Structural Engineering Platform'}
                      </p>
                    </div>
                  </div>

                  <div className="text-end">
                    <div className="text-xs font-mono font-black text-slate-900">{viewingCertificate.inspectionNumber}</div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      {new Date(viewingCertificate.signedOffAt).toLocaleDateString(isRTL ? 'fa-IR' : 'en-US')}
                    </div>
                  </div>
                </div>

                {/* Certificate Body */}
                <div className="flex-1 overflow-y-auto space-y-4 text-xs">
                  <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <div>
                      <span className="text-slate-500 block text-[10px]">{lang === 'fa' ? 'عنوان بازرسی:' : 'Title:'}</span>
                      <span className="font-bold text-slate-900">{viewingCertificate.title}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">{lang === 'fa' ? 'روش آزمون:' : 'Method:'}</span>
                      <span className="font-bold text-slate-900">{getTypeBadge(viewingCertificate.inspectionType).label}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">{lang === 'fa' ? 'محل ارزیابی:' : 'Location:'}</span>
                      <span className="font-semibold text-slate-800">
                        {viewingCertificate.location === 'site_erection' ? 'سایت نصب پروژه' : 'کارگاه ساخت اسکلت'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">{lang === 'fa' ? 'نتیجه ارزیابی:' : 'Status:'}</span>
                      <span className={`font-black text-xs ${
                        viewingCertificate.status === 'passed' ? 'text-emerald-700' : 'text-amber-700'
                      }`}>
                        {getStatusBadge(viewingCertificate.status).label}
                      </span>
                    </div>
                  </div>

                  {/* Findings */}
                  {viewingCertificate.defectsSummary && (
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                      <span className="text-slate-600 font-bold block text-[11px]">{lang === 'fa' ? 'گزارش مشاهدات فنی و نتایج آزمون:' : 'Findings & Audit:'}</span>
                      <p className="text-slate-800 leading-relaxed font-serif text-xs">{viewingCertificate.defectsSummary}</p>
                    </div>
                  )}

                  {/* Stamp & Signatures */}
                  <div className="pt-4 border-t border-slate-200 grid grid-cols-2 gap-4 items-center">
                    <div className="space-y-1">
                      <div className="text-[10px] text-slate-500">{lang === 'fa' ? 'تأییدکننده و بازرس مسئول:' : 'Approved by:'}</div>
                      <div className="font-bold text-slate-900 text-xs">{viewingCertificate.inspectorName}</div>
                      {viewingCertificate.inspectorOrg && <div className="text-slate-600 text-[10px]">{viewingCertificate.inspectorOrg}</div>}
                      {viewingCertificate.licenseNumber && <div className="font-mono text-slate-500 text-[10px]">کد: {viewingCertificate.licenseNumber}</div>}
                    </div>

                    <div className="flex flex-col items-center justify-center p-2 bg-slate-50 rounded-xl border border-slate-200">
                      <QRCodeSVG 
                        value={`XVIRA-QC:${viewingCertificate.inspectionNumber}:${viewingCertificate.digitalHash}`}
                        size={64}
                        level="M"
                      />
                      <span className="text-[8px] font-mono text-slate-500 mt-1">DIGITAL QA SIGN-OFF</span>
                    </div>
                  </div>

                  {viewingCertificate.digitalHash && (
                    <div className="text-[9px] font-mono text-slate-500 bg-slate-100 p-2 rounded border border-slate-200 break-all text-center">
                      Cryptographic Hash: {viewingCertificate.digitalHash}
                    </div>
                  )}
                </div>

                {/* Footer buttons */}
                <div className="pt-3 border-t border-slate-200 flex items-center justify-between shrink-0">
                  <button
                    onClick={() => window.print()}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-2 cursor-pointer shadow-md"
                  >
                    <Printer className="w-4 h-4" />
                    <span>{lang === 'fa' ? 'چاپ گواهی بازرسی' : 'Print Certificate'}</span>
                  </button>

                  <button
                    onClick={() => setViewingCertificate(null)}
                    className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs cursor-pointer"
                  >
                    {lang === 'fa' ? 'بستن' : 'Close'}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
