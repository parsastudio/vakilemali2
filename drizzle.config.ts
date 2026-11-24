import { existsSync } from 'node:fs';
import { defineConfig } from 'drizzle-kit';

function resolveCliDatabaseUrl(): string {
  const direct = process.env.NUXT_DATABASE_URL ?? process.env.DATABASE_URL;
  if (direct) return direct;

  const password = process.env.POSTGRES_PASSWORD;
  if (!password) return '';

  const user = encodeURIComponent(process.env.POSTGRES_USER || 'vakilemali');
  const db = encodeURIComponent(process.env.POSTGRES_DB || 'vakilemali');
  const port = process.env.POSTGRES_PORT || '5432';
  const host = process.env.POSTGRES_HOST || (existsSync('/.dockerenv') ? 'postgres' : '127.0.0.1');
  return `postgresql://${user}:${encodeURIComponent(password)}@${host}:${port}/${db}`;
}

export default defineConfig({
  schema: './server/db/schema.ts',
  out: './server/db/migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: resolveCliDatabaseUrl(),
  },
  verbose: true,
  strict: true,
});
