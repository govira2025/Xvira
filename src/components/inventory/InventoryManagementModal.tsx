import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Package, 
  Layers, 
  Wrench, 
  Plus, 
  Search, 
  Filter, 
  Download, 
  ArrowUpRight, 
  ArrowDownLeft, 
  AlertTriangle, 
  CheckCircle2, 
  RefreshCw, 
  FileText, 
  Calendar, 
  Building2, 
  Tag, 
  Edit3, 
  Trash2, 
  FileCheck2, 
  Flame, 
  QrCode, 
  Scale, 
  Truck, 
  Barcode, 
  Boxes,
  ArrowRightLeft,
  ChevronRight,
  TrendingDown,
  Info
} from 'lucide-react';
import { 
  fetchTenantInventoryItems, 
  createTenantInventoryItem, 
  updateTenantInventoryItem, 
  deleteTenantInventoryItem,
  fetchTenantInventoryTransactions,
  createTenantInventoryTransaction,
  fetchTenantDossiers,
  InventoryItemRecord, 
  InventoryCategory, 
  InventoryTransactionRecord,
  InventoryTransactionType,
  DossierRecord,
  UserProfile,
  TenantInfo
} from '../../services/neonProjectsService';
import { useProjectConnectionsStore, TotalProjectMTO } from '../../core/store/projectConnectionsStore';
import { Language } from '../../types';
import { SectionHelpButton } from '../common/SectionHelpButton';

interface InventoryManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  currentUser?: UserProfile | null;
  currentTenant?: TenantInfo | null;
}

export const InventoryManagementModal: React.FC<InventoryManagementModalProps> = ({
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

  // Active Tab
  const [activeTab, setActiveTab] = useState<'items' | 'transactions' | 'mto_match'>('items');

  // State
  const [items, setItems] = useState<InventoryItemRecord[]>([]);
  const [transactions, setTransactions] = useState<InventoryTransactionRecord[]>([]);
  const [dossiers, setDossiers] = useState<DossierRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [stockStatusFilter, setStockStatusFilter] = useState<'ALL' | 'LOW' | 'AVAILABLE'>('ALL');

  // Modal Sub-Dialogs
  const [isItemFormOpen, setIsItemFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItemRecord | null>(null);
  const [isTransFormOpen, setIsTransFormOpen] = useState(false);
  const [transType, setTransType] = useState<InventoryTransactionType>('issue');
  const [selectedItemForTrans, setSelectedItemForTrans] = useState<InventoryItemRecord | null>(null);

  // Item Form Fields
  const [itemFormData, setItemFormData] = useState({
    category: 'plate' as InventoryCategory,
    itemCode: '',
    name: '',
    specification: '',
    unit: 'kg',
    quantity: 0,
    minStockLevel: 1000,
    unitCost: '',
    heatNumber: '',
    millCertificateNo: '',
    location: '',
    supplier: '',
    notes: '',
  });

  // Transaction Form Fields
  const [transFormData, setTransFormData] = useState({
    itemId: 0,
    dossierId: 0,
    quantity: 1,
    referenceNo: '',
    notes: '',
  });

  // Form error & success
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load Data
  const loadData = async () => {
    setLoading(true);
    try {
      const [itemsData, transData, dossiersData] = await Promise.all([
        fetchTenantInventoryItems(tenantId),
        fetchTenantInventoryTransactions(tenantId),
        fetchTenantDossiers(tenantId),
      ]);
      setItems(itemsData);
      setTransactions(transData);
      setDossiers(dossiersData);
    } catch (err) {
      console.error('Error loading inventory data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen, tenantId]);

  // Project MTO comparison data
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

  // Filtered Items
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      // Category filter
      if (selectedCategory !== 'ALL' && item.category !== selectedCategory) {
        return false;
      }
      // Status filter
      if (stockStatusFilter === 'LOW' && item.quantity > item.minStockLevel) {
        return false;
      }
      if (stockStatusFilter === 'AVAILABLE' && item.quantity <= 0) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const code = (item.itemCode || '').toLowerCase();
        const name = (item.name || '').toLowerCase();
        const spec = (item.specification || '').toLowerCase();
        const heat = (item.heatNumber || '').toLowerCase();
        const supplier = (item.supplier || '').toLowerCase();
        const loc = (item.location || '').toLowerCase();
        return code.includes(q) || name.includes(q) || spec.includes(q) || heat.includes(q) || supplier.includes(q) || loc.includes(q);
      }
      return true;
    });
  }, [items, selectedCategory, stockStatusFilter, searchQuery]);

  // Statistics
  const stats = useMemo(() => {
    const totalItemsCount = items.length;
    const totalSteelTons = items
      .filter(i => (i.category === 'profile' || i.category === 'plate') && i.unit === 'kg')
      .reduce((acc, curr) => acc + (curr.quantity / 1000), 0);
    const lowStockCount = items.filter(i => i.quantity <= i.minStockLevel).length;
    const totalFastenersPcs = items
      .filter(i => i.category === 'fastener' && i.unit === 'pcs')
      .reduce((acc, curr) => acc + curr.quantity, 0);

    return {
      totalItemsCount,
      totalSteelTons: Math.round(totalSteelTons * 10) / 10,
      lowStockCount,
      totalFastenersPcs,
    };
  }, [items]);

  // Open Create Item Dialog
  const handleOpenCreateItem = () => {
    setEditingItem(null);
    setItemFormData({
      category: 'plate',
      itemCode: `ST-${Date.now().toString().slice(-4)}`,
      name: '',
      specification: '',
      unit: 'kg',
      quantity: 1000,
      minStockLevel: 500,
      unitCost: '',
      heatNumber: '',
      millCertificateNo: '',
      location: 'انبار سوله ۱',
      supplier: 'فولاد مبارکه',
      notes: '',
    });
    setFormError(null);
    setIsItemFormOpen(true);
  };

  // Open Edit Item Dialog
  const handleOpenEditItem = (item: InventoryItemRecord) => {
    setEditingItem(item);
    setItemFormData({
      category: item.category,
      itemCode: item.itemCode,
      name: item.name,
      specification: item.specification || '',
      unit: item.unit,
      quantity: item.quantity,
      minStockLevel: item.minStockLevel,
      unitCost: item.unitCost || '',
      heatNumber: item.heatNumber || '',
      millCertificateNo: item.millCertificateNo || '',
      location: item.location || '',
      supplier: item.supplier || '',
      notes: item.notes || '',
    });
    setFormError(null);
    setIsItemFormOpen(true);
  };

  // Submit Item Form (Create / Edit)
  const handleSubmitItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemFormData.itemCode.trim() || !itemFormData.name.trim()) {
      setFormError(lang === 'fa' ? 'کد کالا و نام قطعه الزامی است.' : 'Item code and name are required.');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      if (editingItem) {
        const updated = await updateTenantInventoryItem(tenantId, editingItem.id, itemFormData);
        setItems(prev => prev.map(i => i.id === updated.id ? updated : i));
      } else {
        const created = await createTenantInventoryItem(tenantId, itemFormData);
        setItems(prev => [created, ...prev]);
      }
      setIsItemFormOpen(false);
    } catch (err: any) {
      setFormError(err.message || 'خطا در ذخیره کالای انبار');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Item
  const handleDeleteItem = async (item: InventoryItemRecord) => {
    if (!window.confirm(lang === 'fa' ? `آیا از حذف قطعه "${item.name}" از انبار اطمینان دارید؟` : `Delete item "${item.name}" from inventory?`)) {
      return;
    }

    try {
      await deleteTenantInventoryItem(tenantId, item.id);
      setItems(prev => prev.filter(i => i.id !== item.id));
    } catch (err: any) {
      alert(err.message || 'خطا در حذف کالا');
    }
  };

  // Open Transaction Dialog (Receipt or Issue)
  const handleOpenTransaction = (type: InventoryTransactionType, item?: InventoryItemRecord) => {
    setTransType(type);
    setSelectedItemForTrans(item || items[0] || null);
    setTransFormData({
      itemId: item ? item.id : (items[0]?.id || 0),
      dossierId: dossiers[0]?.id || 0,
      quantity: type === 'issue' ? 100 : 1000,
      referenceNo: `${type.toUpperCase()}-${Date.now().toString().slice(-4)}`,
      notes: '',
    });
    setFormError(null);
    setIsTransFormOpen(true);
  };

  // Submit Transaction
  const handleSubmitTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transFormData.itemId || transFormData.quantity <= 0) {
      setFormError(lang === 'fa' ? 'انتخاب کالا و مقدار معتبر الزامی است.' : 'Valid item and quantity are required.');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      const res = await createTenantInventoryTransaction(tenantId, {
        itemId: transFormData.itemId,
        dossierId: transFormData.dossierId || null,
        type: transType,
        quantity: transFormData.quantity,
        referenceNo: transFormData.referenceNo,
        notes: transFormData.notes,
      });

      if (res.updatedItem) {
        setItems(prev => prev.map(i => i.id === res.updatedItem!.id ? res.updatedItem! : i));
      }
      setTransactions(prev => [res.transaction, ...prev]);
      setIsTransFormOpen(false);
    } catch (err: any) {
      setFormError(err.message || 'خطا در ثبت حواله انبار');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Export to CSV
  const handleExportCSV = () => {
    const bom = '\uFEFF';
    let csv = `${bom}گزارش جامع موجودی انبار مقاطع و مصالح فولادی (Steel Inventory Report)\n`;
    csv += `سازمان/دفتر فنی: "${currentTenant?.name || 'دفتر مرکزی'}",تاریخ: "${new Date().toLocaleDateString('fa-IR')}"\n\n`;
    csv += `کد کالا,نام قطعه/مقاطع,دسته‌بندی,مشخصات فنی/استاندارد,واحد,موجودی کل,حواله شده/رزرو,موجودی آزاد,حداقل آستانه,شماره ذوب (Heat No),سرتیفیکیت (MTR),انبار و موقعیت,تأمین‌کننده,وضعیت\n`;

    items.forEach(i => {
      const freeStock = Math.max(0, i.quantity - (i.reservedQuantity || 0));
      csv += `"${i.itemCode}","${i.name}","${i.category}","${i.specification || '-'}","${i.unit}",${i.quantity},${i.reservedQuantity || 0},${freeStock},${i.minStockLevel},"${i.heatNumber || '-'}","${i.millCertificateNo || '-'}","${i.location || '-'}","${i.supplier || '-'}","${i.status}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Steel_Inventory_${Date.now()}.csv`;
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
            <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400">
              <Boxes className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  {lang === 'fa' ? 'مدیریت انبار کارگاهی و مصالح فولادی' : 'Steel Workshop Inventory & Stock Management'}
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-mono font-bold bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                  AZUvira ERP v4.3
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {lang === 'fa' 
                  ? `دفتر فنی: ${currentTenant?.name || 'دفتر مرکزی'} | ردیابی شماره ذوب، حواله خروج به خط ساخت و تطبیق با MTO`
                  : `Tenant: ${currentTenant?.name || 'Main Office'} | Heat tracking, shop issue orders, and MTO reconciliation`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCSV}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-700/80 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
              title={lang === 'fa' ? 'خروجی اکسل موجودی انبار' : 'Export Inventory CSV'}
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">{lang === 'fa' ? 'اکسل CSV' : 'Export'}</span>
            </button>

            <button
              onClick={loadData}
              disabled={loading}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer"
              title={lang === 'fa' ? 'به‌روزرسانی اطلاعات' : 'Refresh'}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <SectionHelpButton sectionKey="erp_fabrication" lang={lang} variant="pill" />

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Metric KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30">
          <div className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
              <span>{lang === 'fa' ? 'تنوع اقلام تعریف شده' : 'Total Items'}</span>
              <Tag className="w-3.5 h-3.5 text-blue-500" />
            </div>
            <div className="mt-1 text-lg sm:text-xl font-black text-slate-900 dark:text-white">
              {stats.totalItemsCount} <span className="text-xs font-normal text-slate-500">{lang === 'fa' ? 'قلم کالا' : 'items'}</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
              <span>{lang === 'fa' ? 'موجودی فولاد و ورق' : 'Steel Stock'}</span>
              <Scale className="w-3.5 h-3.5 text-amber-500" />
            </div>
            <div className="mt-1 text-lg sm:text-xl font-black text-slate-900 dark:text-white">
              {stats.totalSteelTons} <span className="text-xs font-normal text-slate-500">{lang === 'fa' ? 'تُن' : 'tons'}</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
              <span>{lang === 'fa' ? 'پیچ و مهره پرمقاومت' : 'Bolts & Anchors'}</span>
              <Wrench className="w-3.5 h-3.5 text-emerald-500" />
            </div>
            <div className="mt-1 text-lg sm:text-xl font-black text-slate-900 dark:text-white">
              {stats.totalFastenersPcs.toLocaleString()} <span className="text-xs font-normal text-slate-500">{lang === 'fa' ? 'عدد' : 'pcs'}</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
              <span>{lang === 'fa' ? 'اقلام در آستانه کسری' : 'Low Stock Alerts'}</span>
              <AlertTriangle className={`w-3.5 h-3.5 ${stats.lowStockCount > 0 ? 'text-rose-500' : 'text-slate-400'}`} />
            </div>
            <div className={`mt-1 text-lg sm:text-xl font-black ${stats.lowStockCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>
              {stats.lowStockCount} <span className="text-xs font-normal text-slate-500">{lang === 'fa' ? 'قلم کالا' : 'items'}</span>
            </div>
          </div>
        </div>

        {/* Tab Navigation & Search Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          {/* Tab Buttons */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 w-full sm:w-auto">
            <button
              onClick={() => setActiveTab('items')}
              className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === 'items'
                  ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>{lang === 'fa' ? 'موجودی اقلام انبار' : 'Stock Items'}</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-200 dark:bg-slate-700">
                {items.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('transactions')}
              className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === 'transactions'
                  ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span>{lang === 'fa' ? 'حواله‌ها و گردش انبار' : 'Transactions & Shop Issues'}</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-200 dark:bg-slate-700">
                {transactions.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('mto_match')}
              className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === 'mto_match'
                  ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Scale className="w-3.5 h-3.5 text-amber-500" />
              <span>{lang === 'fa' ? 'تطبیق با متره سازه (MTO)' : 'MTO Reconciliation'}</span>
            </button>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            {!isViewer && (
              <>
                <button
                  onClick={() => handleOpenTransaction('issue')}
                  className="px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-bold hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <ArrowUpRight className="w-3.5 h-3.5 text-indigo-500" />
                  <span>{lang === 'fa' ? 'حواله خروج به خط ساخت' : 'Issue to Shop'}</span>
                </button>

                <button
                  onClick={() => handleOpenTransaction('receipt')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{lang === 'fa' ? 'رسید ورود به انبار' : 'Stock Receipt'}</span>
                </button>

                <button
                  onClick={handleOpenCreateItem}
                  className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{lang === 'fa' ? 'تعریف کالای جدید' : 'New Item'}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {activeTab === 'items' && (
            <div className="space-y-4">
              {/* Filters & Search Toolbar */}
              <div className="flex flex-col md:flex-row items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                {/* Search */}
                <div className="relative w-full md:w-80">
                  <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={lang === 'fa' ? 'جستجوی نام، کد کالا، شماره ذوب، مکان دپو...' : 'Search item name, code, heat no, location...'}
                    className="w-full ps-9 pe-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                {/* Categories & Filter Chips */}
                <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
                  {[
                    { id: 'ALL', labelFa: 'همه دسته‌ها', labelEn: 'All' },
                    { id: 'plate', labelFa: 'ورق‌ها (St37/St52)', labelEn: 'Plates' },
                    { id: 'profile', labelFa: 'مقاطع تیر و ستون (IPE/IPB)', labelEn: 'Profiles' },
                    { id: 'fastener', labelFa: 'پیچ، مهره و میل‌مهار', labelEn: 'Fasteners' },
                    { id: 'electrode', labelFa: 'الکترود و سیم‌جوش', labelEn: 'Welding' },
                  ].map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-colors cursor-pointer ${
                        selectedCategory === cat.id
                          ? 'bg-amber-500 text-slate-950 font-bold'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {lang === 'fa' ? cat.labelFa : cat.labelEn}
                    </button>
                  ))}

                  <div className="h-4 w-px bg-slate-300 dark:bg-slate-700 mx-1 hidden sm:block" />

                  <button
                    onClick={() => setStockStatusFilter(prev => prev === 'LOW' ? 'ALL' : 'LOW')}
                    className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-colors cursor-pointer flex items-center gap-1 ${
                      stockStatusFilter === 'LOW'
                        ? 'bg-rose-500 text-white font-bold'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <AlertTriangle className="w-3 h-3" />
                    <span>{lang === 'fa' ? 'فقط کسری موجودی' : 'Low Stock Only'}</span>
                  </button>
                </div>
              </div>

              {/* Items Table */}
              {loading ? (
                <div className="py-16 text-center text-slate-400">
                  <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-amber-500" />
                  <p className="text-sm">{lang === 'fa' ? 'در حال بارگذاری اقلام انبار...' : 'Loading inventory items...'}</p>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="py-16 text-center text-slate-400 bg-slate-50 dark:bg-slate-800/30 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700">
                  <Package className="w-10 h-10 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                    {lang === 'fa' ? 'هیچ کالایی با این مشخصات یافت نشد.' : 'No items match your search criteria.'}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {lang === 'fa' ? 'می‌توانید با دکمه "تعریف کالای جدید" اقلام فولادی کارگاه را ثبت کنید.' : 'You can add items via the "New Item" button.'}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <table className="w-full text-start text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-slate-600 dark:text-slate-400 font-bold">
                        <th className="py-3 px-3 text-start">{lang === 'fa' ? 'کد کالا' : 'Item Code'}</th>
                        <th className="py-3 px-3 text-start">{lang === 'fa' ? 'نام و مشخصات مقطع / قطعه' : 'Name & Specification'}</th>
                        <th className="py-3 px-3 text-start">{lang === 'fa' ? 'دسته' : 'Category'}</th>
                        <th className="py-3 px-3 text-center">{lang === 'fa' ? 'موجودی کل' : 'Total Qty'}</th>
                        <th className="py-3 px-3 text-center">{lang === 'fa' ? 'رزرو خط ساخت' : 'Reserved'}</th>
                        <th className="py-3 px-3 text-center">{lang === 'fa' ? 'موجودی آزاد' : 'Free Stock'}</th>
                        <th className="py-3 px-3 text-start">{lang === 'fa' ? 'شماره ذوب / MTR' : 'Heat No / MTR'}</th>
                        <th className="py-3 px-3 text-start">{lang === 'fa' ? 'موقعیت دپو / تأمین‌کننده' : 'Location / Supplier'}</th>
                        <th className="py-3 px-3 text-center">{lang === 'fa' ? 'وضعیت' : 'Status'}</th>
                        <th className="py-3 px-3 text-end">{lang === 'fa' ? 'عملیات' : 'Actions'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {filteredItems.map(item => {
                        const freeStock = Math.max(0, item.quantity - (item.reservedQuantity || 0));
                        const isLow = item.quantity <= item.minStockLevel;

                        return (
                          <tr key={item.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                            <td className="py-3 px-3 font-mono font-bold text-amber-600 dark:text-amber-400">
                              {item.itemCode}
                            </td>
                            <td className="py-3 px-3">
                              <div className="font-bold text-slate-900 dark:text-white">{item.name}</div>
                              {item.specification && (
                                <div className="text-[11px] text-slate-500 font-mono mt-0.5">{item.specification}</div>
                              )}
                            </td>
                            <td className="py-3 px-3">
                              <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                {item.category === 'plate' ? (lang === 'fa' ? 'ورق فولادی' : 'Plate')
                                  : item.category === 'profile' ? (lang === 'fa' ? 'تیرآهن / مقطع' : 'Profile')
                                  : item.category === 'fastener' ? (lang === 'fa' ? 'پیچ و مهره' : 'Fastener')
                                  : item.category === 'electrode' ? (lang === 'fa' ? 'الکترود / جوش' : 'Electrode')
                                  : (lang === 'fa' ? 'مصرفی' : 'Consumable')}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center font-bold text-slate-900 dark:text-white">
                              {item.quantity.toLocaleString()} <span className="text-[10px] font-normal text-slate-500">{item.unit}</span>
                            </td>
                            <td className="py-3 px-3 text-center text-slate-600 dark:text-slate-300">
                              {(item.reservedQuantity || 0).toLocaleString()} <span className="text-[10px] text-slate-500">{item.unit}</span>
                            </td>
                            <td className="py-3 px-3 text-center font-bold">
                              <span className={freeStock <= 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}>
                                {freeStock.toLocaleString()} <span className="text-[10px] text-slate-500">{item.unit}</span>
                              </span>
                            </td>
                            <td className="py-3 px-3">
                              {item.heatNumber ? (
                                <div className="flex items-center gap-1 font-mono text-[11px] text-indigo-600 dark:text-indigo-400">
                                  <Flame className="w-3 h-3 text-amber-500 shrink-0" />
                                  <span>{item.heatNumber}</span>
                                </div>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                              {item.millCertificateNo && (
                                <div className="text-[10px] text-slate-400 font-mono">{item.millCertificateNo}</div>
                              )}
                            </td>
                            <td className="py-3 px-3">
                              <div className="text-slate-700 dark:text-slate-300">{item.location || '-'}</div>
                              {item.supplier && (
                                <div className="text-[10px] text-slate-400">{item.supplier}</div>
                              )}
                            </td>
                            <td className="py-3 px-3 text-center">
                              {item.quantity <= 0 ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-600 dark:text-rose-400">
                                  <AlertTriangle className="w-2.5 h-2.5" />
                                  {lang === 'fa' ? 'عدم موجودی' : 'Out of Stock'}
                                </span>
                              ) : isLow ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400">
                                  <TrendingDown className="w-2.5 h-2.5" />
                                  {lang === 'fa' ? 'آستانه هشدار' : 'Low Stock'}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                                  <CheckCircle2 className="w-2.5 h-2.5" />
                                  {lang === 'fa' ? 'موجود' : 'In Stock'}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-end">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={() => handleOpenTransaction('issue', item)}
                                  className="p-1 rounded text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50"
                                  title={lang === 'fa' ? 'حواله خروج این قطعه' : 'Issue item'}
                                >
                                  <ArrowUpRight className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleOpenTransaction('receipt', item)}
                                  className="p-1 rounded text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                                  title={lang === 'fa' ? 'ورود به انبار' : 'Receive stock'}
                                >
                                  <ArrowDownLeft className="w-3.5 h-3.5" />
                                </button>
                                {!isViewer && (
                                  <button
                                    onClick={() => handleOpenEditItem(item)}
                                    className="p-1 rounded text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                                    title={lang === 'fa' ? 'ویرایش کالا' : 'Edit'}
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {isAdmin && (
                                  <button
                                    onClick={() => handleDeleteItem(item)}
                                    className="p-1 rounded text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                                    title={lang === 'fa' ? 'حذف کالا' : 'Delete'}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'transactions' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  {lang === 'fa' ? 'دفتر ثبت حواله‌های خروج به خط ساخت و ورود مصالح' : 'Stock Issue & Receipt Ledger'}
                </h3>
                <span className="text-xs text-slate-500 font-mono">
                  {transactions.length} {lang === 'fa' ? 'سند ثبت شده' : 'records'}
                </span>
              </div>

              {transactions.length === 0 ? (
                <div className="py-16 text-center text-slate-400 bg-slate-50 dark:bg-slate-800/30 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700">
                  <ArrowRightLeft className="w-10 h-10 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                    {lang === 'fa' ? 'هنوز هیچ حواله یا رسیدی برای این سازمان صادر نشده است.' : 'No transactions recorded yet.'}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <table className="w-full text-start text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-slate-600 dark:text-slate-400 font-bold">
                        <th className="py-3 px-3 text-start">{lang === 'fa' ? 'شماره سند / حواله' : 'Ref No'}</th>
                        <th className="py-3 px-3 text-start">{lang === 'fa' ? 'نوع تراکنش' : 'Type'}</th>
                        <th className="py-3 px-3 text-start">{lang === 'fa' ? 'نام قطعه' : 'Item'}</th>
                        <th className="py-3 px-3 text-center">{lang === 'fa' ? 'تعداد / مقدار' : 'Quantity'}</th>
                        <th className="py-3 px-3 text-start">{lang === 'fa' ? 'پرونده مهندسی تخصیص‌یافته' : 'Linked Dossier'}</th>
                        <th className="py-3 px-3 text-start">{lang === 'fa' ? 'تاریخ و زمان' : 'Timestamp'}</th>
                        <th className="py-3 px-3 text-start">{lang === 'fa' ? 'توضیحات / کارشناس' : 'Notes / Operator'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {transactions.map(tr => {
                        const isIssue = tr.type === 'issue';
                        const isReceipt = tr.type === 'receipt';

                        return (
                          <tr key={tr.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                            <td className="py-3 px-3 font-mono font-bold text-slate-800 dark:text-slate-200">
                              {tr.referenceNo || `TR-${tr.id}`}
                            </td>
                            <td className="py-3 px-3">
                              {isIssue ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-700 dark:text-indigo-300">
                                  <ArrowUpRight className="w-3 h-3" />
                                  {lang === 'fa' ? 'حواله خروج به خط ساخت' : 'Issue to Shop'}
                                </span>
                              ) : isReceipt ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                                  <ArrowDownLeft className="w-3 h-3" />
                                  {lang === 'fa' ? 'ورود به انبار' : 'Receipt'}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-700 dark:text-amber-300">
                                  <RefreshCw className="w-3 h-3" />
                                  {lang === 'fa' ? 'تعدیل انبارگردانی' : 'Adjustment'}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3">
                              <div className="font-bold text-slate-900 dark:text-white">
                                {tr.item?.name || `کالای کد #${tr.itemId}`}
                              </div>
                              <div className="text-[10px] font-mono text-slate-400">{tr.item?.itemCode}</div>
                            </td>
                            <td className="py-3 px-3 text-center font-bold">
                              <span className={isIssue ? 'text-indigo-600 dark:text-indigo-400' : 'text-emerald-600 dark:text-emerald-400'}>
                                {isIssue ? '-' : '+'}{tr.quantity.toLocaleString()} {tr.item?.unit}
                              </span>
                            </td>
                            <td className="py-3 px-3">
                              {tr.dossier ? (
                                <div>
                                  <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">{tr.dossier.dossierNumber}</span>
                                  <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate max-w-xs">{tr.dossier.title}</div>
                                </div>
                              ) : (
                                <span className="text-slate-400 text-xs">{lang === 'fa' ? 'عمومی / بدون پرونده' : 'General / None'}</span>
                              )}
                            </td>
                            <td className="py-3 px-3 font-mono text-slate-500 text-[11px]">
                              {tr.createdAt ? new Date(tr.createdAt).toLocaleString(isRTL ? 'fa-IR' : 'en-US') : '-'}
                            </td>
                            <td className="py-3 px-3 text-slate-600 dark:text-slate-400 text-xs">
                              <div>{tr.notes || '-'}</div>
                              {tr.performedBy && (
                                <div className="text-[10px] text-slate-400 mt-0.5">{lang === 'fa' ? 'کاربر:' : 'By:'} {tr.performedBy}</div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'mto_match' && (
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-200 text-xs leading-relaxed flex items-start gap-3">
                <Info className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-amber-950 dark:text-amber-300 mb-1">
                    {lang === 'fa' ? 'سیستم تطبیق هوشمند مصالح اتصالات سازه با انبار (MTO vs. Stock Reconciliation)' : 'Intelligent Connection MTO vs. Stock Matching'}
                  </h4>
                  <p>
                    {lang === 'fa'
                      ? 'این جدول مقادیر متره حاصل از تیپ‌بندی اتصالات پروژه محاسباتی جاری (ورق‌های فولادی، پیچ‌های اصطکاکی و ابعاد جوش) را با موجودی آزاد انبار کارگاه مقایسه نموده و در صورت کسری موجودی، هشدار سفارش خرید صادر می‌کند.'
                      : 'Compares real-time design MTO calculated from the active structural project (plates, friction bolts, welds) against free workshop stock and generates procurement alerts if deficits exist.'}
                  </p>
                </div>
              </div>

              {/* MTO Summary vs Inventory Breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 1. Plates Requirement */}
                <div className="p-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-700">
                    <span className="font-bold text-sm text-slate-800 dark:text-slate-200">
                      {lang === 'fa' ? 'ورق‌های فولادی اتصالات' : 'Connection Plates'}
                    </span>
                    <Layers className="w-4 h-4 text-blue-500" />
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">{lang === 'fa' ? 'وزن ورق‌های مورد نیاز سازه:' : 'Required Plate Steel:'}</span>
                      <span className="font-bold font-mono">{totalMTO.totalSteelWeightKg.toLocaleString()} kg</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">{lang === 'fa' ? 'موجودی ورق آزاد در انبار:' : 'Free Plate Stock:'}</span>
                      <span className="font-bold font-mono text-emerald-600">
                        {items
                          .filter(i => i.category === 'plate')
                          .reduce((acc, c) => acc + Math.max(0, c.quantity - c.reservedQuantity), 0)
                          .toLocaleString()} kg
                      </span>
                    </div>
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60 flex justify-between items-center">
                      <span className="font-bold text-slate-700 dark:text-slate-300">{lang === 'fa' ? 'وضعیت پوشش مصالح:' : 'Coverage:'}</span>
                      {items
                        .filter(i => i.category === 'plate')
                        .reduce((acc, c) => acc + Math.max(0, c.quantity - c.reservedQuantity), 0) >= totalMTO.totalSteelWeightKg ? (
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                          {lang === 'fa' ? 'کافی (پوشش کامل)' : 'Sufficient'}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-500/20 text-rose-600 dark:text-rose-400">
                          {lang === 'fa' ? 'کسری موجودی ورق' : 'Plate Deficit'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* 2. Fasteners Requirement */}
                <div className="p-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-700">
                    <span className="font-bold text-sm text-slate-800 dark:text-slate-200">
                      {lang === 'fa' ? 'پیچ و مهره‌های پرمقاومت' : 'High-Strength Bolts'}
                    </span>
                    <Wrench className="w-4 h-4 text-emerald-500" />
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">{lang === 'fa' ? 'تعداد کل پیچ‌های پروژه:' : 'Required Bolts Count:'}</span>
                      <span className="font-bold font-mono">
                        {Object.values(totalMTO.boltsBySpec).reduce((acc, b) => acc + b.count, 0).toLocaleString()} pcs
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">{lang === 'fa' ? 'موجودی پیچ‌های انبار:' : 'Stock Bolts Available:'}</span>
                      <span className="font-bold font-mono text-emerald-600">
                        {items
                          .filter(i => i.category === 'fastener')
                          .reduce((acc, c) => acc + Math.max(0, c.quantity - c.reservedQuantity), 0)
                          .toLocaleString()} pcs
                      </span>
                    </div>
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60 flex justify-between items-center">
                      <span className="font-bold text-slate-700 dark:text-slate-300">{lang === 'fa' ? 'وضعیت پوشش:' : 'Status:'}</span>
                      {items
                        .filter(i => i.category === 'fastener')
                        .reduce((acc, c) => acc + Math.max(0, c.quantity - c.reservedQuantity), 0) >=
                      Object.values(totalMTO.boltsBySpec).reduce((acc, b) => acc + b.count, 0) ? (
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                          {lang === 'fa' ? 'موجود در انبار' : 'Available'}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-500/20 text-rose-600 dark:text-rose-400">
                          {lang === 'fa' ? 'کسری پیچ و مهره' : 'Bolt Shortage'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* 3. Welding Electrodes Requirement */}
                <div className="p-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-700">
                    <span className="font-bold text-sm text-slate-800 dark:text-slate-200">
                      {lang === 'fa' ? 'الکترود و متریال جوش' : 'Welding Consumables'}
                    </span>
                    <Flame className="w-4 h-4 text-amber-500" />
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">{lang === 'fa' ? 'طول کل خطوط جوش سازه:' : 'Total Weld Length:'}</span>
                      <span className="font-bold font-mono">{totalMTO.totalWeldLengthMeters.toFixed(1)} m</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">{lang === 'fa' ? 'وزن تخمینی فلز جوش:' : 'Est. Weld Metal Weight:'}</span>
                      <span className="font-bold font-mono text-amber-600">{totalMTO.totalWeldWeightKg.toFixed(1)} kg</span>
                    </div>
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60 flex justify-between items-center">
                      <span className="font-bold text-slate-700 dark:text-slate-300">{lang === 'fa' ? 'موجودی الکترود E7018:' : 'E7018 Stock:'}</span>
                      <span className="font-bold font-mono text-emerald-600">
                        {items
                          .filter(i => i.category === 'electrode')
                          .reduce((acc, c) => acc + c.quantity, 0)
                          .toLocaleString()} kg
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Create/Edit Item Sub-Modal */}
        <AnimatePresence>
          {isItemFormOpen && (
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
                    <Package className="w-5 h-5 text-amber-500" />
                    <span>{editingItem ? (lang === 'fa' ? 'ویرایش مشخصات کالای انبار' : 'Edit Stock Item') : (lang === 'fa' ? 'ثبت و تعریف قطعه / مصالح جدید در انبار' : 'New Inventory Item')}</span>
                  </h3>
                  <button
                    onClick={() => setIsItemFormOpen(false)}
                    className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {formError && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <form onSubmit={handleSubmitItem} className="space-y-3.5 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        {lang === 'fa' ? 'دسته‌بندی مصالح *' : 'Category *'}
                      </label>
                      <select
                        value={itemFormData.category}
                        onChange={(e) => setItemFormData({ ...itemFormData, category: e.target.value as InventoryCategory })}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      >
                        <option value="plate">{lang === 'fa' ? 'ورق فولادی (Plate - St37/St52)' : 'Steel Plate'}</option>
                        <option value="profile">{lang === 'fa' ? 'مقاطع نورد گرم (IPE / IPB / UNP / Box)' : 'Hot-Rolled Profile'}</option>
                        <option value="fastener">{lang === 'fa' ? 'پیچ، مهره، واشر و میل‌مهار (Fastener)' : 'Fasteners & Bolts'}</option>
                        <option value="electrode">{lang === 'fa' ? 'الکترود و سیم‌جوش (Welding)' : 'Welding Consumables'}</option>
                        <option value="consumable">{lang === 'fa' ? 'سایر اقلام و رنگ ضد زنگ' : 'Consumables & Paint'}</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        {lang === 'fa' ? 'کد کالا / شناسه انبار *' : 'Item Code *'}
                      </label>
                      <input
                        type="text"
                        value={itemFormData.itemCode}
                        onChange={(e) => setItemFormData({ ...itemFormData, itemCode: e.target.value })}
                        placeholder="PL-20-ST52"
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono uppercase"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                      {lang === 'fa' ? 'نام کامل کالا / قطعه *' : 'Item Name *'}
                    </label>
                    <input
                      type="text"
                      value={itemFormData.name}
                      onChange={(e) => setItemFormData({ ...itemFormData, name: e.target.value })}
                      placeholder={lang === 'fa' ? 'ورق فولادی ضخامت ۲۰ میلی‌متر St52-3' : 'Steel Plate 20mm S355JR'}
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                      {lang === 'fa' ? 'مشخصات ابعادی، استاندارد و آلیاژ' : 'Specification & Standard'}
                    </label>
                    <input
                      type="text"
                      value={itemFormData.specification}
                      onChange={(e) => setItemFormData({ ...itemFormData, specification: e.target.value })}
                      placeholder="20x1500x6000 mm, EN 10025-2 S355JR"
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        {lang === 'fa' ? 'واحد سنجش' : 'Unit'}
                      </label>
                      <select
                        value={itemFormData.unit}
                        onChange={(e) => setItemFormData({ ...itemFormData, unit: e.target.value })}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      >
                        <option value="kg">{lang === 'fa' ? 'کیلوگرم (kg)' : 'kg'}</option>
                        <option value="ton">{lang === 'fa' ? 'تُن (ton)' : 'ton'}</option>
                        <option value="pcs">{lang === 'fa' ? 'عدد (pcs)' : 'pcs'}</option>
                        <option value="meter">{lang === 'fa' ? 'متر (meter)' : 'meter'}</option>
                        <option value="box">{lang === 'fa' ? 'بسته/کارتن (box)' : 'box'}</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        {lang === 'fa' ? 'موجودی اولیه' : 'Quantity'}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={itemFormData.quantity}
                        onChange={(e) => setItemFormData({ ...itemFormData, quantity: parseInt(e.target.value) || 0 })}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        {lang === 'fa' ? 'حداقل هشدار' : 'Min Alert'}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={itemFormData.minStockLevel}
                        onChange={(e) => setItemFormData({ ...itemFormData, minStockLevel: parseInt(e.target.value) || 0 })}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                      />
                    </div>
                  </div>

                  {/* QA/QC & Heat Tracking Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1 flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5 text-amber-500" />
                        <span>{lang === 'fa' ? 'شماره ذوب (Heat No.)' : 'Heat Number (QA/QC)'}</span>
                      </label>
                      <input
                        type="text"
                        value={itemFormData.heatNumber}
                        onChange={(e) => setItemFormData({ ...itemFormData, heatNumber: e.target.value })}
                        placeholder="MSC-94812"
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1 flex items-center gap-1">
                        <FileCheck2 className="w-3.5 h-3.5 text-indigo-500" />
                        <span>{lang === 'fa' ? 'سرتیفیکیت کارخانه (MTR No.)' : 'Mill Test Certificate No'}</span>
                      </label>
                      <input
                        type="text"
                        value={itemFormData.millCertificateNo}
                        onChange={(e) => setItemFormData({ ...itemFormData, millCertificateNo: e.target.value })}
                        placeholder="MTR-2024-11849"
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        {lang === 'fa' ? 'موقعیت در انبار / هولدر' : 'Storage Location'}
                      </label>
                      <input
                        type="text"
                        value={itemFormData.location}
                        onChange={(e) => setItemFormData({ ...itemFormData, location: e.target.value })}
                        placeholder="انبار ورق سوله ۱ - ردیف C4"
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        {lang === 'fa' ? 'تأمین‌کننده / کارخانه' : 'Supplier'}
                      </label>
                      <input
                        type="text"
                        value={itemFormData.supplier}
                        onChange={(e) => setItemFormData({ ...itemFormData, supplier: e.target.value })}
                        placeholder="فولاد مبارکه اصفهان"
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setIsItemFormOpen(false)}
                      className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold"
                    >
                      {lang === 'fa' ? 'انصراف' : 'Cancel'}
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-black flex items-center gap-2 cursor-pointer shadow-sm disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                      <span>{lang === 'fa' ? 'ذخیره در انبار' : 'Save Item'}</span>
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Transaction Sub-Modal (Issue to Shop / Receipt) */}
        <AnimatePresence>
          {isTransFormOpen && (
            <div className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-xs">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4"
                dir={isRTL ? 'rtl' : 'ltr'}
              >
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    {transType === 'issue' ? (
                      <ArrowUpRight className="w-5 h-5 text-indigo-500" />
                    ) : (
                      <ArrowDownLeft className="w-5 h-5 text-emerald-500" />
                    )}
                    <span>
                      {transType === 'issue' 
                        ? (lang === 'fa' ? 'صدور حواله خروج مصالح به خط ساخت سازه' : 'Issue Material to Fabrication Shop')
                        : (lang === 'fa' ? 'ثبت ورود مصالح و رسید انبار' : 'Receive Material into Stock')}
                    </span>
                  </h3>
                  <button
                    onClick={() => setIsTransFormOpen(false)}
                    className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {formError && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <form onSubmit={handleSubmitTransaction} className="space-y-3.5 text-xs">
                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                      {lang === 'fa' ? 'انتخاب قطعه / مقطع فولادی *' : 'Select Inventory Item *'}
                    </label>
                    <select
                      value={transFormData.itemId}
                      onChange={(e) => {
                        const id = parseInt(e.target.value);
                        setTransFormData({ ...transFormData, itemId: id });
                        const it = items.find(i => i.id === id);
                        if (it) setSelectedItemForTrans(it);
                      }}
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      required
                    >
                      {items.map(i => (
                        <option key={i.id} value={i.id}>
                          [{i.itemCode}] {i.name} (موجودی: {i.quantity} {i.unit})
                        </option>
                      ))}
                    </select>
                  </div>

                  {transType === 'issue' && (
                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        {lang === 'fa' ? 'تخصیص به پرونده مهندسی / پروژه سازه (CRM)' : 'Allocate to Technical Dossier'}
                      </label>
                      <select
                        value={transFormData.dossierId}
                        onChange={(e) => setTransFormData({ ...transFormData, dossierId: parseInt(e.target.value) || 0 })}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      >
                        <option value={0}>{lang === 'fa' ? '-- مصرف عمومی کارگاه (بدون پرونده خاص) --' : '-- General Workshop Consumption --'}</option>
                        {dossiers.map(d => (
                          <option key={d.id} value={d.id}>
                            [{d.dossierNumber}] {d.title} ({d.client?.name || 'بدون کارفرما'})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        {lang === 'fa' ? 'مقدار / تعداد *' : 'Quantity *'}
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          min="1"
                          value={transFormData.quantity}
                          onChange={(e) => setTransFormData({ ...transFormData, quantity: parseInt(e.target.value) || 0 })}
                          className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                          required
                        />
                        <span className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-400 font-mono text-[11px]">
                          {selectedItemForTrans?.unit || 'kg'}
                        </span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                        {lang === 'fa' ? 'شماره حواله / رسید انبار' : 'Reference / Issue No'}
                      </label>
                      <input
                        type="text"
                        value={transFormData.referenceNo}
                        onChange={(e) => setTransFormData({ ...transFormData, referenceNo: e.target.value })}
                        placeholder="ISS-1403-912"
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                      {lang === 'fa' ? 'توضیحات و دستور کار مونتاژ' : 'Notes / Work Order'}
                    </label>
                    <textarea
                      rows={2}
                      value={transFormData.notes}
                      onChange={(e) => setTransFormData({ ...transFormData, notes: e.target.value })}
                      placeholder={lang === 'fa' ? 'حواله جهت برش ورق‌های گاست پلیت و لچکی‌های بادبند طبقه دوم...' : 'Issued for fabrication of second floor gusset plates...'}
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setIsTransFormOpen(false)}
                      className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold"
                    >
                      {lang === 'fa' ? 'انصراف' : 'Cancel'}
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className={`px-5 py-2 rounded-lg text-white font-black flex items-center gap-2 cursor-pointer shadow-sm disabled:opacity-50 ${
                        transType === 'issue' ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-emerald-600 hover:bg-emerald-700'
                      }`}
                    >
                      {isSubmitting ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                      <span>
                        {transType === 'issue'
                          ? (lang === 'fa' ? 'ثبت و صدور حواله خروج' : 'Confirm Issue')
                          : (lang === 'fa' ? 'ثبت ورود کالا به انبار' : 'Confirm Receipt')}
                      </span>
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
