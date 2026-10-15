import { SavedProject, EngineeringWorkflowState } from '../types';
import { generateConnectionThumbnailSvg } from '../utils/projectThumbnailGenerator';

export interface DatabaseStatus {
  status: string;
  dbConnected: boolean;
  provider: string;
  multiTenancy?: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  title?: string;
}

export interface TenantInfo {
  id: number;
  name: string;
  slug: string;
  plan: string;
  role: string;
}

export type TenantMemberRole = 'owner' | 'admin' | 'engineer' | 'reviewer' | 'viewer';

export interface TenantMember {
  id: number;
  tenantId: number;
  userId: string;
  role: TenantMemberRole;
  joinedAt?: string;
  name?: string;
  email: string;
  title?: string;
}

const LOCAL_STORAGE_KEY = 'steeljoint_projects';
const AUTH_TOKEN_KEY = 'xvira_auth_token';
const USER_PROFILE_KEY = 'xvira_user_profile';
const ACTIVE_TENANT_KEY = 'xvira_active_tenant';

export function getAuthToken(): string | null {
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

export function setAuthToken(token: string) {
  localStorage.setItem(AUTH_TOKEN_KEY, token);
}

export function clearAuthToken() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(USER_PROFILE_KEY);
  localStorage.removeItem(ACTIVE_TENANT_KEY);
}

export function logoutNeon() {
  clearAuthToken();
}

export function getStoredUser(): UserProfile | null {
  const data = localStorage.getItem(USER_PROFILE_KEY);
  return data ? JSON.parse(data) : null;
}

export function getStoredTenant(): TenantInfo | null {
  const data = localStorage.getItem(ACTIVE_TENANT_KEY);
  return data ? JSON.parse(data) : null;
}

function getAuthHeaders(): HeadersInit {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

/**
 * Register with Neon Native Auth & Workspace provision.
 */
export async function registerWithNeon(name: string, email: string, password: string, companyName?: string) {
  let res: Response;
  try {
    res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, companyName })
    });
  } catch (netErr: any) {
    throw new Error('عدم برقراری ارتباط با سرور. لطفاً اتصال اینترنت را بررسی کنید.');
  }

  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');

  if (!res.ok) {
    let errorMessage = 'ثبت‌نام ناموفق بود (Registration failed)';
    if (res.status === 405) {
      errorMessage = 'مسیر وب‌سرویس در کلودفلر در دسترس نیست (خطای 405 - نیاز به run_worker_first)';
    } else if (isJson) {
      try {
        const errorData = await res.json();
        errorMessage = errorData.error || errorMessage;
      } catch {}
    } else {
      const rawText = await res.text().catch(() => '');
      if (rawText && !rawText.includes('<!doctype') && !rawText.includes('<html')) {
        errorMessage = rawText;
      } else {
        errorMessage = `خطای سرویس‌دهنده (${res.status} ${res.statusText})`;
      }
    }
    throw new Error(errorMessage);
  }

  let data: any;
  try {
    if (!isJson) {
      throw new Error('پاسخ سرور با فرمت JSON دریافت نشد.');
    }
    data = await res.json();
  } catch (err: any) {
    throw new Error(err.message || 'پاسخ سرور نامعتبر است (Invalid JSON response)');
  }

  if (data.token) {
    setAuthToken(data.token);
    localStorage.setItem(USER_PROFILE_KEY, JSON.stringify(data.user));
    if (data.tenant) {
      localStorage.setItem(ACTIVE_TENANT_KEY, JSON.stringify(data.tenant));
    }
  }
  return data;
}

/**
 * Login with Neon Native Auth.
 */
export async function loginWithNeon(email: string, password: string) {
  let res: Response;
  try {
    res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
  } catch (netErr: any) {
    throw new Error('عدم برقراری ارتباط با سرور.');
  }

  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');

  if (!res.ok) {
    let errorMessage = 'ایمیل یا کلمه عبور نادرست است';
    if (res.status === 405) {
      errorMessage = 'مسیر ورود در کلودفلر در دسترس نیست (405 Method Not Allowed)';
    } else if (isJson) {
      try {
        const errorData = await res.json();
        errorMessage = errorData.error || errorMessage;
      } catch {}
    } else {
      const rawText = await res.text().catch(() => '');
      if (rawText && !rawText.includes('<!doctype') && !rawText.includes('<html')) {
        errorMessage = rawText;
      } else {
        errorMessage = `خطای احراز هویت (${res.status} ${res.statusText})`;
      }
    }
    throw new Error(errorMessage);
  }

  let data: any;
  try {
    if (!isJson) {
      throw new Error('پاسخ سرور با فرمت JSON دریافت نشد.');
    }
    data = await res.json();
  } catch (err: any) {
    throw new Error(err.message || 'پاسخ سرور نامعتبر است (Invalid JSON response)');
  }

  if (data.token) {
    setAuthToken(data.token);
    localStorage.setItem(USER_PROFILE_KEY, JSON.stringify(data.user));
    if (data.tenant) {
      localStorage.setItem(ACTIVE_TENANT_KEY, JSON.stringify(data.tenant));
    }
  }
  return data;
}

/**
 * Validate active session with backend.
 */
export async function fetchCurrentAuth() {
  const token = getAuthToken();
  if (!token) return null;
  try {
    const res = await fetch('/api/auth/me', { headers: getAuthHeaders() });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      localStorage.setItem(USER_PROFILE_KEY, JSON.stringify(data.user));
      if (data.tenant) {
        localStorage.setItem(ACTIVE_TENANT_KEY, JSON.stringify(data.tenant));
      }
      return data;
    }
  } catch (err) {
    console.warn('Failed to verify session token:', err);
  }
  return null;
}

/**
 * Offline/Local workspace fallback session
 */
export function loginOfflineGuest(name?: string, email?: string): { user: UserProfile; tenant: TenantInfo } {
  const user: UserProfile = {
    id: 'local-offline-user',
    name: name?.trim() || 'مهندس محاسب',
    email: email?.trim() || 'engineer@local.workspace',
    role: 'engineer',
    title: 'مهندس محاسب سازه'
  };
  const tenant: TenantInfo = {
    id: 1,
    name: 'دفتر محاسبات مهندسی (آفلاین)',
    slug: 'local-workspace',
    plan: 'professional',
    role: 'owner'
  };
  setAuthToken('local-offline-session');
  localStorage.setItem(USER_PROFILE_KEY, JSON.stringify(user));
  localStorage.setItem(ACTIVE_TENANT_KEY, JSON.stringify(tenant));
  return { user, tenant };
}

/**
 * Checks server health and Neon database connection state.
 */
export async function checkDatabaseHealth(): Promise<DatabaseStatus> {
  try {
    const res = await fetch('/api/health');
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      return await res.json();
    }
  } catch (err) {
    console.warn('Failed to reach backend health endpoint:', err);
  }
  return { status: 'offline', dbConnected: false, provider: 'local' };
}

/**
 * Fetches user projects from Neon PostgreSQL, falling back to local storage if offline or not configured.
 */
export async function fetchUserProjects(): Promise<SavedProject[]> {
  try {
    const res = await fetch('/api/projects', {
      headers: getAuthHeaders()
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      if (Array.isArray(data)) {
        return data.map((item: any) => {
          const parsedInput = typeof item.inputData === 'string' ? JSON.parse(item.inputData) : item.inputData;
          const thumbnail = item.thumbnailSvg || parsedInput?.thumbnailSvg || generateConnectionThumbnailSvg(parsedInput);
          const wfState = (parsedInput?.workflowState || (item.status ? item.status.toUpperCase() : 'CALCULATED')) as EngineeringWorkflowState;
          return {
            id: String(item.id),
            name: item.name,
            date: item.createdAt ? new Date(item.createdAt).toLocaleDateString() : new Date().toLocaleDateString(),
            input: parsedInput,
            thumbnailSvg: thumbnail,
            status: item.status || 'active',
            workflowState: wfState,
            reviewedBy: parsedInput?.reviewedBy || undefined,
          };
        });
      }
    }
  } catch (err) {
    console.warn('Backend unavailable, falling back to local projects cache:', err);
  }

  // Fallback to local storage
  try {
    const local = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (local) {
      const parsed = JSON.parse(local);
      if (Array.isArray(parsed)) {
        return parsed.map((p: any) => ({
          ...p,
          thumbnailSvg: p.thumbnailSvg || p.input?.thumbnailSvg || generateConnectionThumbnailSvg(p.input)
        }));
      }
    }
  } catch (e) {
    console.error('Failed to parse local projects:', e);
  }
  return [];
}

/**
 * Saves a project to Neon PostgreSQL, syncing to local storage as fallback.
 */
export async function saveUserProject(
  name: string,
  connectionType: string,
  inputData: any,
  thumbnailSvg?: string
): Promise<SavedProject> {
  const generatedThumbnail = thumbnailSvg || inputData?.thumbnailSvg || generateConnectionThumbnailSvg(inputData);
  let savedCloudProject: SavedProject | null = null;

  try {
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        name,
        connectionType,
        inputData: {
          ...inputData,
          thumbnailSvg: generatedThumbnail
        },
        thumbnailSvg: generatedThumbnail
      })
    });

    if (res.ok) {
      const item = await res.json();
      savedCloudProject = {
        id: String(item.id),
        name: item.name,
        date: item.createdAt ? new Date(item.createdAt).toLocaleDateString() : new Date().toLocaleDateString(),
        input: inputData,
        thumbnailSvg: item.thumbnailSvg || generatedThumbnail
      };
    }
  } catch (err) {
    console.warn('Could not persist to Neon database, using local storage:', err);
  }

  // Create project representation
  const finalProject: SavedProject = savedCloudProject || {
    id: Date.now().toString(),
    name,
    date: new Date().toLocaleDateString(),
    input: inputData,
    thumbnailSvg: generatedThumbnail
  };

  // Sync to local storage for offline resilience
  try {
    const existing = await fetchUserProjects();
    const filtered = existing.filter(p => p.id !== finalProject.id);
    const updated = [finalProject, ...filtered];
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error('Failed to sync to local storage:', e);
  }

  return finalProject;
}

/**
 * Deletes a project from Neon PostgreSQL and removes from local cache.
 */
export async function deleteUserProject(id: string): Promise<boolean> {
  let cloudSuccess = false;

  try {
    const res = await fetch(`/api/projects/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (res.ok) {
      cloudSuccess = true;
    }
  } catch (err) {
    console.warn('Could not delete from Neon cloud:', err);
  }

  // Always update local cache
  try {
    const local = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (local) {
      const projects: SavedProject[] = JSON.parse(local);
      const updated = projects.filter(p => p.id !== id);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
    }
  } catch (e) {
    console.error('Failed to update local projects cache:', e);
  }

  return cloudSuccess;
}

const MEMBERS_CACHE_KEY_PREFIX = 'xvira_tenant_members_';

function getDefaultFallbackMembers(tenantId: number): TenantMember[] {
  const storedUser = getStoredUser();
  return [
    {
      id: 1,
      tenantId,
      userId: storedUser?.id || 'usr_owner_1',
      name: storedUser?.name || 'مهندس علیرضا بهرامی',
      email: storedUser?.email || 'alireza.bahrami@engineering-office.ir',
      role: 'owner',
      title: 'مدیر ارشد و محاسب سازه (پروانه پایه ۱ ارشد)',
      joinedAt: new Date(Date.now() - 90 * 86400000).toISOString(),
    },
    {
      id: 2,
      tenantId,
      userId: 'usr_rev_102',
      name: 'مهندس سارا رحیمی',
      email: 'sara.rahimi@engineering-office.ir',
      role: 'reviewer',
      title: 'مهندس کنترل مضاعف و راستی‌آزمایی محاسبات',
      joinedAt: new Date(Date.now() - 60 * 86400000).toISOString(),
    },
    {
      id: 3,
      tenantId,
      userId: 'usr_eng_103',
      name: 'مهندس محمد شریفی',
      email: 'm.sharifi@engineering-office.ir',
      role: 'engineer',
      title: 'مهندس محاسب اتصالات و سازه',
      joinedAt: new Date(Date.now() - 30 * 86400000).toISOString(),
    },
    {
      id: 4,
      tenantId,
      userId: 'usr_adm_104',
      name: 'مهندس پویا داوودی',
      email: 'pouya.davoodi@engineering-office.ir',
      role: 'admin',
      title: 'سرپرست دفتر فنی و مدل‌ساز Tekla',
      joinedAt: new Date(Date.now() - 15 * 86400000).toISOString(),
    }
  ];
}

/**
 * Fetches all members of a technical office / tenant.
 */
export async function fetchTenantMembers(tenantId: number): Promise<TenantMember[]> {
  const cacheKey = `${MEMBERS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch(`/api/tenants/${tenantId}/members`, {
      headers: getAuthHeaders(),
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const members: TenantMember[] = await res.json();
      if (Array.isArray(members) && members.length > 0) {
        localStorage.setItem(cacheKey, JSON.stringify(members));
        return members;
      }
    }
  } catch (err) {
    console.warn(`Could not reach /api/tenants/${tenantId}/members, reading cache:`, err);
  }

  // Fallback to local storage or defaults
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}

  const defaults = getDefaultFallbackMembers(tenantId);
  localStorage.setItem(cacheKey, JSON.stringify(defaults));
  return defaults;
}

/**
 * Invites / adds a subordinate team member to the technical office.
 */
export async function inviteTenantMember(
  tenantId: number,
  data: { email: string; role: TenantMemberRole; name?: string; title?: string }
): Promise<TenantMember> {
  const cacheKey = `${MEMBERS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch(`/api/tenants/${tenantId}/members`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (res.ok) {
      const result = await res.json();
      if (result.member) {
        // Update local cache
        const current = await fetchTenantMembers(tenantId);
        const updated = [...current.filter(m => m.userId !== result.member.userId), result.member];
        localStorage.setItem(cacheKey, JSON.stringify(updated));
        return result.member;
      }
    } else {
      const errorJson = await res.json().catch(() => ({}));
      throw new Error(errorJson.error || 'خطا در افزودن عضو به دفتر فنی');
    }
  } catch (err: any) {
    if (err.message && !err.message.includes('fetch')) {
      throw err;
    }
  }

  // Offline / local simulation
  const newMember: TenantMember = {
    id: Date.now(),
    tenantId,
    userId: `usr_${Date.now()}`,
    name: data.name?.trim() || data.email.split('@')[0],
    email: data.email.trim().toLowerCase(),
    role: data.role,
    title: data.title?.trim() || 'مهندس محاسب سازه',
    joinedAt: new Date().toISOString(),
  };

  const current = await fetchTenantMembers(tenantId);
  const updated = [...current, newMember];
  localStorage.setItem(cacheKey, JSON.stringify(updated));
  return newMember;
}

/**
 * Updates a subordinate member's role in the technical office.
 */
export async function updateTenantMemberRole(
  tenantId: number,
  userId: string,
  newRole: TenantMemberRole
): Promise<TenantMember> {
  const cacheKey = `${MEMBERS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch(`/api/tenants/${tenantId}/members/${userId}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ role: newRole }),
    });

    if (res.ok) {
      const result = await res.json();
      const current = await fetchTenantMembers(tenantId);
      const updated = current.map(m => m.userId === userId ? { ...m, role: newRole } : m);
      localStorage.setItem(cacheKey, JSON.stringify(updated));
      return result.member || updated.find(m => m.userId === userId)!;
    } else {
      const errorJson = await res.json().catch(() => ({}));
      throw new Error(errorJson.error || 'خطا در به‌روزرسانی نقش عضو');
    }
  } catch (err: any) {
    if (err.message && !err.message.includes('fetch')) {
      throw err;
    }
  }

  // Offline fallback
  const current = await fetchTenantMembers(tenantId);
  const target = current.find(m => m.userId === userId);
  if (!target) throw new Error('کاربر مورد نظر یافت نشد.');
  target.role = newRole;
  localStorage.setItem(cacheKey, JSON.stringify(current));
  return target;
}

/**
 * Removes a member from the technical office.
 */
export async function deleteTenantMember(tenantId: number, userId: string): Promise<boolean> {
  const cacheKey = `${MEMBERS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch(`/api/tenants/${tenantId}/members/${userId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });

    if (res.ok) {
      const current = await fetchTenantMembers(tenantId);
      const updated = current.filter(m => m.userId !== userId);
      localStorage.setItem(cacheKey, JSON.stringify(updated));
      return true;
    } else {
      const errorJson = await res.json().catch(() => ({}));
      throw new Error(errorJson.error || 'خطا در حذف عضو از دفتر فنی');
    }
  } catch (err: any) {
    if (err.message && !err.message.includes('fetch')) {
      throw err;
    }
  }

  // Offline fallback
  const current = await fetchTenantMembers(tenantId);
  const updated = current.filter(m => m.userId !== userId);
  localStorage.setItem(cacheKey, JSON.stringify(updated));
  return true;
}

/**
 * Fetches the user's available tenants / technical offices.
 */
export async function fetchUserTenants(): Promise<TenantInfo[]> {
  try {
    const res = await fetch('/api/tenants', {
      headers: getAuthHeaders(),
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      if (Array.isArray(data)) return data;
    }
  } catch (err) {
    console.warn('Could not fetch user tenants from cloud:', err);
  }

  const stored = getStoredTenant();
  return stored ? [stored] : [];
}

export interface ReviewSubmissionResult {
  success: boolean;
  project?: any;
  stamp?: any;
  message?: string;
}

/**
 * Transition a project's engineering lifecycle workflow state (DRAFT -> CALCULATED -> QA_REVIEW -> PEER_REVIEW -> APPROVED / REJECTED)
 * Calls PUT /api/projects/:id/review with RBAC enforcement and auto-generates verification records if APPROVED.
 */
export async function submitProjectReview(
  projectId: string | number,
  workflowState: EngineeringWorkflowState,
  reviewNotes?: string,
  licenseNumber?: string
): Promise<ReviewSubmissionResult> {
  const numericId = parseInt(String(projectId));
  if (isNaN(numericId)) {
    throw new Error('شناسه پروژه نامعتبر است.');
  }

  let res: Response;
  try {
    res = await fetch(`/api/projects/${numericId}/review`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        workflowState,
        reviewNotes: reviewNotes?.trim() || undefined,
        licenseNumber: licenseNumber?.trim() || undefined,
      }),
    });
  } catch (err: any) {
    throw new Error('عدم امکان برقراری ارتباط با سرور جهت ثبت بازبینی مهندسی.');
  }

  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');

  if (!res.ok) {
    let errorMsg = 'خطا در ثبت وضعیت چرخه بررسی مهندسی';
    if (isJson) {
      try {
        const errData = await res.json();
        errorMsg = errData.error || errorMsg;
      } catch {}
    } else {
      const text = await res.text().catch(() => '');
      if (text) errorMsg = text;
    }
    throw new Error(errorMsg);
  }

  const result: ReviewSubmissionResult = await res.json();

  // Update local cache project if present
  try {
    const local = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (local) {
      const projects: SavedProject[] = JSON.parse(local);
      const updated = projects.map(p => {
        if (p.id === String(projectId)) {
          return {
            ...p,
            status: workflowState.toLowerCase(),
            workflowState,
            input: {
              ...(p.input || {}),
              workflowState,
              reviewNotes: reviewNotes || null,
              reviewedBy: {
                role: 'reviewer',
                licenseNumber: licenseNumber || null,
                reviewedAt: new Date().toISOString(),
              }
            }
          };
        }
        return p;
      });
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
    }
  } catch (e) {
    console.warn('Failed to update local project review cache:', e);
  }

  return result;
}

/**
 * Fetch digital verification record by cryptographic SHA-256 stamp hash.
 */
export async function fetchVerificationRecord(hash: string): Promise<any> {
  if (!hash) throw new Error('کد هش تأییدیه الزامی است.');
  const res = await fetch(`/api/verify?hash=${encodeURIComponent(hash)}`);
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || data.error || 'سوابق تأییدیه یافت نشد.');
  }
  return data;
}

/**
 * Revoke an existing digital verification stamp (owner, admin, or reviewer).
 */
export async function revokeVerificationStamp(hash: string, reason: string): Promise<{ success: boolean; message: string }> {
  if (!hash || !reason) throw new Error('کد هش و دلیل ابطال الزامی هستند.');
  const res = await fetch('/api/verify/revoke', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ hash, reason }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'خطا در ابطال مهر تأیید مهندسی');
  }
  return data;
}

// ==========================================
// CRM & Engineering Dossiers (گام ۴)
// ==========================================

export type ClientCategory = 'developer' | 'contractor' | 'fabricator' | 'individual';
export type ClientStatus = 'active' | 'lead' | 'archived';

export interface ClientRecord {
  id: number;
  tenantId: number;
  name: string;
  company?: string | null;
  nationalId?: string | null;
  contactPerson?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  category: ClientCategory;
  status: ClientStatus;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export type DossierStatus = 'in_progress' | 'under_review' | 'approved' | 'completed' | 'on_hold';

export interface DossierRecord {
  id: number;
  tenantId: number;
  clientId?: number | null;
  client?: ClientRecord | null;
  dossierNumber: string;
  title: string;
  structuralSystem: string;
  location?: string | null;
  storiesCount?: number;
  totalAreaSqm?: number | null;
  estimatedTonnage?: number | null;
  contractValue?: string | null;
  currency?: string;
  status: DossierStatus;
  assignedEngineerId?: string | null;
  assignedReviewerId?: string | null;
  deadline?: string | null;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

const CLIENTS_CACHE_KEY_PREFIX = 'xvira_clients_';
const DOSSIERS_CACHE_KEY_PREFIX = 'xvira_dossiers_';

function getDefaultFallbackClients(tenantId: number): ClientRecord[] {
  return [
    {
      id: 1,
      tenantId,
      name: 'مهندس حسینی و شرکا',
      company: 'شرکت سرمایه‌گذاری و توسعه مسکن حسینی',
      nationalId: '10103482109',
      contactPerson: 'مهندس محمدرضا حسینی',
      phone: '09121112233',
      email: 'm.hosseini@devcorp.ir',
      address: 'تهران، سعادت‌آباد، میدان کاج، پلاک ۱۲',
      category: 'developer',
      status: 'active',
      notes: 'کارفرمای پروژه برج مسکونی آسمان - شرایط پرداخت اقساطی بر اساس پیشرفت اسکلت',
      createdAt: new Date(Date.now() - 60 * 86400000).toISOString(),
    },
    {
      id: 2,
      tenantId,
      name: 'هلدینگ صنایع سنگین البرز',
      company: 'مجتمع سازه‌های صنعتی البرز پولاد',
      nationalId: '10109823411',
      contactPerson: 'دکتر رحمانی (مدیر فنی)',
      phone: '02188776655',
      email: 'tech@alborz-heavy.com',
      address: 'شهرک صنعتی کاسپین، بلوار صنعت، فاز ۲',
      category: 'fabricator',
      status: 'active',
      notes: 'تولیدکننده مقاطع تیرورق و اتصالات صلب WUF-W و فلنجی سوله',
      createdAt: new Date(Date.now() - 45 * 86400000).toISOString(),
    },
    {
      id: 3,
      tenantId,
      name: 'شرکت ساختمانی سازه‌گستر پارس',
      company: 'سازه‌گستر پارس بین‌الملل',
      nationalId: '10105432190',
      contactPerson: 'مهندس نادری',
      phone: '09124445566',
      email: 'naderi@sazegostar.ir',
      address: 'مشهد، بلوار سجاد، تقاطع خیام',
      category: 'contractor',
      status: 'active',
      notes: 'پیمانکار اسکلت فلزی مجتمع‌های تجاری و پروژه‌های EPC',
      createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
    }
  ];
}

function getDefaultFallbackDossiers(tenantId: number, clientsList: ClientRecord[]): DossierRecord[] {
  return [
    {
      id: 1,
      tenantId,
      clientId: clientsList[0]?.id || 1,
      client: clientsList[0] || null,
      dossierNumber: 'ENG-1403-8542',
      title: 'برج مسکونی ۶ طبقه آسمان',
      structuralSystem: 'قاب خمشی متوسط + مهاربند واگرا (EBF)',
      location: 'تهران، منطقه ۲',
      storiesCount: 6,
      totalAreaSqm: 4200,
      estimatedTonnage: 340,
      contractValue: '850000000',
      currency: 'IRR',
      status: 'under_review',
      deadline: new Date(Date.now() + 15 * 86400000).toISOString(),
      notes: 'طراحی اتصالات تیر به ستون گیردار و اتصالات مهاربندی بر اساس مبحث ۱۰ ویرایش ۱۴۰۱',
      createdAt: new Date(Date.now() - 25 * 86400000).toISOString(),
    },
    {
      id: 2,
      tenantId,
      clientId: clientsList[1]?.id || 2,
      client: clientsList[1] || null,
      dossierNumber: 'IND-1403-1290',
      title: 'کارخانه فولادی و سوله صنعتی البرز',
      structuralSystem: 'قاب صلب سوله‌ای با جرثقیل سقفی ۱۵ تن',
      location: 'قزوین، شهرک کاسپین',
      storiesCount: 1,
      totalAreaSqm: 8500,
      estimatedTonnage: 620,
      contractValue: '1450000000',
      currency: 'IRR',
      status: 'in_progress',
      deadline: new Date(Date.now() + 30 * 86400000).toISOString(),
      notes: 'محاسبه اتصال پای ستون Base Plate و وصله تیرهای شیبدار دهانه ۳۶ متر',
      createdAt: new Date(Date.now() - 15 * 86400000).toISOString(),
    },
    {
      id: 3,
      tenantId,
      clientId: clientsList[2]?.id || 3,
      client: clientsList[2] || null,
      dossierNumber: 'COM-1403-4977',
      title: 'مجتمع تجاری اداری پارس',
      structuralSystem: 'قاب خمشی ویژه با مقاطع باکس و اتصالات گیردار WUF-W',
      location: 'مشهد، میدان جانباز',
      storiesCount: 12,
      totalAreaSqm: 14000,
      estimatedTonnage: 1250,
      contractValue: '2900000000',
      currency: 'IRR',
      status: 'approved',
      deadline: new Date(Date.now() - 5 * 86400000).toISOString(),
      notes: 'کنترل کامل تغییر شکل نسبی و جزئیات ورق‌های پیوستگی در چشمه اتصال',
      createdAt: new Date(Date.now() - 40 * 86400000).toISOString(),
    }
  ];
}

/**
 * Fetch all clients belonging to the active tenant.
 */
export async function fetchTenantClients(tenantId: number): Promise<ClientRecord[]> {
  const cacheKey = `${CLIENTS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch('/api/clients', {
      headers: getAuthHeaders(),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        localStorage.setItem(cacheKey, JSON.stringify(data));
        return data;
      }
    }
  } catch (err) {
    console.warn('Could not fetch clients from cloud DB:', err);
  }

  // Cache or fallback
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}

  const defaults = getDefaultFallbackClients(tenantId);
  localStorage.setItem(cacheKey, JSON.stringify(defaults));
  return defaults;
}

/**
 * Create a new client record.
 */
export async function createTenantClient(
  tenantId: number,
  clientData: Partial<ClientRecord>
): Promise<ClientRecord> {
  const cacheKey = `${CLIENTS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch('/api/clients', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(clientData),
    });
    if (res.ok) {
      const result = await res.json();
      if (result.client) {
        const current = await fetchTenantClients(tenantId);
        const updated = [result.client, ...current.filter(c => c.id !== result.client.id)];
        localStorage.setItem(cacheKey, JSON.stringify(updated));
        return result.client;
      }
    }
  } catch (err) {
    console.warn('Cloud create client failed, using offline fallback:', err);
  }

  // Offline fallback
  const newClient: ClientRecord = {
    id: Date.now(),
    tenantId,
    name: clientData.name || 'کارفرمای جدید',
    company: clientData.company || null,
    nationalId: clientData.nationalId || null,
    contactPerson: clientData.contactPerson || null,
    phone: clientData.phone || null,
    email: clientData.email || null,
    address: clientData.address || null,
    category: clientData.category || 'developer',
    status: clientData.status || 'active',
    notes: clientData.notes || null,
    createdAt: new Date().toISOString(),
  };

  const current = await fetchTenantClients(tenantId);
  const updated = [newClient, ...current];
  localStorage.setItem(cacheKey, JSON.stringify(updated));
  return newClient;
}

/**
 * Update client record.
 */
export async function updateTenantClient(
  tenantId: number,
  clientId: number,
  clientData: Partial<ClientRecord>
): Promise<ClientRecord> {
  const cacheKey = `${CLIENTS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch(`/api/clients/${clientId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(clientData),
    });
    if (res.ok) {
      const result = await res.json();
      if (result.client) {
        const current = await fetchTenantClients(tenantId);
        const updated = current.map(c => c.id === clientId ? { ...c, ...result.client } : c);
        localStorage.setItem(cacheKey, JSON.stringify(updated));
        return result.client;
      }
    }
  } catch (err) {
    console.warn('Cloud update client failed, updating local cache:', err);
  }

  const current = await fetchTenantClients(tenantId);
  const target = current.find(c => c.id === clientId);
  if (!target) throw new Error('کارفرما یافت نشد.');
  const updatedRecord = { ...target, ...clientData, updatedAt: new Date().toISOString() };
  const updated = current.map(c => c.id === clientId ? updatedRecord : c);
  localStorage.setItem(cacheKey, JSON.stringify(updated));
  return updatedRecord;
}

/**
 * Delete client record.
 */
export async function deleteTenantClient(tenantId: number, clientId: number): Promise<boolean> {
  const cacheKey = `${CLIENTS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch(`/api/clients/${clientId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (res.ok) {
      const current = await fetchTenantClients(tenantId);
      const updated = current.filter(c => c.id !== clientId);
      localStorage.setItem(cacheKey, JSON.stringify(updated));
      return true;
    }
  } catch (err) {
    console.warn('Cloud delete client failed, removing from local cache:', err);
  }

  const current = await fetchTenantClients(tenantId);
  const updated = current.filter(c => c.id !== clientId);
  localStorage.setItem(cacheKey, JSON.stringify(updated));
  return true;
}

/**
 * Fetch all engineering dossiers for tenant.
 */
export async function fetchTenantDossiers(tenantId: number): Promise<DossierRecord[]> {
  const cacheKey = `${DOSSIERS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch('/api/dossiers', {
      headers: getAuthHeaders(),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        localStorage.setItem(cacheKey, JSON.stringify(data));
        return data;
      }
    }
  } catch (err) {
    console.warn('Could not fetch dossiers from cloud DB:', err);
  }

  // Cache or fallback
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}

  const clientsList = await fetchTenantClients(tenantId);
  const defaults = getDefaultFallbackDossiers(tenantId, clientsList);
  localStorage.setItem(cacheKey, JSON.stringify(defaults));
  return defaults;
}

/**
 * Create a new engineering dossier.
 */
export async function createTenantDossier(
  tenantId: number,
  dossierData: Partial<DossierRecord>
): Promise<DossierRecord> {
  const cacheKey = `${DOSSIERS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch('/api/dossiers', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(dossierData),
    });
    if (res.ok) {
      const result = await res.json();
      if (result.dossier) {
        const current = await fetchTenantDossiers(tenantId);
        const updated = [result.dossier, ...current.filter(d => d.id !== result.dossier.id)];
        localStorage.setItem(cacheKey, JSON.stringify(updated));
        return result.dossier;
      }
    }
  } catch (err) {
    console.warn('Cloud create dossier failed, using offline fallback:', err);
  }

  // Offline fallback
  const clientsList = await fetchTenantClients(tenantId);
  const matchedClient = clientsList.find(c => c.id === dossierData.clientId);

  const newDossier: DossierRecord = {
    id: Date.now(),
    tenantId,
    clientId: dossierData.clientId || null,
    client: matchedClient || null,
    dossierNumber: dossierData.dossierNumber || `ENG-${Date.now().toString().slice(-4)}`,
    title: dossierData.title || 'پروژه سازه مهندسی',
    structuralSystem: dossierData.structuralSystem || 'قاب خمشی ویژه + مهاربند همگرا',
    location: dossierData.location || null,
    storiesCount: dossierData.storiesCount || 1,
    totalAreaSqm: dossierData.totalAreaSqm || null,
    estimatedTonnage: dossierData.estimatedTonnage || null,
    contractValue: dossierData.contractValue || null,
    currency: dossierData.currency || 'IRR',
    status: dossierData.status || 'in_progress',
    deadline: dossierData.deadline || null,
    notes: dossierData.notes || null,
    createdAt: new Date().toISOString(),
  };

  const current = await fetchTenantDossiers(tenantId);
  const updated = [newDossier, ...current];
  localStorage.setItem(cacheKey, JSON.stringify(updated));
  return newDossier;
}

/**
 * Update an engineering dossier.
 */
export async function updateTenantDossier(
  tenantId: number,
  dossierId: number,
  dossierData: Partial<DossierRecord>
): Promise<DossierRecord> {
  const cacheKey = `${DOSSIERS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch(`/api/dossiers/${dossierId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(dossierData),
    });
    if (res.ok) {
      const result = await res.json();
      if (result.dossier) {
        const current = await fetchTenantDossiers(tenantId);
        const updated = current.map(d => d.id === dossierId ? { ...d, ...result.dossier } : d);
        localStorage.setItem(cacheKey, JSON.stringify(updated));
        return result.dossier;
      }
    }
  } catch (err) {
    console.warn('Cloud update dossier failed, updating local cache:', err);
  }

  const current = await fetchTenantDossiers(tenantId);
  const target = current.find(d => d.id === dossierId);
  if (!target) throw new Error('پرونده فنی یافت نشد.');
  const updatedRecord = { ...target, ...dossierData, updatedAt: new Date().toISOString() };
  const updated = current.map(d => d.id === dossierId ? updatedRecord : d);
  localStorage.setItem(cacheKey, JSON.stringify(updated));
  return updatedRecord;
}

/**
 * Delete an engineering dossier.
 */
export async function deleteTenantDossier(tenantId: number, dossierId: number): Promise<boolean> {
  const cacheKey = `${DOSSIERS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch(`/api/dossiers/${dossierId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (res.ok) {
      const current = await fetchTenantDossiers(tenantId);
      const updated = current.filter(d => d.id !== dossierId);
      localStorage.setItem(cacheKey, JSON.stringify(updated));
      return true;
    }
  } catch (err) {
    console.warn('Cloud delete dossier failed, removing from local cache:', err);
  }

  const current = await fetchTenantDossiers(tenantId);
  const updated = current.filter(d => d.id !== dossierId);
  localStorage.setItem(cacheKey, JSON.stringify(updated));
  return true;
}

// ============================================================================
// 10. Steel Workshop Inventory & Material Management Service (گام ۵ معماری)
// ============================================================================

export type InventoryCategory = 'profile' | 'plate' | 'fastener' | 'electrode' | 'consumable';
export type InventoryItemStatus = 'in_stock' | 'low_stock' | 'out_of_stock' | 'quarantine';
export type InventoryTransactionType = 'receipt' | 'issue' | 'adjustment' | 'return';

export interface InventoryItemRecord {
  id: number;
  tenantId: number;
  category: InventoryCategory;
  itemCode: string;
  name: string;
  specification?: string | null;
  unit: string;
  quantity: number;
  reservedQuantity: number;
  minStockLevel: number;
  unitCost?: string | null;
  heatNumber?: string | null;
  millCertificateNo?: string | null;
  location?: string | null;
  supplier?: string | null;
  status: InventoryItemStatus;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface InventoryTransactionRecord {
  id: number;
  tenantId: number;
  itemId: number;
  item?: InventoryItemRecord | null;
  dossierId?: number | null;
  dossier?: DossierRecord | null;
  type: InventoryTransactionType;
  quantity: number;
  referenceNo?: string | null;
  performedBy?: string | null;
  operator?: any | null;
  notes?: string | null;
  createdAt?: string;
}

const INVENTORY_ITEMS_CACHE_KEY_PREFIX = 'xvira_inv_items_';
const INVENTORY_TRANS_CACHE_KEY_PREFIX = 'xvira_inv_trans_';

function getDefaultFallbackInventoryItems(tenantId: number): InventoryItemRecord[] {
  return [
    {
      id: 1,
      tenantId,
      category: 'plate',
      itemCode: 'PL-20-ST52',
      name: 'ورق فولادی ضخامت ۲۰ میلی‌متر St52-3',
      specification: '20x1500x6000 mm, EN 10025-2 S355JR',
      unit: 'kg',
      quantity: 28500,
      reservedQuantity: 4200,
      minStockLevel: 5000,
      unitCost: '485000',
      heatNumber: 'MSC-94812',
      millCertificateNo: 'MTR-2024-11849',
      location: 'انبار ورق سوله ۱ - ردیف C4',
      supplier: 'فولاد مبارکه اصفهان',
      status: 'in_stock',
      notes: 'کنترل ضخامت آلتراسونیک انجام شده و فاقد تورق است.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 2,
      tenantId,
      category: 'plate',
      itemCode: 'PL-15-ST37',
      name: 'ورق فولادی ضخامت ۱۵ میلی‌متر St37-2',
      specification: '15x1500x6000 mm, S235JR',
      unit: 'kg',
      quantity: 14200,
      reservedQuantity: 1800,
      minStockLevel: 3000,
      unitCost: '445000',
      heatNumber: 'MSC-93201',
      millCertificateNo: 'MTR-2024-10732',
      location: 'انبار ورق سوله ۱ - ردیف B2',
      supplier: 'فولاد مبارکه اصفهان',
      status: 'in_stock',
      notes: 'مناسب لچکی‌ها و ورق‌های جان تیر.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 3,
      tenantId,
      category: 'profile',
      itemCode: 'IPE-270-ST37',
      name: 'تیرآهن نورد گرم IPE 270 طول ۱۲ متر',
      specification: 'IPE 270, DIN 1025-5, St37-2',
      unit: 'kg',
      quantity: 19440,
      reservedQuantity: 7200,
      minStockLevel: 4000,
      unitCost: '470000',
      heatNumber: 'ZOB-84920',
      millCertificateNo: 'MTR-2024-9182',
      location: 'محوطه دپوی روباز - سکوی ۵',
      supplier: 'ذوب‌آهن اصفهان',
      status: 'in_stock',
      notes: '۴۵ شاخه ۱۲ متری فابریک.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 4,
      tenantId,
      category: 'profile',
      itemCode: 'IPB-240-ST37',
      name: 'هاش سنگین نورد گرم IPB 240 (HEB 240)',
      specification: 'HEB 240, DIN 1025-2, St37-2',
      unit: 'kg',
      quantity: 16600,
      reservedQuantity: 0,
      minStockLevel: 5000,
      unitCost: '560000',
      heatNumber: 'ZOB-77812',
      millCertificateNo: 'MTR-2024-7621',
      location: 'محوطه دپوی روباز - سکوی ۲',
      supplier: 'ذوب‌آهن اصفهان',
      status: 'in_stock',
      notes: 'مخصوص ستون‌های باربر قاب خمشی.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 5,
      tenantId,
      category: 'fastener',
      itemCode: 'BOLT-M24-10.9',
      name: 'پیچ پرمقاومت اصطکاکی M24x80 رده 10.9',
      specification: 'M24x80 HV DIN 6914 / ASTM A490 + Nut + 2 Washers',
      unit: 'pcs',
      quantity: 3400,
      reservedQuantity: 650,
      minStockLevel: 500,
      unitCost: '185000',
      heatNumber: 'BPL-109-641',
      millCertificateNo: 'QC-BOLT-2024-41',
      location: 'قفسه‌بندی اتصالات سوله ۲ - قفسه D12',
      supplier: 'صنایع پیچ و مهره ایران',
      status: 'in_stock',
      notes: 'آزمون کشش و ضریب اصطکاک کالیبره شده است.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 6,
      tenantId,
      category: 'electrode',
      itemCode: 'WELD-E7018-3.2',
      name: 'الکترود جوشکاری کم‌هیدروژن E7018 قطر ۳.۲',
      specification: 'AWS A5.1 E7018-1 H4R, بسته ۵ کیلویی',
      unit: 'kg',
      quantity: 850,
      reservedQuantity: 120,
      minStockLevel: 200,
      unitCost: '320000',
      heatNumber: 'AMA-7018-992',
      millCertificateNo: 'WELD-CERT-884',
      location: 'گرم‌خانه الکترود - کمد ۴',
      supplier: 'صنایع جوش آما',
      status: 'in_stock',
      notes: 'دمای خشک‌کن قبل از مصرف: ۳۵۰ درجه سلسیوس به مدت ۲ ساعت.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
}

/**
 * Fetch all inventory stock items belonging to the active tenant.
 */
export async function fetchTenantInventoryItems(tenantId: number): Promise<InventoryItemRecord[]> {
  const cacheKey = `${INVENTORY_ITEMS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch('/api/inventory/items', {
      headers: getAuthHeaders(),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        localStorage.setItem(cacheKey, JSON.stringify(data));
        return data;
      }
    }
  } catch (err) {
    console.warn('Could not fetch inventory items from cloud DB:', err);
  }

  // Cache or fallback
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}

  const defaults = getDefaultFallbackInventoryItems(tenantId);
  localStorage.setItem(cacheKey, JSON.stringify(defaults));
  return defaults;
}

/**
 * Create a new inventory item.
 */
export async function createTenantInventoryItem(
  tenantId: number,
  itemData: Partial<InventoryItemRecord>
): Promise<InventoryItemRecord> {
  const cacheKey = `${INVENTORY_ITEMS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch('/api/inventory/items', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(itemData),
    });
    if (res.ok) {
      const result = await res.json();
      if (result.item) {
        const current = await fetchTenantInventoryItems(tenantId);
        const updated = [result.item, ...current.filter(i => i.id !== result.item.id)];
        localStorage.setItem(cacheKey, JSON.stringify(updated));
        return result.item;
      }
    }
  } catch (err) {
    console.warn('Cloud create inventory item failed, using offline fallback:', err);
  }

  // Offline fallback
  const newItem: InventoryItemRecord = {
    id: Date.now(),
    tenantId,
    category: itemData.category || 'plate',
    itemCode: (itemData.itemCode || `ITEM-${Date.now().toString().slice(-4)}`).toUpperCase(),
    name: itemData.name || 'کالای جدید انبار',
    specification: itemData.specification || null,
    unit: itemData.unit || 'kg',
    quantity: itemData.quantity || 0,
    reservedQuantity: itemData.reservedQuantity || 0,
    minStockLevel: itemData.minStockLevel || 10,
    unitCost: itemData.unitCost || null,
    heatNumber: itemData.heatNumber || null,
    millCertificateNo: itemData.millCertificateNo || null,
    location: itemData.location || null,
    supplier: itemData.supplier || null,
    status: itemData.status || (itemData.quantity && itemData.quantity > 0 ? 'in_stock' : 'out_of_stock'),
    notes: itemData.notes || null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const current = await fetchTenantInventoryItems(tenantId);
  const updated = [newItem, ...current];
  localStorage.setItem(cacheKey, JSON.stringify(updated));
  return newItem;
}

/**
 * Update an existing inventory item.
 */
export async function updateTenantInventoryItem(
  tenantId: number,
  itemId: number,
  itemData: Partial<InventoryItemRecord>
): Promise<InventoryItemRecord> {
  const cacheKey = `${INVENTORY_ITEMS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch(`/api/inventory/items/${itemId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(itemData),
    });
    if (res.ok) {
      const result = await res.json();
      if (result.item) {
        const current = await fetchTenantInventoryItems(tenantId);
        const updated = current.map(i => i.id === itemId ? { ...i, ...result.item } : i);
        localStorage.setItem(cacheKey, JSON.stringify(updated));
        return result.item;
      }
    }
  } catch (err) {
    console.warn('Cloud update inventory item failed, updating local cache:', err);
  }

  const current = await fetchTenantInventoryItems(tenantId);
  const target = current.find(i => i.id === itemId);
  if (!target) throw new Error('کالای انبار یافت نشد.');
  const updatedRecord = { ...target, ...itemData, updatedAt: new Date().toISOString() };
  const updated = current.map(i => i.id === itemId ? updatedRecord : i);
  localStorage.setItem(cacheKey, JSON.stringify(updated));
  return updatedRecord;
}

/**
 * Delete an inventory item.
 */
export async function deleteTenantInventoryItem(tenantId: number, itemId: number): Promise<boolean> {
  const cacheKey = `${INVENTORY_ITEMS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch(`/api/inventory/items/${itemId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (res.ok) {
      const current = await fetchTenantInventoryItems(tenantId);
      const updated = current.filter(i => i.id !== itemId);
      localStorage.setItem(cacheKey, JSON.stringify(updated));
      return true;
    }
  } catch (err) {
    console.warn('Cloud delete inventory item failed, updating local cache:', err);
  }

  const current = await fetchTenantInventoryItems(tenantId);
  const updated = current.filter(i => i.id !== itemId);
  localStorage.setItem(cacheKey, JSON.stringify(updated));
  return true;
}

/**
 * Fetch all inventory transactions for the tenant.
 */
export async function fetchTenantInventoryTransactions(tenantId: number): Promise<InventoryTransactionRecord[]> {
  const cacheKey = `${INVENTORY_TRANS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch('/api/inventory/transactions', {
      headers: getAuthHeaders(),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) {
        localStorage.setItem(cacheKey, JSON.stringify(data));
        return data;
      }
    }
  } catch (err) {
    console.warn('Could not fetch inventory transactions from cloud DB:', err);
  }

  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}

  return [];
}

/**
 * Create an inventory transaction (حواله ورود، خروج به خط ساخت، تعدیل، برگشت).
 */
export async function createTenantInventoryTransaction(
  tenantId: number,
  transData: {
    itemId: number;
    dossierId?: number | null;
    type: InventoryTransactionType;
    quantity: number;
    referenceNo?: string;
    notes?: string;
  }
): Promise<{ transaction: InventoryTransactionRecord; updatedItem?: InventoryItemRecord }> {
  const itemsCacheKey = `${INVENTORY_ITEMS_CACHE_KEY_PREFIX}${tenantId}`;
  const transCacheKey = `${INVENTORY_TRANS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch('/api/inventory/transactions', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(transData),
    });
    if (res.ok) {
      const result = await res.json();
      if (result.transaction) {
        // Update items cache
        if (result.item) {
          const currentItems = await fetchTenantInventoryItems(tenantId);
          const updatedItems = currentItems.map(i => i.id === result.item.id ? { ...i, ...result.item } : i);
          localStorage.setItem(itemsCacheKey, JSON.stringify(updatedItems));
        }
        // Update transactions cache
        const currentTrans = await fetchTenantInventoryTransactions(tenantId);
        localStorage.setItem(transCacheKey, JSON.stringify([result.transaction, ...currentTrans]));
        return { transaction: result.transaction, updatedItem: result.item };
      }
    }
  } catch (err) {
    console.warn('Cloud create transaction failed, executing offline:', err);
  }

  // Offline execution
  const currentItems = await fetchTenantInventoryItems(tenantId);
  const targetItem = currentItems.find(i => i.id === transData.itemId);
  if (!targetItem) throw new Error('کالای مدنظر در انبار یافت نشد.');

  let newQty = targetItem.quantity;
  if (transData.type === 'receipt' || transData.type === 'return') {
    newQty += transData.quantity;
  } else if (transData.type === 'issue') {
    if (newQty < transData.quantity) {
      throw new Error(`کسری موجودی: موجودی فعلی ${newQty} ${targetItem.unit} می‌باشد.`);
    }
    newQty -= transData.quantity;
  } else if (transData.type === 'adjustment') {
    newQty = transData.quantity;
  }

  let newStatus: InventoryItemStatus = 'in_stock';
  if (newQty <= 0) newStatus = 'out_of_stock';
  else if (newQty <= targetItem.minStockLevel) newStatus = 'low_stock';

  const updatedItem: InventoryItemRecord = {
    ...targetItem,
    quantity: newQty,
    status: newStatus,
    updatedAt: new Date().toISOString(),
  };

  const updatedItems = currentItems.map(i => i.id === targetItem.id ? updatedItem : i);
  localStorage.setItem(itemsCacheKey, JSON.stringify(updatedItems));

  const newTrans: InventoryTransactionRecord = {
    id: Date.now(),
    tenantId,
    itemId: targetItem.id,
    item: updatedItem,
    dossierId: transData.dossierId || null,
    type: transData.type,
    quantity: transData.quantity,
    referenceNo: transData.referenceNo || `REF-${Date.now().toString().slice(-4)}`,
    notes: transData.notes || null,
    createdAt: new Date().toISOString(),
  };

  const currentTrans = await fetchTenantInventoryTransactions(tenantId);
  localStorage.setItem(transCacheKey, JSON.stringify([newTrans, ...currentTrans]));

  return { transaction: newTrans, updatedItem };
}


