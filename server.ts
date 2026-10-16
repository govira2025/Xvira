import express from 'express';
import path from 'path';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { getDb, isDbConnected, ensureDatabaseSchema, schema } from './src/db/index.ts';
import { registerUser, loginUser, validateSession, revokeSession, cleanupExpiredSessions } from './src/db/auth.ts';
import { registerVerificationRecord, revokeVerificationRecord, lookupVerificationRecord, generateDigitalVerificationStamp } from './src/core/security/digitalStamp.ts';
import { eq, desc, and, or, sql, gte } from 'drizzle-orm';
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

export async function createServerApp(includeVite: boolean = true) {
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
        const db = getDb();
        let activeTenant = sessionData.tenant;
        let activeRole = (sessionData.role as any) || 'engineer';

        // Check if client requested a specific tenant context via x-tenant-id header
        const requestedTenantHeader = req.headers['x-tenant-id'];
        if (requestedTenantHeader && db) {
          const reqTenantId = parseInt(requestedTenantHeader);
          if (!isNaN(reqTenantId)) {
            const specificMembership = await db.query.tenantMembers.findFirst({
              where: and(
                eq(schema.tenantMembers.userId, sessionData.user.id),
                eq(schema.tenantMembers.tenantId, reqTenantId)
              ),
              with: { tenant: true },
            });
            if (specificMembership && specificMembership.tenant) {
              activeTenant = specificMembership.tenant;
              activeRole = (specificMembership.role as any) || 'engineer';
            }
          }
        }

        return {
          userId: sessionData.user.id,
          user: sessionData.user,
          tenantId: activeTenant?.id || null,
          tenant: activeTenant,
          role: activeRole,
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

      // Composite Tenant Integrity: Verify clientId belongs to the current tenant
      let validatedClientId: number | null = null;
      if (clientId) {
        const parsedClientId = parseInt(clientId);
        if (!isNaN(parsedClientId)) {
          const clientBelongs = await db.query.clients.findFirst({
            where: and(
              eq(schema.clients.id, parsedClientId),
              eq(schema.clients.tenantId, tenantId)
            ),
          });
          if (!clientBelongs) {
            return res.status(403).json({ error: 'کارفرمای انتخاب‌شده متعلق به سازمان جاری نیست.' });
          }
          validatedClientId = parsedClientId;
        }
      }

      const [newDossier] = await db.insert(schema.dossiers).values({
        tenantId,
        clientId: validatedClientId,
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

      let validatedClientId: number | null | undefined = undefined;
      if (clientId !== undefined) {
        if (clientId) {
          const parsedClientId = parseInt(clientId);
          if (!isNaN(parsedClientId)) {
            const clientBelongs = await db.query.clients.findFirst({
              where: and(
                eq(schema.clients.id, parsedClientId),
                eq(schema.clients.tenantId, tenantId)
              ),
            });
            if (!clientBelongs) {
              return res.status(403).json({ error: 'کارفرمای انتخاب‌شده متعلق به سازمان جاری نیست.' });
            }
            validatedClientId = parsedClientId;
          }
        } else {
          validatedClientId = null;
        }
      }

      const [updated] = await db.update(schema.dossiers)
        .set({
          dossierNumber: dossierNumber ? dossierNumber.trim() : undefined,
          title: title ? title.trim() : undefined,
          clientId: validatedClientId,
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

      // Composite Tenant Integrity: Verify dossierId belongs to current tenant
      let validatedDossierId: number | null = null;
      if (dossierId) {
        const parsedDossierId = parseInt(dossierId);
        if (!isNaN(parsedDossierId)) {
          const dossierBelongs = await db.query.dossiers.findFirst({
            where: and(
              eq(schema.dossiers.id, parsedDossierId),
              eq(schema.dossiers.tenantId, tenantId)
            ),
          });
          if (!dossierBelongs) {
            return res.status(403).json({ error: 'پرونده فنی انتخاب‌شده متعلق به سازمان جاری نیست.' });
          }
          validatedDossierId = parsedDossierId;
        }
      }

      const parsedQty = parseInt(quantity);
      let updatedItem = targetItem;

      if (type === 'issue') {
        // Atomic conditional update preventing overdraft race condition (INV-01):
        // Only updates if quantity >= parsedQty. If concurrent requests occur, whichever request makes quantity < parsedQty updates 0 rows!
        const updatedItems = await db.update(schema.inventoryItems)
          .set({
            quantity: sql`${schema.inventoryItems.quantity} - ${parsedQty}`,
            reservedQuantity: sql`CASE WHEN ${schema.inventoryItems.reservedQuantity} >= ${parsedQty} THEN ${schema.inventoryItems.reservedQuantity} - ${parsedQty} ELSE ${schema.inventoryItems.reservedQuantity} END`,
            status: sql`CASE WHEN (${schema.inventoryItems.quantity} - ${parsedQty}) <= 0 THEN 'out_of_stock' WHEN (${schema.inventoryItems.quantity} - ${parsedQty}) <= ${schema.inventoryItems.minStockLevel} THEN 'low_stock' ELSE 'in_stock' END`,
            updatedAt: new Date(),
          })
          .where(and(
            eq(schema.inventoryItems.id, targetItem.id),
            eq(schema.inventoryItems.tenantId, tenantId),
            gte(schema.inventoryItems.quantity, parsedQty)
          ))
          .returning();

        if (!updatedItems || updatedItems.length === 0) {
          return res.status(400).json({
            error: `کسری موجودی انبار: موجودی فعلی کافی نیست یا توسط تراکنش هم‌زمان دیگری مصرف شده است.`
          });
        }
        updatedItem = updatedItems[0];
      } else if (type === 'receipt' || type === 'return') {
        const [atomicUpdated] = await db.update(schema.inventoryItems)
          .set({
            quantity: sql`${schema.inventoryItems.quantity} + ${parsedQty}`,
            status: sql`CASE WHEN (${schema.inventoryItems.quantity} + ${parsedQty}) <= ${schema.inventoryItems.minStockLevel} THEN 'low_stock' ELSE 'in_stock' END`,
            updatedAt: new Date(),
          })
          .where(and(
            eq(schema.inventoryItems.id, targetItem.id),
            eq(schema.inventoryItems.tenantId, tenantId)
          ))
          .returning();
        updatedItem = atomicUpdated;
      } else if (type === 'adjustment') {
        const [atomicUpdated] = await db.update(schema.inventoryItems)
          .set({
            quantity: parsedQty,
            status: parsedQty <= 0 ? 'out_of_stock' : (parsedQty <= targetItem.minStockLevel ? 'low_stock' : 'in_stock'),
            updatedAt: new Date(),
          })
          .where(and(
            eq(schema.inventoryItems.id, targetItem.id),
            eq(schema.inventoryItems.tenantId, tenantId)
          ))
          .returning();
        updatedItem = atomicUpdated;
      }

      // Record transaction
      const [newTrans] = await db.insert(schema.inventoryTransactions).values({
        tenantId,
        itemId: targetItem.id,
        dossierId: validatedDossierId,
        type,
        quantity: parseInt(quantity),
        referenceNo: referenceNo?.trim() || null,
        performedBy: authData.userId,
        notes: notes?.trim() || null,
      }).returning();

      res.status(201).json({ success: true, transaction: newTrans, item: updatedItem });
    } catch (err) {
      console.error('Failed to create inventory transaction:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  // 3.7 Shop Fabrication & Work Orders Routes (ردیابی ساخت، ایستگاه‌های کارگاهی و کارت‌های قطعه)
  app.get('/api/work-orders', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      const tenantId = authData.tenantId || 1;
      let orders = await db.query.workOrders.findMany({
        where: eq(schema.workOrders.tenantId, tenantId),
        with: {
          dossier: true,
        },
        orderBy: [desc(schema.workOrders.updatedAt)],
      });

      // Auto-seed initial work orders for tenant if empty
      if (orders.length === 0) {
        const seedOrders = [
          {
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
            targetDate: new Date(Date.now() + 5 * 86400000),
            notes: 'برش با دستگاه پلاسما CNC، کنترل زاویه پخ ۴۵ درجه جوش نفوذی کامل',
          },
          {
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
            targetDate: new Date(Date.now() - 2 * 86400000),
            notes: 'سوراخ استاندارد قطر ۲۷ برای پیچ‌های پرمقاومت M24 رده 10.9',
          },
          {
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
            targetDate: new Date(Date.now() + 8 * 86400000),
            notes: 'کنترل دقیق خیز منفی (Camber) و هم‌محوری خط مرکزی تیرها',
          },
          {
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
            targetDate: new Date(Date.now() + 12 * 86400000),
            notes: 'انجام پیش‌گرمایش ۱۰۰ درجه، جوش چندپاسه با الکترود E7018 و تست UT صد در صد',
          },
          {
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
            targetDate: new Date(Date.now() + 18 * 86400000),
            notes: 'ضخامت فیلم خشک DFT لایه اول حداقل ۶۰ میکرون',
          },
        ];

        for (const order of seedOrders) {
          await db.insert(schema.workOrders).values(order);
        }

        orders = await db.query.workOrders.findMany({
          where: eq(schema.workOrders.tenantId, tenantId),
          with: {
            dossier: true,
          },
          orderBy: [desc(schema.workOrders.updatedAt)],
        });
      }

      res.json(orders);
    } catch (err) {
      console.error('Failed to fetch work orders:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  app.post('/api/work-orders', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      if (authData.role === 'viewer') {
        return res.status(403).json({ error: 'کاربران مشاهده‌گر دسترسی ثبت دستور کار جدید ندارند.' });
      }

      const tenantId = authData.tenantId || 1;
      const {
        orderNumber,
        title,
        dossierId,
        station,
        priority,
        plannedWeightKg,
        completedWeightKg,
        partsCount,
        completedPartsCount,
        status,
        assignedLead,
        targetDate,
        notes,
      } = req.body;

      if (!orderNumber || !title) {
        return res.status(400).json({ error: 'شماره دستور کار و عنوان الزامی است.' });
      }

      // Composite Tenant Integrity: Verify dossierId belongs to current tenant
      let validatedDossierId: number | null = null;
      if (dossierId) {
        const parsedDossierId = parseInt(dossierId);
        if (!isNaN(parsedDossierId)) {
          const dossierBelongs = await db.query.dossiers.findFirst({
            where: and(
              eq(schema.dossiers.id, parsedDossierId),
              eq(schema.dossiers.tenantId, tenantId)
            ),
          });
          if (!dossierBelongs) {
            return res.status(403).json({ error: 'پرونده فنی انتخاب‌شده متعلق به این سازمان نیست.' });
          }
          validatedDossierId = parsedDossierId;
        }
      }

      const [newOrder] = await db.insert(schema.workOrders).values({
        tenantId,
        orderNumber: orderNumber.trim().toUpperCase(),
        title: title.trim(),
        dossierId: validatedDossierId,
        station: station || 'cutting',
        priority: priority || 'normal',
        plannedWeightKg: plannedWeightKg ? parseInt(plannedWeightKg) : 0,
        completedWeightKg: completedWeightKg ? parseInt(completedWeightKg) : 0,
        partsCount: partsCount ? parseInt(partsCount) : 1,
        completedPartsCount: completedPartsCount ? parseInt(completedPartsCount) : 0,
        status: status || 'pending',
        assignedLead: assignedLead?.trim() || null,
        targetDate: targetDate ? new Date(targetDate) : null,
        notes: notes?.trim() || null,
      }).returning();

      res.status(201).json({ success: true, workOrder: newOrder });
    } catch (err) {
      console.error('Failed to create work order:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  app.put('/api/work-orders/:id', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      if (authData.role === 'viewer') {
        return res.status(403).json({ error: 'Forbidden' });
      }

      const orderId = parseInt(req.params.id);
      if (isNaN(orderId)) return res.status(400).json({ error: 'شناسه دستور کار نامعتبر است.' });

      const tenantId = authData.tenantId || 1;
      const {
        orderNumber,
        title,
        dossierId,
        station,
        priority,
        plannedWeightKg,
        completedWeightKg,
        partsCount,
        completedPartsCount,
        status,
        assignedLead,
        targetDate,
        notes,
      } = req.body;

      const [updated] = await db.update(schema.workOrders)
        .set({
          orderNumber: orderNumber ? orderNumber.trim().toUpperCase() : undefined,
          title: title ? title.trim() : undefined,
          dossierId: dossierId !== undefined ? (dossierId ? parseInt(dossierId) : null) : undefined,
          station: station || undefined,
          priority: priority || undefined,
          plannedWeightKg: plannedWeightKg !== undefined ? parseInt(plannedWeightKg) : undefined,
          completedWeightKg: completedWeightKg !== undefined ? parseInt(completedWeightKg) : undefined,
          partsCount: partsCount !== undefined ? parseInt(partsCount) : undefined,
          completedPartsCount: completedPartsCount !== undefined ? parseInt(completedPartsCount) : undefined,
          status: status || undefined,
          assignedLead: assignedLead !== undefined ? (assignedLead ? assignedLead.trim() : null) : undefined,
          targetDate: targetDate ? new Date(targetDate) : undefined,
          notes: notes !== undefined ? (notes ? notes.trim() : null) : undefined,
          updatedAt: new Date(),
        })
        .where(and(eq(schema.workOrders.id, orderId), eq(schema.workOrders.tenantId, tenantId)))
        .returning();

      if (!updated) {
        return res.status(404).json({ error: 'دستور کار یافت نشد.' });
      }

      res.json({ success: true, workOrder: updated });
    } catch (err) {
      console.error('Failed to update work order:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  app.delete('/api/work-orders/:id', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      if (authData.role !== 'owner' && authData.role !== 'admin') {
        return res.status(403).json({ error: 'تنها مدیران کارخانه اجازه حذف دستور کار را دارند.' });
      }

      const orderId = parseInt(req.params.id);
      if (isNaN(orderId)) return res.status(400).json({ error: 'شناسه نامعتبر' });

      const tenantId = authData.tenantId || 1;
      await db.delete(schema.workOrders)
        .where(and(eq(schema.workOrders.id, orderId), eq(schema.workOrders.tenantId, tenantId)));

      res.json({ success: true, message: 'دستور کار حذف شد.' });
    } catch (err) {
      console.error('Failed to delete work order:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  // 3.8 Invoicing & Progress Claims Routes (صورت‌وضعیت‌های کارکرد ساخت و پیش‌فاکتورها)
  app.get('/api/invoices', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      const tenantId = authData.tenantId || 1;
      let invs = await db.query.invoices.findMany({
        where: eq(schema.invoices.tenantId, tenantId),
        with: {
          dossier: true,
          client: true,
        },
        orderBy: [desc(schema.invoices.updatedAt)],
      });

      // Auto-seed sample invoices for tenant if empty
      if (invs.length === 0) {
        const seedInvoices = [
          {
            tenantId,
            invoiceNumber: 'INV-1403-501',
            title: 'صورت‌وضعیت کارکرد موقت شماره ۱ - ساخت و مونتاژ اسکلت فلزی پروژه آسمان',
            type: 'progress_claim',
            totalAmount: '4250000000',
            currency: 'IRR',
            tonnageBilled: 85,
            status: 'approved',
            issueDate: new Date(Date.now() - 10 * 86400000),
            dueDate: new Date(Date.now() + 20 * 86400000),
            itemsList: [
              { desc: 'برش، سوراخ‌کاری و مونتاژ ستون‌های مقطع باکس با ورق St52', qty: 45, unit: 'ton', unitPrice: '28000000', total: '1260000000' },
              { desc: 'ساخت و جوشکاری نفوذی تیرهای صلب گیردار WUF-W با پلیت تقویتی', qty: 30, unit: 'ton', unitPrice: '31000000', total: '930000000' },
              { desc: 'سندبلاست درجه Sa2.5 و رنگ‌آمیزی اپوکسی دوجزئی زینک ریچ', qty: 1850, unit: 'sqm', unitPrice: '520000', total: '962000000' },
              { desc: 'تأمین و نصب پیچ‌های پرمقاومت اصطکاکی M24 رده 10.9', qty: 1800, unit: 'pcs', unitPrice: '220000', total: '396000000' },
            ],
            notes: 'تأییدیه کنترل کیفی NDT ناظر سازه پیوست گردیده است.',
          },
          {
            tenantId,
            invoiceNumber: 'PRO-1403-102',
            title: 'پیش‌فاکتور ساخت و نصب اتصالات پای‌ستون و اسکلت سوله کاسپین',
            type: 'proforma',
            totalAmount: '2800000000',
            currency: 'IRR',
            tonnageBilled: 60,
            status: 'submitted',
            issueDate: new Date(Date.now() - 3 * 86400000),
            dueDate: new Date(Date.now() + 15 * 86400000),
            itemsList: [
              { desc: 'ساخت و تحویل شابلون و انکربولت‌های فونداسیون F1554', qty: 48, unit: 'pcs', unitPrice: '4500000', total: '216000000' },
              { desc: 'ساخت بیس‌پلیت‌ها با ورق ضخامت ۳۰ میلی‌متر و لچکی‌ها', qty: 12, unit: 'ton', unitPrice: '32000000', total: '384000000' },
              { desc: 'ساخت قاب‌های شیبدار سوله دهانه ۳۶ متر', qty: 48, unit: 'ton', unitPrice: '29000000', total: '1392000000' },
            ],
            notes: 'پیش‌پرداخت ۵۰ درصد در زمان عقد قرارداد، الباقی بر اساس صورت‌وضعیت‌های کارکرد.',
          },
        ];

        for (const inv of seedInvoices) {
          await db.insert(schema.invoices).values(inv);
        }

        invs = await db.query.invoices.findMany({
          where: eq(schema.invoices.tenantId, tenantId),
          with: {
            dossier: true,
            client: true,
          },
          orderBy: [desc(schema.invoices.updatedAt)],
        });
      }

      res.json(invs);
    } catch (err) {
      console.error('Failed to fetch invoices:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  app.post('/api/invoices', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      if (authData.role === 'viewer') {
        return res.status(403).json({ error: 'Forbidden: Viewers cannot create invoices' });
      }

      const tenantId = authData.tenantId || 1;
      const {
        invoiceNumber,
        title,
        dossierId,
        clientId,
        type,
        totalAmount,
        currency,
        tonnageBilled,
        status,
        issueDate,
        dueDate,
        itemsList,
        notes,
      } = req.body;

      if (!invoiceNumber || !title || !totalAmount) {
        return res.status(400).json({ error: 'شماره فاکتور، عنوان و مبلغ کل الزامی است.' });
      }

      // Composite Tenant Integrity: Verify dossierId belongs to current tenant
      let validatedDossierId: number | null = null;
      if (dossierId) {
        const parsedDossierId = parseInt(dossierId);
        if (!isNaN(parsedDossierId)) {
          const dossierBelongs = await db.query.dossiers.findFirst({
            where: and(
              eq(schema.dossiers.id, parsedDossierId),
              eq(schema.dossiers.tenantId, tenantId)
            ),
          });
          if (!dossierBelongs) {
            return res.status(403).json({ error: 'پرونده فنی انتخاب‌شده متعلق به این سازمان نیست.' });
          }
          validatedDossierId = parsedDossierId;
        }
      }

      // Composite Tenant Integrity: Verify clientId belongs to current tenant
      let validatedClientId: number | null = null;
      if (clientId) {
        const parsedClientId = parseInt(clientId);
        if (!isNaN(parsedClientId)) {
          const clientBelongs = await db.query.clients.findFirst({
            where: and(
              eq(schema.clients.id, parsedClientId),
              eq(schema.clients.tenantId, tenantId)
            ),
          });
          if (!clientBelongs) {
            return res.status(403).json({ error: 'کارفرمای انتخاب‌شده متعلق به این سازمان نیست.' });
          }
          validatedClientId = parsedClientId;
        }
      }

      const [newInv] = await db.insert(schema.invoices).values({
        tenantId,
        invoiceNumber: invoiceNumber.trim().toUpperCase(),
        title: title.trim(),
        dossierId: validatedDossierId,
        clientId: validatedClientId,
        type: type || 'progress_claim',
        totalAmount: String(totalAmount),
        currency: currency || 'IRR',
        tonnageBilled: tonnageBilled ? parseInt(tonnageBilled) : 0,
        status: status || 'draft',
        issueDate: issueDate ? new Date(issueDate) : new Date(),
        dueDate: dueDate ? new Date(dueDate) : null,
        itemsList: itemsList || null,
        notes: notes?.trim() || null,
      }).returning();

      res.status(201).json({ success: true, invoice: newInv });
    } catch (err) {
      console.error('Failed to create invoice:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  app.put('/api/invoices/:id', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      if (authData.role === 'viewer') {
        return res.status(403).json({ error: 'Forbidden' });
      }

      const invoiceId = parseInt(req.params.id);
      if (isNaN(invoiceId)) return res.status(400).json({ error: 'شناسه نامعتبر صورت‌وضعیت' });

      const tenantId = authData.tenantId || 1;
      const {
        invoiceNumber,
        title,
        dossierId,
        clientId,
        type,
        totalAmount,
        currency,
        tonnageBilled,
        status,
        issueDate,
        dueDate,
        itemsList,
        notes,
      } = req.body;

      const [updated] = await db.update(schema.invoices)
        .set({
          invoiceNumber: invoiceNumber ? invoiceNumber.trim().toUpperCase() : undefined,
          title: title ? title.trim() : undefined,
          dossierId: dossierId !== undefined ? (dossierId ? parseInt(dossierId) : null) : undefined,
          clientId: clientId !== undefined ? (clientId ? parseInt(clientId) : null) : undefined,
          type: type || undefined,
          totalAmount: totalAmount !== undefined ? String(totalAmount) : undefined,
          currency: currency || undefined,
          tonnageBilled: tonnageBilled !== undefined ? parseInt(tonnageBilled) : undefined,
          status: status || undefined,
          issueDate: issueDate ? new Date(issueDate) : undefined,
          dueDate: dueDate ? new Date(dueDate) : undefined,
          itemsList: itemsList !== undefined ? itemsList : undefined,
          notes: notes !== undefined ? (notes ? notes.trim() : null) : undefined,
          updatedAt: new Date(),
        })
        .where(and(eq(schema.invoices.id, invoiceId), eq(schema.invoices.tenantId, tenantId)))
        .returning();

      if (!updated) {
        return res.status(404).json({ error: 'صورت‌وضعیت یافت نشد.' });
      }

      res.json({ success: true, invoice: updated });
    } catch (err) {
      console.error('Failed to update invoice:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  app.delete('/api/invoices/:id', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      if (authData.role !== 'owner' && authData.role !== 'admin') {
        return res.status(403).json({ error: 'تنها مدیران کارخانه اجازه حذف اسناد مالی را دارند.' });
      }

      const invoiceId = parseInt(req.params.id);
      if (isNaN(invoiceId)) return res.status(400).json({ error: 'شناسه نامعتبر' });

      const tenantId = authData.tenantId || 1;
      await db.delete(schema.invoices)
        .where(and(eq(schema.invoices.id, invoiceId), eq(schema.invoices.tenantId, tenantId)));

      res.json({ success: true, message: 'صورت‌وضعیت مالی با موفقیت حذف شد.' });
    } catch (err) {
      console.error('Failed to delete invoice:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  // 3.9 Site & Quality Inspections Routes (کنترل کیفیت، تست‌های غیرمخرب NDT و بازرسی نصب سازه)
  app.get('/api/inspections', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      const tenantId = authData.tenantId || 1;
      let records = await db.query.siteInspections.findMany({
        where: eq(schema.siteInspections.tenantId, tenantId),
        with: {
          dossier: true,
          workOrder: true,
        },
        orderBy: [desc(schema.siteInspections.updatedAt)],
      });

      // Auto-seed sample QA/QC inspection records for tenant if empty
      if (records.length === 0) {
        const seedInspections = [
          {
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
          },
          {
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
          },
          {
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
            reinspectionDate: new Date(Date.now() + 2 * 86400000),
            digitalHash: 'SHA256:88fa2901c27e8b91230bf91a82746193048201ef',
            notes: 'دستور آچارکشی مجدد با ترکمتر کالیبره صادر شد. پس از سفت‌کاری نهایی بازرسی مجدد الزامی است.',
          },
          {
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
          },
        ];

        for (const item of seedInspections) {
          await db.insert(schema.siteInspections).values(item);
        }

        records = await db.query.siteInspections.findMany({
          where: eq(schema.siteInspections.tenantId, tenantId),
          with: {
            dossier: true,
            workOrder: true,
          },
          orderBy: [desc(schema.siteInspections.updatedAt)],
        });
      }

      res.json(records);
    } catch (err) {
      console.error('Failed to fetch site inspections:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  app.post('/api/inspections', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      if (authData.role === 'viewer') {
        return res.status(403).json({ error: 'Forbidden: Viewers cannot create inspection reports' });
      }

      const tenantId = authData.tenantId || 1;
      const {
        inspectionNumber,
        title,
        dossierId,
        workOrderId,
        inspectionType,
        location,
        inspectorName,
        inspectorOrg,
        licenseNumber,
        status,
        checklist,
        defectsSummary,
        reinspectionDate,
        notes,
      } = req.body;

      if (!inspectionNumber || !title || !inspectorName) {
        return res.status(400).json({ error: 'شماره بازرسی، عنوان گزارش و نام بازرس الزامی است.' });
      }

      // Composite Tenant Integrity: Verify dossierId belongs to current tenant
      let validatedDossierId: number | null = null;
      if (dossierId) {
        const parsedDossierId = parseInt(dossierId);
        if (!isNaN(parsedDossierId)) {
          const dossierBelongs = await db.query.dossiers.findFirst({
            where: and(
              eq(schema.dossiers.id, parsedDossierId),
              eq(schema.dossiers.tenantId, tenantId)
            ),
          });
          if (!dossierBelongs) {
            return res.status(403).json({ error: 'پرونده فنی انتخاب‌شده متعلق به این سازمان نیست.' });
          }
          validatedDossierId = parsedDossierId;
        }
      }

      // Composite Tenant Integrity: Verify workOrderId belongs to current tenant
      let validatedWorkOrderId: number | null = null;
      if (workOrderId) {
        const parsedWorkOrderId = parseInt(workOrderId);
        if (!isNaN(parsedWorkOrderId)) {
          const workOrderBelongs = await db.query.workOrders.findFirst({
            where: and(
              eq(schema.workOrders.id, parsedWorkOrderId),
              eq(schema.workOrders.tenantId, tenantId)
            ),
          });
          if (!workOrderBelongs) {
            return res.status(403).json({ error: 'دستور کار انتخاب‌شده متعلق به این سازمان نیست.' });
          }
          validatedWorkOrderId = parsedWorkOrderId;
        }
      }

      // Generate verification digital cryptographic stamp
      const hashContent = `${tenantId}:${inspectionNumber}:${inspectorName}:${Date.now()}`;
      const digitalHash = 'SHA256:' + crypto.createHash('sha256').update(hashContent).digest('hex').substring(0, 40);

      const [newInspection] = await db.insert(schema.siteInspections).values({
        tenantId,
        inspectionNumber: inspectionNumber.trim().toUpperCase(),
        title: title.trim(),
        dossierId: validatedDossierId,
        workOrderId: validatedWorkOrderId,
        inspectionType: inspectionType || 'visual_vt',
        location: location || 'workshop',
        inspectorName: inspectorName.trim(),
        inspectorOrg: inspectorOrg?.trim() || null,
        licenseNumber: licenseNumber?.trim() || null,
        status: status || 'passed',
        checklist: checklist || null,
        defectsSummary: defectsSummary?.trim() || null,
        reinspectionDate: reinspectionDate ? new Date(reinspectionDate) : null,
        signedOffAt: new Date(),
        digitalHash,
        notes: notes?.trim() || null,
      }).returning();

      res.status(201).json({ success: true, inspection: newInspection });
    } catch (err: any) {
      console.error('Failed to create site inspection:', err);
      if (err?.code === '23505') {
        return res.status(409).json({ error: 'گزارش بازرسی با این شماره از پیش ثبت شده است.' });
      }
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  app.put('/api/inspections/:id', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      if (authData.role === 'viewer') {
        return res.status(403).json({ error: 'Forbidden: Viewers cannot edit inspections' });
      }

      const inspectionId = parseInt(req.params.id);
      if (isNaN(inspectionId)) return res.status(400).json({ error: 'شناسه نامعتبر است.' });

      const tenantId = authData.tenantId || 1;
      const {
        inspectionNumber,
        title,
        dossierId,
        workOrderId,
        inspectionType,
        location,
        inspectorName,
        inspectorOrg,
        licenseNumber,
        status,
        checklist,
        defectsSummary,
        reinspectionDate,
        notes,
      } = req.body;

      const [updated] = await db.update(schema.siteInspections)
        .set({
          inspectionNumber: inspectionNumber ? inspectionNumber.trim().toUpperCase() : undefined,
          title: title ? title.trim() : undefined,
          dossierId: dossierId !== undefined ? (dossierId ? parseInt(dossierId) : null) : undefined,
          workOrderId: workOrderId !== undefined ? (workOrderId ? parseInt(workOrderId) : null) : undefined,
          inspectionType: inspectionType || undefined,
          location: location || undefined,
          inspectorName: inspectorName ? inspectorName.trim() : undefined,
          inspectorOrg: inspectorOrg !== undefined ? (inspectorOrg ? inspectorOrg.trim() : null) : undefined,
          licenseNumber: licenseNumber !== undefined ? (licenseNumber ? licenseNumber.trim() : null) : undefined,
          status: status || undefined,
          checklist: checklist !== undefined ? checklist : undefined,
          defectsSummary: defectsSummary !== undefined ? (defectsSummary ? defectsSummary.trim() : null) : undefined,
          reinspectionDate: reinspectionDate ? new Date(reinspectionDate) : undefined,
          notes: notes !== undefined ? (notes ? notes.trim() : null) : undefined,
          updatedAt: new Date(),
        })
        .where(and(eq(schema.siteInspections.id, inspectionId), eq(schema.siteInspections.tenantId, tenantId)))
        .returning();

      if (!updated) {
        return res.status(404).json({ error: 'گزارش بازرسی یافت نشد.' });
      }

      res.json({ success: true, inspection: updated });
    } catch (err) {
      console.error('Failed to update inspection:', err);
      res.status(500).json({ error: sanitizeClientError(err) });
    }
  });

  app.delete('/api/inspections/:id', async (req: any, res: any) => {
    const db = getDb();
    if (!db) return res.status(503).json({ error: 'Database not available' });

    try {
      const authData = await resolveAuthUser(req);
      if (!authData) return res.status(401).json({ error: 'Authentication required' });

      if (authData.role === 'viewer') {
        return res.status(403).json({ error: 'تنها مهندسان و مدیران اجازه ابطال گزارش‌های بازرسی را دارند.' });
      }

      const inspectionId = parseInt(req.params.id);
      if (isNaN(inspectionId)) return res.status(400).json({ error: 'شناسه نامعتبر' });

      const tenantId = authData.tenantId || 1;
      await db.delete(schema.siteInspections)
        .where(and(eq(schema.siteInspections.id, inspectionId), eq(schema.siteInspections.tenantId, tenantId)));

      res.json({ success: true, message: 'گزارش بازرسی با موفقیت حذف شد.' });
    } catch (err) {
      console.error('Failed to delete inspection:', err);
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
  app.put(['/api/projects/:id/review', '/api/projects/:id/workflow'], async (req: any, res: any) => {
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

      // Strict 4-Eyes Principle check: Self-approval is strictly forbidden (AUTH-02 & C-06)
      if (workflowState === 'APPROVED' && authData.userId === existingProject.userId) {
        return res.status(403).json({
          error: 'تخلف اصل چهار چشم: مهندس طراح نمی‌تواند پروژه محاسباتی خود را رأساً تأیید و مهر نهایی نماید.'
        });
      }

      if (workflowState === 'APPROVED' && (!licenseNumber || String(licenseNumber).trim().length === 0)) {
        return res.status(400).json({
          error: 'شماره پروانه اشتغال به کار مهندسی بازبین (Checker License) جهت تأیید نهایی الزامی است.'
        });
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
        const inputMeta = (existingProject.inputData as any)?.metadata || {};
        const designerUserId = existingProject.userId;
        const checkerUserId = authData.userId;

        let designerName = inputMeta.engineerName;
        let designerLicense = inputMeta.licenseNumber || inputMeta.designerLicense;
        if (!designerName && designerUserId) {
          const designerUser = await db.query.users.findFirst({
            where: eq(schema.users.id, designerUserId)
          });
          designerName = designerUser?.name || 'طراح سازه';
        }

        const metadata = {
          ...inputMeta,
          projectName: existingProject.name,
          engineerName: designerName,
          licenseNumber: designerLicense,
          designerUserId,
          checkerUserId,
          checkerName: authData.user?.name || 'بازبین محاسبات',
          checkerLicense: String(licenseNumber).trim(),
        };

        const stamp = generateDigitalVerificationStamp(
          metadata,
          (existingProject.inputData as any)?.calculationResult || null,
          new Date().toISOString().slice(0, 10),
          'APPROVED'
        );

        if (!stamp.isSafe || stamp.status !== 'APPROVED & SAFE') {
          return res.status(422).json({
            error: 'تأیید نهایی مردود شد: الزامات کنترل مضاعف (۴ چشم) یا شاخص‌های ایمنی سازه‌ای برآورده نشده است.',
            stamp
          });
        }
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

  if (includeVite) {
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
  }

  return app;
}

export async function startServer() {
  const app = await createServerApp(true);
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n  VITE v6.2.3  ready in 120 ms\n`);
    console.log(`  ➜  Local:   http://localhost:${PORT}/`);
    console.log(`  ➜  Network: http://0.0.0.0:${PORT}/\n`);
    console.log(`Server running on port ${PORT}`);
  });

  server.on('error', (err: any) => {
    if (err.code === 'EADDRINUSE') {
      console.warn(`Port ${PORT} in use, waiting for port to be released...`);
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

  return server;
}

const isMainScript = Boolean(process.argv[1]?.includes('server'));
if (isMainScript) {
  startServer();
}
