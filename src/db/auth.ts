import crypto from 'node:crypto';
import { eq, lt } from 'drizzle-orm';
import { getDb, ensureDatabaseSchema } from './index.ts';
import { users, accounts, sessions, tenants, tenantMembers } from './schema.ts';

/**
 * Hash session token with SHA-256 before saving to database.
 * Prevents plain-text token exposure even if DB snapshot is compromised.
 */
export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * In-memory Login Rate Limiting to prevent brute-force attacks.
 * Max 5 attempts per window (60 seconds) per IP/Email.
 */
interface RateLimitRecord {
  attempts: number;
  resetAt: number;
}

const loginRateLimits = new Map<string, RateLimitRecord>();

export function checkLoginRateLimit(key: string, maxAttempts = 5, windowMs = 60000): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const record = loginRateLimits.get(key);

  if (!record || now > record.resetAt) {
    loginRateLimits.set(key, { attempts: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (record.attempts >= maxAttempts) {
    const retryAfterSeconds = Math.ceil((record.resetAt - now) / 1000);
    return { allowed: false, retryAfterSeconds };
  }

  record.attempts += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

export function resetLoginRateLimit(key: string): void {
  loginRateLimits.delete(key);
}

/**
 * Hash password strictly using scrypt with random 16-byte salt and secure parameters.
 * Eliminates SHA-256 fallback entirely.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64);
  return `scrypt:${salt}:${derivedKey.toString('hex')}`;
}

/**
 * Verify password against stored hash using timing-safe comparison.
 */
export function verifyPassword(password: string, combinedHash: string): boolean {
  try {
    if (!combinedHash || !combinedHash.startsWith('scrypt:')) {
      return false;
    }

    const parts = combinedHash.split(':');
    if (parts.length !== 3) return false;

    const salt = parts[1];
    const key = parts[2];
    const keyBuffer = Buffer.from(key, 'hex');
    const derivedKey = crypto.scryptSync(password, salt, 64);
    return crypto.timingSafeEqual(keyBuffer, derivedKey);
  } catch (err) {
    console.error('Password verification error:', err);
    return false;
  }
}

/**
 * Register a new user in Neon PostgreSQL and provision their default workspace.
 */
export async function registerUser(
  name: string,
  email: string,
  password: string,
  companyName?: string,
  dbUrl?: string,
  ipAddress?: string,
  userAgent?: string
) {
  const db = getDb(dbUrl);
  if (!db) throw new Error('Database not configured. Please set DATABASE_URL.');

  const normalizedEmail = email.trim().toLowerCase();

  // Check existing user
  const existing = await db.query.users.findFirst({
    where: eq(users.email, normalizedEmail),
  });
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
    role: 'engineer',
  }).returning();

  // 2. Insert credentials account
  await db.insert(accounts).values({
    id: `acc_${crypto.randomUUID()}`,
    userId,
    provider: 'credentials',
    providerAccountId: normalizedEmail,
    passwordHash,
  });

  // 3. Provision Default Workspace / Tenant (شرکت / دفتر فنی)
  const orgName = companyName?.trim() || `دفتر مهندسی ${name.trim()}`;
  const baseSlug = (name.trim().toLowerCase().replace(/[^a-z0-9]/g, '-') || 'workspace') + '-' + Math.floor(1000 + Math.random() * 9000);

  const [newTenant] = await db.insert(tenants).values({
    name: orgName,
    slug: baseSlug,
    plan: 'free',
    ownerId: userId,
  }).returning();

  // 4. Assign membership as Owner
  await db.insert(tenantMembers).values({
    tenantId: newTenant.id,
    userId,
    role: 'owner',
  });

  // 5. Create active session: store hashed token in database
  const sessionToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = hashSessionToken(sessionToken);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

  await db.insert(sessions).values({
    id: `ses_${crypto.randomUUID()}`,
    userId,
    token: hashedToken,
    expiresAt,
    ipAddress: ipAddress || null,
    userAgent: userAgent || null,
  });

  return {
    user: newUser,
    tenant: newTenant,
    token: sessionToken,
  };
}

/**
 * Authenticate user and issue a new session token.
 * Enforces unified error messages to prevent User Enumeration.
 */
export async function loginUser(
  email: string,
  password: string,
  dbUrl?: string,
  ipAddress?: string,
  userAgent?: string
) {
  const db = getDb(dbUrl);
  if (!db) throw new Error('Database not configured. Please set DATABASE_URL.');

  const normalizedEmail = email.trim().toLowerCase();

  // Rate Limiting by IP and email
  const rateLimitKey = `${ipAddress || 'unknown'}:${normalizedEmail}`;
  const rateCheck = checkLoginRateLimit(rateLimitKey);
  if (!rateCheck.allowed) {
    throw new Error(`تعداد تلاش‌های ناموفق بیش از حد مجاز است. لطفاً ${rateCheck.retryAfterSeconds} ثانیه دیگر مجدداً تلاش فرمایید.`);
  }

  // Unified error message for security against enumeration
  const INVALID_CREDENTIALS_MSG = 'ایمیل یا رمز عبور وارد شده نادرست است.';

  const user = await db.query.users.findFirst({
    where: eq(users.email, normalizedEmail),
  });

  // Same error message if user not found
  if (!user) {
    throw new Error(INVALID_CREDENTIALS_MSG);
  }

  const account = await db.query.accounts.findFirst({
    where: eq(accounts.userId, user.id),
  });

  if (!account || !account.passwordHash) {
    throw new Error(INVALID_CREDENTIALS_MSG);
  }

  const isMatch = verifyPassword(password, account.passwordHash);
  if (!isMatch) {
    throw new Error(INVALID_CREDENTIALS_MSG);
  }

  // Successful login -> reset rate limit
  resetLoginRateLimit(rateLimitKey);

  // Get user's primary tenant
  const membership = await db.query.tenantMembers.findFirst({
    where: eq(tenantMembers.userId, user.id),
    with: {
      tenant: true,
    },
  });

  // Issue session: store hashed token in DB, return raw token to user
  const sessionToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = hashSessionToken(sessionToken);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  await db.insert(sessions).values({
    id: `ses_${crypto.randomUUID()}`,
    userId: user.id,
    token: hashedToken,
    expiresAt,
    ipAddress: ipAddress || null,
    userAgent: userAgent || null,
  });

  return {
    user,
    tenant: membership?.tenant || null,
    token: sessionToken,
  };
}

/**
 * Validate session token from Authorization header.
 * Looks up by hashed token in DB.
 */
export async function validateSession(rawToken: string, dbUrl?: string) {
  if (!rawToken) return null;
  const db = getDb(dbUrl);
  if (!db) return null;

  const hashedToken = hashSessionToken(rawToken);

  const session = await db.query.sessions.findFirst({
    where: eq(sessions.token, hashedToken),
    with: {
      user: true,
    },
  });

  if (!session || new Date() > new Date(session.expiresAt)) {
    return null;
  }

  // Fetch primary tenant
  const membership = await db.query.tenantMembers.findFirst({
    where: eq(tenantMembers.userId, session.userId),
    with: {
      tenant: true,
    },
  });

  return {
    user: session.user,
    tenant: membership?.tenant || null,
    role: membership?.role || 'engineer',
  };
}

/**
 * Revoke/Logout a session by token.
 */
export async function revokeSession(rawToken: string, dbUrl?: string): Promise<boolean> {
  if (!rawToken) return false;
  const db = getDb(dbUrl);
  if (!db) return false;

  const hashedToken = hashSessionToken(rawToken);
  const deleted = await db.delete(sessions).where(eq(sessions.token, hashedToken)).returning();
  return Boolean(deleted && deleted.length > 0);
}

/**
 * Clean up all expired sessions from database.
 */
export async function cleanupExpiredSessions(dbUrl?: string): Promise<number> {
  const db = getDb(dbUrl);
  if (!db) return 0;

  const now = new Date();
  const deleted = await db.delete(sessions).where(lt(sessions.expiresAt, now)).returning();
  return deleted ? deleted.length : 0;
}
