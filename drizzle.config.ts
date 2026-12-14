import { defineConfig } from 'drizzle-kit';
import { resolveCliDatabaseUrl } from './server/db/pgUrl';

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
