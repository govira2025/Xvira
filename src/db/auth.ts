import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import { getDb, ensureDatabaseSchema } from './index';
import { users, accounts, sessions, tenants, tenantMembers } from './schema';

/**
 * Hash password using scrypt or sha256 fallback with random salt.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  try {
    const derivedKey = crypto.scryptSync(password, salt, 64);
    return `scrypt:${salt}:${derivedKey.toString('hex')}`;
  } catch {
    const hmac = crypto.createHmac('sha256', salt).update(password).digest('hex');
    return `sha256:${salt}:${hmac}`;
  }
}

/**
 * Verify password against stored hash.
 */
export function verifyPassword(password: string, combinedHash: string): boolean {
  try {
    if (combinedHash.startsWith('scrypt:')) {
      const parts = combinedHash.split(':');
      const salt = parts[1];
      const key = parts[2];
      const keyBuffer = Buffer.from(key, 'hex');
      const derivedKey = crypto.scryptSync(password, salt, 64);
      return crypto.timingSafeEqual(keyBuffer, derivedKey);
    } else if (combinedHash.startsWith('sha256:')) {
      const parts = combinedHash.split(':');
      const salt = parts[1];
      const key = parts[2];
      const hmac = crypto.createHmac('sha256', salt).update(password).digest('hex');
      return crypto.timingSafeEqual(Buffer.from(key, 'hex'), Buffer.from(hmac, 'hex'));
    } else {
      // Legacy format (salt:derivedKey)
      const [salt, key] = combinedHash.split(':');
      if (!salt || !key) return false;
      const keyBuffer = Buffer.from(key, 'hex');
      const derivedKey = crypto.scryptSync(password, salt, 64);
      return crypto.timingSafeEqual(keyBuffer, derivedKey);
    }
  } catch (err) {
    console.error('Password verification error:', err);
    return false;
  }
}

/**
 * Register a new user in Neon PostgreSQL and provision their default workspace.
 */
export async function registerUser(name: string, email: string, password: string, companyName?: string, dbUrl?: string) {
  const db = getDb(dbUrl);
  if (!db) throw new Error('Database not configured. Please set DATABASE_URL.');

  const normalizedEmail = email.trim().toLowerCase();

  // Check existing user with auto-healing schema creation if tables missing
  let existing = null;
  try {
    existing = await db.query.users.findFirst({
      where: eq(users.email, normalizedEmail)
    });
  } catch (err: any) {
    const isMissingTable = err?.message?.includes('does not exist') || err?.cause?.message?.includes('does not exist');
    if (isMissingTable) {
      console.log('Tables missing in Neon database. Auto-creating schema...');
      await ensureDatabaseSchema(dbUrl);
      existing = await db.query.users.findFirst({
        where: eq(users.email, normalizedEmail)
      });
    } else {
      throw err;
    }
  }
  if (existing) {
    throw new Error('User with this email already exists');
  }

  const userId = `usr_${crypto.randomUUID()}`;
  const passwordHash = hashPassword(password);

  // 1. Insert user
  const [newUser] = await db.insert(users).values({
    id: userId,
    name: name.trim(),
    email: normalizedEmail,
    role: 'engineer'
  }).returning();

  // 2. Insert credentials account
  await db.insert(accounts).values({
    id: `acc_${crypto.randomUUID()}`,
    userId,
    provider: 'credentials',
    providerAccountId: normalizedEmail,
    passwordHash
  });

  // 3. Provision Default Workspace / Tenant (شرکت / دفتر فنی)
  const orgName = companyName?.trim() || `دفتر مهندسی ${name.trim()}`;
  const baseSlug = (name.trim().toLowerCase().replace(/[^a-z0-9]/g, '-') || 'workspace') + '-' + Math.floor(1000 + Math.random() * 9000);
  
  const [newTenant] = await db.insert(tenants).values({
    name: orgName,
    slug: baseSlug,
    plan: 'free',
    ownerId: userId
  }).returning();

  // 4. Assign membership as Owner
  await db.insert(tenantMembers).values({
    tenantId: newTenant.id,
    userId,
    role: 'owner'
  });

  // 5. Create active session
  const sessionToken = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

  await db.insert(sessions).values({
    id: `ses_${crypto.randomUUID()}`,
    userId,
    token: sessionToken,
    expiresAt
  });

  return {
    user: newUser,
    tenant: newTenant,
    token: sessionToken
  };
}

/**
 * Authenticate user and issue a new session token.
 */
export async function loginUser(email: string, password: string, dbUrl?: string) {
  const db = getDb(dbUrl);
  if (!db) throw new Error('Database not configured. Please set DATABASE_URL.');

  const normalizedEmail = email.trim().toLowerCase();

  let user = null;
  try {
    user = await db.query.users.findFirst({
      where: eq(users.email, normalizedEmail)
    });
  } catch (err: any) {
    const isMissingTable = err?.message?.includes('does not exist') || err?.cause?.message?.includes('does not exist');
    if (isMissingTable) {
      console.log('Tables missing in Neon database during login. Auto-creating schema...');
      await ensureDatabaseSchema(dbUrl);
      user = await db.query.users.findFirst({
        where: eq(users.email, normalizedEmail)
      });
    } else {
      throw err;
    }
  }
  if (!user) {
    throw new Error('Invalid email or password');
  }

  const account = await db.query.accounts.findFirst({
    where: eq(accounts.userId, user.id)
  });
  if (!account || !account.passwordHash) {
    throw new Error('Invalid credentials');
  }

  const isMatch = verifyPassword(password, account.passwordHash);
  if (!isMatch) {
    throw new Error('Invalid email or password');
  }

  // Get user's primary tenant
  const membership = await db.query.tenantMembers.findFirst({
    where: eq(tenantMembers.userId, user.id),
    with: {
      tenant: true
    }
  });

  // Issue session
  const sessionToken = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  await db.insert(sessions).values({
    id: `ses_${crypto.randomUUID()}`,
    userId: user.id,
    token: sessionToken,
    expiresAt
  });

  return {
    user,
    tenant: membership?.tenant || null,
    token: sessionToken
  };
}

/**
 * Validate session token from Authorization header or cookie.
 */
export async function validateSession(token: string, dbUrl?: string) {
  if (!token) return null;
  const db = getDb(dbUrl);
  if (!db) return null;

  const session = await db.query.sessions.findFirst({
    where: eq(sessions.token, token),
    with: {
      user: true
    }
  });

  if (!session || new Date() > new Date(session.expiresAt)) {
    return null;
  }

  // Fetch primary tenant
  const membership = await db.query.tenantMembers.findFirst({
    where: eq(tenantMembers.userId, session.userId),
    with: {
      tenant: true
    }
  });

  return {
    user: session.user,
    tenant: membership?.tenant || null,
    role: membership?.role || 'engineer'
  };
}
