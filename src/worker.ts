import { getDb, isDbConnected, ensureDatabaseSchema, schema } from './db/index';
import { registerUser, loginUser, validateSession } from './db/auth';
import { eq, desc } from 'drizzle-orm';

export interface Env {
  DATABASE_URL?: string;
  NEON_DATABASE_URL?: string;
  POSTGRES_URL?: string;
  DATABASE_URI?: string;
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
}

// CORS helper headers
function corsHeaders(): HeadersInit {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-user-id',
  };
}

function jsonResponse(data: any, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders(),
    },
  });
}

function errorResponse(message: string, status = 400): Response {
  return jsonResponse({ error: message }, status);
}

// Helper to extract session or auth user
async function resolveAuthUser(request: Request, dbUrl?: string) {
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
        role: sessionData.role,
      };
    }
  }
  return null;
}

export default {
  async fetch(request: Request, env: Env, ctx: any): Promise<Response> {
    const url = new URL(request.url);

    // Handle OPTIONS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: corsHeaders(),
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

      const detectedKeys = Object.keys(env || {}).filter(k => k !== 'ASSETS');

      try {
        // 0. Database Schema Init / Self-Healing
        if (url.pathname === '/api/db/init' && (request.method === 'GET' || request.method === 'POST')) {
          if (!dbUrl) return errorResponse('DATABASE_URL is not configured', 503);
          const initRes = await ensureDatabaseSchema(dbUrl);
          return jsonResponse({
            status: initRes.success ? 'ok' : 'error',
            message: initRes.success ? 'Database schema initialized successfully' : initRes.error,
          }, initRes.success ? 200 : 500);
        }

        // 1. Health check
        if (url.pathname === '/api/health' && request.method === 'GET') {
          return jsonResponse({
            status: 'ok',
            dbConnected: isDbConnected(dbUrl),
            hasDbUrl: Boolean(dbUrl),
            detectedBindings: detectedKeys,
            provider: 'neon-postgresql',
            multiTenancy: true,
            runtime: 'cloudflare-workers',
          });
        }

        // Check dbUrl for operational endpoints
        if (!dbUrl) {
          return errorResponse(
            `DATABASE_URL is not configured in Cloudflare environment variables. (Detected variables: [${detectedKeys.join(', ')}])`, 
            503
          );
        }

        // 2. Authentication: Register
        if (url.pathname === '/api/auth/register' && request.method === 'POST') {
          const body = await request.json().catch(() => ({}));
          const { name, email, password, companyName } = body as any;
          if (!name || !email || !password) {
            return errorResponse('Name, email and password are required', 400);
          }
          const result = await registerUser(name, email, password, companyName, dbUrl);
          return jsonResponse(result, 201);
        }

        // 3. Authentication: Login
        if (url.pathname === '/api/auth/login' && request.method === 'POST') {
          const body = await request.json().catch(() => ({}));
          const { email, password } = body as any;
          if (!email || !password) {
            return errorResponse('Email and password are required', 400);
          }
          const result = await loginUser(email, password, dbUrl);
          return jsonResponse(result, 200);
        }

        // 4. Authentication: Validate current user session
        if (url.pathname === '/api/auth/me' && request.method === 'GET') {
          const authData = await resolveAuthUser(request, dbUrl);
          if (!authData) {
            return errorResponse('Not authenticated', 401);
          }
          return jsonResponse(authData);
        }

        // 5. Multi-tenancy / organizations
        if (url.pathname === '/api/tenants' && request.method === 'GET') {
          const authData = await resolveAuthUser(request, dbUrl);
          if (!authData) return errorResponse('Unauthorized', 401);

          const db = getDb(dbUrl);
          if (!db) return errorResponse('Database not available', 503);

          const memberships = await db.query.tenantMembers.findMany({
            where: eq(schema.tenantMembers.userId, authData.userId),
            with: { tenant: true },
          });
          return jsonResponse(memberships.map((m: any) => ({ ...m.tenant, role: m.role })));
        }

        // 6. Projects: List
        if (url.pathname === '/api/projects' && request.method === 'GET') {
          const db = getDb(dbUrl);
          if (!db) return errorResponse('Database not configured. Please set DATABASE_URL secret in Cloudflare.', 503);

          const authData = await resolveAuthUser(request, dbUrl);
          const userId = authData ? authData.userId : (request.headers.get('x-user-id') || 'default-user');

          const userProjects = await db.query.projects.findMany({
            where: eq(schema.projects.userId, userId),
            orderBy: [desc(schema.projects.createdAt)],
          });
          return jsonResponse(userProjects);
        }

        // 7. Projects: Create
        if (url.pathname === '/api/projects' && request.method === 'POST') {
          const db = getDb(dbUrl);
          if (!db) return errorResponse('Database not configured. Please set DATABASE_URL secret in Cloudflare.', 503);

          const authData = await resolveAuthUser(request, dbUrl);
          const userId = authData ? authData.userId : (request.headers.get('x-user-id') || 'default-user');
          const tenantId = authData?.tenantId || null;

          const body = await request.json().catch(() => ({}));
          const { name, connectionType, inputData, thumbnailSvg } = body as any;

          const newProject = await db.insert(schema.projects).values({
            tenantId,
            userId,
            name: name || 'پروژه اتصال سازه',
            connectionType: connectionType || 'beam-column',
            inputData,
            thumbnailSvg: thumbnailSvg || inputData?.thumbnailSvg || null,
          }).returning();

          return jsonResponse(newProject[0]);
        }

        // 8. Projects: Delete
        if (url.pathname.startsWith('/api/projects/') && request.method === 'DELETE') {
          const db = getDb(dbUrl);
          if (!db) return errorResponse('Database not configured. Please set DATABASE_URL secret in Cloudflare.', 503);

          const parts = url.pathname.split('/');
          const projectId = parseInt(parts[parts.length - 1]);
          if (isNaN(projectId)) return errorResponse('Invalid project ID', 400);

          await db.delete(schema.projects).where(eq(schema.projects.id, projectId));
          return jsonResponse({ success: true });
        }

        return errorResponse('API endpoint not found', 404);
      } catch (err: any) {
        console.error('Worker API error:', err);
        const detailedMsg = err?.cause?.message 
          ? `${err.message} (${err.cause.message})`
          : (err?.message || 'Internal server error');
        return errorResponse(detailedMsg, 500);
      }
    }

    // Default: serve static SPA assets from dist directory via ASSETS binding
    if (env.ASSETS && typeof env.ASSETS.fetch === 'function') {
      return env.ASSETS.fetch(request);
    }
    return new Response('Asset not found', { status: 404 });
  },
};
