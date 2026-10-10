import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { getDb, isDbConnected, ensureDatabaseSchema, schema } from './src/db/index.ts';
import { registerUser, loginUser, validateSession } from './src/db/auth.ts';
import { eq, desc, or } from 'drizzle-orm';
import dotenv from 'dotenv';

dotenv.config();

const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json());

  // Helper to extract session or auth user
  async function resolveAuthUser(req: any) {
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
          role: sessionData.role
        };
      }
    }
    return null;
  }

  // 0. Database Schema Init / Self-Healing (Protected)
  app.all('/api/db/init', async (req, res) => {
    const isProduction = process.env.NODE_ENV === 'production';
    const adminSecret = process.env.DB_ADMIN_SECRET || process.env.ADMIN_SECRET;
    const providedSecret = req.headers['x-admin-secret'] || req.query.secret;

    if (isProduction && (!adminSecret || providedSecret !== adminSecret)) {
      return res.status(403).json({ 
        error: 'Direct schema initialization over HTTP is restricted in production.' 
      });
    }

    try {
      const initResult = await ensureDatabaseSchema();
      res.json({
        status: initResult.success ? 'ok' : 'error',
        message: initResult.success ? 'Database schema initialized successfully' : initResult.error
      });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to initialize database schema' });
    }
  });

  // 1. Health & Status
  app.get('/api/health', (req, res) => {
    res.json({ 
      status: 'ok', 
      dbConnected: isDbConnected(),
      provider: 'neon-postgresql',
      multiTenancy: true
    });
  });

  // 2. Authentication Routes (Neon Native)
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { name, email, password, companyName } = req.body;
      if (!name || !email || !password) {
        return res.status(400).json({ error: 'Name, email and password are required' });
      }
      const result = await registerUser(name, email, password, companyName);
      res.status(201).json(result);
    } catch (err: any) {
      console.error('Registration error:', err);
      res.status(400).json({ error: err.message || 'Registration failed' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
      }
      const result = await loginUser(email, password);
      res.json(result);
    } catch (err: any) {
      console.error('Login error:', err);
      res.status(401).json({ error: err.message || 'Invalid credentials' });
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
          tenant: true
        }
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

      // Secure isolation: fetch projects for user or their active tenant
      const userProjects = await db.query.projects.findMany({
         where: authData.tenantId 
           ? or(eq(schema.projects.userId, authData.userId), eq(schema.projects.tenantId, authData.tenantId))
           : eq(schema.projects.userId, authData.userId),
         orderBy: [desc(schema.projects.createdAt)]
      });
      res.json(userProjects);
    } catch (error) {
      console.error('Failed to fetch projects from Neon:', error);
      res.status(500).json({ error: 'Failed to fetch projects' });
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

      const userId = authData.userId;
      const tenantId = authData.tenantId || null;
      const { name, connectionType, inputData, thumbnailSvg } = req.body;
      
      const newProject = await db.insert(schema.projects).values({
        tenantId,
        userId,
        name: name || 'پروژه اتصال سازه',
        connectionType: connectionType || 'beam-column',
        inputData,
        thumbnailSvg: thumbnailSvg || inputData?.thumbnailSvg || null,
      }).returning();
      
      res.json(newProject[0]);
    } catch (error) {
      console.error('Failed to save project to Neon:', error);
      res.status(500).json({ error: 'Failed to save project' });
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

      // Check ownership & tenant permission before delete (Anti-IDOR)
      const existingProject = await db.query.projects.findFirst({
        where: eq(schema.projects.id, projectId)
      });

      if (!existingProject) {
        return res.status(404).json({ error: 'Project not found' });
      }

      const isOwner = existingProject.userId === authData.userId;
      const isTenantAdmin = authData.tenantId && existingProject.tenantId === authData.tenantId && (authData.role === 'admin' || authData.role === 'owner');

      if (!isOwner && !isTenantAdmin) {
        return res.status(403).json({ error: 'Forbidden: You do not have permission to delete this project' });
      }

      await db.delete(schema.projects).where(eq(schema.projects.id, projectId));
      res.json({ success: true, message: 'Project deleted successfully' });
    } catch (error) {
      console.error('Failed to delete project from Neon:', error);
      res.status(500).json({ error: 'Failed to delete project' });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
