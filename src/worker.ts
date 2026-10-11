import { getDb, isDbConnected, ensureDatabaseSchema, schema } from './db/index';
import { registerUser, loginUser, validateSession, revokeSession, cleanupExpiredSessions } from './db/auth';
import { lookupVerificationRecord, revokeVerificationRecord } from './core/security/digitalStamp';
import { eq, desc, and } from 'drizzle-orm';
import {
  getCorsHeaders,
  canCreateProject,
  canDeleteProject,
  CreateProjectSchema,
  sanitizeClientError,
  AuthContext,
} from './utils/security';

export interface Env {
  DATABASE_URL?: string;
  NEON_DATABASE_URL?: string;
  POSTGRES_URL?: string;
  DATABASE_URI?: string;
  DB_ADMIN_SECRET?: string;
  ADMIN_SECRET?: string;
  ENVIRONMENT?: string;
  ALLOWED_ORIGINS?: string;
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
}

function jsonResponse(data: any, status = 200, request?: Request, env?: Env): Response {
  const origin = request ? request.headers.get('Origin') : null;
  const headers = {
    'Content-Type': 'application/json',
    ...getCorsHeaders(origin, env?.ALLOWED_ORIGINS),
  };

  return new Response(JSON.stringify(data), {
    status,
    headers,
  });
}

function errorResponse(message: string, status = 400, request?: Request, env?: Env): Response {
  return jsonResponse({ error: sanitizeClientError(message) }, status, request, env);
}

// Helper to extract session or auth user
async function resolveAuthUser(request: Request, dbUrl?: string): Promise<AuthContext | null> {
  const authHeader = request.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    const sessionData = await validateSession(token, dbUrl);
    if (sessionData) {
      return {
        userId: sessionData.user.id,
        user: sessionData.user,
        tenantId: sessionData.tenant?.id || null,
        tenant: sessionData.tenant,
        role: (sessionData.role as any) || 'engineer',
      };
    }
  }
  return null;
}

export default {
  async fetch(request: Request, env: Env, ctx: any): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');

    // Handle OPTIONS preflight with strict CORS
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: getCorsHeaders(origin, env?.ALLOWED_ORIGINS),
      });
    }

    // Only intercept /api/* routes
    if (url.pathname.startsWith('/api/')) {
      const dbUrl =
        env.DATABASE_URL ||
        env.NEON_DATABASE_URL ||
        env.POSTGRES_URL ||
        env.DATABASE_URI ||
        (env as any)?.database_url ||
        (typeof process !== 'undefined' ? (process.env?.DATABASE_URL || process.env?.NEON_DATABASE_URL || process.env?.POSTGRES_URL) : undefined);

      if (dbUrl && typeof process !== 'undefined') {
        try {
          process.env.DATABASE_URL = dbUrl;
        } catch {}
      }

      try {
        // 0. Database Schema Init / Self-Healing (Protected)
        if (url.pathname === '/api/db/init' && (request.method === 'GET' || request.method === 'POST')) {
          if (!dbUrl) return errorResponse('DATABASE_URL is not configured', 503, request, env);

          const isProduction = env.ENVIRONMENT === 'production' || (typeof process !== 'undefined' && process.env?.NODE_ENV === 'production');
          const adminSecret = env.DB_ADMIN_SECRET || env.ADMIN_SECRET;
          const providedSecret = request.headers.get('x-admin-secret');

          if (isProduction && (!adminSecret || providedSecret !== adminSecret)) {
            return errorResponse('Direct schema initialization over HTTP is restricted in production', 403, request, env);
          }

          const initRes = await ensureDatabaseSchema(dbUrl);
          return jsonResponse({
            status: initRes.success ? 'ok' : 'error',
            message: initRes.success ? 'Database schema initialized successfully' : initRes.error,
          }, initRes.success ? 200 : 500, request, env);
        }

        // 1. Health check
        if (url.pathname === '/api/health' && request.method === 'GET') {
          return jsonResponse({
            status: 'ok',
            dbConnected: isDbConnected(dbUrl),
            provider: 'neon-postgresql',
            multiTenancy: true,
            runtime: 'cloudflare-workers',
            rbacSupported: true,
          }, 200, request, env);
        }

        // Check dbUrl for operational endpoints
        if (!dbUrl) {
          return errorResponse('DATABASE_URL is not configured in environment variables.', 503, request, env);
        }

        // 2. Authentication: Register
        if (url.pathname === '/api/auth/register' && request.method === 'POST') {
          const body = await request.json().catch(() => ({}));
          const { name, email, password, companyName } = body as any;
          if (!name || !email || !password) {
            return errorResponse('Name, email and password are required', 400, request, env);
          }
          const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || undefined;
          const userAgent = request.headers.get('user-agent') || undefined;
          const result = await registerUser(name, email, password, companyName, dbUrl, ip, userAgent);
          return jsonResponse(result, 201, request, env);
        }

        // 3. Authentication: Login
        if (url.pathname === '/api/auth/login' && request.method === 'POST') {
          const body = await request.json().catch(() => ({}));
          const { email, password } = body as any;
          if (!email || !password) {
            return errorResponse('Email and password are required', 400, request, env);
          }
          const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || undefined;
          const userAgent = request.headers.get('user-agent') || undefined;
          const result = await loginUser(email, password, dbUrl, ip, userAgent);
          return jsonResponse(result, 200, request, env);
        }

        // 3.1 Authentication: Logout
        if (url.pathname === '/api/auth/logout' && request.method === 'POST') {
          const authHeader = request.headers.get('authorization');
          if (authHeader && authHeader.startsWith('Bearer ')) {
            const token = authHeader.substring(7);
            await revokeSession(token, dbUrl);
          }
          return jsonResponse({ success: true, message: 'Logged out successfully' }, 200, request, env);
        }

        // 4. Authentication: Validate current user session
        if (url.pathname === '/api/auth/me' && request.method === 'GET') {
          const authData = await resolveAuthUser(request, dbUrl);
          if (!authData) {
            return errorResponse('Not authenticated', 401, request, env);
          }
          return jsonResponse(authData, 200, request, env);
        }

        // 5. Multi-tenancy / organizations
        if (url.pathname === '/api/tenants' && request.method === 'GET') {
          const authData = await resolveAuthUser(request, dbUrl);
          if (!authData) return errorResponse('Unauthorized', 401, request, env);

          const db = getDb(dbUrl);
          if (!db) return errorResponse('Database not available', 503, request, env);

          const memberships = await db.query.tenantMembers.findMany({
            where: eq(schema.tenantMembers.userId, authData.userId),
            with: { tenant: true },
          });
          return jsonResponse(memberships.map((m: any) => ({ ...m.tenant, role: m.role })), 200, request, env);
        }

        // 6. Projects: List (Requires Authentication & Strict Tenant Isolation)
        if (url.pathname === '/api/projects' && request.method === 'GET') {
          const db = getDb(dbUrl);
          if (!db) return errorResponse('Database not configured', 503, request, env);

          const authData = await resolveAuthUser(request, dbUrl);
          if (!authData) {
            return errorResponse('Authentication required. Please log in.', 401, request, env);
          }

          const userProjects = await db.query.projects.findMany({
            where: authData.tenantId
              ? eq(schema.projects.tenantId, authData.tenantId)
              : eq(schema.projects.userId, authData.userId),
            orderBy: [desc(schema.projects.createdAt)],
          });
          return jsonResponse(userProjects, 200, request, env);
        }

        // 7. Projects: Create (Requires Authentication & RBAC & Zod Schema Validation)
        if (url.pathname === '/api/projects' && request.method === 'POST') {
          const db = getDb(dbUrl);
          if (!db) return errorResponse('Database not configured', 503, request, env);

          const authData = await resolveAuthUser(request, dbUrl);
          if (!authData) {
            return errorResponse('Authentication required. Please log in.', 401, request, env);
          }

          if (!canCreateProject(authData.role)) {
            return errorResponse('Forbidden: Insufficient permissions to create projects', 403, request, env);
          }

          const rawBody = await request.json().catch(() => ({}));
          const parseResult = CreateProjectSchema.safeParse(rawBody);
          if (!parseResult.success) {
            return jsonResponse({
              error: 'Validation failed',
              details: parseResult.error.flatten().fieldErrors,
            }, 400, request, env);
          }

          const { name, connectionType, inputData, thumbnailSvg } = parseResult.data;
          const userId = authData.userId;
          const tenantId = authData.tenantId || null;

          const newProject = await db.insert(schema.projects).values({
            tenantId,
            userId,
            name,
            connectionType,
            inputData,
            thumbnailSvg: thumbnailSvg || null,
            calculationVersion: (rawBody?.calculationVersion as string) || 'v1.0.0',
            standardEdition: (rawBody?.standardEdition as string) || 'AISC 360-22 / Iran National Code 10 (1401)',
          }).returning();

          return jsonResponse(newProject[0], 201, request, env);
        }

        // 8. Projects: Delete (Requires Authentication & IDOR / Tenant Protection & Atomic Query)
        if (url.pathname.startsWith('/api/projects/') && request.method === 'DELETE') {
          const db = getDb(dbUrl);
          if (!db) return errorResponse('Database not configured', 503, request, env);

          const authData = await resolveAuthUser(request, dbUrl);
          if (!authData) {
            return errorResponse('Authentication required. Please log in.', 401, request, env);
          }

          const parts = url.pathname.split('/');
          const projectId = parseInt(parts[parts.length - 1]);
          if (isNaN(projectId)) return errorResponse('Invalid project ID', 400, request, env);

          const existingProject = await db.query.projects.findFirst({
            where: eq(schema.projects.id, projectId),
          });

          if (!existingProject) {
            return errorResponse('Project not found', 404, request, env);
          }

          // Cross-tenant protection
          if (authData.tenantId && existingProject.tenantId && authData.tenantId !== existingProject.tenantId) {
            return errorResponse('Forbidden: Access denied to other tenant resources', 403, request, env);
          }

          // RBAC check
          if (!canDeleteProject(authData, existingProject)) {
            return errorResponse('Forbidden: You do not have permission to delete this project', 403, request, env);
          }

          // Atomic delete
          const deleteCondition = authData.role === 'admin' || authData.role === 'owner'
            ? authData.tenantId
              ? and(eq(schema.projects.id, projectId), eq(schema.projects.tenantId, authData.tenantId))
              : and(eq(schema.projects.id, projectId), eq(schema.projects.userId, authData.userId))
            : and(eq(schema.projects.id, projectId), eq(schema.projects.userId, authData.userId));

          const deleted = await db.delete(schema.projects).where(deleteCondition).returning();
          if (!deleted || deleted.length === 0) {
            return errorResponse('Forbidden: Project could not be deleted', 403, request, env);
          }

          return jsonResponse({ success: true, message: 'Project deleted successfully' }, 200, request, env);
        }

        // 5. Verification Records & Revocation
        if (url.pathname === '/api/verify' && request.method === 'GET') {
          const hash = url.searchParams.get('hash');
          if (!hash) return errorResponse('Missing verification hash parameter', 400, request, env);

          const record = lookupVerificationRecord(hash);
          if (!record) {
            return jsonResponse({
              status: 'NOT_FOUND',
              isVerified: false,
              message: 'No official verification record found for this hash. Review required.'
            }, 404, request, env);
          }

          if (record.isRevoked) {
            return jsonResponse({
              status: 'REVOKED',
              isVerified: false,
              revocationReason: record.revocationReason,
              message: 'This engineering calculation verification stamp has been formally revoked.'
            }, 410, request, env);
          }

          return jsonResponse({
            status: record.workflowState === 'APPROVED' ? 'APPROVED & SAFE' : 'REVIEW REQUIRED',
            isVerified: record.workflowState === 'APPROVED' && record.isSafe,
            workflowState: record.workflowState,
            maxDCR: record.maxDCR,
            issuedAt: record.issuedAt,
            designer: record.designerName,
            checker: record.checkerName,
            verificationHash: record.verificationHash
          }, 200, request, env);
        }

        if (url.pathname === '/api/verify/revoke' && request.method === 'POST') {
          const authData = await resolveAuthUser(request, dbUrl);
          if (!authData) return errorResponse('Authentication required', 401, request, env);

          if (authData.role !== 'owner' && authData.role !== 'admin' && authData.role !== 'reviewer') {
            return errorResponse('Forbidden: Insufficient permissions to revoke calculations', 403, request, env);
          }

          const body = await request.json().catch(() => ({}));
          const { hash, reason } = body as any;
          if (!hash || !reason) return errorResponse('Hash and reason are required', 400, request, env);

          const success = revokeVerificationRecord(hash, reason);
          if (!success) return errorResponse('Record not found to revoke', 404, request, env);

          return jsonResponse({ success: true, message: `Verification stamp ${hash} revoked successfully` }, 200, request, env);
        }

        return errorResponse('API endpoint not found', 404, request, env);
      } catch (err: any) {
        console.error('Worker API error:', err);
        return errorResponse(sanitizeClientError(err), 500, request, env);
      }
    }

    // Default: serve static SPA assets from dist directory via ASSETS binding
    if (env.ASSETS && typeof env.ASSETS.fetch === 'function') {
      return env.ASSETS.fetch(request);
    }
    return new Response('Asset not found', { status: 404 });
  },
};
