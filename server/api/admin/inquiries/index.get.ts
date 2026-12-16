import { and, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import { AdminInquiriesQuerySchema, type AdminInquiriesResponseDto } from '~/domain/contactAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const { page, limit, status, quality, subject, q } = validateWithSchema(
    AdminInquiriesQuerySchema,
    getQuery(event),
    'پارامترهای فیلتر نامعتبر است.',
  );
  const offset = (page - 1) * limit;
  const db = getDb();

  const conditions: SQL[] = [];
  if (status !== 'all') {
    conditions.push(eq(schema.contactInquiries.status, status));
  }
  if (quality !== 'all') {
    conditions.push(eq(schema.contactInquiries.leadQuality, quality));
  }
  if (subject !== 'all') {
    conditions.push(eq(schema.contactInquiries.subject, subject));
  }
  if (q.length > 0) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        ilike(schema.contactInquiries.name, pattern),
        ilike(schema.contactInquiries.phone, pattern),
        ilike(schema.contactInquiries.message, pattern),
      )!,
    );
  }
  const whereExpr = conditions.length > 0 ? and(...conditions) : undefined;

  const [rows, [countRow], [summaryRow]] = await Promise.all([
    db
      .select({
        id: schema.contactInquiries.id,
        name: schema.contactInquiries.name,
        phone: schema.contactInquiries.phone,
        subject: schema.contactInquiries.subject,
        message: schema.contactInquiries.message,
        status: schema.contactInquiries.status,
        leadQuality: schema.contactInquiries.leadQuality,
        placement: schema.contactInquiries.placement,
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
    db
      .select({
        all: sql<number>`COUNT(*)::int`,
        new: sql<number>`COUNT(*) FILTER (WHERE ${schema.contactInquiries.status} = 'new')::int`,
        reviewed: sql<number>`COUNT(*) FILTER (WHERE ${schema.contactInquiries.status} = 'reviewed')::int`,
        archived: sql<number>`COUNT(*) FILTER (WHERE ${schema.contactInquiries.status} = 'archived')::int`,
        unrated: sql<number>`COUNT(*) FILTER (WHERE ${schema.contactInquiries.leadQuality} = 'unrated')::int`,
        qualified: sql<number>`COUNT(*) FILTER (WHERE ${schema.contactInquiries.leadQuality} = 'qualified')::int`,
        converted: sql<number>`COUNT(*) FILTER (WHERE ${schema.contactInquiries.leadQuality} = 'converted')::int`,
      })
      .from(schema.contactInquiries),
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
      leadQuality: r.leadQuality,
      placement: r.placement ?? null,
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
    summary: {
      all: summaryRow?.all ?? 0,
      new: summaryRow?.new ?? 0,
      reviewed: summaryRow?.reviewed ?? 0,
      archived: summaryRow?.archived ?? 0,
      unrated: summaryRow?.unrated ?? 0,
      qualified: summaryRow?.qualified ?? 0,
      converted: summaryRow?.converted ?? 0,
    },
  } satisfies AdminInquiriesResponseDto;
});
