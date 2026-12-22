import { sql } from 'drizzle-orm';

const HEALTH_DB_TIMEOUT_MS = 3000;

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', CACHE_CONTROL_PRIVATE_NO_STORE);

  let timer: ReturnType<typeof setTimeout> | null = null;
  try {
    const db = getDb();
    await Promise.race([
      db.execute(sql`SELECT 1`),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error('Database health check timed out')),
          HEALTH_DB_TIMEOUT_MS,
        );
      }),
    ]);

    return {
      status: 'ok',
      checks: {
        database: 'ok',
      },
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
    };
  } catch (error) {
    logServerError('health.database_check_failed', error);
    setResponseStatus(event, 503);
    return {
      status: 'degraded',
      checks: {
        database: 'error',
      },
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
    };
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
});
