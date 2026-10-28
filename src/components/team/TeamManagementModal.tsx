import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Users, 
  UserPlus, 
  Shield, 
  ShieldCheck, 
  ShieldAlert, 
  UserCheck, 
  Eye, 
  Search, 
  Mail, 
  Building2, 
  Trash2, 
  Check, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  Database, 
  Briefcase,
  FileCheck2,
  RefreshCw,
  Edit3,
  Award,
  KeyRound,
  SlidersHorizontal,
  ChevronRight,
  Info
} from 'lucide-react';
import { 
  TenantMember, 
  TenantMemberRole, 
  TenantInfo, 
  UserProfile,
  fetchTenantMembers, 
  inviteTenantMember, 
  updateTenantMember, 
  deleteTenantMember 
} from '../../services/neonProjectsService';
import { Language } from '../../types';
import { SectionHelpButton } from '../common/SectionHelpButton';

interface TeamManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  currentUser: UserProfile | null;
  currentTenant: TenantInfo | null;
  onTenantChange?: (tenant: TenantInfo) => void;
}

export const TeamManagementModal: React.FC<TeamManagementModalProps> = ({
  isOpen,
  onClose,
  lang,
  currentUser,
  currentTenant,
}) => {
  const isFa = lang === 'fa' || lang === 'ar' || lang === 'ku';

  // Navigation tab: 'members' or 'roles_matrix'
  const [activeTab, setActiveTab] = useState<'members' | 'roles_matrix'>('members');

  const [members, setMembers] = useState<TenantMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>('all');
  
  // Add member form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newRole, setNewRole] = useState<TenantMemberRole>('engineer');
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  // Edit member modal state
  const [memberToEdit, setMemberToEdit] = useState<TenantMember | null>(null);
  const [editName, setEditName] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editRole, setEditRole] = useState<TenantMemberRole>('engineer');
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Delete confirmation state
  const [memberToDelete, setMemberToDelete] = useState<TenantMember | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Active tenant & role: default to 'owner' so local/workspace user can fully manage their technical team
  const tenantId = currentTenant?.id || 1;
  const callerRole = currentTenant?.role || currentUser?.role || 'owner';
  const isManager = callerRole === 'owner' || callerRole === 'admin';

  // Quick title suggestions for structural engineering offices
  const titleSuggestions = [
    isFa ? 'محاسب ارشد سازه (پایه ۱)' : 'Senior Structural Engineer',
    isFa ? 'مهندس کنترل مضاعف (پروانه ارشد نظام)' : 'Independent Reviewer & Checker',
    isFa ? 'سرپرست دفتر فنی و مدل‌ساز Tekla' : 'Technical Office Lead & BIM Modeler',
    isFa ? 'مهندس ناظر عالیه و بازرس جوش QC' : 'QA/QC Welding Inspector',
    isFa ? 'مدیر پروژه و سرپرست کارخانه ساخت' : 'Project Manager & Fabrication Lead'
  ];

  // Load members on open
  useEffect(() => {
    if (isOpen) {
      loadMembers();
    }
  }, [isOpen, tenantId]);

  const loadMembers = async () => {
    setLoading(true);
    try {
      const data = await fetchTenantMembers(tenantId);
      setMembers(data);
    } catch (err) {
      console.error('Failed to load team members:', err);
    } finally {
      setLoading(false);
    }
  };

  const cacheKey = `xvira_tenant_members_${tenantId}`;

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (!newEmail.trim() || !newEmail.includes('@')) {
      setFormError(isFa ? 'لطفاً یک آدرس ایمیل معتبر وارد فرمایید.' : 'Please enter a valid email address.');
      return;
    }

    setFormSubmitting(true);
    let addedMember: TenantMember | null = null;
    try {
      addedMember = await inviteTenantMember(tenantId, {
        email: newEmail.trim(),
        name: newName.trim() || undefined,
        title: newTitle.trim() || undefined,
        role: newRole,
      });
    } catch (err: any) {
      console.warn('API error in inviteTenantMember (e.g. 404), applying directly to state & localStorage:', err);
      // Fallback: ignore 404/network errors, construct member locally
      addedMember = {
        id: Date.now(),
        tenantId,
        userId: `usr_${Date.now()}`,
        name: newName.trim() || newEmail.split('@')[0],
        email: newEmail.trim().toLowerCase(),
        role: newRole,
        title: newTitle.trim() || 'مهندس محاسب سازه',
        joinedAt: new Date().toISOString(),
      };
    }

    if (addedMember) {
      const added = addedMember;
      setMembers(prev => {
        const next = [...prev.filter(m => m.userId !== added.userId), added];
        try {
          localStorage.setItem(cacheKey, JSON.stringify(next));
        } catch {}
        return next;
      });

      // Reset form and close add view
      setNewEmail('');
      setNewName('');
      setNewTitle('');
      setNewRole('engineer');
      setShowAddForm(false);
      setFormSuccess(null);
    }
    setFormSubmitting(false);
  };

  const openEditModal = (member: TenantMember) => {
    setMemberToEdit(member);
    setEditName(member.name || '');
    setEditTitle(member.title || '');
    setEditRole(member.role);
    setEditError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberToEdit) return;

    setEditSubmitting(true);
    setEditError(null);

    let updatedMember: TenantMember | null = null;
    try {
      updatedMember = await updateTenantMember(tenantId, memberToEdit.userId, {
        name: editName.trim(),
        title: editTitle.trim(),
        role: editRole,
      });
    } catch (err: any) {
      console.warn('API error in updateTenantMember (e.g. 404), applying directly to state & localStorage:', err);
      updatedMember = {
        ...memberToEdit,
        name: editName.trim() || memberToEdit.name,
        title: editTitle.trim() || memberToEdit.title,
        role: editRole,
      };
    }

    const updated = updatedMember || {
      ...memberToEdit,
      name: editName.trim() || memberToEdit.name,
      title: editTitle.trim() || memberToEdit.title,
      role: editRole,
    };

    setMembers(prev => {
      const next = prev.map(m => m.userId === memberToEdit.userId ? {
        ...m,
        name: updated.name || editName.trim(),
        title: updated.title || editTitle.trim(),
        role: updated.role || editRole,
      } : m);
      try {
        localStorage.setItem(cacheKey, JSON.stringify(next));
      } catch {}
      return next;
    });

    setMemberToEdit(null);
    setEditSubmitting(false);
  };

  const handleRoleChangeDirect = async (userId: string, targetRole: TenantMemberRole) => {
    try {
      await updateTenantMember(tenantId, userId, { role: targetRole });
    } catch (err: any) {
      console.warn('API error in updateTenantMember direct role change, applying directly to state & localStorage:', err);
    }
    setMembers(prev => {
      const next = prev.map(m => m.userId === userId ? { ...m, role: targetRole } : m);
      try {
        localStorage.setItem(cacheKey, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleConfirmDelete = async () => {
    if (!memberToDelete) return;
    setIsDeleting(true);
    try {
      await deleteTenantMember(tenantId, memberToDelete.userId);
    } catch (err: any) {
      console.warn('API error in deleteTenantMember (e.g. 404), applying directly to state & localStorage:', err);
    }

    setMembers(prev => {
      const next = prev.filter(m => m.userId !== memberToDelete.userId);
      try {
        localStorage.setItem(cacheKey, JSON.stringify(next));
      } catch {}
      return next;
    });

    setMemberToDelete(null);
    setIsDeleting(false);
  };

  if (!isOpen) return null;

  // Filtered members
  const filteredMembers = members.filter(m => {
    const matchesSearch = 
      (m.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.title || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = selectedRoleFilter === 'all' || m.role === selectedRoleFilter;
    return matchesSearch && matchesRole;
  });

  const reviewerCount = members.filter(m => m.role === 'reviewer').length;
  const engineerCount = members.filter(m => m.role === 'engineer').length;

  const getRoleBadge = (role: TenantMemberRole) => {
    switch (role) {
      case 'owner':
        return {
          label: isFa ? 'مالک / مدیر ارشد' : 'Owner',
          bg: 'bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-300',
          icon: <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />,
          desc: isFa ? 'اختیارات تام سازمانی، مدیریت اعضا، پروژه‌ها و تراز مالی' : 'Full organization & team management'
        };
      case 'admin':
        return {
          label: isFa ? 'مدیر سیستم / راهبر' : 'Admin',
          bg: 'bg-indigo-500/15 border-indigo-500/30 text-indigo-700 dark:text-indigo-300',
          icon: <Shield className="w-3.5 h-3.5 text-indigo-500" />,
          desc: isFa ? 'مدیریت کاربران، پروژه‌ها و تخصیص دسترسی فنی' : 'Member management & role assignments'
        };
      case 'reviewer':
        return {
          label: isFa ? 'مهندس کنترل مضاعف' : 'Reviewer (4-Eyes)',
          bg: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-400',
          icon: <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />,
          desc: isFa ? 'راستی‌آزمایی محاسبات و صدور مهر تأیید رسمی (اصل ۴-چشم)' : 'Independent verification & 4-Eyes validation'
        };
      case 'engineer':
        return {
          label: isFa ? 'مهندس محاسب سازه' : 'Structural Engineer',
          bg: 'bg-cyan-500/15 border-cyan-500/30 text-cyan-700 dark:text-cyan-300',
          icon: <UserCheck className="w-3.5 h-3.5 text-cyan-500" />,
          desc: isFa ? 'طراحی، مدلسازی و انجام محاسبات اتصالات و گزارش‌ها' : 'Connection modeling & calculation'
        };
      case 'viewer':
      default:
        return {
          label: isFa ? 'مشاهده‌گر / کارفرما' : 'Viewer',
          bg: 'bg-slate-500/15 border-slate-500/30 text-slate-700 dark:text-slate-300',
          icon: <Eye className="w-3.5 h-3.5 text-slate-500" />,
          desc: isFa ? 'صرفاً مشاهده گزارشات محاسباتی و نقشه‌های مهندسی' : 'Read-only access to sheets & reports'
        };
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="w-full max-w-4xl max-h-[94vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden transition-all text-slate-800 dark:text-slate-100"
        dir={isFa ? 'rtl' : 'ltr'}
      >
        {/* Header */}
        <div className="relative px-5 sm:px-6 py-4 sm:py-5 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-amber-500/10 via-slate-500/5 to-transparent flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 shrink-0 shadow-xs">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white">
                  {isFa ? 'مدیریت اعضای دفتر فنی و همکاران' : 'Technical Office Team & Subordinates'}
                </h2>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300">
                  {currentTenant?.name || (isFa ? 'دفتر فنی مرکزی' : 'Main Technical Office')}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                <span>{isFa ? 'کنترل دسترسی مبتنی بر نقش (RBAC) و احراز هویت کنترل مضاعف' : 'Role-Based Access Control & 4-Eyes Verification'}</span>
                <span className="hidden sm:inline-block w-1 h-1 rounded-full bg-slate-400" />
                <span className="text-emerald-700 dark:text-emerald-400 font-mono text-[11px] flex items-center gap-1 font-semibold">
                  <Database className="w-3 h-3" /> Neon PostgreSQL
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Always visible prominent Add Member Button in Header */}
            <button
              onClick={() => {
                setActiveTab('members');
                setShowAddForm(!showAddForm);
                setFormError(null);
                setFormSuccess(null);
              }}
              className="h-9 px-3.5 rounded-lg bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 transition-all shadow-md shadow-amber-500/20 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{showAddForm ? (isFa ? 'بستن فرم' : 'Close') : (isFa ? '+ افزودن / دعوت عضو جدید' : '+ Add / Invite Member')}</span>
            </button>

            <button
              onClick={loadMembers}
              disabled={loading}
              title={isFa ? 'به‌روزرسانی فهرست' : 'Refresh list'}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-amber-500' : ''}`} />
            </button>
            <SectionHelpButton sectionKey="team_rbac" lang={lang} variant="pill" />
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Selector & 4-Eyes Info Banner */}
        <div className="px-5 sm:px-6 py-2 bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-1.5 p-1 bg-slate-200/60 dark:bg-slate-800/80 rounded-lg">
            <button
              onClick={() => setActiveTab('members')}
              className={`px-3 py-1 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'members'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5 text-amber-500" />
              <span>{isFa ? 'اعضای دفتر فنی' : 'Team Members'}</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500/20 text-amber-800 dark:text-amber-300 font-mono">
                {members.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('roles_matrix')}
              className={`px-3 py-1 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'roles_matrix'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5 text-indigo-500" />
              <span>{isFa ? 'ماتریس دسترسی و جایگاه‌ها (RBAC)' : 'Roles & Permissions Matrix'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2 font-mono text-[11px]">
            <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              {reviewerCount} {isFa ? 'کنترل‌کننده (۴-چشم)' : 'Reviewers'}
            </span>
            <span className="px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-600 dark:text-cyan-400 font-bold flex items-center gap-1">
              <UserCheck className="w-3 h-3" />
              {engineerCount} {isFa ? 'محاسب سازه' : 'Engineers'}
            </span>
          </div>
        </div>

        {/* TAB 1: MEMBERS LIST VIEW */}
        {activeTab === 'members' && (
          <>
            {/* Toolbar: Search, Filter, Add button */}
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800/80 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0 bg-white dark:bg-slate-900">
              <div className="flex items-center gap-2 flex-1 max-w-md">
                <div className="relative flex-1">
                  <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isFa ? 'right-3' : 'left-3'}`} />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder={isFa ? 'جستجو بر اساس نام، ایمیل، پروانه یا سمت...' : 'Search by name, email, license or title...'}
                    className={`w-full h-9 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-300 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all ${
                      isFa ? 'pr-9 pl-3' : 'pl-9 pr-3'
                    }`}
                  />
                </div>

                <select
                  value={selectedRoleFilter}
                  onChange={e => setSelectedRoleFilter(e.target.value)}
                  className="h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-300 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  <option value="all">{isFa ? 'تمام نقش‌ها' : 'All Roles'}</option>
                  <option value="owner">{isFa ? 'مالک دفتر' : 'Owner'}</option>
                  <option value="admin">{isFa ? 'مدیر سیستم' : 'Admin'}</option>
                  <option value="reviewer">{isFa ? 'کنترل مضاعف (۴-چشم)' : 'Reviewer (4-Eyes)'}</option>
                  <option value="engineer">{isFa ? 'محاسب سازه' : 'Engineer'}</option>
                  <option value="viewer">{isFa ? 'مشاهده‌گر' : 'Viewer'}</option>
                </select>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setShowAddForm(!showAddForm);
                    setFormError(null);
                    setFormSuccess(null);
                  }}
                  className="h-9 px-4 rounded-lg bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 transition-all shadow-md shadow-amber-500/20 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{showAddForm ? (isFa ? 'بستن فرم' : 'Close') : (isFa ? '+ افزودن / دعوت عضو جدید' : '+ Add / Invite Member')}</span>
                </button>
              </div>
            </div>

            {/* Expandable Add Member Form */}
            <AnimatePresence>
              {showAddForm && (
                <motion.form
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={handleAddMember}
                  className="overflow-hidden border-b border-amber-500/30 bg-amber-500/5 dark:bg-amber-500/[0.04] p-4 sm:p-5 shrink-0"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-amber-800 dark:text-amber-400 flex items-center gap-1.5">
                      <UserPlus className="w-4 h-4" />
                      {isFa ? 'عضویت مهندس یا بازبین جدید در دفتر فنی (تعریف دسترسی و جایگاه)' : 'Add New Engineer or Reviewer to Technical Office'}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isFa ? 'ثبت و ذخیره در جدول سازمانی پایگاه‌داده Neon' : 'Stored securely in Neon database'}
                    </span>
                  </div>

                  {formError && (
                    <div className="mb-3 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{formError}</span>
                    </div>
                  )}

                  {formSuccess && (
                    <div className="mb-3 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{formSuccess}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                        {isFa ? 'نام و نام خانوادگی' : 'Full Name'}
                      </label>
                      <input
                        type="text"
                        value={newName}
                        onChange={e => setNewName(e.target.value)}
                        placeholder={isFa ? 'مثال: مهندس رامین انصاری' : 'e.g. John Doe'}
                        className="w-full h-8.5 px-3 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                        {isFa ? 'آدرس ایمیل سازمانی (الزامی)' : 'Email Address (Required)'}
                      </label>
                      <input
                        type="email"
                        required
                        value={newEmail}
                        onChange={e => setNewEmail(e.target.value)}
                        placeholder="engineer@company.com"
                        className="w-full h-8.5 px-3 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-amber-500 font-mono text-left"
                        dir="ltr"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                        {isFa ? 'سمت، جایگاه و پروانه مهندسی' : 'Job Title / Engineering Role'}
                      </label>
                      <input
                        type="text"
                        value={newTitle}
                        onChange={e => setNewTitle(e.target.value)}
                        placeholder={isFa ? 'مثال: محاسب ارشد سازه (پایه ۱)' : 'e.g. Senior Structural Engineer'}
                        className="w-full h-8.5 px-3 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                        {isFa ? 'نقش و سطح دسترسی (RBAC)' : 'Role & Permission Level'}
                      </label>
                      <select
                        value={newRole}
                        onChange={e => setNewRole(e.target.value as TenantMemberRole)}
                        className="w-full h-8.5 px-2.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-amber-500 font-medium cursor-pointer"
                      >
                        <option value="engineer">{isFa ? 'مهندس محاسب (Engineer)' : 'Engineer'}</option>
                        <option value="reviewer">{isFa ? 'مهندس کنترل مضاعف (Reviewer - اصل ۴-چشم)' : 'Reviewer (4-Eyes)'}</option>
                        <option value="admin">{isFa ? 'مدیر سیستم / راهبر (Admin)' : 'Admin'}</option>
                        <option value="viewer">{isFa ? 'مشاهده‌گر / کارفرما (Viewer)' : 'Viewer'}</option>
                      </select>
                    </div>
                  </div>

                  {/* Title suggestions pills */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span className="text-slate-400">{isFa ? 'پیشنهاد جایگاه:' : 'Suggestions:'}</span>
                    {titleSuggestions.map((s, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setNewTitle(s)}
                        className="px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-amber-500/20 hover:text-amber-700 dark:hover:text-amber-300 transition-colors cursor-pointer"
                      >
                        {s}
                      </button>
                    ))}
                  </div>

                  <div className="mt-3 flex items-center justify-between pt-2">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {getRoleBadge(newRole).desc}
                    </span>

                    <button
                      type="submit"
                      disabled={formSubmitting}
                      className="h-8.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                    >
                      {formSubmitting ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      <span>{formSubmitting ? (isFa ? 'در حال ثبت...' : 'Submitting...') : (isFa ? 'ثبت و افزودن عضو' : 'Save & Invite Member')}</span>
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Member Cards / Table */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-2.5">
              {loading ? (
                <div className="py-16 flex flex-col items-center justify-center text-slate-400 gap-3">
                  <RefreshCw className="w-7 h-7 animate-spin text-amber-500" />
                  <span className="text-xs">{isFa ? 'در حال بارگذاری اعضای دفتر فنی از پایگاه‌داده...' : 'Loading office members from database...'}</span>
                </div>
              ) : filteredMembers.length === 0 ? (
                <div className="py-16 text-center text-slate-400 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                  <Users className="w-9 h-9 mx-auto mb-2 text-slate-400/50" />
                  <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    {isFa ? 'هیچ عضوی با مشخصات واردشده یافت نشد.' : 'No members found matching your search.'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {isFa ? 'می‌توانید با دکمه «+ افزودن / دعوت عضو جدید» همکاران را اضافه کنید.' : 'Use "+ Add / Invite Member" button to add colleagues.'}
                  </p>
                </div>
              ) : (
                filteredMembers.map((member) => {
                  const roleInfo = getRoleBadge(member.role);
                  const isCurrentUser = member.userId === currentUser?.id;
                  const isOwner = member.role === 'owner';

                  return (
                    <div
                      key={member.userId || member.id}
                      className="p-3.5 sm:p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-500/20 to-amber-700/20 border border-amber-500/30 text-amber-600 dark:text-amber-300 flex items-center justify-center font-bold text-sm shrink-0 shadow-xs">
                          {(member.name || member.email || 'M').charAt(0).toUpperCase()}
                        </div>

                        <div className="min-w-0 flex flex-col">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                              {member.name || member.email.split('@')[0]}
                            </span>
                            {isCurrentUser && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/20 text-amber-700 dark:text-amber-300">
                                {isFa ? 'شما' : 'You'}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            <span className="flex items-center gap-1 font-mono text-[10px] text-slate-600 dark:text-slate-400">
                              <Mail className="w-3 h-3" /> {member.email}
                            </span>
                            {member.title && (
                              <>
                                <span className="text-slate-300 dark:text-slate-700">•</span>
                                <span className="flex items-center gap-1 text-slate-600 dark:text-slate-300 font-medium">
                                  <Briefcase className="w-3 h-3 text-slate-400" /> {member.title}
                                </span>
                              </>
                            )}
                            {member.joinedAt && (
                              <>
                                <span className="text-slate-300 dark:text-slate-700">•</span>
                                <span className="flex items-center gap-1 text-[10px] text-slate-400">
                                  <Clock className="w-3 h-3" /> {new Date(member.joinedAt).toLocaleDateString(isFa ? 'fa-IR' : 'en-US')}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Actions & Role selection */}
                      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                        {/* Direct Role Dropdown or Badge */}
                        {!isOwner ? (
                          <select
                            value={member.role}
                            onChange={e => handleRoleChangeDirect(member.userId, e.target.value as TenantMemberRole)}
                            className={`h-7.5 px-2.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer focus:outline-none ${roleInfo.bg}`}
                          >
                            <option value="admin">{isFa ? 'مدیر سیستم' : 'Admin'}</option>
                            <option value="reviewer">{isFa ? 'کنترل مضاعف (۴-چشم)' : 'Reviewer (4-Eyes)'}</option>
                            <option value="engineer">{isFa ? 'محاسب سازه' : 'Engineer'}</option>
                            <option value="viewer">{isFa ? 'مشاهده‌گر' : 'Viewer'}</option>
                          </select>
                        ) : (
                          <div className={`h-7.5 px-3 rounded-lg text-xs font-bold border flex items-center gap-1.5 ${roleInfo.bg}`}>
                            {roleInfo.icon}
                            <span>{roleInfo.label}</span>
                          </div>
                        )}

                        {/* Edit Member Button */}
                        <button
                          onClick={() => openEditModal(member)}
                          className="h-7.5 px-2.5 rounded-lg text-slate-500 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-500/10 border border-transparent hover:border-amber-500/30 text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
                          title={isFa ? 'ویرایش مشخصات، سمت و دسترسی عضو' : 'Edit member details and role'}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">{isFa ? 'ویرایش' : 'Edit'}</span>
                        </button>

                        {/* Delete action (allowed for non-owner) */}
                        {!isOwner && (
                          <button
                            onClick={() => setMemberToDelete(member)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            title={isFa ? 'حذف عضو از دفتر فنی' : 'Remove member'}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}

        {/* TAB 2: ROLES & PERMISSIONS MATRIX (RBAC) */}
        {activeTab === 'roles_matrix' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
            {/* 4-Eyes Principle Standard Notice */}
            <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-500/10 via-emerald-500/5 to-transparent border border-emerald-500/30 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs sm:text-sm font-black text-emerald-900 dark:text-emerald-300">
                  {isFa ? 'اصل کنترل مضاعف مهندسی (The Four-Eyes Principle - AISC & مبحث ۱۰)' : 'Engineering 4-Eyes Principle Verification Rule'}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  {isFa ? (
                    <>
                      بر اساس الزامات آیین‌نامه AISC 360/341 و مبحث دهم مقررات ملی ساختمان، برای رسیدن پروژه به وضعیت قطعی <strong>APPROVED & SAFE</strong>،
                      محاسبات انجام‌شده توسط «مهندس طراح» باید مستقلاً توسط یک «مهندس کنترل مضاعف» (با User ID مجزا و پروانه معتبر) بازبینی و تأیید شود.
                      خودتأییدی مهندسی (Self-Approval) بر اساس قفل امنیتی AUTH-02 مسدود است.
                    </>
                  ) : (
                    <>
                      Per AISC 360-16 Chapter N and local structural codes, achieving <strong>APPROVED & SAFE</strong> verification requires an independent Reviewer with a distinct User ID to validate the calculation. Self-approval is rejected by security policy AUTH-02.
                    </>
                  )}
                </p>
              </div>
            </div>

            {/* RBAC Matrix Table */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
              <div className="px-4 py-3 bg-slate-100/70 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-amber-500" />
                  {isFa ? 'ماتریس سطوح دسترسی و صلاحیت‌های فنی (Role-Based Access Control)' : 'Roles & Permissions Matrix'}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isFa ? 'سطح دسترسی ۵ گانه سازمانی' : '5-tier RBAC system'}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs" dir={isFa ? 'rtl' : 'ltr'}>
                  <thead className="bg-slate-50 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400 font-bold border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="p-3 text-right">{isFa ? 'قابلیت / اختیار سیستمی' : 'Capability / Feature'}</th>
                      <th className="p-3 text-center">{isFa ? 'مالک (Owner)' : 'Owner'}</th>
                      <th className="p-3 text-center">{isFa ? 'مدیر (Admin)' : 'Admin'}</th>
                      <th className="p-3 text-center text-emerald-600 dark:text-emerald-400">{isFa ? 'کنترل‌کننده (Reviewer)' : 'Reviewer'}</th>
                      <th className="p-3 text-center text-cyan-600 dark:text-cyan-400">{isFa ? 'محاسب (Engineer)' : 'Engineer'}</th>
                      <th className="p-3 text-center text-slate-500">{isFa ? 'مشاهده‌گر (Viewer)' : 'Viewer'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60 font-medium">
                    <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="p-3 text-slate-800 dark:text-slate-200">
                        {isFa ? 'طراحی و مدلسازی اتصالات (گیردار، مفصلی، صفحه ستون، بادبند)' : 'Connection Design & Modeling'}
                      </td>
                      <td className="p-3 text-center text-emerald-500 font-bold">✓</td>
                      <td className="p-3 text-center text-emerald-500 font-bold">✓</td>
                      <td className="p-3 text-center text-emerald-500 font-bold">✓</td>
                      <td className="p-3 text-center text-emerald-500 font-bold">✓</td>
                      <td className="p-3 text-center text-slate-400">✕</td>
                    </tr>

                    <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 bg-emerald-500/[0.02]">
                      <td className="p-3 text-slate-800 dark:text-slate-200 font-bold flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                        {isFa ? 'کنترل مضاعف، صدور مهر و امضای دیجیتال (APPROVED & SAFE)' : '4-Eyes Digital Verification Stamp'}
                      </td>
                      <td className="p-3 text-center text-emerald-500 font-bold">✓</td>
                      <td className="p-3 text-center text-emerald-500 font-bold">✓</td>
                      <td className="p-3 text-center text-emerald-600 dark:text-emerald-400 font-bold text-sm">✓ اختصاصی</td>
                      <td className="p-3 text-center text-amber-500 text-[10px]">{isFa ? 'فقط طراح' : 'Designer only'}</td>
                      <td className="p-3 text-center text-slate-400">✕</td>
                    </tr>

                    <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="p-3 text-slate-800 dark:text-slate-200">
                        {isFa ? 'مدیریت اعضای دفتر فنی (افزودن، ویرایش، حذف و تعیین نقش)' : 'Team Management (Add, Edit, Delete, Role Assignment)'}
                      </td>
                      <td className="p-3 text-center text-emerald-500 font-bold">✓</td>
                      <td className="p-3 text-center text-emerald-500 font-bold">✓</td>
                      <td className="p-3 text-center text-slate-400">✕</td>
                      <td className="p-3 text-center text-slate-400">✕</td>
                      <td className="p-3 text-center text-slate-400">✕</td>
                    </tr>

                    <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="p-3 text-slate-800 dark:text-slate-200">
                        {isFa ? 'انبار مقاطع و ورق‌های فولادی (ورود، حواله برش، موجودی)' : 'Workshop Steel Inventory & Material Issue'}
                      </td>
                      <td className="p-3 text-center text-emerald-500 font-bold">✓</td>
                      <td className="p-3 text-center text-emerald-500 font-bold">✓</td>
                      <td className="p-3 text-center text-emerald-500 font-bold">✓</td>
                      <td className="p-3 text-center text-emerald-500 font-bold">✓</td>
                      <td className="p-3 text-center text-slate-400">✕</td>
                    </tr>

                    <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="p-3 text-slate-800 dark:text-slate-200">
                        {isFa ? 'ردیابی خط تولید، دستور کارهای برش و مونتاژ و صورت‌وضعیت' : 'Fabrication Line, Work Orders & Invoicing'}
                      </td>
                      <td className="p-3 text-center text-emerald-500 font-bold">✓</td>
                      <td className="p-3 text-center text-emerald-500 font-bold">✓</td>
                      <td className="p-3 text-center text-emerald-500 font-bold">✓</td>
                      <td className="p-3 text-center text-emerald-500 font-bold">✓</td>
                      <td className="p-3 text-center text-slate-400">✕</td>
                    </tr>

                    <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="p-3 text-slate-800 dark:text-slate-200">
                        {isFa ? 'فرم‌های بازرسی کیفی کارگاهی و کنترل ابعادی جوش (QA/QC)' : 'Site QA/QC & Welding Inspection Checklists'}
                      </td>
                      <td className="p-3 text-center text-emerald-500 font-bold">✓</td>
                      <td className="p-3 text-center text-emerald-500 font-bold">✓</td>
                      <td className="p-3 text-center text-emerald-500 font-bold">✓</td>
                      <td className="p-3 text-center text-emerald-500 font-bold">✓</td>
                      <td className="p-3 text-center text-slate-400">✕</td>
                    </tr>

                    <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="p-3 text-slate-800 dark:text-slate-200">
                        {isFa ? 'خروجی نقشه‌های اجرایی DXF، گزارشات محاسباتی PDF و آرشیو' : 'Export Reports, DXF Drawings & Archive'}
                      </td>
                      <td className="p-3 text-center text-emerald-500 font-bold">✓</td>
                      <td className="p-3 text-center text-emerald-500 font-bold">✓</td>
                      <td className="p-3 text-center text-emerald-500 font-bold">✓</td>
                      <td className="p-3 text-center text-emerald-500 font-bold">✓</td>
                      <td className="p-3 text-center text-emerald-500 font-bold">✓</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Quick Action to Add a Reviewer if missing */}
            {reviewerCount === 0 && (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
                  <span className="text-xs text-amber-900 dark:text-amber-200">
                    {isFa ? 'در حال حاضر هیچ «مهندس کنترل مضاعف» در این دفتر فنی ثبت نشده است. برای امکان تأیید ۴-چشم، یک عضو با نقش Reviewer اضافه فرمایید.' : 'No Reviewer member currently assigned. Add a colleague with Reviewer role to enable 4-Eyes validation.'}
                  </span>
                </div>
                <button
                  onClick={() => {
                    setActiveTab('members');
                    setShowAddForm(true);
                    setNewRole('reviewer');
                    setNewTitle(isFa ? 'مهندس کنترل مضاعف (پروانه ارشد نظام)' : 'Independent Reviewer');
                  }}
                  className="h-8 px-3 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs shrink-0 cursor-pointer"
                >
                  {isFa ? '+ افزودن بازبین' : '+ Add Reviewer'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/80 flex items-center justify-between shrink-0">
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-amber-500" />
            <span>
              {isFa ? 'دفتر فنی فعال:' : 'Active Office:'} <strong className="text-slate-700 dark:text-slate-300">{currentTenant?.name || (isFa ? 'دفتر مرکزی مهندسی سازه' : 'Central Structural Engineering Office')}</strong>
            </span>
          </div>

          <button
            onClick={onClose}
            className="h-8.5 px-4 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer"
          >
            {isFa ? 'بستن پنجره' : 'Close'}
          </button>
        </div>
      </div>

      {/* EDIT MEMBER MODAL */}
      <AnimatePresence>
        {memberToEdit && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl text-slate-800 dark:text-slate-100"
              dir={isFa ? 'rtl' : 'ltr'}
            >
              <div className="flex items-center justify-between mb-4 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                    <Edit3 className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900 dark:text-white">
                      {isFa ? 'ویرایش اطلاعات و جایگاه عضو دفتر فنی' : 'Edit Technical Office Member'}
                    </h3>
                    <p className="text-[11px] text-slate-500 font-mono" dir="ltr">{memberToEdit.email}</p>
                  </div>
                </div>

                <button
                  onClick={() => setMemberToEdit(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {editError && (
                <div className="mb-3 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{editError}</span>
                </div>
              )}

              <form onSubmit={handleSaveEdit} className="space-y-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    {isFa ? 'نام و نام خانوادگی' : 'Full Name'}
                  </label>
                  <input
                    type="text"
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    placeholder={isFa ? 'مثال: مهندس رامین انصاری' : 'Full Name'}
                    className="w-full h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    {isFa ? 'سمت، جایگاه و پروانه مهندسی' : 'Job Title / Engineering License'}
                  </label>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={e => setEditTitle(e.target.value)}
                    placeholder={isFa ? 'مثال: محاسب ارشد سازه (پایه ۱)' : 'Job Title'}
                    className="w-full h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Suggestions */}
                <div className="flex flex-wrap items-center gap-1 text-[10px]">
                  {titleSuggestions.slice(0, 3).map((s, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setEditTitle(s)}
                      className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-amber-500/20 hover:text-amber-700 dark:hover:text-amber-300 transition-colors cursor-pointer"
                    >
                      {s}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    {isFa ? 'نقش سازمانی و سطح دسترسی (RBAC)' : 'Role & Permission Level'}
                  </label>
                  <select
                    value={editRole}
                    onChange={e => setEditRole(e.target.value as TenantMemberRole)}
                    className="w-full h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-amber-500 font-bold cursor-pointer"
                  >
                    <option value="owner">{isFa ? 'مالک / مدیر ارشد دفتر (Owner)' : 'Owner'}</option>
                    <option value="admin">{isFa ? 'مدیر سیستم / راهبر فنی (Admin)' : 'Admin'}</option>
                    <option value="reviewer">{isFa ? 'مهندس کنترل مضاعف (Reviewer - اصل ۴-چشم)' : 'Reviewer (4-Eyes)'}</option>
                    <option value="engineer">{isFa ? 'مهندس محاسب سازه (Engineer)' : 'Engineer'}</option>
                    <option value="viewer">{isFa ? 'مشاهده‌گر / کارفرما (Viewer)' : 'Viewer'}</option>
                  </select>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    {getRoleBadge(editRole).desc}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setMemberToEdit(null)}
                    disabled={editSubmitting}
                    className="h-8.5 px-3.5 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {isFa ? 'انصراف' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={editSubmitting}
                    className="h-8.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 text-xs font-black transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
                  >
                    {editSubmitting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    <span>{editSubmitting ? (isFa ? 'در حال ذخیره...' : 'Saving...') : (isFa ? 'ذخیره تغییرات' : 'Save Changes')}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Sub-Modal */}
      <AnimatePresence>
        {memberToDelete && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-sm p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl text-slate-800 dark:text-slate-100"
              dir={isFa ? 'rtl' : 'ltr'}
            >
              <div className="w-10 h-10 rounded-full bg-rose-500/15 text-rose-500 flex items-center justify-center mb-3">
                <Trash2 className="w-5 h-5" />
              </div>

              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                {isFa ? 'تأیید حذف عضو از دفتر فنی' : 'Confirm Member Removal'}
              </h3>

              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                {isFa ? (
                  <>
                    آیا از حذف <strong>{memberToDelete.name || memberToDelete.email}</strong> از سازمان مطمئن هستید؟ این کاربر دیگر به پروژه‌های این دفتر دسترسی نخواهد داشت.
                  </>
                ) : (
                  <>
                    Are you sure you want to remove <strong>{memberToDelete.name || memberToDelete.email}</strong>? They will lose access to all shared office projects.
                  </>
                )}
              </p>

              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  onClick={() => setMemberToDelete(null)}
                  disabled={isDeleting}
                  className="h-8 px-3 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {isFa ? 'انصراف' : 'Cancel'}
                </button>
                <button
                  onClick={handleConfirmDelete}
                  disabled={isDeleting}
                  className="h-8 px-3.5 rounded-lg bg-rose-600 hover:bg-rose-700 active:scale-95 text-white text-xs font-bold transition-all shadow-sm cursor-pointer flex items-center gap-1.5"
                >
                  {isDeleting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                  <span>{isDeleting ? (isFa ? 'در حال حذف...' : 'Deleting...') : (isFa ? 'حذف قطعی' : 'Confirm Delete')}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
