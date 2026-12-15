export function resolveCliDatabaseUrl(): string {
  return process.env.NUXT_DATABASE_URL || process.env.DATABASE_URL || '';
}
