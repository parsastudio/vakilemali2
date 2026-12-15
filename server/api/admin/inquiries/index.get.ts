import { desc, eq, sql } from 'drizzle-orm';
import { AdminInquiriesQuerySchema, type AdminInquiriesResponseDto } from '~/domain/contactAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const { page, limit, status } = validateWithSchema(
    AdminInquiriesQuerySchema,
    getQuery(event),
    'پارامترهای فیلتر نامعتبر است.',
  );
  const offset = (page - 1) * limit;
  const db = getDb();

  const whereExpr = status !== 'all' ? eq(schema.contactInquiries.status, status) : undefined;

  const [rows, [countRow]] = await Promise.all([
    db
      .select({
        id: schema.contactInquiries.id,
        name: schema.contactInquiries.name,
        phone: schema.contactInquiries.phone,
        subject: schema.contactInquiries.subject,
        message: schema.contactInquiries.message,
        status: schema.contactInquiries.status,
        sourcePostId: schema.contactInquiries.sourcePostId,
        sourcePostTitle: schema.posts.title,
        sourcePostSlug: schema.posts.slug,
        sourceChannel: schema.contactInquiries.sourceChannel,
        createdAt: schema.contactInquiries.createdAt,
      })
      .from(schema.contactInquiries)
      .leftJoin(schema.posts, eq(schema.contactInquiries.sourcePostId, schema.posts.id))
      .where(whereExpr)
      .orderBy(desc(schema.contactInquiries.createdAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ total: sql<number>`COUNT(*)::int` })
      .from(schema.contactInquiries)
      .where(whereExpr),
  ]);

  const total = countRow?.total ?? 0;

  return {
    inquiries: rows.map((r) => ({
      id: r.id,
      name: r.name,
      phone: r.phone,
      subject: r.subject,
      message: r.message,
      status: r.status,
      sourcePostId: r.sourcePostId ?? null,
      sourcePostTitle: r.sourcePostTitle ?? null,
      sourcePostSlug: r.sourcePostSlug ?? null,
      sourceChannel: r.sourceChannel ?? null,
      createdAt: r.createdAt.toISOString(),
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  } satisfies AdminInquiriesResponseDto;
});
