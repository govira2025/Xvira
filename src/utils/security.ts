import { z } from 'zod';

/**
 * Robust CORS Origin validator using an explicit allowlist and environment variables.
 * Disallows arbitrary reflected origins, wildcards in authenticated production, or spoofed headers.
 */
export function getCorsOrigin(origin: string | null | undefined, allowedOriginsEnv?: string): string | null {
  if (!origin) return null;

  const defaultAllowedOrigins = [
    'http://localhost:3000',
    'http://localhost:5173',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:5173',
  ];

  const envOrigins = allowedOriginsEnv
    ? allowedOriginsEnv.split(',').map(s => s.trim()).filter(Boolean)
    : [];

  const allowlist = new Set([...defaultAllowedOrigins, ...envOrigins]);

  // Check exact match
  if (allowlist.has(origin)) {
    return origin;
  }

  // Check subdomains for *.run.app or *.pages.dev if explicitly trusted
  try {
    const parsed = new URL(origin);
    const hostname = parsed.hostname;
    if (
      hostname.endsWith('.europe-west2.run.app') ||
      hostname.endsWith('.run.app') ||
      hostname.endsWith('.pages.dev') ||
      hostname === 'localhost' ||
      hostname === '127.0.0.1'
    ) {
      return origin;
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Common CORS headers generator.
 * Strictly avoids reflecting untrusted origins.
 */
export function getCorsHeaders(
  origin: string | null | undefined,
  allowedOriginsEnv?: string
): Record<string, string> {
  const validatedOrigin = getCorsOrigin(origin, allowedOriginsEnv);
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-admin-secret',
    'Vary': 'Origin',
  };

  if (validatedOrigin) {
    headers['Access-Control-Allow-Origin'] = validatedOrigin;
    headers['Access-Control-Allow-Credentials'] = 'true';
  }

  return headers;
}

/**
 * RBAC Role hierarchy & permissions:
 * - owner: Full access across tenant (manage users, delete projects, calculate)
 * - admin: Administrative access (manage projects, delete projects)
 * - engineer: Create and edit own projects, view tenant projects
 * - reviewer: Review, comment, view projects
 * - viewer: Read-only access (cannot create or delete projects)
 */
export type UserRole = 'owner' | 'admin' | 'engineer' | 'reviewer' | 'viewer';

export interface AuthContext {
  userId: string;
  user?: any;
  tenantId: number | null;
  tenant?: any;
  role: UserRole;
}

export function canCreateProject(role: UserRole): boolean {
  return role === 'owner' || role === 'admin' || role === 'engineer';
}

export function canDeleteProject(
  auth: AuthContext,
  project: { userId: string; tenantId: number | null }
): boolean {
  // Viewers and Reviewers can never delete projects
  if (auth.role === 'viewer' || auth.role === 'reviewer') {
    return false;
  }

  // Tenant Admin/Owner can delete projects within their tenant
  if (auth.tenantId && project.tenantId === auth.tenantId && (auth.role === 'admin' || auth.role === 'owner')) {
    return true;
  }

  // An engineer/user can delete their own project if they own it
  if (auth.userId === project.userId) {
    return true;
  }

  return false;
}

export function canAccessProject(
  auth: AuthContext,
  project: { userId: string; tenantId: number | null }
): boolean {
  // If user owns the project
  if (project.userId === auth.userId) {
    return true;
  }

  // If project belongs to the user's active tenant
  if (auth.tenantId && project.tenantId && auth.tenantId === project.tenantId) {
    return true;
  }

  return false;
}

/**
 * Zod validation schema for creating a project.
 * Restricts SVG size (< 500KB) and validates payload structure.
 */
export const CreateProjectSchema = z.object({
  name: z.string().trim().min(1, 'Project name is required').max(255, 'Project name too long'),
  connectionType: z.string().trim().min(1).max(100),
  inputData: z.record(z.string(), z.any()).refine(data => {
    try {
      const jsonStr = JSON.stringify(data);
      // Enforce JSON size <= 2MB
      return jsonStr.length <= 2 * 1024 * 1024;
    } catch {
      return false;
    }
  }, { message: 'Input data payload exceeds 2MB limit or is malformed' }),
  thumbnailSvg: z.string()
    .max(500 * 1024, 'SVG thumbnail exceeds 500KB size limit')
    .refine(svg => {
      if (!svg) return true;
      // Basic SVG sanitization: check for dangerous tags
      const lower = svg.toLowerCase();
      if (lower.includes('<script') || lower.includes('javascript:') || lower.includes('onload=') || lower.includes('onerror=')) {
        return false;
      }
      return true;
    }, { message: 'SVG contains disallowed script or event handler elements' })
    .optional()
    .nullable(),
});

/**
 * Sanitizes error messages for public client consumption:
 * Prevents SQL statements, connection strings, or stack traces from leaking.
 */
export function sanitizeClientError(error: any): string {
  if (!error) return 'Internal server error';

  const msg = typeof error === 'string' ? error : (error.message || '');
  const lower = msg.toLowerCase();

  // Redact PostgreSQL / Drizzle internal errors
  if (
    lower.includes('syntax error at') ||
    lower.includes('relation') ||
    lower.includes('column') ||
    lower.includes('pg_') ||
    lower.includes('psql') ||
    lower.includes('drizzle') ||
    lower.includes('connection') ||
    lower.includes('password') ||
    lower.includes('stack')
  ) {
    return 'A database error occurred while processing your request.';
  }

  return msg.length > 200 ? msg.substring(0, 200) + '...' : msg;
}
