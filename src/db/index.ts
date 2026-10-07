import { neon, NeonQueryFunction } from '@neondatabase/serverless';
import { drizzle, NeonHttpDatabase } from 'drizzle-orm/neon-http';
import * as schema from './schema';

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
 * Check if the Neon database connection is configured and available.
 */
export function isDbConnected(url?: string): boolean {
  const databaseUrl = url || (typeof process !== 'undefined' ? process.env?.DATABASE_URL : undefined);
  return !!databaseUrl;
}

export { schema };
