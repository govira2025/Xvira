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
  ChevronDown,
  Briefcase,
  FileCheck2,
  RefreshCw
} from 'lucide-react';
import { 
  TenantMember, 
  TenantMemberRole, 
  TenantInfo, 
  UserProfile,
  fetchTenantMembers, 
  inviteTenantMember, 
  updateTenantMemberRole, 
  deleteTenantMember 
} from '../../services/neonProjectsService';

interface TeamManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: string;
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

  // Delete confirmation state
  const [memberToDelete, setMemberToDelete] = useState<TenantMember | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Active tenant ID fallback
  const tenantId = currentTenant?.id || 1;
  const callerRole = currentTenant?.role || currentUser?.role || 'engineer';
  const isManager = callerRole === 'owner' || callerRole === 'admin';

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

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (!newEmail.trim() || !newEmail.includes('@')) {
      setFormError(isFa ? 'لطفاً یک آدرس ایمیل معتبر وارد فرمایید.' : 'Please enter a valid email address.');
      return;
    }

    setFormSubmitting(true);
    try {
      const added = await inviteTenantMember(tenantId, {
        email: newEmail.trim(),
        name: newName.trim() || undefined,
        title: newTitle.trim() || undefined,
        role: newRole,
      });

      setMembers(prev => [...prev.filter(m => m.userId !== added.userId), added]);
      setFormSuccess(
        isFa 
          ? `عضو جدید (${added.name || added.email}) با موفقیت به دفتر فنی اضافه شد.` 
          : `Member (${added.name || added.email}) successfully added to technical office.`
      );

      // Reset form
      setNewEmail('');
      setNewName('');
      setNewTitle('');
      setNewRole('engineer');
      setTimeout(() => {
        setShowAddForm(false);
        setFormSuccess(null);
      }, 2000);
    } catch (err: any) {
      setFormError(err.message || (isFa ? 'خطا در افزودن عضو سازمانی' : 'Failed to add member'));
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleRoleChange = async (userId: string, targetRole: TenantMemberRole) => {
    try {
      const updated = await updateTenantMemberRole(tenantId, userId, targetRole);
      setMembers(prev => prev.map(m => m.userId === userId ? { ...m, role: updated.role } : m));
    } catch (err: any) {
      alert(err.message || (isFa ? 'خطا در تغییر نقش' : 'Failed to change role'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!memberToDelete) return;
    setIsDeleting(true);
    try {
      await deleteTenantMember(tenantId, memberToDelete.userId);
      setMembers(prev => prev.filter(m => m.userId !== memberToDelete.userId));
      setMemberToDelete(null);
    } catch (err: any) {
      alert(err.message || (isFa ? 'خطا در حذف عضو' : 'Failed to remove member'));
    } finally {
      setIsDeleting(false);
    }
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
          desc: isFa ? 'اختیارات تام سازمانی و مدیریت اعضا' : 'Full organization & team management'
        };
      case 'admin':
        return {
          label: isFa ? 'مدیر سیستم / راهبر' : 'Admin',
          bg: 'bg-indigo-500/15 border-indigo-500/30 text-indigo-700 dark:text-indigo-300',
          icon: <Shield className="w-3.5 h-3.5 text-indigo-500" />,
          desc: isFa ? 'مدیریت کاربران، پروژه‌ها و تخصیص دسترسی' : 'Member management & role assignments'
        };
      case 'reviewer':
        return {
          label: isFa ? 'مهندس کنترل مضاعف' : 'Reviewer',
          bg: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300',
          icon: <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />,
          desc: isFa ? 'راستی‌آزمایی محاسبات و صدور مهر تأیید (اصل ۴-چشم)' : 'Independent verification & 4-Eyes validation'
        };
      case 'engineer':
        return {
          label: isFa ? 'مهندس محاسب سازه' : 'Structural Engineer',
          bg: 'bg-cyan-500/15 border-cyan-500/30 text-cyan-700 dark:text-cyan-300',
          icon: <UserCheck className="w-3.5 h-3.5 text-cyan-500" />,
          desc: isFa ? 'طراحی، مدلسازی و انجام محاسبات اتصالات' : 'Connection modeling & calculation'
        };
      case 'viewer':
      default:
        return {
          label: isFa ? 'مشاهده‌گر / کارفرما' : 'Viewer',
          bg: 'bg-slate-500/15 border-slate-500/30 text-slate-700 dark:text-slate-300',
          icon: <Eye className="w-3.5 h-3.5 text-slate-500" />,
          desc: isFa ? 'صرفاً مشاهده گزارشات و نقشه‌های مهندسی' : 'Read-only access to sheets & reports'
        };
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden transition-all text-slate-800 dark:text-slate-100"
        dir={isFa ? 'rtl' : 'ltr'}
      >
        {/* Header */}
        <div className="relative px-6 py-5 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-amber-500/10 via-slate-500/5 to-transparent flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 shrink-0 shadow-xs">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white">
                  {isFa ? 'مدیریت اعضای دفتر فنی و مهندسان همکار' : 'Technical Office Team & Subordinates'}
                </h2>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300">
                  {currentTenant?.name || (isFa ? 'دفتر فنی مرکزی' : 'Main Technical Office')}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-2">
                <span>{isFa ? 'کنترل دسترسی مبتنی بر نقش (RBAC) و احراز هویت کنترل مضاعف' : 'Role-Based Access Control & 4-Eyes Verification'}</span>
                <span className="inline-block w-1 h-1 rounded-full bg-slate-400" />
                <span className="text-emerald-700 dark:text-emerald-400 font-mono text-[11px] flex items-center gap-1 font-semibold">
                  <Database className="w-3 h-3" /> Neon PostgreSQL
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadMembers}
              disabled={loading}
              title={isFa ? 'به‌روزرسانی فهرست' : 'Refresh list'}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-amber-500' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 4-Eyes Compliance Info Banner */}
        <div className="px-6 py-2.5 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200/70 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <FileCheck2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>
              {isFa ? (
                <>
                  اصل ۴-چشم (AISC/مبحث ۱۰): برای صدور وضعیت <strong>APPROVED & SAFE</strong>، تأیید مهندس کنترل مضاعف مستقل الزامی است.
                </>
              ) : (
                <>
                  4-Eyes Principle: Independent <strong>Reviewer</strong> license required for APPROVED & SAFE verification.
                </>
              )}
            </span>
          </div>

          <div className="flex items-center gap-2 font-mono text-[11px]">
            <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-bold">
              {reviewerCount} {isFa ? 'کنترل‌کننده' : 'Reviewer(s)'}
            </span>
            <span className="px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-600 dark:text-cyan-400 font-bold">
              {engineerCount} {isFa ? 'محاسب' : 'Engineer(s)'}
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold">
              {members.length} {isFa ? 'کل اعضا' : 'Total'}
            </span>
          </div>
        </div>

        {/* Toolbar: Search, Filter, Add button */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800/80 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0 bg-white dark:bg-slate-900">
          <div className="flex items-center gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${isFa ? 'right-3' : 'left-3'}`} />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={isFa ? 'جستجو بر اساس نام، ایمیل یا سمت فنی...' : 'Search by name, email or title...'}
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
              <option value="reviewer">{isFa ? 'کنترل مضاعف' : 'Reviewer'}</option>
              <option value="engineer">{isFa ? 'محاسب سازه' : 'Engineer'}</option>
              <option value="viewer">{isFa ? 'مشاهده‌گر' : 'Viewer'}</option>
            </select>
          </div>

          {isManager && (
            <button
              onClick={() => {
                setShowAddForm(!showAddForm);
                setFormError(null);
                setFormSuccess(null);
              }}
              className="h-9 px-4 rounded-lg bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 text-xs font-black flex items-center justify-center gap-2 transition-all shadow-md shadow-amber-500/20 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{showAddForm ? (isFa ? 'بستن فرم' : 'Close Form') : (isFa ? 'افزودن عضو جدید' : 'Invite Member')}</span>
            </button>
          )}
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
              className="overflow-hidden border-b border-amber-500/30 bg-amber-500/5 dark:bg-amber-500/[0.03] p-4 sm:p-5 shrink-0"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-amber-800 dark:text-amber-400 flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4" />
                  {isFa ? 'عضویت مهندس یا بازبین جدید در دفتر فنی' : 'Add New Engineer or Reviewer to Technical Office'}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isFa ? 'احراز هویت و ذخیره در جدول سازمانی Neon' : 'Stored securely in Neon database'}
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
                    {isFa ? 'سمت / عنوان پروانه مهندسی' : 'Job Title / Engineering Role'}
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
                    <option value="reviewer">{isFa ? 'مهندس کنترل مضاعف (Reviewer)' : 'Reviewer (4-Eyes)'}</option>
                    <option value="admin">{isFa ? 'مدیر سیستم / راهبر (Admin)' : 'Admin'}</option>
                    <option value="viewer">{isFa ? 'مشاهده‌گر / کارفرما (Viewer)' : 'Viewer'}</option>
                  </select>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between pt-2">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {getRoleBadge(newRole).desc}
                </span>

                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="h-8 px-4 rounded-lg bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                >
                  {formSubmitting ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>{formSubmitting ? (isFa ? 'در حال ثبت...' : 'Submitting...') : (isFa ? 'ثبت و ارسال دعوت‌نامه' : 'Save & Invite Member')}</span>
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
                {isFa ? 'می‌توانید با دکمه «افزودن عضو جدید» همکاران را دعوت کنید.' : 'Use "Invite Member" button to add colleagues.'}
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
                  <div className="flex items-center gap-2.5 self-end sm:self-center shrink-0">
                    {/* Role Badge or Selector */}
                    {isManager && !isOwner && !isCurrentUser ? (
                      <select
                        value={member.role}
                        onChange={e => handleRoleChange(member.userId, e.target.value as TenantMemberRole)}
                        className={`h-7.5 px-2.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer focus:outline-none ${roleInfo.bg}`}
                      >
                        <option value="admin">{isFa ? 'مدیر سیستم' : 'Admin'}</option>
                        <option value="reviewer">{isFa ? 'کنترل مضاعف' : 'Reviewer'}</option>
                        <option value="engineer">{isFa ? 'محاسب سازه' : 'Engineer'}</option>
                        <option value="viewer">{isFa ? 'مشاهده‌گر' : 'Viewer'}</option>
                      </select>
                    ) : (
                      <div className={`h-7.5 px-3 rounded-lg text-xs font-bold border flex items-center gap-1.5 ${roleInfo.bg}`}>
                        {roleInfo.icon}
                        <span>{roleInfo.label}</span>
                      </div>
                    )}

                    {/* Delete action */}
                    {isManager && !isOwner && !isCurrentUser && (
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

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/80 flex items-center justify-between shrink-0">
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-amber-500" />
            <span>
              {isFa ? 'دفتر فنی فعال:' : 'Active Office:'} <strong className="text-slate-700 dark:text-slate-300">{currentTenant?.name || 'دفتر مرکزی'}</strong>
            </span>
          </div>

          <button
            onClick={onClose}
            className="h-8.5 px-4 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer"
          >
            {isFa ? 'بستن' : 'Close'}
          </button>
        </div>
      </div>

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
