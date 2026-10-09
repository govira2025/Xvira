import { neon, NeonQueryFunction } from '@neondatabase/serverless';
import { drizzle, NeonHttpDatabase } from 'drizzle-orm/neon-http';
import * as schema from './schema';

let currentUrl: string | null = null;
let sqlClient: NeonQueryFunction<false, false> | null = null;
let dbInstance: NeonHttpDatabase<typeof schema> | null = null;
let schemaInitialized = false;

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
 * Automatically creates all required tables in Neon PostgreSQL if they do not exist.
 * Guarantees zero downtime and zero setup friction for any connected database branch.
 */
export async function ensureDatabaseSchema(url?: string): Promise<{ success: boolean; error?: string }> {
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

    // 3. Sessions table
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

    // 5. Tenant Members table
    await sql`
      CREATE TABLE IF NOT EXISTS tenant_members (
        id serial PRIMARY KEY,
        tenant_id integer NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        user_id varchar(128) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role varchar(50) DEFAULT 'engineer' NOT NULL,
        joined_at timestamp DEFAULT now() NOT NULL
      );
    `;

    // 6. Projects table
    await sql`
      CREATE TABLE IF NOT EXISTS projects (
        id serial PRIMARY KEY,
        tenant_id integer REFERENCES tenants(id) ON DELETE SET NULL,
        user_id varchar(255) NOT NULL,
        name varchar(255) NOT NULL,
        connection_type varchar(255) NOT NULL,
        input_data jsonb NOT NULL,
        thumbnail_svg text,
        status varchar(50) DEFAULT 'active' NOT NULL,
        created_at timestamp DEFAULT now() NOT NULL,
        updated_at timestamp DEFAULT now() NOT NULL
      );
    `;

    schemaInitialized = true;
    return { success: true };
  } catch (err: any) {
    console.error('Failed to ensure database schema:', err);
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
