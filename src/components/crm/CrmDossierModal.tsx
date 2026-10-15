import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Briefcase, 
  Building2, 
  Users, 
  FolderOpen, 
  Plus, 
  Search, 
  Phone, 
  Mail, 
  MapPin, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Trash2, 
  Edit3, 
  ArrowUpRight, 
  BarChart3, 
  Scale, 
  FileText, 
  Check, 
  DollarSign, 
  Layers,
  Sparkles,
  ExternalLink,
  ChevronDown
} from 'lucide-react';
import { Language, ProjectMetadata } from '../../types';
import { 
  UserProfile, 
  TenantInfo, 
  ClientRecord, 
  DossierRecord, 
  ClientCategory, 
  ClientStatus, 
  DossierStatus,
  fetchTenantClients, 
  createTenantClient, 
  updateTenantClient, 
  deleteTenantClient,
  fetchTenantDossiers, 
  createTenantDossier, 
  updateTenantDossier, 
  deleteTenantDossier 
} from '../../services/neonProjectsService';

interface CrmDossierModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  currentUser: UserProfile | null;
  currentTenant: TenantInfo | null;
  onApplyDossierToProject?: (dossier: DossierRecord) => void;
}

type ActiveTab = 'dossiers' | 'clients' | 'analytics';

export const CrmDossierModal: React.FC<CrmDossierModalProps> = ({
  isOpen,
  onClose,
  lang,
  currentUser,
  currentTenant,
  onApplyDossierToProject,
}) => {
  const isFa = lang === 'fa' || lang === 'ar' || lang === 'ku';

  const [activeTab, setActiveTab] = useState<ActiveTab>('dossiers');
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [dossiers, setDossiers] = useState<DossierRecord[]>([]);
  const [loading, setLoading] = useState(false);

  // Search & Filters
  const [dossierSearch, setDossierSearch] = useState('');
  const [dossierStatusFilter, setDossierStatusFilter] = useState<string>('all');
  const [clientSearch, setClientSearch] = useState('');
  const [clientCategoryFilter, setClientCategoryFilter] = useState<string>('all');

  // Form states
  const [showAddDossierModal, setShowAddDossierModal] = useState(false);
  const [editingDossier, setEditingDossier] = useState<DossierRecord | null>(null);
  const [showAddClientModal, setShowAddClientModal] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientRecord | null>(null);

  // Notifications
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Client Form Data
  const [clientFormData, setClientFormData] = useState({
    name: '',
    company: '',
    nationalId: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    category: 'developer' as ClientCategory,
    status: 'active' as ClientStatus,
    notes: '',
  });

  // Dossier Form Data
  const [dossierFormData, setDossierFormData] = useState({
    dossierNumber: '',
    title: '',
    clientId: undefined as number | undefined,
    structuralSystem: 'قاب خمشی ویژه + مهاربند همگرا',
    location: '',
    storiesCount: 6,
    totalAreaSqm: 4000,
    estimatedTonnage: 320,
    contractValue: '',
    currency: 'IRR',
    status: 'in_progress' as DossierStatus,
    deadline: '',
    notes: '',
  });

  const tenantId = currentTenant?.id || 1;
  const userRole = currentTenant?.role || currentUser?.role || 'engineer';
  const isViewer = userRole === 'viewer';

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen, tenantId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [loadedClients, loadedDossiers] = await Promise.all([
        fetchTenantClients(tenantId),
        fetchTenantDossiers(tenantId),
      ]);
      setClients(loadedClients);
      setDossiers(loadedDossiers);
    } catch (err) {
      console.error('Failed to load CRM data:', err);
    } finally {
      setLoading(false);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // ---------------- Handlers for Clients ----------------
  const handleOpenClientModal = (clientToEdit?: ClientRecord) => {
    if (clientToEdit) {
      setEditingClient(clientToEdit);
      setClientFormData({
        name: clientToEdit.name,
        company: clientToEdit.company || '',
        nationalId: clientToEdit.nationalId || '',
        contactPerson: clientToEdit.contactPerson || '',
        phone: clientToEdit.phone || '',
        email: clientToEdit.email || '',
        address: clientToEdit.address || '',
        category: clientToEdit.category,
        status: clientToEdit.status,
        notes: clientToEdit.notes || '',
      });
    } else {
      setEditingClient(null);
      setClientFormData({
        name: '',
        company: '',
        nationalId: '',
        contactPerson: '',
        phone: '',
        email: '',
        address: '',
        category: 'developer',
        status: 'active',
        notes: '',
      });
    }
    setShowAddClientModal(true);
  };

  const handleSaveClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientFormData.name.trim()) {
      setErrorMessage(isFa ? 'لطفاً نام کارفرما را وارد فرمایید.' : 'Please enter client name.');
      return;
    }

    try {
      if (editingClient) {
        const updated = await updateTenantClient(tenantId, editingClient.id, clientFormData);
        setClients(prev => prev.map(c => c.id === updated.id ? updated : c));
        showToast(isFa ? 'مشخصات کارفرما به‌روزرسانی شد.' : 'Client updated successfully.');
      } else {
        const created = await createTenantClient(tenantId, clientFormData);
        setClients(prev => [created, ...prev]);
        showToast(isFa ? 'کارفرمای جدید با موفقیت اضافه شد.' : 'Client added successfully.');
      }
      setShowAddClientModal(false);
    } catch (err: any) {
      setErrorMessage(err.message || 'Error saving client');
    }
  };

  const handleDeleteClient = async (id: number) => {
    if (!window.confirm(isFa ? 'آیا از حذف این کارفرما اطمینان دارید؟' : 'Are you sure you want to delete this client?')) return;
    try {
      await deleteTenantClient(tenantId, id);
      setClients(prev => prev.filter(c => c.id !== id));
      showToast(isFa ? 'کارفرما حذف شد.' : 'Client removed.');
    } catch (err: any) {
      setErrorMessage(err.message || 'Error deleting client');
    }
  };

  // ---------------- Handlers for Dossiers ----------------
  const handleOpenDossierModal = (dossierToEdit?: DossierRecord) => {
    if (dossierToEdit) {
      setEditingDossier(dossierToEdit);
      setDossierFormData({
        dossierNumber: dossierToEdit.dossierNumber,
        title: dossierToEdit.title,
        clientId: dossierToEdit.clientId || undefined,
        structuralSystem: dossierToEdit.structuralSystem,
        location: dossierToEdit.location || '',
        storiesCount: dossierToEdit.storiesCount || 1,
        totalAreaSqm: dossierToEdit.totalAreaSqm || 0,
        estimatedTonnage: dossierToEdit.estimatedTonnage || 0,
        contractValue: dossierToEdit.contractValue || '',
        currency: dossierToEdit.currency || 'IRR',
        status: dossierToEdit.status,
        deadline: dossierToEdit.deadline ? new Date(dossierToEdit.deadline).toISOString().slice(0, 10) : '',
        notes: dossierToEdit.notes || '',
      });
    } else {
      setEditingDossier(null);
      const generatedDossierNum = `ENG-1403-${Math.floor(1000 + Math.random() * 9000)}`;
      setDossierFormData({
        dossierNumber: generatedDossierNum,
        title: '',
        clientId: clients[0]?.id || undefined,
        structuralSystem: 'قاب خمشی ویژه + مهاربند همگرا',
        location: '',
        storiesCount: 6,
        totalAreaSqm: 3500,
        estimatedTonnage: 280,
        contractValue: '650000000',
        currency: 'IRR',
        status: 'in_progress',
        deadline: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
        notes: '',
      });
    }
    setShowAddDossierModal(true);
  };

  const handleSaveDossier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dossierFormData.dossierNumber.trim() || !dossierFormData.title.trim()) {
      setErrorMessage(isFa ? 'شماره پرونده و عنوان پروژه الزامی است.' : 'Dossier number and title are required.');
      return;
    }

    try {
      if (editingDossier) {
        const updated = await updateTenantDossier(tenantId, editingDossier.id, dossierFormData);
        setDossiers(prev => prev.map(d => d.id === updated.id ? updated : d));
        showToast(isFa ? 'پرونده فنی با موفقیت به‌روزرسانی شد.' : 'Dossier updated successfully.');
      } else {
        const created = await createTenantDossier(tenantId, dossierFormData);
        setDossiers(prev => [created, ...prev]);
        showToast(isFa ? 'پرونده مهندسی جدید ثبت گردید.' : 'Dossier created successfully.');
      }
      setShowAddDossierModal(false);
    } catch (err: any) {
      setErrorMessage(err.message || 'Error saving dossier');
    }
  };

  const handleDeleteDossier = async (id: number) => {
    if (!window.confirm(isFa ? 'آیا از حذف این پرونده فنی اطمینان دارید؟' : 'Are you sure you want to delete this dossier?')) return;
    try {
      await deleteTenantDossier(tenantId, id);
      setDossiers(prev => prev.filter(d => d.id !== id));
      showToast(isFa ? 'پرونده فنی حذف شد.' : 'Dossier removed.');
    } catch (err: any) {
      setErrorMessage(err.message || 'Error deleting dossier');
    }
  };

  const handleApplyToActiveProject = (dossier: DossierRecord) => {
    if (onApplyDossierToProject) {
      onApplyDossierToProject(dossier);
      showToast(
        isFa 
          ? `پرونده «${dossier.dossierNumber}» با موفقیت روی مشخصات پروژه جاری اعمال شد.`
          : `Dossier ${dossier.dossierNumber} applied to current project.`
      );
    }
  };

  if (!isOpen) return null;

  // Filtered Dossiers
  const filteredDossiers = dossiers.filter(d => {
    const matchesSearch = 
      d.dossierNumber.toLowerCase().includes(dossierSearch.toLowerCase()) ||
      d.title.toLowerCase().includes(dossierSearch.toLowerCase()) ||
      (d.location || '').toLowerCase().includes(dossierSearch.toLowerCase()) ||
      (d.client?.name || '').toLowerCase().includes(dossierSearch.toLowerCase());
    const matchesStatus = dossierStatusFilter === 'all' || d.status === dossierStatusFilter;
    return matchesSearch && matchesStatus;
  });

  // Filtered Clients
  const filteredClients = clients.filter(c => {
    const matchesSearch = 
      c.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
      (c.company || '').toLowerCase().includes(clientSearch.toLowerCase()) ||
      (c.contactPerson || '').toLowerCase().includes(clientSearch.toLowerCase()) ||
      (c.phone || '').toLowerCase().includes(clientSearch.toLowerCase());
    const matchesCat = clientCategoryFilter === 'all' || c.category === clientCategoryFilter;
    return matchesSearch && matchesCat;
  });

  // Analytics Stats
  const totalTonnage = dossiers.reduce((sum, d) => sum + (d.estimatedTonnage || 0), 0);
  const activeDossiersCount = dossiers.filter(d => d.status === 'in_progress' || d.status === 'under_review').length;
  const approvedDossiersCount = dossiers.filter(d => d.status === 'approved' || d.status === 'completed').length;

  const getStatusBadge = (status: DossierStatus) => {
    switch (status) {
      case 'in_progress':
        return { label: isFa ? 'در دست طراحی' : 'In Progress', bg: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20' };
      case 'under_review':
        return { label: isFa ? 'در حال کنترل مضاعف' : 'Under Review', bg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' };
      case 'approved':
        return { label: isFa ? 'تأیید شده و دارای مهر' : 'Approved & Stamped', bg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' };
      case 'completed':
        return { label: isFa ? 'تکمیل و تحویل نقشه' : 'Completed', bg: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20' };
      case 'on_hold':
        return { label: isFa ? 'متوقف / تعلیق' : 'On Hold', bg: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20' };
    }
  };

  const getClientCategoryBadge = (category: ClientCategory) => {
    switch (category) {
      case 'developer':
        return { label: isFa ? 'سرمایه‌گذار / سازنده' : 'Developer', color: 'text-sky-600 bg-sky-500/10 border-sky-500/20' };
      case 'contractor':
        return { label: isFa ? 'پیمانکار اسکلت' : 'Contractor', color: 'text-indigo-600 bg-indigo-500/10 border-indigo-500/20' };
      case 'fabricator':
        return { label: isFa ? 'کارخانه ساخت اسکلت' : 'Fabricator', color: 'text-amber-600 bg-amber-500/10 border-amber-500/20' };
      case 'individual':
        return { label: isFa ? 'مالک شخص حقیقی' : 'Individual', color: 'text-emerald-600 bg-emerald-500/10 border-emerald-500/20' };
    }
  };

  return (
    <div 
      className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      dir={isFa ? 'rtl' : 'ltr'}
      onClick={onClose}
    >
      <div 
        className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-5xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/80 dark:bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {isFa ? 'مدیریت کارفرمایان و پرونده‌های مهندسی (CRM & Dossiers)' : 'CRM & Engineering Dossiers Management'}
                </h3>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                  ERP Module 4.0
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-2">
                <span>{currentTenant?.name || (isFa ? 'دفتر فنی مهندسی' : 'Engineering Office')}</span>
                <span>•</span>
                <span>{isFa ? 'پایگاه داده چندمستأجری Neon PostgreSQL' : 'Neon PostgreSQL Multi-Tenant DB'}</span>
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setActiveTab('dossiers')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'dossiers'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>{isFa ? 'پرونده‌های فنی سازه' : 'Technical Dossiers'}</span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-slate-200 dark:bg-slate-800">
                {dossiers.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('clients')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'clients'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>{isFa ? 'بانک کارفرمایان' : 'Clients Directory'}</span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-slate-200 dark:bg-slate-800">
                {clients.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('analytics')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'analytics'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>{isFa ? 'داشبورد آماری' : 'Analytics'}</span>
            </button>
          </div>

          <button 
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toast / Notification */}
        {toastMessage && (
          <div className="bg-emerald-500 text-white text-xs font-bold px-6 py-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{toastMessage}</span>
            </div>
            <button onClick={() => setToastMessage(null)}><X className="w-3.5 h-3.5" /></button>
          </div>
        )}

        {/* Modal Main Body */}
        <div className="p-6 overflow-y-auto flex-1 bg-slate-50/50 dark:bg-slate-950/30">
          
          {/* ================= TAB 1: DOSSIERS ================= */}
          {activeTab === 'dossiers' && (
            <div className="space-y-4">
              {/* Dossiers Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
                <div className="relative flex-1 min-w-[200px] max-w-md">
                  <Search className={`w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 ${isFa ? 'right-3' : 'left-3'}`} />
                  <input
                    type="text"
                    value={dossierSearch}
                    onChange={(e) => setDossierSearch(e.target.value)}
                    placeholder={isFa ? 'جستجوی شماره پرونده، نام پروژه، کارفرما...' : 'Search dossier no, title, client...'}
                    className={`w-full text-xs rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 py-2 ${isFa ? 'pr-9 pl-3' : 'pl-9 pr-3'} text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-indigo-500/50`}
                  />
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={dossierStatusFilter}
                    onChange={(e) => setDossierStatusFilter(e.target.value)}
                    className="text-xs font-medium py-2 px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 outline-none"
                  >
                    <option value="all">{isFa ? 'تمام وضعیت‌ها' : 'All Statuses'}</option>
                    <option value="in_progress">{isFa ? 'در دست طراحی' : 'In Progress'}</option>
                    <option value="under_review">{isFa ? 'در حال کنترل مضاعف' : 'Under Review'}</option>
                    <option value="approved">{isFa ? 'تأیید شده' : 'Approved'}</option>
                    <option value="completed">{isFa ? 'تکمیل شده' : 'Completed'}</option>
                  </select>

                  <button
                    onClick={() => handleOpenDossierModal()}
                    disabled={isViewer}
                    className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isFa ? 'ایجاد پرونده مهندسی جدید' : 'New Dossier'}</span>
                  </button>
                </div>
              </div>

              {/* Dossiers Grid */}
              {filteredDossiers.length === 0 ? (
                <div className="py-16 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
                  <FolderOpen className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                  <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                    {isFa ? 'پرونده مهندسی یافت نشد' : 'No Dossiers Found'}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {isFa ? 'با کلیک بر روی دکمه بالا پرونده و دستور کار جدید ایجاد کنید.' : 'Create a new dossier to track calculations and clients.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {filteredDossiers.map((d) => {
                    const statusBadge = getStatusBadge(d.status);
                    const matchedClient = clients.find(c => c.id === d.clientId) || d.client;

                    return (
                      <div
                        key={d.id}
                        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs hover:border-indigo-500/50 hover:shadow-md transition-all flex flex-col justify-between"
                      >
                        <div>
                          {/* Dossier No & Status */}
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="text-xs font-mono font-black text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-lg border border-indigo-200 dark:border-indigo-900/50">
                              {d.dossierNumber}
                            </span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${statusBadge.bg}`}>
                              {statusBadge.label}
                            </span>
                          </div>

                          <h4 className="font-extrabold text-sm text-slate-900 dark:text-white line-clamp-1 mb-1">
                            {d.title}
                          </h4>

                          <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-2.5 font-medium">
                            <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{matchedClient?.name || (isFa ? 'کارفرمای اختصاصی' : 'Design Client')}</span>
                          </p>

                          <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 font-sans bg-slate-50 dark:bg-slate-950/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800/80">
                            <div className="flex justify-between">
                              <span className="text-slate-400 text-[11px]">{isFa ? 'سیستم سازه:' : 'System:'}</span>
                              <span className="font-medium text-[11px] truncate max-w-[140px]">{d.structuralSystem}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400 text-[11px]">{isFa ? 'تناژ برآوردی:' : 'Tonnage:'}</span>
                              <span className="font-mono font-bold text-amber-600 dark:text-amber-400">{d.estimatedTonnage || '—'} {isFa ? 'تن' : 't'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400 text-[11px]">{isFa ? 'تعداد طبقات / متراژ:' : 'Stories / Area:'}</span>
                              <span className="font-mono text-[11px]">{d.storiesCount || 1} {isFa ? 'طبقه' : 'fl'} • {d.totalAreaSqm || '—'} m²</span>
                            </div>
                          </div>
                        </div>

                        {/* Card Footer Actions */}
                        <div className="mt-3.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleApplyToActiveProject(d)}
                            className="text-xs font-bold py-1.5 px-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60 hover:bg-indigo-600 hover:text-white transition-colors flex items-center gap-1"
                            title="اعمال این پرونده و کارفرما به پروژه جاری"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>{isFa ? 'اعمال به پروژه جاری' : 'Apply'}</span>
                          </button>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenDossierModal(d)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                              title="ویرایش پرونده"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteDossier(d.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                              title="حذف پرونده"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 2: CLIENTS ================= */}
          {activeTab === 'clients' && (
            <div className="space-y-4">
              {/* Clients Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
                <div className="relative flex-1 min-w-[200px] max-w-md">
                  <Search className={`w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 ${isFa ? 'right-3' : 'left-3'}`} />
                  <input
                    type="text"
                    value={clientSearch}
                    onChange={(e) => setClientSearch(e.target.value)}
                    placeholder={isFa ? 'جستجوی کارفرما، شرکت، تلفن، رابط...' : 'Search client, company, phone...'}
                    className={`w-full text-xs rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 py-2 ${isFa ? 'pr-9 pl-3' : 'pl-9 pr-3'} text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-indigo-500/50`}
                  />
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={clientCategoryFilter}
                    onChange={(e) => setClientCategoryFilter(e.target.value)}
                    className="text-xs font-medium py-2 px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 outline-none"
                  >
                    <option value="all">{isFa ? 'همه دسته‌بندی‌ها' : 'All Categories'}</option>
                    <option value="developer">{isFa ? 'سازندگان ساختمانی' : 'Developers'}</option>
                    <option value="contractor">{isFa ? 'پیمانکاران اسکلت' : 'Contractors'}</option>
                    <option value="fabricator">{isFa ? 'کارخانجات اسکلت' : 'Fabricators'}</option>
                    <option value="individual">{isFa ? 'شخص حقیقی' : 'Individual'}</option>
                  </select>

                  <button
                    onClick={() => handleOpenClientModal()}
                    disabled={isViewer}
                    className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isFa ? 'ثبت کارفرمای جدید' : 'New Client'}</span>
                  </button>
                </div>
              </div>

              {/* Clients Grid */}
              {filteredClients.length === 0 ? (
                <div className="py-16 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
                  <Users className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                  <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                    {isFa ? 'کارفرمایی یافت نشد' : 'No Clients Found'}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {isFa ? 'جهت سهولت در صدور مدارک محاسباتی و قراردادها، کارفرمای جدید ثبت نمایید.' : 'Add your clients and structural contractors here.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {filteredClients.map((client) => {
                    const catBadge = getClientCategoryBadge(client.category);
                    const clientDossiers = dossiers.filter(d => d.clientId === client.id);

                    return (
                      <div
                        key={client.id}
                        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs hover:border-indigo-500/50 hover:shadow-md transition-all flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${catBadge.color}`}>
                              {catBadge.label}
                            </span>
                            <span className="text-[10.5px] font-mono text-slate-400">
                              {clientDossiers.length} {isFa ? 'پرونده' : 'projects'}
                            </span>
                          </div>

                          <h4 className="font-extrabold text-sm text-slate-900 dark:text-white line-clamp-1">
                            {client.name}
                          </h4>

                          {client.company && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {client.company}
                            </p>
                          )}

                          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                            {client.contactPerson && (
                              <div className="flex items-center gap-2">
                                <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span className="text-[11px] truncate">{client.contactPerson}</span>
                              </div>
                            )}

                            {client.phone && (
                              <div className="flex items-center gap-2">
                                <Phone className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                <a href={`tel:${client.phone}`} className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 hover:underline">
                                  {client.phone}
                                </a>
                              </div>
                            )}

                            {client.email && (
                              <div className="flex items-center gap-2">
                                <Mail className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                                <a href={`mailto:${client.email}`} className="text-[11px] font-mono text-sky-600 dark:text-sky-400 hover:underline truncate">
                                  {client.email}
                                </a>
                              </div>
                            )}

                            {client.address && (
                              <div className="flex items-center gap-2">
                                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{client.address}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="mt-3.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenClientModal(client)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            title="ویرایش مشخصات"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteClient(client.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                            title="حذف کارفرما"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 3: ANALYTICS ================= */}
          {activeTab === 'analytics' && (
            <div className="space-y-5">
              {/* Stat Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
                  <span className="text-[11px] font-bold text-slate-400 block mb-1">
                    {isFa ? 'کل پرونده‌های مهندسی' : 'Total Dossiers'}
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400 font-mono">
                      {dossiers.length}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">{isFa ? 'پروژه' : 'files'}</span>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
                  <span className="text-[11px] font-bold text-slate-400 block mb-1">
                    {isFa ? 'تناژ اسکلت تحت طراحی' : 'Steel Tonnage'}
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-black text-amber-600 dark:text-amber-400 font-mono">
                      {totalTonnage.toLocaleString()}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">{isFa ? 'تن' : 'tons'}</span>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
                  <span className="text-[11px] font-bold text-slate-400 block mb-1">
                    {isFa ? 'بانک کارفرمایان فعال' : 'Active Clients'}
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                      {clients.length}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">{isFa ? 'کارفرما' : 'clients'}</span>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
                  <span className="text-[11px] font-bold text-slate-400 block mb-1">
                    {isFa ? 'تأیید نهایی و دارای مهر' : 'Approved & Stamped'}
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-black text-sky-600 dark:text-sky-400 font-mono">
                      {approvedDossiersCount}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">{isFa ? 'پرونده' : 'done'}</span>
                  </div>
                </div>
              </div>

              {/* Breakdown Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-3 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-indigo-500" />
                    <span>{isFa ? 'تفکیک پرونده‌ها بر اساس سیستم باربر جانبی' : 'Structural Systems Distribution'}</span>
                  </h4>
                  <div className="space-y-2.5">
                    {['قاب خمشی ویژه + مهاربند همگرا', 'قاب خمشی متوسط + مهاربند واگرا (EBF)', 'قاب صلب سوله با جرثقیل سقفی', 'اتصالات گیردار WUF-W و BFP'].map((sys, idx) => (
                      <div key={idx} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-600 dark:text-slate-400 font-medium">{sys}</span>
                          <span className="font-mono text-slate-500 font-bold">{idx === 0 ? '45%' : idx === 1 ? '25%' : idx === 2 ? '20%' : '10%'}</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-indigo-500 rounded-full" 
                            style={{ width: idx === 0 ? '45%' : idx === 1 ? '25%' : idx === 2 ? '20%' : '10%' }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-3 flex items-center gap-2">
                    <Scale className="w-4 h-4 text-emerald-500" />
                    <span>{isFa ? 'تفکیک کارفرمایان و دسته‌بندی مشتریان' : 'Client Categories Breakdown'}</span>
                  </h4>
                  <div className="space-y-2.5">
                    {[
                      { label: isFa ? 'سازندگان و توسعه‌دهندگان مسکن' : 'Developers', pct: '40%', color: 'bg-sky-500' },
                      { label: isFa ? 'پیمانکاران اسکلت فلزی' : 'Contractors', pct: '30%', color: 'bg-indigo-500' },
                      { label: isFa ? 'کارخانجات و سوله صنعتی' : 'Fabricators', pct: '20%', color: 'bg-amber-500' },
                      { label: isFa ? 'مالکین حقیقی' : 'Individual', pct: '10%', color: 'bg-emerald-500' },
                    ].map((item, idx) => (
                      <div key={idx} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-600 dark:text-slate-400 font-medium">{item.label}</span>
                          <span className="font-mono text-slate-500 font-bold">{item.pct}</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div className={`h-full ${item.color} rounded-full`} style={{ width: item.pct }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-900/90">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {isFa 
              ? 'اطلاعات کارفرمایان و پرونده‌ها در پایگاه داده Neon همگام شده و مستقیماً در دفترچه محاسبات و خروجی نقشه اعمال می‌شود.'
              : 'Synced with Neon Cloud DB. Metadata directly embeds into calculation dossiers.'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors"
          >
            {isFa ? 'بستن' : 'Close'}
          </button>
        </div>
      </div>

      {/* ================= MODAL: ADD / EDIT CLIENT ================= */}
      <AnimatePresence>
        {showAddClientModal && (
          <div 
            className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setShowAddClientModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                  {editingClient ? (isFa ? 'ویرایش مشخصات کارفرما' : 'Edit Client') : (isFa ? 'ثبت کارفرمای جدید' : 'New Client')}
                </h4>
                <button onClick={() => setShowAddClientModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveClient} className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {isFa ? 'نام کارفرما / عنوان شخص:' : 'Client Name:'} *
                  </label>
                  <input
                    type="text"
                    required
                    value={clientFormData.name}
                    onChange={(e) => setClientFormData({ ...clientFormData, name: e.target.value })}
                    placeholder={isFa ? 'مثال: مهندس حسینی و شرکا' : 'e.g. Hosseini & Partners'}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      {isFa ? 'نام شرکت / سازمان:' : 'Company:'}
                    </label>
                    <input
                      type="text"
                      value={clientFormData.company}
                      onChange={(e) => setClientFormData({ ...clientFormData, company: e.target.value })}
                      placeholder={isFa ? 'شرکت توسعه پایدار' : 'Dev Corp'}
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      {isFa ? 'دسته‌بندی:' : 'Category:'}
                    </label>
                    <select
                      value={clientFormData.category}
                      onChange={(e) => setClientFormData({ ...clientFormData, category: e.target.value as ClientCategory })}
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 outline-none"
                    >
                      <option value="developer">{isFa ? 'سرمایه‌گذار / سازنده' : 'Developer'}</option>
                      <option value="contractor">{isFa ? 'پیمانکار اسکلت' : 'Contractor'}</option>
                      <option value="fabricator">{isFa ? 'کارخانه اسکلت فلزی' : 'Fabricator'}</option>
                      <option value="individual">{isFa ? 'مالک حقیقی' : 'Individual'}</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      {isFa ? 'تلفن تماس:' : 'Phone:'}
                    </label>
                    <input
                      type="text"
                      value={clientFormData.phone}
                      onChange={(e) => setClientFormData({ ...clientFormData, phone: e.target.value })}
                      placeholder="0912..."
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 outline-none font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      {isFa ? 'پست الکترونیک (Email):' : 'Email:'}
                    </label>
                    <input
                      type="email"
                      value={clientFormData.email}
                      onChange={(e) => setClientFormData({ ...clientFormData, email: e.target.value })}
                      placeholder="client@mail.com"
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 outline-none font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {isFa ? 'آدرس کارگاه یا دفتر کارفرما:' : 'Address:'}
                  </label>
                  <input
                    type="text"
                    value={clientFormData.address}
                    onChange={(e) => setClientFormData({ ...clientFormData, address: e.target.value })}
                    placeholder={isFa ? 'شهر، خیابان، پلاک...' : 'City, Street...'}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 outline-none"
                  />
                </div>

                <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowAddClientModal(false)}
                    className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 font-bold"
                  >
                    {isFa ? 'انصراف' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 transition-colors shadow-sm"
                  >
                    {isFa ? 'ذخیره کارفرما' : 'Save Client'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ================= MODAL: ADD / EDIT DOSSIER ================= */}
      <AnimatePresence>
        {showAddDossierModal && (
          <div 
            className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => setShowAddDossierModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 my-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                  {editingDossier ? (isFa ? 'ویرایش پرونده مهندسی' : 'Edit Dossier') : (isFa ? 'ثبت پرونده و قرارداد مهندسی جدید' : 'New Engineering Dossier')}
                </h4>
                <button onClick={() => setShowAddDossierModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveDossier} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      {isFa ? 'شماره پرونده / پروانه فنی:' : 'Dossier No:'} *
                    </label>
                    <input
                      type="text"
                      required
                      value={dossierFormData.dossierNumber}
                      onChange={(e) => setDossierFormData({ ...dossierFormData, dossierNumber: e.target.value })}
                      placeholder="ENG-1403-XXXX"
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 outline-none font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      {isFa ? 'کارفرمای پروژه:' : 'Client:'}
                    </label>
                    <select
                      value={dossierFormData.clientId || ''}
                      onChange={(e) => setDossierFormData({ ...dossierFormData, clientId: e.target.value ? parseInt(e.target.value) : undefined })}
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 outline-none"
                    >
                      <option value="">{isFa ? '— انتخاب کارفرما —' : 'Select client'}</option>
                      {clients.map(c => (
                        <option key={c.id} value={c.id}>{c.name} {c.company ? `(${c.company})` : ''}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {isFa ? 'عنوان پروژه ساختمانی / صنعتی:' : 'Project Title:'} *
                  </label>
                  <input
                    type="text"
                    required
                    value={dossierFormData.title}
                    onChange={(e) => setDossierFormData({ ...dossierFormData, title: e.target.value })}
                    placeholder={isFa ? 'مثال: برج مسکونی ۶ طبقه آسمان' : 'e.g. Residential 6-Story Tower'}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      {isFa ? 'سیستم سازه‌ای باربر جانبی:' : 'Structural System:'}
                    </label>
                    <input
                      type="text"
                      value={dossierFormData.structuralSystem}
                      onChange={(e) => setDossierFormData({ ...dossierFormData, structuralSystem: e.target.value })}
                      placeholder="قاب خمشی ویژه، مهاربند، سوله..."
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      {isFa ? 'محل اجرای سازه (شهر/منطقه):' : 'Location:'}
                    </label>
                    <input
                      type="text"
                      value={dossierFormData.location}
                      onChange={(e) => setDossierFormData({ ...dossierFormData, location: e.target.value })}
                      placeholder={isFa ? 'تهران، منطقه ۱' : 'Tehran, Dist 1'}
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      {isFa ? 'تناژ برآوردی (تن):' : 'Est. Tonnage (t):'}
                    </label>
                    <input
                      type="number"
                      value={dossierFormData.estimatedTonnage || ''}
                      onChange={(e) => setDossierFormData({ ...dossierFormData, estimatedTonnage: parseInt(e.target.value) || 0 })}
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 outline-none font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      {isFa ? 'تعداد طبقات:' : 'Stories:'}
                    </label>
                    <input
                      type="number"
                      value={dossierFormData.storiesCount || ''}
                      onChange={(e) => setDossierFormData({ ...dossierFormData, storiesCount: parseInt(e.target.value) || 1 })}
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 outline-none font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      {isFa ? 'وضعیت پرونده:' : 'Status:'}
                    </label>
                    <select
                      value={dossierFormData.status}
                      onChange={(e) => setDossierFormData({ ...dossierFormData, status: e.target.value as DossierStatus })}
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 outline-none"
                    >
                      <option value="in_progress">{isFa ? 'در دست طراحی' : 'In Progress'}</option>
                      <option value="under_review">{isFa ? 'در حال کنترل مضاعف' : 'Under Review'}</option>
                      <option value="approved">{isFa ? 'تأیید شده' : 'Approved'}</option>
                      <option value="completed">{isFa ? 'تکمیل شده' : 'Completed'}</option>
                      <option value="on_hold">{isFa ? 'متوقف' : 'On Hold'}</option>
                    </select>
                  </div>
                </div>

                <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowAddDossierModal(false)}
                    className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 font-bold"
                  >
                    {isFa ? 'انصراف' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 transition-colors shadow-sm"
                  >
                    {isFa ? 'ذخیره پرونده فنی' : 'Save Dossier'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
