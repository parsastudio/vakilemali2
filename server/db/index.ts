import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { buildPostgresUrlFromEnv } from './pgUrl';
import * as schema from './schema';

export type AppDatabase = PostgresJsDatabase<typeof schema>;

let cachedClient: postgres.Sql | null = null;
let cachedDb: AppDatabase | null = null;

function resolveDatabaseUrl(): string {
  if (typeof useRuntimeConfig === 'function') {
    const config = useRuntimeConfig();
    if (config.databaseUrl) {
      return config.databaseUrl;
    }
  }

  const envUrl = process.env.NUXT_DATABASE_URL || process.env.DATABASE_URL || buildPostgresUrlFromEnv();
  if (!envUrl) {
    throw new Error('رشته اتصال PostgreSQL (NUXT_DATABASE_URL یا POSTGRES_PASSWORD) تنظیم نشده است.');
  }
  return envUrl;
}

export function getDb(): AppDatabase {
  if (cachedDb) {
    return cachedDb;
  }

  const connectionUrl = resolveDatabaseUrl();
  cachedClient = postgres(connectionUrl, {
    max: 10,
    idle_timeout: 20,
    connect_timeout: 15,
  });

  cachedDb = drizzle(cachedClient, { schema });
  return cachedDb;
}

export async function closeDb(): Promise<void> {
  if (cachedClient) {
    await cachedClient.end();
    cachedClient = null;
    cachedDb = null;
  }
}

export { schema };
