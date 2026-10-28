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
      if (res.status === 404 || errorJson.error?.includes('API endpoint not found') || errorJson.error?.includes('404')) {
        console.warn('POST /api/tenants/:tenantId/members returned 404, proceeding with local simulation');
      } else {
        throw new Error(errorJson.error || 'خطا در افزودن عضو به دفتر فنی');
      }
    }
  } catch (err: any) {
    if (err.message && !err.message.includes('fetch') && !err.message.includes('404') && !err.message.includes('API endpoint not found')) {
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
 * Updates a subordinate member's role and details in the technical office.
 */
export async function updateTenantMember(
  tenantId: number,
  userId: string,
  data: { role?: TenantMemberRole; name?: string; title?: string }
): Promise<TenantMember> {
  const cacheKey = `${MEMBERS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch(`/api/tenants/${tenantId}/members/${userId}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (res.ok) {
      const result = await res.json();
      const current = await fetchTenantMembers(tenantId);
      const updated = current.map(m => m.userId === userId ? {
        ...m,
        ...(data.role ? { role: data.role } : {}),
        ...(data.name ? { name: data.name } : {}),
        ...(data.title ? { title: data.title } : {}),
        ...(result.member ? result.member : {})
      } : m);
      localStorage.setItem(cacheKey, JSON.stringify(updated));
      return result.member || updated.find(m => m.userId === userId)!;
    } else {
      const errorJson = await res.json().catch(() => ({}));
      if (res.status === 404 || errorJson.error?.includes('API endpoint not found') || errorJson.error?.includes('404')) {
        console.warn(`PATCH /api/tenants/${tenantId}/members/${userId} returned 404, proceeding with local simulation`);
      } else {
        throw new Error(errorJson.error || 'خطا در به‌روزرسانی مشخصات عضو');
      }
    }
  } catch (err: any) {
    if (err.message && !err.message.includes('fetch') && !err.message.includes('404') && !err.message.includes('API endpoint not found')) {
      throw err;
    }
  }

  // Offline fallback
  const current = await fetchTenantMembers(tenantId);
  const target = current.find(m => m.userId === userId);
  if (!target) {
    const createdTarget: TenantMember = {
      id: Date.now(),
      tenantId,
      userId,
      email: `${userId}@office.local`,
      role: data.role || 'engineer',
      name: data.name || 'عضو سازمانی',
      title: data.title || 'مهندس محاسب',
      joinedAt: new Date().toISOString()
    };
    current.push(createdTarget);
    localStorage.setItem(cacheKey, JSON.stringify(current));
    return createdTarget;
  }
  if (data.role) target.role = data.role;
  if (data.name) target.name = data.name;
  if (data.title) target.title = data.title;
  localStorage.setItem(cacheKey, JSON.stringify(current));
  return target;
}

/**
 * Updates a subordinate member's role in the technical office.
 */
export async function updateTenantMemberRole(
  tenantId: number,
  userId: string,
  newRole: TenantMemberRole
): Promise<TenantMember> {
  return updateTenantMember(tenantId, userId, { role: newRole });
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
      if (res.status === 404 || errorJson.error?.includes('API endpoint not found') || errorJson.error?.includes('404')) {
        console.warn(`DELETE /api/tenants/${tenantId}/members/${userId} returned 404, proceeding with local simulation`);
      } else {
        throw new Error(errorJson.error || 'خطا در حذف عضو از دفتر فنی');
      }
    }
  } catch (err: any) {
    if (err.message && !err.message.includes('fetch') && !err.message.includes('404') && !err.message.includes('API endpoint not found')) {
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

// ============================================================================
// 11. Fabrication Tracking & Invoicing Service (گام ۶ معماری)
// ============================================================================

export type WorkOrderStation = 'cutting' | 'drilling' | 'assembly' | 'welding' | 'sandblast_paint' | 'qc_inspection' | 'ready_dispatch';
export type WorkOrderPriority = 'normal' | 'high' | 'urgent';
export type WorkOrderStatus = 'pending' | 'in_progress' | 'completed' | 'on_hold';

export interface WorkOrderRecord {
  id: number;
  tenantId: number;
  dossierId?: number | null;
  dossier?: DossierRecord | null;
  orderNumber: string;
  title: string;
  station: WorkOrderStation;
  priority: WorkOrderPriority;
  plannedWeightKg: number;
  completedWeightKg: number;
  partsCount: number;
  completedPartsCount: number;
  status: WorkOrderStatus;
  assignedLead?: string | null;
  targetDate?: string | null;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export type InvoiceType = 'progress_claim' | 'proforma' | 'final';
export type InvoiceStatus = 'draft' | 'submitted' | 'approved' | 'paid' | 'rejected';

export interface InvoiceItem {
  desc: string;
  qty: number;
  unit: string;
  unitPrice: string;
  total: string;
}

export interface InvoiceRecord {
  id: number;
  tenantId: number;
  dossierId?: number | null;
  dossier?: DossierRecord | null;
  clientId?: number | null;
  client?: ClientRecord | null;
  invoiceNumber: string;
  title: string;
  type: InvoiceType;
  totalAmount: string;
  currency: string;
  tonnageBilled?: number | null;
  status: InvoiceStatus;
  issueDate?: string | null;
  dueDate?: string | null;
  itemsList?: InvoiceItem[] | null;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

const WORK_ORDERS_CACHE_KEY_PREFIX = 'xvira_work_orders_';
const INVOICES_CACHE_KEY_PREFIX = 'xvira_invoices_';

function getDefaultFallbackWorkOrders(tenantId: number): WorkOrderRecord[] {
  return [
    {
      id: 1,
      tenantId,
      orderNumber: 'WO-1403-101',
      title: 'برش و پخ‌زنی ورق‌های پیوستگی و لچکی‌های ستون‌های طبقه اول',
      station: 'cutting',
      priority: 'urgent',
      plannedWeightKg: 8500,
      completedWeightKg: 6200,
      partsCount: 48,
      completedPartsCount: 36,
      status: 'in_progress',
      assignedLead: 'مهندس حسینی (سرپرست ایستگاه برش CNC)',
      targetDate: new Date(Date.now() + 5 * 86400000).toISOString(),
      notes: 'برش با دستگاه پلاسما CNC، کنترل زاویه پخ ۴۵ درجه جوش نفوذی کامل',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 2,
      tenantId,
      orderNumber: 'WO-1403-102',
      title: 'سوراخ‌کاری ورق‌های زیرسری و روسری اتصالات فلنجی گیردار',
      station: 'drilling',
      priority: 'normal',
      plannedWeightKg: 4200,
      completedWeightKg: 4200,
      partsCount: 64,
      completedPartsCount: 64,
      status: 'completed',
      assignedLead: 'استاد مرادی (ایستگاه دریل مگنت و دریل رادیال)',
      targetDate: new Date(Date.now() - 2 * 86400000).toISOString(),
      notes: 'سوراخ استاندارد قطر ۲۷ برای پیچ‌های پرمقاومت M24 رده 10.9',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 3,
      tenantId,
      orderNumber: 'WO-1403-103',
      title: 'مونتاژ تیرهای اصلی IPE 300 با ورق‌های تقویت بال و اتصالات صلب',
      station: 'assembly',
      priority: 'high',
      plannedWeightKg: 14500,
      completedWeightKg: 9800,
      partsCount: 24,
      completedPartsCount: 16,
      status: 'in_progress',
      assignedLead: 'مهندس اکبری (سرپرست خط مونتاژ شاسی و فیکسچر)',
      targetDate: new Date(Date.now() + 8 * 86400000).toISOString(),
      notes: 'کنترل دقیق خیز منفی (Camber) و هم‌محوری خط مرکزی تیرها',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 4,
      tenantId,
      orderNumber: 'WO-1403-104',
      title: 'جوشکاری نفوذی شیاری CJP بال ستون‌های باکس و ورق‌های چشمه اتصال',
      station: 'welding',
      priority: 'urgent',
      plannedWeightKg: 22000,
      completedWeightKg: 15400,
      partsCount: 18,
      completedPartsCount: 12,
      status: 'in_progress',
      assignedLead: 'مهندس یوسفی (کنترل کیفی و جوش CWI)',
      targetDate: new Date(Date.now() + 12 * 86400000).toISOString(),
      notes: 'انجام پیش‌گرمایش ۱۰۰ درجه، جوش چندپاسه با الکترود E7018 و تست UT صد در صد',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 5,
      tenantId,
      orderNumber: 'WO-1403-105',
      title: 'سندبلاست Sa 2.5 و اعمال رنگ لایه اول زینک ریچ اپوکسی',
      station: 'sandblast_paint',
      priority: 'normal',
      plannedWeightKg: 18000,
      completedWeightKg: 0,
      partsCount: 20,
      completedPartsCount: 0,
      status: 'pending',
      assignedLead: 'واحد سندبلاست و رنگ سالن ۴',
      targetDate: new Date(Date.now() + 18 * 86400000).toISOString(),
      notes: 'ضخامت فیلم خشک DFT لایه اول حداقل ۶۰ میکرون',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
}

function getDefaultFallbackInvoices(tenantId: number): InvoiceRecord[] {
  return [
    {
      id: 1,
      tenantId,
      invoiceNumber: 'INV-1403-501',
      title: 'صورت‌وضعیت کارکرد موقت شماره ۱ - ساخت و مونتاژ اسکلت فلزی پروژه آسمان',
      type: 'progress_claim',
      totalAmount: '4250000000',
      currency: 'IRR',
      tonnageBilled: 85,
      status: 'approved',
      issueDate: new Date(Date.now() - 10 * 86400000).toISOString(),
      dueDate: new Date(Date.now() + 20 * 86400000).toISOString(),
      itemsList: [
        { desc: 'برش، سوراخ‌کاری و مونتاژ ستون‌های مقطع باکس با ورق St52', qty: 45, unit: 'ton', unitPrice: '28000000', total: '1260000000' },
        { desc: 'ساخت و جوشکاری نفوذی تیرهای صلب گیردار WUF-W با پلیت تقویتی', qty: 30, unit: 'ton', unitPrice: '31000000', total: '930000000' },
        { desc: 'سندبلاست درجه Sa2.5 و رنگ‌آمیزی اپوکسی دوجزئی زینک ریچ', qty: 1850, unit: 'sqm', unitPrice: '520000', total: '962000000' },
        { desc: 'تأمین و نصب پیچ‌های پرمقاومت اصطکاکی M24 رده 10.9', qty: 1800, unit: 'pcs', unitPrice: '220000', total: '396000000' },
      ],
      notes: 'تأییدیه کنترل کیفی NDT ناظر سازه پیوست گردیده است.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 2,
      tenantId,
      invoiceNumber: 'PRO-1403-102',
      title: 'پیش‌فاکتور ساخت و نصب اتصالات پای‌ستون و اسکلت سوله کاسپین',
      type: 'proforma',
      totalAmount: '2800000000',
      currency: 'IRR',
      tonnageBilled: 60,
      status: 'submitted',
      issueDate: new Date(Date.now() - 3 * 86400000).toISOString(),
      dueDate: new Date(Date.now() + 15 * 86400000).toISOString(),
      itemsList: [
        { desc: 'ساخت و تحویل شابلون و انکربولت‌های فونداسیون F1554', qty: 48, unit: 'pcs', unitPrice: '4500000', total: '216000000' },
        { desc: 'ساخت بیس‌پلیت‌ها با ورق ضخامت ۳۰ میلی‌متر و لچکی‌ها', qty: 12, unit: 'ton', unitPrice: '32000000', total: '384000000' },
        { desc: 'ساخت قاب‌های شیبدار سوله دهانه ۳۶ متر', qty: 48, unit: 'ton', unitPrice: '29000000', total: '1392000000' },
      ],
      notes: 'پیش‌پرداخت ۵۰ درصد در زمان عقد قرارداد، الباقی بر اساس صورت‌وضعیت‌های کارکرد.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
}

/**
 * Fetch all work orders for active tenant.
 */
export async function fetchTenantWorkOrders(tenantId: number): Promise<WorkOrderRecord[]> {
  const cacheKey = `${WORK_ORDERS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch('/api/work-orders', {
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
    console.warn('Could not fetch work orders from cloud DB:', err);
  }

  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}

  const defaults = getDefaultFallbackWorkOrders(tenantId);
  localStorage.setItem(cacheKey, JSON.stringify(defaults));
  return defaults;
}

/**
 * Create a new work order.
 */
export async function createTenantWorkOrder(
  tenantId: number,
  orderData: Partial<WorkOrderRecord>
): Promise<WorkOrderRecord> {
  const cacheKey = `${WORK_ORDERS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch('/api/work-orders', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(orderData),
    });
    if (res.ok) {
      const result = await res.json();
      if (result.workOrder) {
        const current = await fetchTenantWorkOrders(tenantId);
        const updated = [result.workOrder, ...current.filter(o => o.id !== result.workOrder.id)];
        localStorage.setItem(cacheKey, JSON.stringify(updated));
        return result.workOrder;
      }
    }
  } catch (err) {
    console.warn('Cloud create work order failed, using offline fallback:', err);
  }

  const newOrder: WorkOrderRecord = {
    id: Date.now(),
    tenantId,
    dossierId: orderData.dossierId || null,
    orderNumber: (orderData.orderNumber || `WO-${Date.now().toString().slice(-4)}`).toUpperCase(),
    title: orderData.title || 'دستور کار ساخت جدید',
    station: orderData.station || 'cutting',
    priority: orderData.priority || 'normal',
    plannedWeightKg: orderData.plannedWeightKg || 0,
    completedWeightKg: orderData.completedWeightKg || 0,
    partsCount: orderData.partsCount || 1,
    completedPartsCount: orderData.completedPartsCount || 0,
    status: orderData.status || 'pending',
    assignedLead: orderData.assignedLead || null,
    targetDate: orderData.targetDate || null,
    notes: orderData.notes || null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const current = await fetchTenantWorkOrders(tenantId);
  const updated = [newOrder, ...current];
  localStorage.setItem(cacheKey, JSON.stringify(updated));
  return newOrder;
}

/**
 * Update an existing work order.
 */
export async function updateTenantWorkOrder(
  tenantId: number,
  orderId: number,
  orderData: Partial<WorkOrderRecord>
): Promise<WorkOrderRecord> {
  const cacheKey = `${WORK_ORDERS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch(`/api/work-orders/${orderId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(orderData),
    });
    if (res.ok) {
      const result = await res.json();
      if (result.workOrder) {
        const current = await fetchTenantWorkOrders(tenantId);
        const updated = current.map(o => o.id === orderId ? { ...o, ...result.workOrder } : o);
        localStorage.setItem(cacheKey, JSON.stringify(updated));
        return result.workOrder;
      }
    }
  } catch (err) {
    console.warn('Cloud update work order failed, updating local cache:', err);
  }

  const current = await fetchTenantWorkOrders(tenantId);
  const target = current.find(o => o.id === orderId);
  if (!target) throw new Error('دستور کار یافت نشد.');
  const updatedRecord = { ...target, ...orderData, updatedAt: new Date().toISOString() };
  const updated = current.map(o => o.id === orderId ? updatedRecord : o);
  localStorage.setItem(cacheKey, JSON.stringify(updated));
  return updatedRecord;
}

/**
 * Delete a work order.
 */
export async function deleteTenantWorkOrder(tenantId: number, orderId: number): Promise<boolean> {
  const cacheKey = `${WORK_ORDERS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch(`/api/work-orders/${orderId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (res.ok) {
      const current = await fetchTenantWorkOrders(tenantId);
      const updated = current.filter(o => o.id !== orderId);
      localStorage.setItem(cacheKey, JSON.stringify(updated));
      return true;
    }
  } catch (err) {
    console.warn('Cloud delete work order failed, updating local cache:', err);
  }

  const current = await fetchTenantWorkOrders(tenantId);
  const updated = current.filter(o => o.id !== orderId);
  localStorage.setItem(cacheKey, JSON.stringify(updated));
  return true;
}

/**
 * Fetch all invoices for active tenant.
 */
export async function fetchTenantInvoices(tenantId: number): Promise<InvoiceRecord[]> {
  const cacheKey = `${INVOICES_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch('/api/invoices', {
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
    console.warn('Could not fetch invoices from cloud DB:', err);
  }

  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}

  const defaults = getDefaultFallbackInvoices(tenantId);
  localStorage.setItem(cacheKey, JSON.stringify(defaults));
  return defaults;
}

/**
 * Create a new invoice.
 */
export async function createTenantInvoice(
  tenantId: number,
  invData: Partial<InvoiceRecord>
): Promise<InvoiceRecord> {
  const cacheKey = `${INVOICES_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch('/api/invoices', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(invData),
    });
    if (res.ok) {
      const result = await res.json();
      if (result.invoice) {
        const current = await fetchTenantInvoices(tenantId);
        const updated = [result.invoice, ...current.filter(i => i.id !== result.invoice.id)];
        localStorage.setItem(cacheKey, JSON.stringify(updated));
        return result.invoice;
      }
    }
  } catch (err) {
    console.warn('Cloud create invoice failed, using offline fallback:', err);
  }

  const newInvoice: InvoiceRecord = {
    id: Date.now(),
    tenantId,
    dossierId: invData.dossierId || null,
    clientId: invData.clientId || null,
    invoiceNumber: (invData.invoiceNumber || `INV-${Date.now().toString().slice(-4)}`).toUpperCase(),
    title: invData.title || 'صورت‌وضعیت کارکرد جدید',
    type: invData.type || 'progress_claim',
    totalAmount: invData.totalAmount || '0',
    currency: invData.currency || 'IRR',
    tonnageBilled: invData.tonnageBilled || 0,
    status: invData.status || 'draft',
    issueDate: invData.issueDate || new Date().toISOString(),
    dueDate: invData.dueDate || null,
    itemsList: invData.itemsList || [],
    notes: invData.notes || null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const current = await fetchTenantInvoices(tenantId);
  const updated = [newInvoice, ...current];
  localStorage.setItem(cacheKey, JSON.stringify(updated));
  return newInvoice;
}

/**
 * Update an existing invoice.
 */
export async function updateTenantInvoice(
  tenantId: number,
  invId: number,
  invData: Partial<InvoiceRecord>
): Promise<InvoiceRecord> {
  const cacheKey = `${INVOICES_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch(`/api/invoices/${invId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(invData),
    });
    if (res.ok) {
      const result = await res.json();
      if (result.invoice) {
        const current = await fetchTenantInvoices(tenantId);
        const updated = current.map(i => i.id === invId ? { ...i, ...result.invoice } : i);
        localStorage.setItem(cacheKey, JSON.stringify(updated));
        return result.invoice;
      }
    }
  } catch (err) {
    console.warn('Cloud update invoice failed, updating local cache:', err);
  }

  const current = await fetchTenantInvoices(tenantId);
  const target = current.find(i => i.id === invId);
  if (!target) throw new Error('صورت‌وضعیت یافت نشد.');
  const updatedRecord = { ...target, ...invData, updatedAt: new Date().toISOString() };
  const updated = current.map(i => i.id === invId ? updatedRecord : i);
  localStorage.setItem(cacheKey, JSON.stringify(updated));
  return updatedRecord;
}

/**
 * Delete an invoice.
 */
export async function deleteTenantInvoice(tenantId: number, invId: number): Promise<boolean> {
  const cacheKey = `${INVOICES_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch(`/api/invoices/${invId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (res.ok) {
      const current = await fetchTenantInvoices(tenantId);
      const updated = current.filter(i => i.id !== invId);
      localStorage.setItem(cacheKey, JSON.stringify(updated));
      return true;
    }
  } catch (err) {
    console.warn('Cloud delete invoice failed, updating local cache:', err);
  }

  const current = await fetchTenantInvoices(tenantId);
  const updated = current.filter(i => i.id !== invId);
  localStorage.setItem(cacheKey, JSON.stringify(updated));
  return true;
}

// =======================================================
// 12. Quality Control & Site Inspections Services (QA/QC & NDT)
// =======================================================

export type InspectionType = 
  | 'visual_vt' 
  | 'ultrasonic_ut' 
  | 'penetrant_pt' 
  | 'magnetic_mt' 
  | 'torque_test' 
  | 'erection_plumb' 
  | 'paint_dft' 
  | 'dimensional';

export type InspectionStatus = 'passed' | 'conditional' | 'rejected';

export interface InspectionChecklist {
  [key: string]: boolean | string | number | undefined;
}

export interface InspectionRecord {
  id: number;
  tenantId: number;
  dossierId?: number | null;
  workOrderId?: number | null;
  inspectionNumber: string;
  title: string;
  inspectionType: InspectionType;
  location: 'workshop' | 'site_erection';
  inspectorName: string;
  inspectorOrg?: string | null;
  licenseNumber?: string | null;
  status: InspectionStatus;
  checklist?: InspectionChecklist | null;
  defectsSummary?: string | null;
  reinspectionDate?: string | Date | null;
  signedOffAt: string | Date;
  digitalHash?: string | null;
  notes?: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
  dossier?: DossierRecord | null;
  workOrder?: WorkOrderRecord | null;
}

export const INSPECTIONS_CACHE_KEY_PREFIX = 'xvira_inspections_tenant_';

function getDefaultFallbackInspections(tenantId: number): InspectionRecord[] {
  return [
    {
      id: 1,
      tenantId,
      inspectionNumber: 'QC-1403-801',
      title: 'بازرسی چشمی (VT) و ابعادی مونتاژ قطعات ستون باکس و ورق‌های پیوستگی',
      inspectionType: 'visual_vt',
      location: 'workshop',
      inspectorName: 'مهندس رضایی (سطح II بازرسی جوش ASNT)',
      inspectorOrg: 'واحد کنترل کیفیت (QC) کارخانه',
      licenseNumber: 'ASNT-VT-84920',
      status: 'passed',
      checklist: {
        profilesMatch: true,
        weldPrepBevel: true,
        rootGapWithinTolerance: true,
        surfaceCleaning: true,
        tackWeldsQuality: true
      },
      defectsSummary: 'تمامی قطعات مطابق نقشه‌های شاپ‌دراویینگ تراز و مونتاژ شده‌اند. پخ ۴۵ درجه استاندارد است.',
      digitalHash: 'SHA256:7a9f82d1c4e9b88301fa62b084920eef91823019',
      notes: 'مجوز انتقال به ایستگاه جوشکاری اتوماتیک زیرپودری (SAW) صادر گردید.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      signedOffAt: new Date().toISOString(),
    },
    {
      id: 2,
      tenantId,
      inspectionNumber: 'QC-1403-802',
      title: 'تست التراسونیک (UT) جوش نفوذی کامل (CJP) اتصال فلنجی گیردار تیر به ستون',
      inspectionType: 'ultrasonic_ut',
      location: 'workshop',
      inspectorName: 'مهندس صادقی (سطح III آزمون‌های غیرمخرب)',
      inspectorOrg: 'شرکت مهندسی بازرسی کاوشگران جوش سازه',
      licenseNumber: 'NDT-UT-55219',
      status: 'passed',
      checklist: {
        calibrationEcho: true,
        straightBeamScanning: true,
        angleBeamScanning45: true,
        angleBeamScanning60: true,
        angleBeamScanning70: true,
        noPlanarDefects: true
      },
      defectsSummary: 'هیچ‌گونه نشانه خطی، ترک (Crack) یا عدم ذوب ریشه (Lack of Fusion) طبق استاندارد AWS D1.1 مشاهده نشد.',
      digitalHash: 'SHA256:3e218cb74a019ff8820c71a3992149bfe38201a4',
      notes: 'کیفیت جوش نفوذی کامل اتصال گیردار در کلاس A تایید گردید.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      signedOffAt: new Date().toISOString(),
    },
    {
      id: 3,
      tenantId,
      inspectionNumber: 'QC-1403-803',
      title: 'کنترل پیش‌تنیدگی و تست گشتاور (Torque Test) پیچ‌های پرمقاومت M24 رده 10.9',
      inspectionType: 'torque_test',
      location: 'site_erection',
      inspectorName: 'مهندس کامرانی (ناظر مقیم سازه)',
      inspectorOrg: 'مهندسین مشاور سازه‌گستر پایدار',
      licenseNumber: 'ENG-NEZAM-48201',
      status: 'conditional',
      checklist: {
        boltGradeVerified: true,
        hardenedWashersUsed: true,
        torqueWrenchCalibrated: true,
        snugTightAchieved: true,
        finalTorqueMet: false
      },
      defectsSummary: 'از ۳۶ عدد پیچ اتصال تیر قاب ۲ در تراز طبقه دوم، ۴ عدد پیچ به گشتاور حداقل ۸۵۰ نیوتن‌متر نرسیده بودند.',
      reinspectionDate: new Date(Date.now() + 2 * 86400000).toISOString(),
      digitalHash: 'SHA256:88fa2901c27e8b91230bf91a82746193048201ef',
      notes: 'دستور آچارکشی مجدد با ترکمتر کالیبره صادر شد. پس از سفت‌کاری نهایی بازرسی مجدد الزامی است.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      signedOffAt: new Date().toISOString(),
    },
    {
      id: 4,
      tenantId,
      inspectionNumber: 'QC-1403-804',
      title: 'کنترل شاقولی ستون‌ها و رواداری‌های نصب سازه طبق AISC 303 Code of Standard Practice',
      inspectionType: 'erection_plumb',
      location: 'site_erection',
      inspectorName: 'مهندس یوسفی (نقشه‌بردار و ناظر نصب)',
      inspectorOrg: 'تیم کنترل نصب و مونتاژ کارگاهی',
      licenseNumber: 'MAP-SURV-30114',
      status: 'passed',
      checklist: {
        columnPlumbnessWithinL500: true,
        basePlateLevelChecked: true,
        beamSweepWithinTolerance: true,
        expansionJointGapVerified: true
      },
      defectsSummary: 'حداکثر انحراف شاقولی ستون C3 برابر ۸ میلی‌متر در ارتفاع ۱۲ متر ثبت شد که کمتر از رواداری مجاز ۲۴ میلی‌متر است.',
      digitalHash: 'SHA256:d48102fae9102c4889201bc6784910ef73910284',
      notes: 'پایداری جانبی سازه، بادبندها و تراز سقف‌ها مورد تایید نهایی قرار گرفت.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      signedOffAt: new Date().toISOString(),
    },
  ];
}

/**
 * Fetch all quality and site inspections for active tenant.
 */
export async function fetchTenantInspections(tenantId: number): Promise<InspectionRecord[]> {
  const cacheKey = `${INSPECTIONS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch('/api/inspections', {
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
    console.warn('Could not fetch inspections from cloud DB:', err);
  }

  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}

  const defaults = getDefaultFallbackInspections(tenantId);
  localStorage.setItem(cacheKey, JSON.stringify(defaults));
  return defaults;
}

/**
 * Create a new quality inspection record.
 */
export async function createTenantInspection(
  tenantId: number,
  data: Partial<InspectionRecord>
): Promise<InspectionRecord> {
  const cacheKey = `${INSPECTIONS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch('/api/inspections', {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.inspection) {
        const current = await fetchTenantInspections(tenantId);
        const updated = [json.inspection, ...current.filter(i => i.id !== json.inspection.id)];
        localStorage.setItem(cacheKey, JSON.stringify(updated));
        return json.inspection;
      }
    }
  } catch (err) {
    console.warn('Cloud create inspection failed, using local cache:', err);
  }

  const current = await fetchTenantInspections(tenantId);
  const newInspection: InspectionRecord = {
    id: Date.now(),
    tenantId,
    inspectionNumber: data.inspectionNumber || `QC-${Date.now().toString().slice(-4)}`,
    title: data.title || 'گزارش بازرسی کیفی سازه',
    dossierId: data.dossierId || null,
    workOrderId: data.workOrderId || null,
    inspectionType: data.inspectionType || 'visual_vt',
    location: data.location || 'workshop',
    inspectorName: data.inspectorName || 'مهندس ناظر',
    inspectorOrg: data.inspectorOrg || null,
    licenseNumber: data.licenseNumber || null,
    status: data.status || 'passed',
    checklist: data.checklist || null,
    defectsSummary: data.defectsSummary || null,
    reinspectionDate: data.reinspectionDate || null,
    signedOffAt: new Date().toISOString(),
    digitalHash: 'SHA256:' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15),
    notes: data.notes || null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const updated = [newInspection, ...current];
  localStorage.setItem(cacheKey, JSON.stringify(updated));
  return newInspection;
}

/**
 * Update an existing inspection.
 */
export async function updateTenantInspection(
  tenantId: number,
  inspectionId: number,
  patch: Partial<InspectionRecord>
): Promise<InspectionRecord> {
  const cacheKey = `${INSPECTIONS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch(`/api/inspections/${inspectionId}`, {
      method: 'PUT',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.inspection) {
        const current = await fetchTenantInspections(tenantId);
        const updated = current.map(i => i.id === inspectionId ? { ...i, ...json.inspection } : i);
        localStorage.setItem(cacheKey, JSON.stringify(updated));
        return json.inspection;
      }
    }
  } catch (err) {
    console.warn('Cloud update inspection failed, updating local cache:', err);
  }

  const current = await fetchTenantInspections(tenantId);
  const updated = current.map(i => i.id === inspectionId ? { ...i, ...patch, updatedAt: new Date().toISOString() } : i);
  localStorage.setItem(cacheKey, JSON.stringify(updated));
  const found = updated.find(i => i.id === inspectionId);
  return found || (patch as InspectionRecord);
}

/**
 * Delete an inspection.
 */
export async function deleteTenantInspection(
  tenantId: number,
  inspectionId: number
): Promise<boolean> {
  const cacheKey = `${INSPECTIONS_CACHE_KEY_PREFIX}${tenantId}`;

  try {
    const res = await fetch(`/api/inspections/${inspectionId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (res.ok) {
      const current = await fetchTenantInspections(tenantId);
      const updated = current.filter(i => i.id !== inspectionId);
      localStorage.setItem(cacheKey, JSON.stringify(updated));
      return true;
    }
  } catch (err) {
    console.warn('Cloud delete inspection failed, updating local cache:', err);
  }

  const current = await fetchTenantInspections(tenantId);
  const updated = current.filter(i => i.id !== inspectionId);
  localStorage.setItem(cacheKey, JSON.stringify(updated));
  return true;
}



