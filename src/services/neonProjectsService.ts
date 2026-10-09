import { SavedProject } from '../types';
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
          return {
            id: String(item.id),
            name: item.name,
            date: item.createdAt ? new Date(item.createdAt).toLocaleDateString() : new Date().toLocaleDateString(),
            input: parsedInput,
            thumbnailSvg: thumbnail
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
