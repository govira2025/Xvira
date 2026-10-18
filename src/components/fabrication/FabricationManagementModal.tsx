import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Factory, 
  Layers, 
  Wrench, 
  Plus, 
  Search, 
  Filter, 
  Download, 
  AlertTriangle, 
  CheckCircle2, 
  RefreshCw, 
  FileText, 
  Calendar, 
  Building2, 
  Tag, 
  Edit3, 
  Trash2, 
  Flame, 
  Scale, 
  Truck, 
  Coins, 
  ArrowRight, 
  ChevronRight, 
  Clock, 
  CheckCircle, 
  Sliders, 
  Receipt, 
  DollarSign, 
  Printer, 
  Sparkles,
  PieChart,
  HardHat,
  Scissors,
  Paintbrush
} from 'lucide-react';
import { 
  fetchTenantWorkOrders, 
  createTenantWorkOrder, 
  updateTenantWorkOrder, 
  deleteTenantWorkOrder,
  fetchTenantInvoices,
  createTenantInvoice,
  updateTenantInvoice,
  deleteTenantInvoice,
  fetchTenantDossiers,
  fetchTenantClients,
  WorkOrderRecord,
  WorkOrderStation,
  WorkOrderPriority,
  WorkOrderStatus,
  InvoiceRecord,
  InvoiceType,
  InvoiceStatus,
  InvoiceItem,
  DossierRecord,
  ClientRecord,
  UserProfile,
  TenantInfo
} from '../../services/neonProjectsService';
import { useProjectConnectionsStore, TotalProjectMTO } from '../../core/store/projectConnectionsStore';
import { useAppStore } from '../../store';
import { Language } from '../../types';
import { SectionHelpButton } from '../common/SectionHelpButton';
import { formatCurrencyAmount, getActiveCurrency, CurrencyCode } from '../../core/currency/currencyManager';

interface FabricationManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  currentUser?: UserProfile | null;
  currentTenant?: TenantInfo | null;
}

export const FabricationManagementModal: React.FC<FabricationManagementModalProps> = ({
  isOpen,
  onClose,
  lang,
  currentUser,
  currentTenant,
}) => {
  const isRTL = lang === 'fa' || lang === 'ar';
  const tenantId = currentTenant?.id || 1;
  const isViewer = currentUser?.role === 'viewer';
  const isAdmin = currentUser?.role === 'owner' || currentUser?.role === 'admin';
  const { projectMetadata } = useAppStore();

  // Tabs
  const [activeTab, setActiveTab] = useState<'kanban' | 'invoices' | 'summary'>('kanban');

  // State
  const [workOrders, setWorkOrders] = useState<WorkOrderRecord[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [dossiers, setDossiers] = useState<DossierRecord[]>([]);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStationFilter, setSelectedStationFilter] = useState<string>('ALL');
  const [selectedPriorityFilter, setSelectedPriorityFilter] = useState<string>('ALL');

  // Work Order Modal State
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<WorkOrderRecord | null>(null);
  const [orderFormData, setOrderFormData] = useState({
    orderNumber: '',
    title: '',
    dossierId: 0,
    station: 'cutting' as WorkOrderStation,
    priority: 'normal' as WorkOrderPriority,
    plannedWeightKg: 5000,
    completedWeightKg: 0,
    partsCount: 20,
    completedPartsCount: 0,
    status: 'pending' as WorkOrderStatus,
    assignedLead: '',
    targetDate: '',
    notes: '',
  });

  // Invoice Modal State
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<InvoiceRecord | null>(null);
  const [invoiceFormData, setInvoiceFormData] = useState({
    invoiceNumber: '',
    title: '',
    dossierId: 0,
    clientId: 0,
    type: 'progress_claim' as InvoiceType,
    totalAmount: '1000000000',
    currency: 'IRR',
    tonnageBilled: 25,
    status: 'draft' as InvoiceStatus,
    issueDate: new Date().toISOString().split('T')[0],
    dueDate: '',
    notes: '',
    itemsList: [] as InvoiceItem[],
  });

  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load Data
  const loadData = async () => {
    setLoading(true);
    try {
      const [ordersData, invData, dossiersData, clientsData] = await Promise.all([
        fetchTenantWorkOrders(tenantId),
        fetchTenantInvoices(tenantId),
        fetchTenantDossiers(tenantId),
        fetchTenantClients(tenantId),
      ]);
      setWorkOrders(ordersData);
      setInvoices(invData);
      setDossiers(dossiersData);
      setClients(clientsData);
    } catch (err) {
      console.error('Error loading fabrication data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen, tenantId]);

  // Project MTO
  const totalMTO: TotalProjectMTO = useMemo(() => {
    try {
      return useProjectConnectionsStore.getState().getTotalMTO();
    } catch {
      return {
        totalConnectionsCount: 0,
        passCount: 0,
        failCount: 0,
        passRatePercent: 0,
        totalSteelWeightKg: 0,
        totalSteelWeightTonnes: 0,
        totalSurfaceAreaM2: 0,
        estimatedPaintLiters: 0,
        totalBoltsCount: 0,
        boltsBySpec: {},
        totalWeldLengthMeters: 0,
        totalWeldWeightKg: 0,
        weldsBySize: {},
        maxGoverningDCR: 0,
        governingConnectionMark: '',
      };
    }
  }, [isOpen]);

  // Stations List
  const STATIONS: { id: WorkOrderStation; labelFa: string; labelEn: string; icon: any; color: string }[] = [
    { id: 'cutting', labelFa: '۱. برشکاری و پخ‌زنی', labelEn: '1. Cutting & Beveling', icon: Scissors, color: 'text-amber-500' },
    { id: 'drilling', labelFa: '۲. سوراخ‌کاری CNC', labelEn: '2. Drilling CNC', icon: Wrench, color: 'text-blue-500' },
    { id: 'assembly', labelFa: '۳. مونتاژ و فیکسچر', labelEn: '3. Assembly & Jig', icon: Factory, color: 'text-indigo-500' },
    { id: 'welding', labelFa: '۴. جوشکاری نفوذی/گوشه', labelEn: '4. CJP & Fillet Welding', icon: Flame, color: 'text-rose-500' },
    { id: 'sandblast_paint', labelFa: '۵. سندبلاست و رنگ', labelEn: '5. Sandblast & Paint', icon: Paintbrush, color: 'text-emerald-500' },
    { id: 'qc_inspection', labelFa: '۶. کنترل کیفی و NDT', labelEn: '6. QA/QC & NDT', icon: CheckCircle, color: 'text-purple-500' },
    { id: 'ready_dispatch', labelFa: '۷. آماده ارسال به کارگاه نصب', labelEn: '7. Ready for Dispatch', icon: Truck, color: 'text-teal-500' },
  ];

  // Statistics
  const stats = useMemo(() => {
    const totalPlannedKg = workOrders.reduce((acc, o) => acc + (o.plannedWeightKg || 0), 0);
    const totalCompletedKg = workOrders.reduce((acc, o) => acc + (o.completedWeightKg || 0), 0);
    const progressPercent = totalPlannedKg > 0 ? Math.round((totalCompletedKg / totalPlannedKg) * 100) : 0;
    const completedOrders = workOrders.filter(o => o.status === 'completed').length;
    const totalInvoicedAmount = invoices.reduce((acc, inv) => acc + (parseFloat(inv.totalAmount) || 0), 0);
    const totalPaidAmount = invoices
      .filter(inv => inv.status === 'paid')
      .reduce((acc, inv) => acc + (parseFloat(inv.totalAmount) || 0), 0);

    return {
      totalPlannedTonnes: Math.round(totalPlannedKg / 100) / 10,
      totalCompletedTonnes: Math.round(totalCompletedKg / 100) / 10,
      progressPercent,
      completedOrders,
      totalOrders: workOrders.length,
      totalInvoicedAmount,
      totalPaidAmount,
    };
  }, [workOrders, invoices]);

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    return workOrders.filter(o => {
      if (selectedStationFilter !== 'ALL' && o.station !== selectedStationFilter) return false;
      if (selectedPriorityFilter !== 'ALL' && o.priority !== selectedPriorityFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const num = (o.orderNumber || '').toLowerCase();
        const title = (o.title || '').toLowerCase();
        const lead = (o.assignedLead || '').toLowerCase();
        const dTitle = (o.dossier?.title || '').toLowerCase();
        return num.includes(q) || title.includes(q) || lead.includes(q) || dTitle.includes(q);
      }
      return true;
    });
  }, [workOrders, selectedStationFilter, selectedPriorityFilter, searchQuery]);

  // Advance Station
  const handleAdvanceStation = async (order: WorkOrderRecord) => {
    const currentIndex = STATIONS.findIndex(s => s.id === order.station);
    if (currentIndex < STATIONS.length - 1) {
      const nextStation = STATIONS[currentIndex + 1].id;
      const isFinal = currentIndex + 1 === STATIONS.length - 1;

      try {
        const updated = await updateTenantWorkOrder(tenantId, order.id, {
          station: nextStation,
          status: isFinal ? 'completed' : 'in_progress',
          completedWeightKg: order.plannedWeightKg,
          completedPartsCount: order.partsCount,
        });
        setWorkOrders(prev => prev.map(o => o.id === updated.id ? updated : o));
      } catch (err: any) {
        alert(err.message || 'خطا در ارتقای ایستگاه ساخت');
      }
    }
  };

  // Open Create Order Modal
  const handleOpenCreateOrder = () => {
    setEditingOrder(null);
    setOrderFormData({
      orderNumber: `WO-${Date.now().toString().slice(-4)}`,
      title: '',
      dossierId: dossiers[0]?.id || 0,
      station: 'cutting',
      priority: 'normal',
      plannedWeightKg: Math.round(totalMTO.totalSteelWeightKg || 5000),
      completedWeightKg: 0,
      partsCount: totalMTO.totalConnectionsCount || 20,
      completedPartsCount: 0,
      status: 'pending',
      assignedLead: '',
      targetDate: new Date(Date.now() + 10 * 86400000).toISOString().split('T')[0],
      notes: '',
    });
    setFormError(null);
    setIsOrderModalOpen(true);
  };

  // Open Edit Order Modal
  const handleOpenEditOrder = (order: WorkOrderRecord) => {
    setEditingOrder(order);
    setOrderFormData({
      orderNumber: order.orderNumber,
      title: order.title,
      dossierId: order.dossierId || 0,
      station: order.station,
      priority: order.priority,
      plannedWeightKg: order.plannedWeightKg,
      completedWeightKg: order.completedWeightKg,
      partsCount: order.partsCount,
      completedPartsCount: order.completedPartsCount,
      status: order.status,
      assignedLead: order.assignedLead || '',
      targetDate: order.targetDate ? order.targetDate.split('T')[0] : '',
      notes: order.notes || '',
    });
    setFormError(null);
    setIsOrderModalOpen(true);
  };

  // Submit Order
  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderFormData.orderNumber.trim() || !orderFormData.title.trim()) {
      setFormError(lang === 'fa' ? 'شماره دستور کار و عنوان الزامی است.' : 'Order number and title are required.');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      if (editingOrder) {
        const updated = await updateTenantWorkOrder(tenantId, editingOrder.id, orderFormData);
        setWorkOrders(prev => prev.map(o => o.id === updated.id ? updated : o));
      } else {
        const created = await createTenantWorkOrder(tenantId, orderFormData);
        setWorkOrders(prev => [created, ...prev]);
      }
      setIsOrderModalOpen(false);
    } catch (err: any) {
      setFormError(err.message || 'خطا در ثبت دستور کار');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Order
  const handleDeleteOrder = async (order: WorkOrderRecord) => {
    if (!window.confirm(lang === 'fa' ? `دستور کار "${order.title}" حذف شود؟` : `Delete order "${order.title}"?`)) return;
    try {
      await deleteTenantWorkOrder(tenantId, order.id);
      setWorkOrders(prev => prev.filter(o => o.id !== order.id));
    } catch (err: any) {
      alert(err.message || 'خطا در حذف');
    }
  };

  // Open Create Invoice Modal (with auto-population from MTO)
  const handleOpenCreateInvoice = () => {
    setEditingInvoice(null);
    const mtoWeightTonnes = Math.round((totalMTO.totalSteelWeightKg / 1000) * 10) / 10 || 20;
    const estimatedPricePerTon = 32000000;
    const estTotal = mtoWeightTonnes * estimatedPricePerTon;

    const initialItems: InvoiceItem[] = [
      {
        desc: lang === 'fa' ? `ساخت، مونتاژ و جوشکاری اتصالات فولادی (${totalMTO.totalConnectionsCount} تیپ اتصال)` : `Fabrication and welding of steel connections (${totalMTO.totalConnectionsCount} marks)`,
        qty: mtoWeightTonnes,
        unit: 'ton',
        unitPrice: String(estimatedPricePerTon),
        total: String(estTotal),
      },
      {
        desc: lang === 'fa' ? `سندبلاست و رنگ‌آمیزی اپوکسی لایه محافظ (${Math.round(totalMTO.totalSurfaceAreaM2 || 500)} متر مربع)` : `Sandblasting and epoxy painting (${Math.round(totalMTO.totalSurfaceAreaM2 || 500)} sqm)`,
        qty: Math.round(totalMTO.totalSurfaceAreaM2 || 500),
        unit: 'sqm',
        unitPrice: '550000',
        total: String(Math.round(totalMTO.totalSurfaceAreaM2 || 500) * 550000),
      },
    ];

    const grandTotal = initialItems.reduce((acc, it) => acc + (parseFloat(it.total) || 0), 0);

    setInvoiceFormData({
      invoiceNumber: `INV-${Date.now().toString().slice(-4)}`,
      title: lang === 'fa' 
        ? `صورت‌وضعیت کارکرد ساخت اسکلت فلزی پروژه ${projectMetadata.projectName || 'جاری'}`
        : `Progress billing for steel fabrication of ${projectMetadata.projectName || 'Current Project'}`,
      dossierId: dossiers[0]?.id || 0,
      clientId: clients[0]?.id || 0,
      type: 'progress_claim',
      totalAmount: String(grandTotal),
      currency: 'IRR',
      tonnageBilled: Math.round(mtoWeightTonnes),
      status: 'submitted',
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      notes: lang === 'fa' ? 'محاسبه شده بر اساس مقادیر واقعی متره MTO اتصالات نرم‌افزار Xvira PRO' : 'Calculated based on actual MTO schedule in Xvira PRO',
      itemsList: initialItems,
    });
    setFormError(null);
    setIsInvoiceModalOpen(true);
  };

  // Submit Invoice
  const handleSubmitInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceFormData.invoiceNumber.trim() || !invoiceFormData.title.trim() || !invoiceFormData.totalAmount) {
      setFormError(lang === 'fa' ? 'شماره فاکتور، عنوان و مبلغ کل الزامی است.' : 'Invoice number, title, and total are required.');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      if (editingInvoice) {
        const updated = await updateTenantInvoice(tenantId, editingInvoice.id, invoiceFormData);
        setInvoices(prev => prev.map(i => i.id === updated.id ? updated : i));
      } else {
        const created = await createTenantInvoice(tenantId, invoiceFormData);
        setInvoices(prev => [created, ...prev]);
      }
      setIsInvoiceModalOpen(false);
    } catch (err: any) {
      setFormError(err.message || 'خطا در ثبت صورت‌وضعیت');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Invoice
  const handleDeleteInvoice = async (inv: InvoiceRecord) => {
    if (!window.confirm(lang === 'fa' ? `آیا از حذف صورت‌وضعیت "${inv.invoiceNumber}" اطمینان دارید؟` : `Delete invoice "${inv.invoiceNumber}"?`)) return;
    try {
      await deleteTenantInvoice(tenantId, inv.id);
      setInvoices(prev => prev.filter(i => i.id !== inv.id));
    } catch (err: any) {
      alert(err.message || 'خطا در حذف صورت‌وضعیت');
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    const bom = '\uFEFF';
    let csv = `${bom}گزارش برنامه‌ریزی تولید و صورت‌وضعیت‌های ساخت اسکلت فلزی (Fabrication & Invoicing)\n`;
    csv += `سازمان: "${currentTenant?.name || 'دفتر مرکزی'}",تاریخ: "${new Date().toLocaleDateString('fa-IR')}"\n\n`;

    csv += `--- بخش ۱: دستور کارهای خط تولید (Work Orders) ---\n`;
    csv += `شماره دستور کار,عنوان,ایستگاه کاری,اولویت,وزن برنامه‌ریزی (kg),وزن تکمیل‌شده (kg),تعداد پارت,پیشرفت وزنی,وضعیت,مسئول ایستگاه\n`;
    workOrders.forEach(o => {
      const progress = o.plannedWeightKg > 0 ? Math.round((o.completedWeightKg / o.plannedWeightKg) * 100) : 0;
      csv += `"${o.orderNumber}","${o.title}","${o.station}","${o.priority}",${o.plannedWeightKg},${o.completedWeightKg},${o.partsCount},"${progress}%","${o.status}","${o.assignedLead || '-'}"\n`;
    });

    csv += `\n--- بخش ۲: صورت‌وضعیت‌های مالی و فاکتورها (Invoices) ---\n`;
    csv += `شماره صورت‌وضعیت,عنوان,نوع,تناژ صورت‌وضعیت شده (ton),مبلغ کل,واحد پولی,وضعیت,تاریخ صدور,سررسید\n`;
    invoices.forEach(i => {
      csv += `"${i.invoiceNumber}","${i.title}","${i.type}",${i.tonnageBilled || 0},"${i.totalAmount}","${i.currency}","${i.status}","${i.issueDate || '-'}","${i.dueDate || '-'}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Fabrication_and_Invoicing_${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-2 sm:p-4 md:p-6 bg-slate-950/80 backdrop-blur-md overflow-hidden">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 16 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className="relative w-full max-w-6xl max-h-[92vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden font-sans"
        dir={isRTL ? 'rtl' : 'ltr'}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400">
              <Factory className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  {lang === 'fa' ? 'برنامه‌ریزی تولید، ردیابی خط ساخت و صورت‌وضعیت مالی' : 'Shop Fabrication Tracking & Invoicing'}
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-mono font-bold bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30">
                  AZUvira ERP v3.2
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {lang === 'fa' 
                  ? `کارخانه / دفتر فنی: ${currentTenant?.name || 'دفتر مرکزی'} | ردیابی ۷ ایستگاه ساخت، دستور کارها و صدور صورت‌وضعیت بر اساس MTO`
                  : `Tenant: ${currentTenant?.name || 'Main Office'} | 7-station shop tracking, work orders & MTO-based billing`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCSV}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-700/80 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
              title={lang === 'fa' ? 'خروجی اکسل گزارش ساخت و مالی' : 'Export CSV'}
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">{lang === 'fa' ? 'اکسل گزارش' : 'Export'}</span>
            </button>

            <button
              onClick={loadData}
              disabled={loading}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer"
              title={lang === 'fa' ? 'به‌روزرسانی' : 'Refresh'}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <SectionHelpButton sectionKey="erp_fabrication" lang={lang} variant="pill" />

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Top Metric Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30">
          <div className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
              <span>{lang === 'fa' ? 'پیشرفت وزنی کل ساخت' : 'Tonnage Progress'}</span>
              <Scale className="w-3.5 h-3.5 text-indigo-500" />
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">{stats.progressPercent}%</span>
              <span className="text-xs text-slate-500 font-mono">({stats.totalCompletedTonnes} / {stats.totalPlannedTonnes} ton)</span>
            </div>
            <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full mt-2 overflow-hidden">
              <div className="bg-indigo-600 h-full rounded-full transition-all duration-500" style={{ width: `${stats.progressPercent}%` }} />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
              <span>{lang === 'fa' ? 'دستور کارهای فعال' : 'Active Orders'}</span>
              <HardHat className="w-3.5 h-3.5 text-amber-500" />
            </div>
            <div className="mt-1 text-lg sm:text-xl font-black text-slate-900 dark:text-white">
              {stats.completedOrders} / {stats.totalOrders} <span className="text-xs font-normal text-slate-500">{lang === 'fa' ? 'تکمیل‌شده' : 'done'}</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
              <span>{lang === 'fa' ? 'مجموع صورت‌وضعیت‌ها' : 'Total Invoiced'}</span>
              <Receipt className="w-3.5 h-3.5 text-blue-500" />
            </div>
            <div className="mt-1 text-base sm:text-lg font-black font-mono text-slate-900 dark:text-white truncate">
              {stats.totalInvoicedAmount.toLocaleString()} <span className="text-[10px] font-normal text-slate-500">ریال</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
              <span>{lang === 'fa' ? 'مطالبات تسویه‌شده' : 'Settled Amount'}</span>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            </div>
            <div className="mt-1 text-base sm:text-lg font-black font-mono text-emerald-600 dark:text-emerald-400 truncate">
              {stats.totalPaidAmount.toLocaleString()} <span className="text-[10px] font-normal text-slate-500">ریال</span>
            </div>
          </div>
        </div>

        {/* Tab Navigation & Search Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 w-full sm:w-auto">
            <button
              onClick={() => setActiveTab('kanban')}
              className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === 'kanban'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Factory className="w-3.5 h-3.5" />
              <span>{lang === 'fa' ? 'خط تولید و ایستگاه‌های ساخت' : 'Shop Floor & Kanban'}</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-200 dark:bg-slate-700">{workOrders.length}</span>
            </button>

            <button
              onClick={() => setActiveTab('invoices')}
              className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === 'invoices'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>{lang === 'fa' ? 'صورت‌وضعیت‌های مالی و فاکتور' : 'Invoices & Progress Claims'}</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-200 dark:bg-slate-700">{invoices.length}</span>
            </button>

            <button
              onClick={() => setActiveTab('summary')}
              className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === 'summary'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <PieChart className="w-3.5 h-3.5 text-amber-500" />
              <span>{lang === 'fa' ? 'داشبورد جامع ساخت' : 'Fabrication Dashboard'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            {!isViewer && (
              <>
                {activeTab === 'kanban' && (
                  <button
                    onClick={handleOpenCreateOrder}
                    className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{lang === 'fa' ? 'دستور کار جدید' : 'New Work Order'}</span>
                  </button>
                )}
                {activeTab === 'invoices' && (
                  <button
                    onClick={handleOpenCreateInvoice}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{lang === 'fa' ? 'صدور صورت‌وضعیت از MTO سازه' : 'Generate Invoice from MTO'}</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {activeTab === 'kanban' && (
            <div className="space-y-4">
              {/* Search & Filters */}
              <div className="flex flex-col md:flex-row items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                <div className="relative w-full md:w-80">
                  <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={lang === 'fa' ? 'جستجوی شماره دستور، عنوان، سرپرست کارگاه...' : 'Search work order, title, lead...'}
                    className="w-full ps-9 pe-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedStationFilter}
                    onChange={(e) => setSelectedStationFilter(e.target.value)}
                    className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
                  >
                    <option value="ALL">{lang === 'fa' ? 'همه ایستگاه‌ها' : 'All Stations'}</option>
                    {STATIONS.map(s => (
                      <option key={s.id} value={s.id}>{lang === 'fa' ? s.labelFa : s.labelEn}</option>
                    ))}
                  </select>

                  <select
                    value={selectedPriorityFilter}
                    onChange={(e) => setSelectedPriorityFilter(e.target.value)}
                    className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
                  >
                    <option value="ALL">{lang === 'fa' ? 'همه اولویت‌ها' : 'All Priorities'}</option>
                    <option value="urgent">{lang === 'fa' ? 'فوری' : 'Urgent'}</option>
                    <option value="high">{lang === 'fa' ? 'بالا' : 'High'}</option>
                    <option value="normal">{lang === 'fa' ? 'عادی' : 'Normal'}</option>
                  </select>
                </div>
              </div>

              {/* Work Orders List */}
              {loading ? (
                <div className="py-16 text-center text-slate-400">
                  <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-indigo-500" />
                  <p className="text-sm">{lang === 'fa' ? 'در حال دریافت اطلاعات کارخانه...' : 'Loading work orders...'}</p>
                </div>
              ) : filteredOrders.length === 0 ? (
                <div className="py-16 text-center text-slate-400 bg-slate-50 dark:bg-slate-800/30 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700">
                  <Factory className="w-10 h-10 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                    {lang === 'fa' ? 'هیچ دستور کاری در این فیلتر یافت نشد.' : 'No work orders match the filter.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {filteredOrders.map(order => {
                    const st = STATIONS.find(s => s.id === order.station) || STATIONS[0];
                    const StIcon = st.icon;
                    const progress = order.plannedWeightKg > 0 
                      ? Math.min(100, Math.round((order.completedWeightKg / order.plannedWeightKg) * 100))
                      : 0;

                    return (
                      <div
                        key={order.id}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs hover:border-indigo-400 dark:hover:border-indigo-600 transition-all space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-xs text-indigo-600 dark:text-indigo-400">
                                {order.orderNumber}
                              </span>
                              {order.priority === 'urgent' && (
                                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30">
                                  {lang === 'fa' ? 'فوری' : 'Urgent'}
                                </span>
                              )}
                              {order.priority === 'high' && (
                                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                                  {lang === 'fa' ? 'اولویت بالا' : 'High'}
                                </span>
                              )}
                            </div>
                            <h4 className="font-bold text-slate-900 dark:text-white text-sm mt-1">
                              {order.title}
                            </h4>
                          </div>

                          <div className="flex items-center gap-1">
                            {!isViewer && (
                              <button
                                onClick={() => handleOpenEditOrder(order)}
                                className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                                title={lang === 'fa' ? 'ویرایش' : 'Edit'}
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {isAdmin && (
                              <button
                                onClick={() => handleDeleteOrder(order)}
                                className="p-1 rounded text-rose-400 hover:text-rose-600"
                                title={lang === 'fa' ? 'حذف' : 'Delete'}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Current Station Badge */}
                        <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs">
                          <div className="flex items-center gap-2">
                            <StIcon className={`w-4 h-4 ${st.color}`} />
                            <span className="font-bold text-slate-800 dark:text-slate-200">
                              {lang === 'fa' ? st.labelFa : st.labelEn}
                            </span>
                          </div>

                          {order.station !== 'ready_dispatch' && !isViewer && (
                            <button
                              onClick={() => handleAdvanceStation(order)}
                              className="px-2 py-0.5 rounded text-[11px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors flex items-center gap-1 cursor-pointer"
                            >
                              <span>{lang === 'fa' ? 'ارسال به ایستگاه بعد' : 'Advance'}</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                        </div>

                        {/* Progress Bar & Weight */}
                        <div className="space-y-1 text-xs">
                          <div className="flex justify-between text-slate-500">
                            <span>{lang === 'fa' ? 'پیشرفت وزنی و تعداد قطعه:' : 'Tonnage & Parts Progress:'}</span>
                            <span className="font-bold font-mono text-slate-900 dark:text-white">
                              {order.completedWeightKg.toLocaleString()} / {order.plannedWeightKg.toLocaleString()} kg ({progress}%)
                            </span>
                          </div>
                          <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                progress >= 100 ? 'bg-emerald-500' : 'bg-indigo-600'
                              }`}
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                        </div>

                        {/* Metadata Footer */}
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
                          <div>
                            {order.assignedLead && (
                              <span>{order.assignedLead}</span>
                            )}
                          </div>
                          {order.targetDate && (
                            <div className="flex items-center gap-1 font-mono">
                              <Calendar className="w-3 h-3" />
                              <span>{new Date(order.targetDate).toLocaleDateString(isRTL ? 'fa-IR' : 'en-US')}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'invoices' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  {lang === 'fa' ? 'دفتر ثبت صورت‌وضعیت‌های کارکرد و پیش‌فاکتورهای ساخت' : 'Progress Invoicing & Claims Ledger'}
                </h3>
                <span className="text-xs text-slate-500 font-mono">
                  {invoices.length} {lang === 'fa' ? 'سند ثبت‌شده' : 'invoices'}
                </span>
              </div>

              {invoices.length === 0 ? (
                <div className="py-16 text-center text-slate-400 bg-slate-50 dark:bg-slate-800/30 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700">
                  <Receipt className="w-10 h-10 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                    {lang === 'fa' ? 'هیچ صورت‌وضعیتی هنوز صادر نشده است.' : 'No invoices generated yet.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {invoices.map(inv => (
                    <div
                      key={inv.id}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-xs text-emerald-600 dark:text-emerald-400">
                              {inv.invoiceNumber}
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                              {inv.type === 'progress_claim' ? (lang === 'fa' ? 'صورت‌وضعیت کارکرد' : 'Progress Claim')
                                : inv.type === 'proforma' ? (lang === 'fa' ? 'پیش‌فاکتور' : 'Proforma')
                                : (lang === 'fa' ? 'صورت‌وضعیت قطعی' : 'Final Invoice')}
                            </span>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                              inv.status === 'paid' ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                                : inv.status === 'approved' ? 'bg-blue-500/20 text-blue-600 dark:text-blue-400'
                                : inv.status === 'submitted' ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                            }`}>
                              {inv.status === 'paid' ? (lang === 'fa' ? 'تسویه شده' : 'Paid')
                                : inv.status === 'approved' ? (lang === 'fa' ? 'تأیید کارفرما' : 'Approved')
                                : inv.status === 'submitted' ? (lang === 'fa' ? 'ارسال‌شده' : 'Submitted')
                                : (lang === 'fa' ? 'پیش‌نویس' : 'Draft')}
                            </span>
                          </div>
                          <h4 className="font-bold text-slate-900 dark:text-white text-sm mt-1">{inv.title}</h4>
                        </div>

                        <div className="text-end">
                          <div className="text-sm sm:text-base font-black font-mono text-slate-900 dark:text-white">
                            {parseFloat(inv.totalAmount).toLocaleString()} <span className="text-xs font-normal text-slate-500">{inv.currency}</span>
                          </div>
                          {inv.tonnageBilled ? (
                            <div className="text-xs text-slate-500 font-mono">
                              {inv.tonnageBilled} {lang === 'fa' ? 'تُن سازه صورت‌وضعیت‌شده' : 'tons billed'}
                            </div>
                          ) : null}
                        </div>
                      </div>

                      {/* Items Table inside invoice */}
                      {inv.itemsList && Array.isArray(inv.itemsList) && inv.itemsList.length > 0 && (
                        <div className="overflow-x-auto rounded-lg border border-slate-100 dark:border-slate-800">
                          <table className="w-full text-start text-xs">
                            <thead className="bg-slate-50 dark:bg-slate-950/60 text-slate-500 font-bold border-b border-slate-100 dark:border-slate-800">
                              <tr>
                                <th className="py-2 px-3 text-start">{lang === 'fa' ? 'شرح عملیات ساخت و نصب' : 'Description'}</th>
                                <th className="py-2 px-3 text-center">{lang === 'fa' ? 'مقدار' : 'Qty'}</th>
                                <th className="py-2 px-3 text-center">{lang === 'fa' ? 'واحد' : 'Unit'}</th>
                                <th className="py-2 px-3 text-end">{lang === 'fa' ? 'بهای واحد (ریال)' : 'Unit Price'}</th>
                                <th className="py-2 px-3 text-end">{lang === 'fa' ? 'بهای کل (ریال)' : 'Total'}</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                              {inv.itemsList.map((item, idx) => (
                                <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                                  <td className="py-2 px-3 font-medium text-slate-800 dark:text-slate-200">{item.desc}</td>
                                  <td className="py-2 px-3 text-center font-mono">{item.qty}</td>
                                  <td className="py-2 px-3 text-center text-slate-500">{item.unit}</td>
                                  <td className="py-2 px-3 text-end font-mono text-slate-600 dark:text-slate-400">{parseFloat(item.unitPrice).toLocaleString()}</td>
                                  <td className="py-2 px-3 text-end font-mono font-bold text-slate-900 dark:text-white">{parseFloat(item.total).toLocaleString()}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-500">
                        <div className="flex items-center gap-3">
                          {inv.issueDate && (
                            <span>{lang === 'fa' ? 'تاریخ صدور:' : 'Issued:'} {new Date(inv.issueDate).toLocaleDateString(isRTL ? 'fa-IR' : 'en-US')}</span>
                          )}
                          {inv.dueDate && (
                            <span>{lang === 'fa' ? 'سررسید:' : 'Due:'} {new Date(inv.dueDate).toLocaleDateString(isRTL ? 'fa-IR' : 'en-US')}</span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {!isViewer && (
                            <button
                              onClick={() => {
                                const nextStatus: InvoiceStatus = inv.status === 'draft' ? 'submitted' : inv.status === 'submitted' ? 'approved' : 'paid';
                                updateTenantInvoice(tenantId, inv.id, { status: nextStatus }).then(res => {
                                  setInvoices(prev => prev.map(i => i.id === res.id ? res : i));
                                });
                              }}
                              className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                            >
                              {inv.status === 'draft' ? (lang === 'fa' ? 'ثبت و ارسال' : 'Submit')
                                : inv.status === 'submitted' ? (lang === 'fa' ? 'تأییدیه کارفرما' : 'Approve')
                                : inv.status === 'approved' ? (lang === 'fa' ? 'تسویه نهایی' : 'Mark Paid')
                                : (lang === 'fa' ? 'تسویه‌شده' : 'Settled')}
                            </button>
                          )}
                          {isAdmin && (
                            <button
                              onClick={() => handleDeleteInvoice(inv)}
                              className="p-1 rounded text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                              title={lang === 'fa' ? 'حذف صورت‌وضعیت' : 'Delete'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'summary' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-950 dark:text-indigo-200 text-xs leading-relaxed">
                <h4 className="font-bold text-sm text-indigo-900 dark:text-indigo-300 mb-1">
                  {lang === 'fa' ? 'داشبورد جامع زنجیره ارزش ساخت سازه و اتصالات فولادی' : 'Comprehensive Structural Steel Fabrication Value Chain'}
                </h4>
                <p>
                  {lang === 'fa'
                    ? 'این ماژول ارتباط یکپارچه میان محاسبات سازه، تیپ‌بندی اتصالات (MTO)، موجودی انبار، دستور کارهای ایستگاه‌های ۷ گانه ساخت، و در نهایت صورت‌وضعیت‌های مالی و صورت‌جلسات کارکرد را تضمین می‌نماید.'
                    : 'Provides seamless integration connecting engineering calculation design, MTO scheduling, workshop inventory, 7-station shop floor tracking, and financial progress claims.'}
                </p>
              </div>

              {/* Station Progress Matrix */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {STATIONS.map((station, idx) => {
                  const ordersAtStation = workOrders.filter(o => o.station === station.id);
                  const totalKg = ordersAtStation.reduce((acc, o) => acc + o.plannedWeightKg, 0);
                  const StIcon = station.icon;

                  return (
                    <div
                      key={station.id}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <StIcon className={`w-4 h-4 ${station.color}`} />
                          <span className="font-bold text-xs text-slate-800 dark:text-slate-200">{lang === 'fa' ? station.labelFa : station.labelEn}</span>
                        </div>
                        <span className="font-mono text-xs font-bold text-slate-500">{ordersAtStation.length} {lang === 'fa' ? 'دستور' : 'orders'}</span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {lang === 'fa' ? 'تناژ در گردش ایستگاه:' : 'Active Tonnage:'}{' '}
                        <span className="font-bold font-mono text-slate-900 dark:text-white">
                          {(totalKg / 1000).toFixed(1)} ton
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Work Order Modal */}
        <AnimatePresence>
          {isOrderModalOpen && (
            <div className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-xs">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto"
                dir={isRTL ? 'rtl' : 'ltr'}
              >
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Factory className="w-5 h-5 text-indigo-500" />
                    <span>{editingOrder ? (lang === 'fa' ? 'ویرایش دستور کار ساخت' : 'Edit Work Order') : (lang === 'fa' ? 'ثبت دستور کار جدید کارگاهی' : 'New Shop Work Order')}</span>
                  </h3>
                  <button onClick={() => setIsOrderModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {formError && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <form onSubmit={handleSubmitOrder} className="space-y-3.5 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        {lang === 'fa' ? 'شماره دستور کار *' : 'Work Order No *'}
                      </label>
                      <input
                        type="text"
                        value={orderFormData.orderNumber}
                        onChange={(e) => setOrderFormData({ ...orderFormData, orderNumber: e.target.value })}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono uppercase"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        {lang === 'fa' ? 'اولویت ساخت' : 'Priority'}
                      </label>
                      <select
                        value={orderFormData.priority}
                        onChange={(e) => setOrderFormData({ ...orderFormData, priority: e.target.value as WorkOrderPriority })}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      >
                        <option value="normal">{lang === 'fa' ? 'عادی' : 'Normal'}</option>
                        <option value="high">{lang === 'fa' ? 'بالا' : 'High'}</option>
                        <option value="urgent">{lang === 'fa' ? 'فوری' : 'Urgent'}</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                      {lang === 'fa' ? 'عنوان و شرح عملیات ساخت *' : 'Title & Fabrication Scope *'}
                    </label>
                    <input
                      type="text"
                      value={orderFormData.title}
                      onChange={(e) => setOrderFormData({ ...orderFormData, title: e.target.value })}
                      placeholder={lang === 'fa' ? 'برش و مونتاژ تیرهای طبقه ۳ با ورق‌های اتصال گیردار' : 'Cutting & assembly of 3rd floor beams'}
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        {lang === 'fa' ? 'ایستگاه کاری شروع' : 'Station'}
                      </label>
                      <select
                        value={orderFormData.station}
                        onChange={(e) => setOrderFormData({ ...orderFormData, station: e.target.value as WorkOrderStation })}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      >
                        {STATIONS.map(s => (
                          <option key={s.id} value={s.id}>{lang === 'fa' ? s.labelFa : s.labelEn}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        {lang === 'fa' ? 'پرونده مهندسی سازه (CRM)' : 'Technical Dossier'}
                      </label>
                      <select
                        value={orderFormData.dossierId}
                        onChange={(e) => setOrderFormData({ ...orderFormData, dossierId: parseInt(e.target.value) || 0 })}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      >
                        <option value={0}>{lang === 'fa' ? '-- عمومی کارگاه --' : '-- General Shop --'}</option>
                        {dossiers.map(d => (
                          <option key={d.id} value={d.id}>[{d.dossierNumber}] {d.title}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        {lang === 'fa' ? 'وزن برنامه‌ریزی‌شده (kg)' : 'Planned Weight (kg)'}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={orderFormData.plannedWeightKg}
                        onChange={(e) => setOrderFormData({ ...orderFormData, plannedWeightKg: parseInt(e.target.value) || 0 })}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        {lang === 'fa' ? 'تعداد قطعات / المان‌ها' : 'Parts Count'}
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={orderFormData.partsCount}
                        onChange={(e) => setOrderFormData({ ...orderFormData, partsCount: parseInt(e.target.value) || 1 })}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        {lang === 'fa' ? 'سرپرست خط / سرکارگر' : 'Shop Lead / Supervisor'}
                      </label>
                      <input
                        type="text"
                        value={orderFormData.assignedLead}
                        onChange={(e) => setOrderFormData({ ...orderFormData, assignedLead: e.target.value })}
                        placeholder="مهندس حسینی"
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        {lang === 'fa' ? 'تاریخ تحویل هدف' : 'Target Date'}
                      </label>
                      <input
                        type="date"
                        value={orderFormData.targetDate}
                        onChange={(e) => setOrderFormData({ ...orderFormData, targetDate: e.target.value })}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setIsOrderModalOpen(false)}
                      className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold"
                    >
                      {lang === 'fa' ? 'انصراف' : 'Cancel'}
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-sm disabled:opacity-50"
                    >
                      {isSubmitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                      <span>{lang === 'fa' ? 'ذخیره دستور کار' : 'Save Order'}</span>
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Invoice Modal */}
        <AnimatePresence>
          {isInvoiceModalOpen && (
            <div className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-xs">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto"
                dir={isRTL ? 'rtl' : 'ltr'}
              >
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Receipt className="w-5 h-5 text-emerald-500" />
                    <span>{lang === 'fa' ? 'تنظیم و صدور صورت‌وضعیت مالی ساخت' : 'Progress Billing Claim'}</span>
                  </h3>
                  <button onClick={() => setIsInvoiceModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {formError && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <form onSubmit={handleSubmitInvoice} className="space-y-3.5 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        {lang === 'fa' ? 'شماره سند / فاکتور *' : 'Invoice No *'}
                      </label>
                      <input
                        type="text"
                        value={invoiceFormData.invoiceNumber}
                        onChange={(e) => setInvoiceFormData({ ...invoiceFormData, invoiceNumber: e.target.value })}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono uppercase"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        {lang === 'fa' ? 'نوع سند مالی' : 'Invoice Type'}
                      </label>
                      <select
                        value={invoiceFormData.type}
                        onChange={(e) => setInvoiceFormData({ ...invoiceFormData, type: e.target.value as InvoiceType })}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      >
                        <option value="progress_claim">{lang === 'fa' ? 'صورت‌وضعیت کارکرد موقت' : 'Progress Claim'}</option>
                        <option value="proforma">{lang === 'fa' ? 'پیش‌فاکتور رسمی' : 'Proforma Invoice'}</option>
                        <option value="final">{lang === 'fa' ? 'صورت‌وضعیت قطعی تسویه' : 'Final Invoice'}</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                      {lang === 'fa' ? 'عنوان صورت‌وضعیت *' : 'Title *'}
                    </label>
                    <input
                      type="text"
                      value={invoiceFormData.title}
                      onChange={(e) => setInvoiceFormData({ ...invoiceFormData, title: e.target.value })}
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        {lang === 'fa' ? 'تناژ سازه در این صورت‌وضعیت (ton)' : 'Billed Tonnage (ton)'}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={invoiceFormData.tonnageBilled}
                        onChange={(e) => setInvoiceFormData({ ...invoiceFormData, tonnageBilled: parseInt(e.target.value) || 0 })}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        {lang === 'fa' ? 'مبلغ کل صورت‌وضعیت (ریال) *' : 'Total Amount *'}
                      </label>
                      <input
                        type="text"
                        value={invoiceFormData.totalAmount}
                        onChange={(e) => setInvoiceFormData({ ...invoiceFormData, totalAmount: e.target.value })}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                        required
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setIsInvoiceModalOpen(false)}
                      className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold"
                    >
                      {lang === 'fa' ? 'انصراف' : 'Cancel'}
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-sm disabled:opacity-50"
                    >
                      {isSubmitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                      <span>{lang === 'fa' ? 'ثبت و صدور صورت‌وضعیت' : 'Save Invoice'}</span>
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
