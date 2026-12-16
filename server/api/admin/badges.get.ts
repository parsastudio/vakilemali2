import { eq, sql } from 'drizzle-orm';
import type { AdminBadgesDto } from '~/domain/stats';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);
  setResponseHeader(event, 'Cache-Control', 'private, no-cache, no-store, must-revalidate');

  const db = getDb();
  const [[pendingCommentsRow], [newInquiriesRow]] = await Promise.all([
    db
      .select({ total: sql<number>`COUNT(*)::int` })
      .from(schema.comments)
      .where(eq(schema.comments.status, 'pending')),
    db
      .select({ total: sql<number>`COUNT(*)::int` })
      .from(schema.contactInquiries)
      .where(eq(schema.contactInquiries.status, 'new')),
  ]);

  return {
    pendingComments: pendingCommentsRow?.total ?? 0,
    newInquiries: newInquiriesRow?.total ?? 0,
  } satisfies AdminBadgesDto;
});
