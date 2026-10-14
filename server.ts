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

  // 3. Multi-Tenancy Routes (سازمان‌ها و مدیریت دفاتر فنی و کاربران زیرمجموعه)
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

  // Create new technical office / organization
  app.post('/api/tenants', async (req, res) => {
    const authData = await resolveAuthUser(req);
    if (!authData) return res.status(401).json({ error: 'Unauthorized' });

    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const { name, plan } = req.body;
      if (!name || typeof name !== 'string') {
        return res.status(400).json({ error: 'Organization name is required' });
      }

      const slug = name.trim().toLowerCase().replace(/[^a-z0-9]/g, '-') + '-' + Math.floor(1000 + Math.random() * 9000);
      const [newTenant] = await db.insert(schema.tenants).values({
        name: name.trim(),
        slug,
        plan: plan || 'free',
        ownerId: authData.userId,
      }).returning();

      // Owner membership
      await db.insert(schema.tenantMembers).values({
        tenantId: newTenant.id,
        userId: authData.userId,
        role: 'owner',
      });

      res.status(201).json({ success: true, tenant: newTenant });
    } catch (err) {
      console.error('Failed to create tenant:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  // List members of a specific technical office
  app.get('/api/tenants/:id/members', async (req, res) => {
    const authData = await resolveAuthUser(req);
    if (!authData) return res.status(401).json({ error: 'Unauthorized' });

    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const tenantId = parseInt(req.params.id);
      if (isNaN(tenantId)) return res.status(400).json({ error: 'Invalid tenant ID' });

      // Verify caller is a member of this tenant
      const userMembership = await db.query.tenantMembers.findFirst({
        where: and(eq(schema.tenantMembers.tenantId, tenantId), eq(schema.tenantMembers.userId, authData.userId)),
      });
      if (!userMembership) {
        return res.status(403).json({ error: 'Forbidden: Access denied to this organization' });
      }

      const members = await db.query.tenantMembers.findMany({
        where: eq(schema.tenantMembers.tenantId, tenantId),
        with: {
          user: true,
        },
      });

      res.json(members.map(m => ({
        id: m.id,
        tenantId: m.tenantId,
        userId: m.userId,
        role: m.role,
        joinedAt: m.joinedAt,
        name: m.user?.name,
        email: m.user?.email,
        title: m.user?.title,
      })));
    } catch (err) {
      console.error('Failed to list tenant members:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  // Add/invite subordinate member to technical office (admin or owner only)
  app.post('/api/tenants/:id/members', async (req, res) => {
    const authData = await resolveAuthUser(req);
    if (!authData) return res.status(401).json({ error: 'Unauthorized' });

    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const tenantId = parseInt(req.params.id);
      if (isNaN(tenantId)) return res.status(400).json({ error: 'Invalid tenant ID' });

      // Verify caller has administrative privileges in this tenant
      const callerMembership = await db.query.tenantMembers.findFirst({
        where: and(eq(schema.tenantMembers.tenantId, tenantId), eq(schema.tenantMembers.userId, authData.userId)),
      });
      if (!callerMembership || (callerMembership.role !== 'owner' && callerMembership.role !== 'admin')) {
        return res.status(403).json({ error: 'Forbidden: Only office Owner or Admin can manage team members' });
      }

      const { email, role, name, title } = req.body;
      if (!email || typeof email !== 'string') {
        return res.status(400).json({ error: 'Email is required' });
      }

      const validRoles = ['admin', 'engineer', 'reviewer', 'viewer'];
      const memberRole = validRoles.includes(role) ? role : 'engineer';
      const normalizedEmail = email.trim().toLowerCase();

      // Find or create user
      let targetUser = await db.query.users.findFirst({
        where: eq(schema.users.email, normalizedEmail),
      });

      if (!targetUser) {
        const newUserId = `usr_${crypto.randomUUID()}`;
        const [createdUser] = await db.insert(schema.users).values({
          id: newUserId,
          name: name?.trim() || normalizedEmail.split('@')[0],
          email: normalizedEmail,
          role: memberRole,
          title: title?.trim() || (memberRole === 'reviewer' ? 'مهندس کنترل مضاعف' : 'مهندس محاسب سازه'),
        }).returning();
        targetUser = createdUser;
      }

      // Check if already a member of this tenant
      const existingMember = await db.query.tenantMembers.findFirst({
        where: and(eq(schema.tenantMembers.tenantId, tenantId), eq(schema.tenantMembers.userId, targetUser.id)),
      });
      if (existingMember) {
        return res.status(409).json({ error: 'کاربر در حال حاضر عضو این دفتر فنی / شرکت می‌باشد.' });
      }

      const [newMember] = await db.insert(schema.tenantMembers).values({
        tenantId,
        userId: targetUser.id,
        role: memberRole,
      }).returning();

      res.status(201).json({
        success: true,
        member: {
          id: newMember.id,
          userId: targetUser.id,
          name: targetUser.name,
          email: targetUser.email,
          role: newMember.role,
          title: targetUser.title,
          joinedAt: newMember.joinedAt,
        },
        message: 'کاربر با موفقیت به سازمان اضافه شد.'
      });
    } catch (err) {
      console.error('Failed to add tenant member:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  // Update subordinate member's role
  app.patch('/api/tenants/:id/members/:userId', async (req, res) => {
    const authData = await resolveAuthUser(req);
    if (!authData) return res.status(401).json({ error: 'Unauthorized' });

    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const tenantId = parseInt(req.params.id);
      const targetUserId = req.params.userId;
      if (isNaN(tenantId)) return res.status(400).json({ error: 'Invalid tenant ID' });

      // Verify caller is owner or admin
      const callerMembership = await db.query.tenantMembers.findFirst({
        where: and(eq(schema.tenantMembers.tenantId, tenantId), eq(schema.tenantMembers.userId, authData.userId)),
      });
      if (!callerMembership || (callerMembership.role !== 'owner' && callerMembership.role !== 'admin')) {
        return res.status(403).json({ error: 'Forbidden: Insufficient permissions to change member roles' });
      }

      const tenant = await db.query.tenants.findFirst({ where: eq(schema.tenants.id, tenantId) });
      if (tenant?.ownerId === targetUserId && callerMembership.role !== 'owner') {
        return res.status(403).json({ error: 'Forbidden: Cannot change role of organization owner' });
      }

      const { role } = req.body;
      const validRoles = ['admin', 'engineer', 'reviewer', 'viewer', 'owner'];
      if (!role || !validRoles.includes(role)) {
        return res.status(400).json({ error: `Invalid role. Must be one of: ${validRoles.join(', ')}` });
      }

      const updated = await db.update(schema.tenantMembers)
        .set({ role })
        .where(and(eq(schema.tenantMembers.tenantId, tenantId), eq(schema.tenantMembers.userId, targetUserId)))
        .returning();

      if (!updated || updated.length === 0) {
        return res.status(404).json({ error: 'Member not found in organization' });
      }

      res.json({ success: true, member: updated[0], message: 'نقش عضو سازمانی با موفقیت به‌روزرسانی شد.' });
    } catch (err) {
      console.error('Failed to update member role:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  // Remove member from technical office
  app.delete('/api/tenants/:id/members/:userId', async (req, res) => {
    const authData = await resolveAuthUser(req);
    if (!authData) return res.status(401).json({ error: 'Unauthorized' });

    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const tenantId = parseInt(req.params.id);
      const targetUserId = req.params.userId;
      if (isNaN(tenantId)) return res.status(400).json({ error: 'Invalid tenant ID' });

      // Verify caller is owner or admin
      const callerMembership = await db.query.tenantMembers.findFirst({
        where: and(eq(schema.tenantMembers.tenantId, tenantId), eq(schema.tenantMembers.userId, authData.userId)),
      });
      if (!callerMembership || (callerMembership.role !== 'owner' && callerMembership.role !== 'admin')) {
        return res.status(403).json({ error: 'Forbidden: Insufficient permissions to remove member' });
      }

      const tenant = await db.query.tenants.findFirst({ where: eq(schema.tenants.id, tenantId) });
      if (tenant?.ownerId === targetUserId) {
        return res.status(403).json({ error: 'Forbidden: Cannot remove the organization owner' });
      }

      const deleted = await db.delete(schema.tenantMembers)
        .where(and(eq(schema.tenantMembers.tenantId, tenantId), eq(schema.tenantMembers.userId, targetUserId)))
        .returning();

      if (!deleted || deleted.length === 0) {
        return res.status(404).json({ error: 'Member not found' });
      }

      res.json({ success: true, message: 'کاربر از سازمان حذف شد.' });
    } catch (err) {
      console.error('Failed to remove member:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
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

  // Formal Engineering Review Workflow Transition Endpoint (W-03 Implementation)
  app.put('/api/projects/:id/review', async (req: any, res: any) => {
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

      const existingProject = await db.query.projects.findFirst({
        where: eq(schema.projects.id, projectId),
      });

      if (!existingProject) {
        return res.status(404).json({ error: 'Project not found' });
      }

      if (authData.tenantId && existingProject.tenantId && authData.tenantId !== existingProject.tenantId) {
        return res.status(403).json({ error: 'Forbidden: Access denied to other organization resources' });
      }

      const { workflowState, reviewNotes, licenseNumber } = req.body;
      const validStates = ['DRAFT', 'CALCULATED', 'QA_REVIEW', 'PEER_REVIEW', 'APPROVED', 'REJECTED'];
      if (!workflowState || !validStates.includes(workflowState)) {
        return res.status(400).json({ error: `Invalid workflowState. Must be one of: ${validStates.join(', ')}` });
      }

      // RBAC Permission Gates:
      // - 'APPROVED' or 'REJECTED' requires 'owner', 'admin', or 'reviewer'
      // - Viewers have read-only access and cannot review
      if ((workflowState === 'APPROVED' || workflowState === 'REJECTED') &&
          authData.role !== 'owner' && authData.role !== 'admin' && authData.role !== 'reviewer') {
        return res.status(403).json({ error: 'Forbidden: Only designated Peer Reviewers or Admins can grant APPROVED/REJECTED state' });
      }
      if (authData.role === 'viewer') {
        return res.status(403).json({ error: 'Forbidden: Viewers cannot alter project verification lifecycle' });
      }

      // Update project input data with auditable review log
      const updatedInputData = {
        ...(typeof existingProject.inputData === 'object' && existingProject.inputData !== null ? existingProject.inputData : {}),
        workflowState,
        reviewNotes: reviewNotes || null,
        reviewedBy: {
          userId: authData.userId,
          email: authData.user?.email || authData.userId,
          role: authData.role,
          licenseNumber: licenseNumber || null,
          reviewedAt: new Date().toISOString()
        }
      };

      const updated = await db.update(schema.projects)
        .set({
          status: workflowState.toLowerCase(),
          inputData: updatedInputData,
          updatedAt: new Date()
        })
        .where(eq(schema.projects.id, projectId))
        .returning();

      // If workflowState is APPROVED, issue and persist official verification record (Audit C-04, C-05, C-06)
      let digitalStampData: any = null;
      if (workflowState === 'APPROVED') {
        const metadata = (existingProject.inputData as any)?.metadata || {
          projectName: existingProject.name,
          engineerName: authData.user?.name || 'Engineer',
          dossierNumber: 'ENG-2024',
          checkerName: authData.user?.name || 'Reviewer',
          checkerLicense: licenseNumber || 'REV-2024'
        };

        const stamp = generateDigitalVerificationStamp(
          metadata,
          (existingProject.inputData as any)?.calculationResult || null,
          new Date().toISOString().slice(0, 10),
          'APPROVED'
        );
        digitalStampData = stamp;

        // Register in active in-memory registry
        registerVerificationRecord({
          verificationHash: stamp.verificationHash,
          fullDigest: stamp.fullDigest,
          projectId,
          workflowState: 'APPROVED',
          isSafe: stamp.isSafe,
          maxDCR: stamp.maxDCR,
          issuedAt: stamp.timestamp,
          isRevoked: false,
          designerName: stamp.designer.name,
          designerLicense: stamp.designer.license,
          checkerName: stamp.checker.name,
          checkerLicense: stamp.checker.license
        });

        // Persist to Neon PostgreSQL database for permanent verification
        try {
          await db.insert(schema.verificationRecords).values({
            verificationHash: stamp.verificationHash,
            fullDigest: stamp.fullDigest,
            projectId,
            tenantId: existingProject.tenantId || null,
            workflowState: 'APPROVED',
            isSafe: stamp.isSafe,
            maxDcr: String(stamp.maxDCR),
            designerName: stamp.designer.name,
            designerLicense: stamp.designer.license,
            checkerName: stamp.checker.name,
            checkerLicense: stamp.checker.license,
            isRevoked: false,
          }).onConflictDoNothing();
        } catch (dbErr) {
          console.warn('Failed to insert verificationRecord in DB table:', dbErr);
        }
      }

      res.json({
        success: true,
        project: updated[0],
        stamp: digitalStampData,
        message: `Project status successfully updated to ${workflowState}`
      });
    } catch (error) {
      console.error('Failed to update project review workflow:', error);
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

  // 5. Digital Verification Record & Revocation Routes (Persistent & In-Memory - C-04 & C-05)
  app.get('/api/verify', async (req: any, res: any) => {
    try {
      const hash = req.query.hash as string;
      if (!hash) {
        return res.status(400).json({ error: 'Missing verification hash parameter' });
      }

      let record: any = null;

      // 1. Query persistent PostgreSQL DB first
      const db = getDb();
      if (db) {
        try {
          const dbRecord = await db.query.verificationRecords.findFirst({
            where: eq(schema.verificationRecords.verificationHash, hash),
          });
          if (dbRecord) {
            record = {
              verificationHash: dbRecord.verificationHash,
              fullDigest: dbRecord.fullDigest,
              projectId: dbRecord.projectId,
              workflowState: dbRecord.workflowState as any,
              isSafe: dbRecord.isSafe,
              maxDCR: parseFloat(dbRecord.maxDcr) || 0,
              issuedAt: dbRecord.issuedAt?.toISOString() || new Date().toISOString(),
              isRevoked: dbRecord.isRevoked,
              revocationReason: dbRecord.revocationReason || undefined,
              designerName: dbRecord.designerName,
              designerLicense: dbRecord.designerLicense || undefined,
              checkerName: dbRecord.checkerName || undefined,
              checkerLicense: dbRecord.checkerLicense || undefined,
            };
          }
        } catch (dbErr) {
          console.warn('DB query error in /api/verify:', dbErr);
        }
      }

      // 2. Fallback to server in-memory registry
      if (!record) {
        record = lookupVerificationRecord(hash);
      }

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
        status: record.workflowState === 'APPROVED' && record.isSafe ? 'APPROVED & SAFE' : 'REVIEW REQUIRED',
        isVerified: record.workflowState === 'APPROVED' && record.isSafe,
        workflowState: record.workflowState,
        maxDCR: record.maxDCR,
        issuedAt: record.issuedAt,
        designer: record.designerName,
        designerLicense: record.designerLicense,
        checker: record.checkerName,
        checkerLicense: record.checkerLicense,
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

      const db = getDb();
      let dbUpdated = false;
      if (db) {
        try {
          const resRows = await db.update(schema.verificationRecords)
            .set({
              isRevoked: true,
              revocationReason: reason,
              revokedAt: new Date(),
              workflowState: 'REJECTED'
            })
            .where(eq(schema.verificationRecords.verificationHash, hash))
            .returning();
          if (resRows && resRows.length > 0) dbUpdated = true;
        } catch (dbErr) {
          console.warn('DB update failed for revocation:', dbErr);
        }
      }

      const memUpdated = revokeVerificationRecord(hash, reason);
      if (!dbUpdated && !memUpdated) {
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
