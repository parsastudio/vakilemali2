import { existsSync } from 'node:fs';
import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

export type AppDatabase = PostgresJsDatabase<typeof schema>;

let cachedClient: postgres.Sql | null = null;
let cachedDb: AppDatabase | null = null;

function buildPostgresUrlFromEnv(): string | null {
  const password = process.env.POSTGRES_PASSWORD;
  if (!password) {
    return null;
  }

  const user = encodeURIComponent(process.env.POSTGRES_USER || 'vakilemali');
  const encodedPassword = encodeURIComponent(password);
  const db = encodeURIComponent(process.env.POSTGRES_DB || 'vakilemali');
  const port = process.env.POSTGRES_PORT || '5432';
  const defaultHost = existsSync('/.dockerenv') ? 'postgres' : '127.0.0.1';
  const host = process.env.POSTGRES_HOST || defaultHost;

  return `postgresql://${user}:${encodedPassword}@${host}:${port}/${db}`;
}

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
