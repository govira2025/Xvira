import React, { useState } from 'react';
import { 
  X, 
  Lock, 
  Mail, 
  User, 
  Building2, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle,
  Database,
  Cloud
} from 'lucide-react';
import { 
  registerWithNeon, 
  loginWithNeon, 
  loginOfflineGuest,
  UserProfile, 
  TenantInfo 
} from '../../services/neonProjectsService';

interface NeonAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: string;
  triggerReason?: 'save_project' | 'general';
  onSuccess: (user: UserProfile, tenant: TenantInfo | null) => void;
}

export const NeonAuthModal: React.FC<NeonAuthModalProps> = ({
  isOpen,
  onClose,
  lang,
  triggerReason = 'general',
  onSuccess
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');

  if (!isOpen) return null;

  const isFa = lang === 'fa';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === 'register') {
        if (!name.trim()) {
          throw new Error(isFa ? 'لطفاً نام و نام خانوادگی خود را وارد کنید.' : 'Please enter your full name.');
        }
        if (!email.trim() || !email.includes('@')) {
          throw new Error(isFa ? 'لطفاً یک آدرس ایمیل معتبر وارد کنید.' : 'Please enter a valid email address.');
        }
        if (!password || password.length < 6) {
          throw new Error(isFa ? 'کلمه عبور باید حداقل ۶ کاراکتر باشد.' : 'Password must be at least 6 characters.');
        }

        const data = await registerWithNeon(name, email, password, companyName || undefined);
        onSuccess(data.user, data.tenant || null);
        onClose();
      } else {
        if (!email.trim()) {
          throw new Error(isFa ? 'لطفاً ایمیل خود را وارد کنید.' : 'Please enter your email.');
        }
        if (!password) {
          throw new Error(isFa ? 'لطفاً کلمه عبور را وارد کنید.' : 'Please enter your password.');
        }

        const data = await loginWithNeon(email, password);
        onSuccess(data.user, data.tenant || null);
        onClose();
      }
    } catch (err: any) {
      setError(err?.message || (isFa ? 'خطا در برقراری ارتباط با پایگاه‌داده' : 'Authentication failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden transition-all text-slate-800 dark:text-slate-100"
        dir={isFa ? 'rtl' : 'ltr'}
      >
        {/* Header Banner */}
        <div className="relative px-6 pt-6 pb-4 border-b border-slate-100 dark:border-slate-800/80 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent">
          <button
            onClick={onClose}
            className="absolute top-5 end-4.5 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5 mb-1.5 pe-8">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shadow-xs shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                {isFa ? 'حساب کاربری Xvira' : 'Xvira Engineering Account'}
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-normal">
                  Neon DB
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isFa ? 'سامانه یکپارچه ذخیره‌سازی ابری و دفاتر فنی' : 'Cloud workspace & engineering calculation storage'}
              </p>
            </div>
          </div>

          {triggerReason === 'save_project' && (
            <div className="mt-3.5 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2">
              <Cloud className="w-4 h-4 shrink-0 text-amber-500" />
              <span>
                {isFa 
                  ? 'جهت ذخیره دائمی و اشتراک این پروژه، لطفاً وارد حساب خود شوید یا ثبت‌نام کنید.' 
                  : 'To save and organize this project in the cloud, please sign in or create an account.'}
              </span>
            </div>
          )}
        </div>

        {/* Tab switch */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 p-1 m-4 rounded-xl">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(null); }}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
              mode === 'login'
                ? 'bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-400 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
            }`}
          >
            {isFa ? 'ورود به حساب' : 'Log In'}
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(null); }}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
              mode === 'register'
                ? 'bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-400 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
            }`}
          >
            {isFa ? 'عضویت جدید' : 'Create Account'}
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-6 pb-6 space-y-3.5">
          {error && (
            <div className="space-y-2">
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const offlineData = loginOfflineGuest(name, email);
                  onSuccess(offlineData.user, offlineData.tenant);
                  onClose();
                }}
                className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-750 dark:text-slate-200 text-xs font-medium border border-slate-200 dark:border-slate-700 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>{isFa ? 'ورود به فضای کاری محلی (آفلاین بدون وقفه)' : 'Continue in Offline Workspace Mode'}</span>
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180 text-amber-500" />
              </button>
            </div>
          )}

          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {isFa ? 'نام و نام خانوادگی' : 'Full Name'}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute top-2.5 start-3 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={isFa ? 'مثال: مهندس علی رضایی' : 'e.g. Alex Johnson'}
                    className="w-full h-9 ps-9 pe-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {isFa ? 'نام دفتر مهندسی یا شرکت (اختیاری)' : 'Company / Engineering Firm (Optional)'}
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 absolute top-2.5 start-3 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder={isFa ? 'مثال: مهندسین مشاور سازه‌گستر' : 'e.g. Apex Structural Consultants'}
                    className="w-full h-9 ps-9 pe-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {isFa ? 'آدرس ایمیل' : 'Email Address'}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute top-2.5 start-3 text-slate-400 pointer-events-none" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="engineer@example.com"
                className="w-full h-9 ps-9 pe-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50 font-sans"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {isFa ? 'کلمه عبور' : 'Password'}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute top-2.5 start-3 text-slate-400 pointer-events-none" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-9 ps-9 pe-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50 font-sans"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-10 mt-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-md shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <span>
                  {mode === 'login' 
                    ? (isFa ? 'ورود به سامانه' : 'Sign In to Workspace') 
                    : (isFa ? 'ثبت‌نام و ایجاد دفتر فنی' : 'Create Account & Workspace')}
                </span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </>
            )}
          </button>

          <div className="pt-2 text-center">
            <span className="text-[11px] text-slate-400">
              {mode === 'login' ? (
                <>
                  {isFa ? 'حساب کاربری ندارید؟ ' : "Don't have an account? "}
                  <button
                    type="button"
                    onClick={() => { setMode('register'); setError(null); }}
                    className="text-amber-500 hover:underline font-bold"
                  >
                    {isFa ? 'ثبت‌نام رایگان' : 'Sign up free'}
                  </button>
                </>
              ) : (
                <>
                  {isFa ? 'قبلاً ثبت‌نام کرده‌اید؟ ' : 'Already have an account? '}
                  <button
                    type="button"
                    onClick={() => { setMode('login'); setError(null); }}
                    className="text-amber-500 hover:underline font-bold"
                  >
                    {isFa ? 'ورود' : 'Log in'}
                  </button>
                </>
              )}
            </span>
          </div>
        </form>
      </div>
    </div>
  );
};
