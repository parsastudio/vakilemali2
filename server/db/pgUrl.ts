import { existsSync } from 'node:fs';

export function buildPostgresUrlFromEnv(): string | null {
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

export function resolveCliDatabaseUrl(): string {
  return (
    process.env.NUXT_DATABASE_URL ||
    process.env.DATABASE_URL ||
    buildPostgresUrlFromEnv() ||
    ''
  );
}
