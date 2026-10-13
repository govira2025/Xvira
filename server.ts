import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { getDb, isDbConnected, ensureDatabaseSchema, schema } from './src/db/index.ts';
import { registerUser, loginUser, validateSession, revokeSession, cleanupExpiredSessions } from './src/db/auth.ts';
import { registerVerificationRecord, revokeVerificationRecord, lookupVerificationRecord, generateDigitalVerificationStamp } from './src/core/security/digitalStamp.ts';
import { eq, desc, and, or } from 'drizzle-orm';
import dotenv from 'dotenv';
import {
  getCorsOrigin,
  getCorsHeaders,
  canCreateProject,
  canDeleteProject,
  canAccessProject,
  CreateProjectSchema,
  sanitizeClientError,
  AuthContext,
} from './src/utils/security.ts';

dotenv.config();

const PORT = 3000;

async function startServer() {
  const app = express();

  // Strict Request Body Size Limits (max 2MB JSON to prevent DoS)
  app.use(express.json({ limit: '2mb' }));

  // Strict CORS Middleware: no arbitrary reflection of unknown origins
  app.use((req, res, next) => {
    const origin = req.headers.origin as string | undefined;
    const corsHeaders = getCorsHeaders(origin, process.env.ALLOWED_ORIGINS);

    for (const [key, value] of Object.entries(corsHeaders)) {
      res.setHeader(key, value);
    }

    if (req.method === 'OPTIONS') {
      return res.status(204).end();
    }
    next();
  });

  // Helper to resolve session or authenticated user
  async function resolveAuthUser(req: any): Promise<AuthContext | null> {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const sessionData = await validateSession(token);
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

  // 0. Database Schema Init / Self-Healing (Protected)
  app.all('/api/db/init', async (req, res) => {
    const isProduction = process.env.NODE_ENV === 'production';
    const adminSecret = process.env.DB_ADMIN_SECRET || process.env.ADMIN_SECRET;
    const providedSecret = req.headers['x-admin-secret'];

    if (isProduction && (!adminSecret || providedSecret !== adminSecret)) {
      return res.status(403).json({
        error: 'Direct schema initialization over HTTP is restricted in production.',
      });
    }

    try {
      const initResult = await ensureDatabaseSchema();
      res.json({
        status: initResult.success ? 'ok' : 'error',
        message: initResult.success ? 'Database schema initialized successfully' : initResult.error,
      });
    } catch (err: any) {
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  // 1. Health & Status
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      dbConnected: isDbConnected(),
      provider: 'neon-postgresql',
      multiTenancy: true,
      rbacSupported: true,
    });
  });

  // 2. Authentication Routes
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { name, email, password, companyName } = req.body;
      if (!name || !email || !password) {
        return res.status(400).json({ error: 'Name, email and password are required' });
      }
      const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || undefined;
      const userAgent = req.headers['user-agent'] || undefined;
      const result = await registerUser(name, email, password, companyName, undefined, ip, userAgent);
      res.status(201).json(result);
    } catch (err: any) {
      console.error('Registration error:', err);
      res.status(400).json({ error: sanitizeClientError(err) });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
      }
      const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || undefined;
      const userAgent = req.headers['user-agent'] || undefined;
      const result = await loginUser(email, password, undefined, ip, userAgent);
      res.json(result);
    } catch (err: any) {
      console.error('Login error:', err);
      res.status(401).json({ error: sanitizeClientError(err) });
    }
  });

  app.post('/api/auth/logout', async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        await revokeSession(token);
      }
      res.json({ success: true, message: 'Logged out successfully' });
    } catch (err) {
      res.status(500).json({ error: 'Failed to logout' });
    }
  });

  app.get('/api/auth/me', async (req, res) => {
    try {
      const authData = await resolveAuthUser(req);
      if (!authData) {
        return res.status(401).json({ error: 'Not authenticated' });
      }
      res.json(authData);
    } catch (err) {
      res.status(500).json({ error: 'Failed to authenticate' });
    }
  });

  // 3. Multi-Tenancy Routes (سازمان‌ها و دفاتر فنی)
  app.get('/api/tenants', async (req, res) => {
    const authData = await resolveAuthUser(req);
    if (!authData) return res.status(401).json({ error: 'Unauthorized' });

    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const memberships = await db.query.tenantMembers.findMany({
        where: eq(schema.tenantMembers.userId, authData.userId),
        with: {
          tenant: true,
        },
      });
      res.json(memberships.map(m => ({ ...m.tenant, role: m.role })));
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch organizations' });
    }
  });

  // 4. Projects Routes (پروژه‌ها و محاسبات سازه)
  app.get('/api/projects', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not configured. Please provide DATABASE_URL.' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) {
        return res.status(401).json({ error: 'Authentication required. Please log in.' });
      }

      // Secure tenant isolation:
      // If user has a tenantId, they see projects belonging to their tenant or owned by them under this tenant
      // Otherwise they only see their own personal projects (where tenantId is null or matches)
      const userProjects = await db.query.projects.findMany({
        where: authData.tenantId
          ? eq(schema.projects.tenantId, authData.tenantId)
          : and(eq(schema.projects.userId, authData.userId), or(eq(schema.projects.tenantId, 0), eq(schema.projects.userId, authData.userId))),
        orderBy: [desc(schema.projects.createdAt)],
      });
      res.json(userProjects);
    } catch (error) {
      console.error('Failed to fetch projects from database:', error);
      res.status(500).json({ error: sanitizeClientError(error) });
    }
  });

  app.post('/api/projects', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not configured. Please provide DATABASE_URL.' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) {
        return res.status(401).json({ error: 'Authentication required. Please log in.' });
      }

      // RBAC check: Viewers cannot create projects
      if (!canCreateProject(authData.role)) {
        return res.status(403).json({ error: 'Forbidden: Insufficient permissions to create projects' });
      }

      // Validate payload with Zod (including SVG limit & JSON limit)
      const parseResult = CreateProjectSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({
          error: 'Validation failed',
          details: parseResult.error.flatten().fieldErrors,
        });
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
        calculationVersion: (req.body?.calculationVersion as string) || 'v1.0.0',
        standardEdition: (req.body?.standardEdition as string) || 'AISC 360-22 / Iran National Code 10 (1401)',
      }).returning();

      res.status(201).json(newProject[0]);
    } catch (error) {
      console.error('Failed to save project:', error);
      res.status(500).json({ error: sanitizeClientError(error) });
    }
  });

  app.delete('/api/projects/:id', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not configured. Please provide DATABASE_URL.' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) {
        return res.status(401).json({ error: 'Authentication required. Please log in.' });
      }

      const projectId = parseInt(req.params.id);
      if (isNaN(projectId)) {
        return res.status(400).json({ error: 'Invalid project ID' });
      }

      // Check existence and verify tenant isolation / RBAC
      const existingProject = await db.query.projects.findFirst({
        where: eq(schema.projects.id, projectId),
      });

      if (!existingProject) {
        return res.status(404).json({ error: 'Project not found' });
      }

      // Cross-tenant protection: If user belongs to Tenant A, they cannot touch Tenant B's project
      if (authData.tenantId && existingProject.tenantId && authData.tenantId !== existingProject.tenantId) {
        return res.status(403).json({ error: 'Forbidden: Access denied to other tenant resources' });
      }

      // Check RBAC deletion rights (viewers/reviewers rejected; owner/admin allowed; author allowed)
      if (!canDeleteProject(authData, existingProject)) {
        return res.status(403).json({ error: 'Forbidden: You do not have permission to delete this project' });
      }

      // Atomic delete with ownership and tenant verification
      const deleteCondition = authData.role === 'admin' || authData.role === 'owner'
        ? authData.tenantId
          ? and(eq(schema.projects.id, projectId), eq(schema.projects.tenantId, authData.tenantId))
          : and(eq(schema.projects.id, projectId), eq(schema.projects.userId, authData.userId))
        : and(eq(schema.projects.id, projectId), eq(schema.projects.userId, authData.userId));

      const deletedRows = await db.delete(schema.projects).where(deleteCondition).returning();

      if (!deletedRows || deletedRows.length === 0) {
        return res.status(403).json({ error: 'Forbidden: Project could not be deleted' });
      }

      res.json({ success: true, message: 'Project deleted successfully' });
    } catch (error) {
      console.error('Failed to delete project:', error);
      res.status(500).json({ error: sanitizeClientError(error) });
    }
  });

  // 5. Digital Verification Record & Revocation Routes
  app.get('/api/verify', async (req: any, res: any) => {
    try {
      const hash = req.query.hash as string;
      if (!hash) {
        return res.status(400).json({ error: 'Missing verification hash parameter' });
      }

      const record = lookupVerificationRecord(hash);
      if (!record) {
        return res.status(404).json({
          status: 'NOT_FOUND',
          isVerified: false,
          message: 'No official verification record found for this hash. Review required.'
        });
      }

      if (record.isRevoked) {
        return res.status(410).json({
          status: 'REVOKED',
          isVerified: false,
          revocationReason: record.revocationReason,
          message: 'This engineering calculation verification stamp has been formally revoked.'
        });
      }

      res.json({
        status: record.workflowState === 'APPROVED' ? 'APPROVED & SAFE' : 'REVIEW REQUIRED',
        isVerified: record.workflowState === 'APPROVED' && record.isSafe,
        workflowState: record.workflowState,
        maxDCR: record.maxDCR,
        issuedAt: record.issuedAt,
        designer: record.designerName,
        checker: record.checkerName,
        verificationHash: record.verificationHash
      });
    } catch (err) {
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  app.post('/api/verify/revoke', async (req: any, res: any) => {
    try {
      const authData = await resolveAuthUser(req);
      if (!authData) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      // Only owner, admin, or reviewer can revoke calculations
      if (authData.role !== 'owner' && authData.role !== 'admin' && authData.role !== 'reviewer') {
        return res.status(403).json({ error: 'Forbidden: Insufficient permissions to revoke calculations' });
      }

      const { hash, reason } = req.body;
      if (!hash || !reason) {
        return res.status(400).json({ error: 'Verification hash and revocation reason are required' });
      }

      const success = revokeVerificationRecord(hash, reason);
      if (!success) {
        return res.status(404).json({ error: 'Record not found to revoke' });
      }

      res.json({ success: true, message: `Verification stamp ${hash} has been revoked successfully` });
    } catch (err) {
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });

  server.on('error', (err: any) => {
    if (err.code === 'EADDRINUSE') {
      console.warn(`Port ${PORT} in use, gracefully waiting or restarting...`);
    } else {
      console.error('Server error:', err);
    }
  });

  process.on('SIGTERM', () => {
    server.close();
  });
  process.on('SIGINT', () => {
    server.close();
  });
}

startServer();
