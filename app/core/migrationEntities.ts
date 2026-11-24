import {
  CleanPgCommentSchema,
  CleanPgPostSchema,
  CleanPgPostTermSchema,
  CleanPgPostViewSchema,
  CleanPgTermSchema,
  type CleanPgComment,
  type CleanPgPost,
  type CleanPgPostTerm,
  type CleanPgPostView,
  type CleanPgTerm,
  type RawMysqlComment,
  type RawMysqlPost,
  type RawMysqlPostTerm,
  type RawMysqlPostView,
  type RawMysqlTerm,
} from '~/domain/migration';
import {
  decodeLegacySlug,
  ensureUniqueSlug,
  normalizeLegacyContentHtml,
  normalizeOptionalString,
  normalizeThumbnailPath,
  parseMysqlDateOnly,
  parseMysqlTimestampToIso,
  stripNullBytes,
  topologicalSortByParent,
} from '~/core/migrationHelpers';
import { normalizeText } from '~/core/normalize';

function mapLegacyPostStatus(rawStatus: string | null | undefined): 'published' | 'draft' | 'archived' {
  const status = (rawStatus ?? '').trim().toLowerCase();
  if (status === 'published' || status === 'publish') return 'published';
  if (status === 'archived') return 'archived';
  return 'draft';
}

function mapLegacyPostType(rawType: string | null | undefined): 'post' | 'page' {
  return (rawType ?? '').trim().toLowerCase() === 'page' ? 'page' : 'post';
}

function mapLegacyApprovedFlag(rawApproved: boolean | number | string | null | undefined): boolean {
  if (typeof rawApproved === 'boolean') return rawApproved;
  if (typeof rawApproved === 'number') return rawApproved === 1;
  if (typeof rawApproved === 'string') {
    const normalized = rawApproved.trim().toLowerCase();
    return normalized === '1' || normalized === 'true';
  }
  return false;
}

function mapLegacyCommentStatus(
  rawStatus: string | null | undefined,
  rawApproved: boolean | number | string | null | undefined,
): 'pending' | 'approved' | 'spam' {
  const status = (rawStatus ?? '').trim().toLowerCase();
  if (status === 'approved' || status === '1') return 'approved';
  if (status === 'spam') return 'spam';
  if (status === 'pending' || status === '0') return 'pending';
  return mapLegacyApprovedFlag(rawApproved) ? 'approved' : 'pending';
}

export function sanitizeLegacyPosts(rows: RawMysqlPost[], nowIso = new Date().toISOString()): CleanPgPost[] {
  const usedSlugs = new Set<string>();
  const result: CleanPgPost[] = [];

  for (const row of rows) {
    const title = stripNullBytes(normalizeText(row.title ?? '')) || `مطلب شماره ${row.id}`;
    const baseSlug = decodeLegacySlug(row.slug, title, 'post', row.id);
    const slug = ensureUniqueSlug(baseSlug, row.id, usedSlugs, 255);
    const createdAt = parseMysqlTimestampToIso(row.created_at, nowIso);
    const updatedAt = parseMysqlTimestampToIso(row.updated_at, createdAt);

    result.push(
      CleanPgPostSchema.parse({
        id: row.id,
        title,
        slug,
        content: normalizeLegacyContentHtml(row.content),
        excerpt: normalizeOptionalString(row.excerpt),
        thumbnail: normalizeThumbnailPath(row.thumbnail),
        videoLink: normalizeOptionalString(row.video_link),
        redirectUrl: normalizeOptionalString(row.redirect_url, 500),
        status: mapLegacyPostStatus(row.status),
        type: mapLegacyPostType(row.type),
        approved: mapLegacyApprovedFlag(row.approved),
        viewCount: Math.max(0, Number(row.view_count ?? 0)),
        createdAt,
        updatedAt,
      }),
    );
  }

  return result;
}

export function sanitizeLegacyTerms(rows: RawMysqlTerm[]): CleanPgTerm[] {
  const usedSlugs = new Set<string>();
  const cleaned: CleanPgTerm[] = [];

  for (const row of rows) {
    const name = stripNullBytes(normalizeText(row.name ?? '')).slice(0, 255) || `دسته ${row.id}`;
    const baseSlug = decodeLegacySlug(row.slug, name, 'term', row.id);
    const slug = ensureUniqueSlug(baseSlug, row.id, usedSlugs, 255);
    const rawParentId = row.parent_id && row.parent_id > 0 ? row.parent_id : null;

    cleaned.push(
      CleanPgTermSchema.parse({
        id: row.id,
        name,
        slug,
        parentId: rawParentId,
      }),
    );
  }

  return topologicalSortByParent(cleaned);
}

export function sanitizeLegacyPostTerms(
  rows: RawMysqlPostTerm[],
  validPostIds: Set<number>,
  validTermIds: Set<number>,
): CleanPgPostTerm[] {
  const seen = new Set<string>();
  const result: CleanPgPostTerm[] = [];

  for (const row of rows) {
    if (!validPostIds.has(row.post_id) || !validTermIds.has(row.term_id)) {
      continue;
    }
    const key = `${row.post_id}:${row.term_id}`;
    if (seen.has(key)) continue;
    seen.add(key);

    result.push(
      CleanPgPostTermSchema.parse({
        postId: row.post_id,
        termId: row.term_id,
      }),
    );
  }

  return result;
}

export function sanitizeLegacyComments(
  rows: RawMysqlComment[],
  validPostIds: Set<number>,
  nowIso = new Date().toISOString(),
): CleanPgComment[] {
  const cleaned: CleanPgComment[] = [];

  for (const row of rows) {
    if (!validPostIds.has(row.post_id)) continue;

    const content = stripNullBytes(row.content ?? '').trim();
    if (!content) continue;

    const authorName =
      stripNullBytes(normalizeText(row.author_name ?? '')).slice(0, 255) || 'کاربر مهمان';
    const rawParentId = row.parent_id && row.parent_id > 0 ? row.parent_id : null;

    cleaned.push(
      CleanPgCommentSchema.parse({
        id: row.id,
        postId: row.post_id,
        parentId: rawParentId,
        authorName,
        authorEmail: normalizeOptionalString(row.author_email, 255),
        authorIp: normalizeOptionalString(row.author_ip, 64),
        content,
        status: mapLegacyCommentStatus(row.status, row.approved),
        createdAt: parseMysqlTimestampToIso(row.created_at, nowIso),
      }),
    );
  }

  return topologicalSortByParent(cleaned);
}

export function sanitizeLegacyPostViews(
  rows: RawMysqlPostView[],
  validPostIds: Set<number>,
): CleanPgPostView[] {
  const aggregated = new Map<string, CleanPgPostView>();

  for (const row of rows) {
    if (!validPostIds.has(row.post_id)) continue;
    const viewDate = parseMysqlDateOnly(row.view_date);
    if (!viewDate) continue;

    const key = `${row.post_id}:${viewDate}`;
    const existing = aggregated.get(key);
    const count = Math.max(0, Number(row.view_count ?? 0));

    if (existing) {
      existing.viewCount += count;
    } else {
      aggregated.set(
        key,
        CleanPgPostViewSchema.parse({
          postId: row.post_id,
          viewDate,
          viewCount: count,
        }),
      );
    }
  }

  return Array.from(aggregated.values());
}
