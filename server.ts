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

  // 3.5 CRM & Engineering Dossiers Routes (مدیریت کارفرمایان و پرونده‌های مهندسی)
  app.get('/api/clients', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      const tenantId = authData.tenantId || 1;
      const tenantClients = await db.query.clients.findMany({
        where: eq(schema.clients.tenantId, tenantId),
        orderBy: [desc(schema.clients.createdAt)],
      });
      res.json(tenantClients);
    } catch (err) {
      console.error('Failed to fetch clients:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  app.post('/api/clients', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      if (authData.role === 'viewer') {
        return res.status(403).json({ error: 'Forbidden: Viewers cannot create clients' });
      }

      const tenantId = authData.tenantId || 1;
      const { name, company, nationalId, contactPerson, phone, email, address, category, notes } = req.body;
      if (!name || typeof name !== 'string') {
        return res.status(400).json({ error: 'نام کارفرما الزامی است.' });
      }

      const [newClient] = await db.insert(schema.clients).values({
        tenantId,
        name: name.trim(),
        company: company?.trim() || null,
        nationalId: nationalId?.trim() || null,
        contactPerson: contactPerson?.trim() || null,
        phone: phone?.trim() || null,
        email: email?.trim() || null,
        address: address?.trim() || null,
        category: category || 'developer',
        status: 'active',
        notes: notes?.trim() || null,
      }).returning();

      res.status(201).json({ success: true, client: newClient });
    } catch (err) {
      console.error('Failed to create client:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  app.put('/api/clients/:id', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      if (authData.role === 'viewer') {
        return res.status(403).json({ error: 'Forbidden' });
      }

      const clientId = parseInt(req.params.id);
      if (isNaN(clientId)) return res.status(400).json({ error: 'Invalid client ID' });

      const tenantId = authData.tenantId || 1;
      const { name, company, nationalId, contactPerson, phone, email, address, category, status, notes } = req.body;

      const [updatedClient] = await db.update(schema.clients)
        .set({
          name: name ? name.trim() : undefined,
          company: company !== undefined ? (company ? company.trim() : null) : undefined,
          nationalId: nationalId !== undefined ? (nationalId ? nationalId.trim() : null) : undefined,
          contactPerson: contactPerson !== undefined ? (contactPerson ? contactPerson.trim() : null) : undefined,
          phone: phone !== undefined ? (phone ? phone.trim() : null) : undefined,
          email: email !== undefined ? (email ? email.trim() : null) : undefined,
          address: address !== undefined ? (address ? address.trim() : null) : undefined,
          category: category || undefined,
          status: status || undefined,
          notes: notes !== undefined ? (notes ? notes.trim() : null) : undefined,
          updatedAt: new Date(),
        })
        .where(and(eq(schema.clients.id, clientId), eq(schema.clients.tenantId, tenantId)))
        .returning();

      if (!updatedClient) {
        return res.status(404).json({ error: 'کارفرما یافت نشد.' });
      }

      res.json({ success: true, client: updatedClient });
    } catch (err) {
      console.error('Failed to update client:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  app.delete('/api/clients/:id', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      if (authData.role !== 'owner' && authData.role !== 'admin') {
        return res.status(403).json({ error: 'تنها مدیران دفتر فنی اجازه حذف کارفرما را دارند.' });
      }

      const clientId = parseInt(req.params.id);
      if (isNaN(clientId)) return res.status(400).json({ error: 'Invalid client ID' });

      const tenantId = authData.tenantId || 1;
      await db.delete(schema.clients)
        .where(and(eq(schema.clients.id, clientId), eq(schema.clients.tenantId, tenantId)));

      res.json({ success: true, message: 'کارفرما حذف شد.' });
    } catch (err) {
      console.error('Failed to delete client:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  // Dossiers endpoints
  app.get('/api/dossiers', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      const tenantId = authData.tenantId || 1;
      const tenantDossiers = await db.query.dossiers.findMany({
        where: eq(schema.dossiers.tenantId, tenantId),
        with: {
          client: true,
        },
        orderBy: [desc(schema.dossiers.createdAt)],
      });
      res.json(tenantDossiers);
    } catch (err) {
      console.error('Failed to fetch dossiers:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  app.post('/api/dossiers', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      if (authData.role === 'viewer') {
        return res.status(403).json({ error: 'Forbidden' });
      }

      const tenantId = authData.tenantId || 1;
      const {
        dossierNumber,
        title,
        clientId,
        structuralSystem,
        location,
        storiesCount,
        totalAreaSqm,
        estimatedTonnage,
        contractValue,
        currency,
        status,
        deadline,
        notes,
      } = req.body;

      if (!dossierNumber || !title) {
        return res.status(400).json({ error: 'شماره پرونده و عنوان پروژه الزامی است.' });
      }

      const [newDossier] = await db.insert(schema.dossiers).values({
        tenantId,
        clientId: clientId ? parseInt(clientId) : null,
        dossierNumber: dossierNumber.trim(),
        title: title.trim(),
        structuralSystem: structuralSystem?.trim() || 'قاب خمشی ویژه + مهاربند همگرا',
        location: location?.trim() || null,
        storiesCount: storiesCount ? parseInt(storiesCount) : 1,
        totalAreaSqm: totalAreaSqm ? parseInt(totalAreaSqm) : null,
        estimatedTonnage: estimatedTonnage ? parseInt(estimatedTonnage) : null,
        contractValue: contractValue ? String(contractValue) : null,
        currency: currency || 'IRR',
        status: status || 'in_progress',
        assignedEngineerId: authData.userId,
        deadline: deadline ? new Date(deadline) : null,
        notes: notes?.trim() || null,
      }).returning();

      res.status(201).json({ success: true, dossier: newDossier });
    } catch (err) {
      console.error('Failed to create dossier:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  app.put('/api/dossiers/:id', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      if (authData.role === 'viewer') {
        return res.status(403).json({ error: 'Forbidden' });
      }

      const dossierId = parseInt(req.params.id);
      if (isNaN(dossierId)) return res.status(400).json({ error: 'Invalid dossier ID' });

      const tenantId = authData.tenantId || 1;
      const {
        dossierNumber,
        title,
        clientId,
        structuralSystem,
        location,
        storiesCount,
        totalAreaSqm,
        estimatedTonnage,
        contractValue,
        currency,
        status,
        deadline,
        notes,
      } = req.body;

      const [updated] = await db.update(schema.dossiers)
        .set({
          dossierNumber: dossierNumber ? dossierNumber.trim() : undefined,
          title: title ? title.trim() : undefined,
          clientId: clientId !== undefined ? (clientId ? parseInt(clientId) : null) : undefined,
          structuralSystem: structuralSystem ? structuralSystem.trim() : undefined,
          location: location !== undefined ? (location ? location.trim() : null) : undefined,
          storiesCount: storiesCount ? parseInt(storiesCount) : undefined,
          totalAreaSqm: totalAreaSqm !== undefined ? (totalAreaSqm ? parseInt(totalAreaSqm) : null) : undefined,
          estimatedTonnage: estimatedTonnage !== undefined ? (estimatedTonnage ? parseInt(estimatedTonnage) : null) : undefined,
          contractValue: contractValue !== undefined ? String(contractValue) : undefined,
          currency: currency || undefined,
          status: status || undefined,
          deadline: deadline ? new Date(deadline) : undefined,
          notes: notes !== undefined ? (notes ? notes.trim() : null) : undefined,
          updatedAt: new Date(),
        })
        .where(and(eq(schema.dossiers.id, dossierId), eq(schema.dossiers.tenantId, tenantId)))
        .returning();

      if (!updated) {
        return res.status(404).json({ error: 'پرونده فنی یافت نشد.' });
      }

      res.json({ success: true, dossier: updated });
    } catch (err) {
      console.error('Failed to update dossier:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  app.delete('/api/dossiers/:id', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      if (authData.role !== 'owner' && authData.role !== 'admin') {
        return res.status(403).json({ error: 'تنها مدیران دفتر فنی اجازه حذف پرونده را دارند.' });
      }

      const dossierId = parseInt(req.params.id);
      if (isNaN(dossierId)) return res.status(400).json({ error: 'Invalid dossier ID' });

      const tenantId = authData.tenantId || 1;
      await db.delete(schema.dossiers)
        .where(and(eq(schema.dossiers.id, dossierId), eq(schema.dossiers.tenantId, tenantId)));

      res.json({ success: true, message: 'پرونده فنی حذف شد.' });
    } catch (err) {
      console.error('Failed to delete dossier:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  // 3.6 Steel Workshop Inventory Routes (انبار مصالح، ردیابی ذوب، حواله‌ها و مدیریت موجودی فولاد)
  app.get('/api/inventory/items', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      const tenantId = authData.tenantId || 1;
      let items = await db.query.inventoryItems.findMany({
        where: eq(schema.inventoryItems.tenantId, tenantId),
        orderBy: [desc(schema.inventoryItems.updatedAt)],
      });

      // Auto-seed initial standard steel items for tenant if empty
      if (items.length === 0) {
        const seedItems = [
          {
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
          },
          {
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
          },
          {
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
          },
          {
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
          },
          {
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
          },
          {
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
          },
        ];

        for (const item of seedItems) {
          await db.insert(schema.inventoryItems).values(item);
        }

        items = await db.query.inventoryItems.findMany({
          where: eq(schema.inventoryItems.tenantId, tenantId),
          orderBy: [desc(schema.inventoryItems.updatedAt)],
        });
      }

      res.json(items);
    } catch (err) {
      console.error('Failed to fetch inventory items:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  app.post('/api/inventory/items', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      if (authData.role === 'viewer') {
        return res.status(403).json({ error: 'کاربران مشاهده‌گر دسترسی ثبت کالای جدید در انبار را ندارند.' });
      }

      const tenantId = authData.tenantId || 1;
      const {
        category,
        itemCode,
        name,
        specification,
        unit,
        quantity,
        reservedQuantity,
        minStockLevel,
        unitCost,
        heatNumber,
        millCertificateNo,
        location,
        supplier,
        status,
        notes,
      } = req.body;

      if (!itemCode || !name || !category) {
        return res.status(400).json({ error: 'کد کالا، نام و دسته‌بندی اقلام الزامی است.' });
      }

      const [newItem] = await db.insert(schema.inventoryItems).values({
        tenantId,
        category: category.trim(),
        itemCode: itemCode.trim().toUpperCase(),
        name: name.trim(),
        specification: specification?.trim() || null,
        unit: unit || 'kg',
        quantity: quantity !== undefined ? Math.max(0, parseInt(quantity)) : 0,
        reservedQuantity: reservedQuantity !== undefined ? Math.max(0, parseInt(reservedQuantity)) : 0,
        minStockLevel: minStockLevel !== undefined ? Math.max(0, parseInt(minStockLevel)) : 10,
        unitCost: unitCost ? String(unitCost) : null,
        heatNumber: heatNumber?.trim() || null,
        millCertificateNo: millCertificateNo?.trim() || null,
        location: location?.trim() || null,
        supplier: supplier?.trim() || null,
        status: status || 'in_stock',
        notes: notes?.trim() || null,
      }).returning();

      // Log initial receipt transaction if quantity > 0
      if (newItem.quantity > 0) {
        await db.insert(schema.inventoryTransactions).values({
          tenantId,
          itemId: newItem.id,
          type: 'receipt',
          quantity: newItem.quantity,
          referenceNo: `INITIAL-${newItem.itemCode}`,
          performedBy: authData.userId,
          notes: 'موجودی اولیه ثبت شده در زمان تعریف کالا در انبار',
        });
      }

      res.status(201).json({ success: true, item: newItem });
    } catch (err) {
      console.error('Failed to create inventory item:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  app.put('/api/inventory/items/:id', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      if (authData.role === 'viewer') {
        return res.status(403).json({ error: 'Forbidden' });
      }

      const itemId = parseInt(req.params.id);
      if (isNaN(itemId)) return res.status(400).json({ error: 'شناسه کالای نامعتبر' });

      const tenantId = authData.tenantId || 1;
      const {
        category,
        itemCode,
        name,
        specification,
        unit,
        quantity,
        reservedQuantity,
        minStockLevel,
        unitCost,
        heatNumber,
        millCertificateNo,
        location,
        supplier,
        status,
        notes,
      } = req.body;

      const [updated] = await db.update(schema.inventoryItems)
        .set({
          category: category ? category.trim() : undefined,
          itemCode: itemCode ? itemCode.trim().toUpperCase() : undefined,
          name: name ? name.trim() : undefined,
          specification: specification !== undefined ? (specification ? specification.trim() : null) : undefined,
          unit: unit || undefined,
          quantity: quantity !== undefined ? Math.max(0, parseInt(quantity)) : undefined,
          reservedQuantity: reservedQuantity !== undefined ? Math.max(0, parseInt(reservedQuantity)) : undefined,
          minStockLevel: minStockLevel !== undefined ? Math.max(0, parseInt(minStockLevel)) : undefined,
          unitCost: unitCost !== undefined ? String(unitCost) : undefined,
          heatNumber: heatNumber !== undefined ? (heatNumber ? heatNumber.trim() : null) : undefined,
          millCertificateNo: millCertificateNo !== undefined ? (millCertificateNo ? millCertificateNo.trim() : null) : undefined,
          location: location !== undefined ? (location ? location.trim() : null) : undefined,
          supplier: supplier !== undefined ? (supplier ? supplier.trim() : null) : undefined,
          status: status || undefined,
          notes: notes !== undefined ? (notes ? notes.trim() : null) : undefined,
          updatedAt: new Date(),
        })
        .where(and(eq(schema.inventoryItems.id, itemId), eq(schema.inventoryItems.tenantId, tenantId)))
        .returning();

      if (!updated) {
        return res.status(404).json({ error: 'کالای انبار یافت نشد.' });
      }

      res.json({ success: true, item: updated });
    } catch (err) {
      console.error('Failed to update inventory item:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  app.delete('/api/inventory/items/:id', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      if (authData.role !== 'owner' && authData.role !== 'admin') {
        return res.status(403).json({ error: 'تنها مدیران سازمان اجازه حذف اقلام انبار را دارند.' });
      }

      const itemId = parseInt(req.params.id);
      if (isNaN(itemId)) return res.status(400).json({ error: 'شناسه کالای نامعتبر' });

      const tenantId = authData.tenantId || 1;
      await db.delete(schema.inventoryItems)
        .where(and(eq(schema.inventoryItems.id, itemId), eq(schema.inventoryItems.tenantId, tenantId)));

      res.json({ success: true, message: 'کالا از انبار کارگاه حذف شد.' });
    } catch (err) {
      console.error('Failed to delete inventory item:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  // Transactions (ورود به انبار، حواله خروج به خط مونتاژ، انبارگردانی)
  app.get('/api/inventory/transactions', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      const tenantId = authData.tenantId || 1;
      const trans = await db.query.inventoryTransactions.findMany({
        where: eq(schema.inventoryTransactions.tenantId, tenantId),
        with: {
          item: true,
          dossier: true,
          operator: true,
        },
        orderBy: [desc(schema.inventoryTransactions.createdAt)],
      });
      res.json(trans);
    } catch (err) {
      console.error('Failed to fetch inventory transactions:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  app.post('/api/inventory/transactions', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      if (authData.role === 'viewer') {
        return res.status(403).json({ error: 'Forbidden' });
      }

      const tenantId = authData.tenantId || 1;
      const {
        itemId,
        dossierId,
        type, // 'receipt' | 'issue' | 'adjustment' | 'return'
        quantity,
        referenceNo,
        notes,
      } = req.body;

      if (!itemId || !type || !quantity || quantity <= 0) {
        return res.status(400).json({ error: 'شناسه کالا، نوع تراکنش و تعداد مثبت الزامی است.' });
      }

      const targetItem = await db.query.inventoryItems.findFirst({
        where: and(eq(schema.inventoryItems.id, parseInt(itemId)), eq(schema.inventoryItems.tenantId, tenantId)),
      });

      if (!targetItem) {
        return res.status(404).json({ error: 'کالای مدنظر در انبار این سازمان یافت نشد.' });
      }

      let newQty = targetItem.quantity;
      let newReserved = targetItem.reservedQuantity;

      if (type === 'receipt') {
        newQty += parseInt(quantity);
      } else if (type === 'issue') {
        if (targetItem.quantity < parseInt(quantity)) {
          return res.status(400).json({ error: `کسری موجودی انبار: موجودی فعلی ${targetItem.quantity} ${targetItem.unit} می‌باشد و نمی‌توان ${quantity} ${targetItem.unit} حواله صادر نمود.` });
        }
        newQty -= parseInt(quantity);
        if (dossierId && newReserved >= parseInt(quantity)) {
          newReserved -= parseInt(quantity);
        }
      } else if (type === 'return') {
        newQty += parseInt(quantity);
      } else if (type === 'adjustment') {
        newQty = parseInt(quantity);
      }

      // Update item status automatically
      let newStatus = targetItem.status;
      if (newQty <= 0) {
        newStatus = 'out_of_stock';
      } else if (newQty <= targetItem.minStockLevel) {
        newStatus = 'low_stock';
      } else {
        newStatus = 'in_stock';
      }

      // Update item in db
      await db.update(schema.inventoryItems)
        .set({
          quantity: newQty,
          reservedQuantity: newReserved,
          status: newStatus,
          updatedAt: new Date(),
        })
        .where(eq(schema.inventoryItems.id, targetItem.id));

      // Record transaction
      const [newTrans] = await db.insert(schema.inventoryTransactions).values({
        tenantId,
        itemId: targetItem.id,
        dossierId: dossierId ? parseInt(dossierId) : null,
        type,
        quantity: parseInt(quantity),
        referenceNo: referenceNo?.trim() || null,
        performedBy: authData.userId,
        notes: notes?.trim() || null,
      }).returning();

      res.status(201).json({ success: true, transaction: newTrans, item: { ...targetItem, quantity: newQty, reservedQuantity: newReserved, status: newStatus } });
    } catch (err) {
      console.error('Failed to create inventory transaction:', err);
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
