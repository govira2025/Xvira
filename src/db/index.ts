import { neon, NeonQueryFunction } from '@neondatabase/serverless';
import { drizzle, NeonHttpDatabase } from 'drizzle-orm/neon-http';
import * as schema from './schema.ts';

let currentUrl: string | null = null;
let sqlClient: NeonQueryFunction<false, false> | null = null;
let dbInstance: NeonHttpDatabase<typeof schema> | null = null;

/**
 * Initialize or retrieve the Drizzle ORM instance connected to Neon PostgreSQL.
 */
export function getDb(url?: string): NeonHttpDatabase<typeof schema> | null {
  const databaseUrl = url || (typeof process !== 'undefined' ? process.env?.DATABASE_URL : undefined);
  if (!databaseUrl) {
    return null;
  }

  if (typeof process !== 'undefined' && !process.env.DATABASE_URL && url) {
    process.env.DATABASE_URL = url;
  }

  if (!dbInstance || currentUrl !== databaseUrl) {
    try {
      currentUrl = databaseUrl;
      sqlClient = neon(databaseUrl);
      dbInstance = drizzle(sqlClient, { schema });
    } catch (err) {
      console.error('Failed to initialize Neon PostgreSQL connection:', err);
      return null;
    }
  }

  return dbInstance;
}

/**
 * Versioned schema initialisation and migration helper.
 * In production, automated ad-hoc DDL at runtime is completely disabled.
 * Instead, schema is governed by versioned migrations and explicit administrative deployment.
 */
export async function ensureDatabaseSchema(url?: string): Promise<{ success: boolean; error?: string }> {
  const isProduction = typeof process !== 'undefined' && process.env?.NODE_ENV === 'production';
  if (isProduction) {
    return {
      success: false,
      error: 'Runtime schema auto-healing is strictly disabled in production. Run database migrations via drizzle-kit migration pipeline.',
    };
  }

  const databaseUrl = url || (typeof process !== 'undefined' ? process.env?.DATABASE_URL : undefined);
  if (!databaseUrl) {
    return { success: false, error: 'DATABASE_URL is not set' };
  }

  try {
    const sql = neon(databaseUrl);

    // 1. Users table
    await sql`
      CREATE TABLE IF NOT EXISTS users (
        id varchar(128) PRIMARY KEY,
        name varchar(255),
        email varchar(255) NOT NULL UNIQUE,
        email_verified boolean DEFAULT false NOT NULL,
        image text,
        title varchar(100) DEFAULT 'محاسب سازه',
        role varchar(50) DEFAULT 'engineer' NOT NULL,
        created_at timestamp DEFAULT now() NOT NULL,
        updated_at timestamp DEFAULT now() NOT NULL
      );
    `;

    // 2. Accounts table
    await sql`
      CREATE TABLE IF NOT EXISTS accounts (
        id varchar(128) PRIMARY KEY,
        user_id varchar(128) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        provider varchar(50) NOT NULL,
        provider_account_id varchar(255),
        password_hash text,
        created_at timestamp DEFAULT now() NOT NULL
      );
    `;

    // 3. Sessions table with token, user_id, expires_at indexes
    await sql`
      CREATE TABLE IF NOT EXISTS sessions (
        id varchar(128) PRIMARY KEY,
        user_id varchar(128) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token text NOT NULL UNIQUE,
        expires_at timestamp NOT NULL,
        ip_address varchar(45),
        user_agent text,
        created_at timestamp DEFAULT now() NOT NULL
      );
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);`;

    // 4. Tenants table
    await sql`
      CREATE TABLE IF NOT EXISTS tenants (
        id serial PRIMARY KEY,
        name varchar(255) NOT NULL,
        slug varchar(255) NOT NULL UNIQUE,
        plan varchar(50) DEFAULT 'free' NOT NULL,
        owner_id varchar(128) REFERENCES users(id),
        created_at timestamp DEFAULT now() NOT NULL,
        updated_at timestamp DEFAULT now() NOT NULL
      );
    `;

    // 5. Tenant Members table with Unique (tenant_id, user_id)
    await sql`
      CREATE TABLE IF NOT EXISTS tenant_members (
        id serial PRIMARY KEY,
        tenant_id integer NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        user_id varchar(128) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role varchar(50) DEFAULT 'engineer' NOT NULL,
        joined_at timestamp DEFAULT now() NOT NULL
      );
    `;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_tenant_user ON tenant_members(tenant_id, user_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_tenant_members_user_id ON tenant_members(user_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_tenant_members_tenant_id ON tenant_members(tenant_id);`;

    // 6. Projects table with FK to users(id), indexes, and calculationVersion / standardEdition
    await sql`
      CREATE TABLE IF NOT EXISTS projects (
        id serial PRIMARY KEY,
        tenant_id integer REFERENCES tenants(id) ON DELETE SET NULL,
        user_id varchar(128) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name varchar(255) NOT NULL,
        connection_type varchar(255) NOT NULL,
        input_data jsonb NOT NULL,
        thumbnail_svg text,
        status varchar(50) DEFAULT 'active' NOT NULL,
        calculation_version varchar(50) DEFAULT 'v1.0.0' NOT NULL,
        standard_edition varchar(100) DEFAULT 'AISC 360-22 / Iran National Code 10 (1401)' NOT NULL,
        created_at timestamp DEFAULT now() NOT NULL,
        updated_at timestamp DEFAULT now() NOT NULL
      );
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_projects_tenant_id ON projects(tenant_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_projects_created_at ON projects(created_at);`;

    // 7. Verification Records table (Persistent Digital Verification Stamps - C-04 & C-05)
    await sql`
      CREATE TABLE IF NOT EXISTS verification_records (
        id serial PRIMARY KEY,
        verification_hash varchar(128) NOT NULL UNIQUE,
        full_digest varchar(128) NOT NULL,
        project_id integer REFERENCES projects(id) ON DELETE CASCADE,
        tenant_id integer REFERENCES tenants(id) ON DELETE SET NULL,
        workflow_state varchar(50) NOT NULL,
        is_safe boolean DEFAULT false NOT NULL,
        max_dcr varchar(50) NOT NULL,
        designer_name varchar(255) NOT NULL,
        designer_license varchar(100),
        checker_name varchar(255),
        checker_license varchar(100),
        is_revoked boolean DEFAULT false NOT NULL,
        revocation_reason text,
        revoked_at timestamp,
        issued_at timestamp DEFAULT now() NOT NULL
      );
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_verif_hash ON verification_records(verification_hash);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_verif_proj ON verification_records(project_id);`;

    return { success: true };
  } catch (err: any) {
    console.error('Failed to initialize database schema:', err);
    return { success: false, error: err?.message || String(err) };
  }
}

/**
 * Check if the Neon database connection is configured and available.
 */
export function isDbConnected(url?: string): boolean {
  const databaseUrl = url || (typeof process !== 'undefined' ? process.env?.DATABASE_URL : undefined);
  return !!databaseUrl;
}

export { schema };
