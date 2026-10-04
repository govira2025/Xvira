import { neon, NeonQueryFunction } from '@neondatabase/serverless';
import { drizzle, NeonHttpDatabase } from 'drizzle-orm/neon-http';
import * as schema from './schema';

let sqlClient: NeonQueryFunction<false, false> | null = null;
let dbInstance: NeonHttpDatabase<typeof schema> | null = null;

/**
 * Initialize or retrieve the Drizzle ORM instance connected to Neon PostgreSQL.
 */
export function getDb(): NeonHttpDatabase<typeof schema> | null {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    return null;
  }

  if (!dbInstance) {
    try {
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
export function isDbConnected(): boolean {
  return !!process.env.DATABASE_URL;
}

export { schema };
