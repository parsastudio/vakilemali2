import { and, isNotNull, ne, sql } from 'drizzle-orm';
import { safeDecodeUriComponent } from '~/core/routeUtils';
import { MediaListQuerySchema, type MediaListResponseDto } from '~/domain/media';

function normalizeMediaRefPath(rawRef: string): string | null {
  const withoutHashQuery = rawRef.split('#')[0]?.split('?')[0]?.trim() ?? '';
  if (!withoutHashQuery) return null;

  const decoded = safeDecodeUriComponent(withoutHashQuery);
  const uploadsMarkerIndex = decoded.toLowerCase().indexOf('uploads/');
  if (uploadsMarkerIndex === -1) {
    return decoded.replace(/^\/+/, '');
  }
  return decoded.slice(uploadsMarkerIndex + 'uploads/'.length).replace(/^\/+/, '');
}

export default defineEventHandler(async (event) => {
  await requireAdmin(event);
  setResponseHeader(event, 'Cache-Control', 'private, no-cache, no-store, must-revalidate');

  const { page, limit, q, unusedOnly } = validateWithSchema(
    MediaListQuerySchema,
    getQuery(event),
    'پارامترهای جستجوی رسانه نامعتبر است.',
  );
  const uploadsRoot = resolveUploadsRootDir(event);
  const allFiles = await getCachedMediaFiles(uploadsRoot);

  const queryLower = q.toLowerCase();
  const searchFiltered = queryLower
    ? allFiles.filter(
        (f) =>
          f.name.toLowerCase().includes(queryLower) ||
          f.relativePath.toLowerCase().includes(queryLower),
      )
    : allFiles;

  let isFileUsed: ((file: { url: string; relativePath: string }) => boolean) | null = null;
  if (searchFiltered.length > 0) {
    const db = getDb();
    const [thumbRows, contentRefRows] = await Promise.all([
      db
        .selectDistinct({ thumbnail: schema.posts.thumbnail })
        .from(schema.posts)
        .where(and(isNotNull(schema.posts.thumbnail), ne(schema.posts.thumbnail, ''))),
      db.execute<{ ref: string }>(sql`
        SELECT DISTINCT m[1] AS ref
        FROM ${schema.posts},
        LATERAL regexp_matches(${schema.posts.content}, 'uploads/([^"''\\s<>?#)]+)', 'gi') AS m
        WHERE ${schema.posts.content} ILIKE '%uploads/%'
      `),
    ]);

    const usedThumbnails = new Set<string>();
    const usedRelativePaths = new Set<string>();

    for (const row of thumbRows) {
      const rawThumb = row.thumbnail?.trim();
      if (!rawThumb) continue;
      usedThumbnails.add(rawThumb);
      const rel = normalizeMediaRefPath(rawThumb);
      if (rel) {
        usedRelativePaths.add(rel);
      }
    }

    for (const row of contentRefRows) {
      const rawRef = typeof row.ref === 'string' ? row.ref.trim() : '';
      if (!rawRef) continue;
      const rel = normalizeMediaRefPath(rawRef);
      if (rel) {
        usedRelativePaths.add(rel);
        usedThumbnails.add(`/uploads/${rel}`);
      }
    }

    isFileUsed = (f) => usedThumbnails.has(f.url) || usedRelativePaths.has(f.relativePath);
  }

  const filtered = unusedOnly && isFileUsed ? searchFiltered.filter((f) => !isFileUsed(f)) : searchFiltered;
  const total = filtered.length;
  const totalPages = Math.ceil(total / limit);
  const offset = (page - 1) * limit;
  const pagedFiles = filtered.slice(offset, offset + limit).map((file) => ({
    ...file,
    isUsed: unusedOnly ? false : isFileUsed ? isFileUsed(file) : undefined,
  }));

  return {
    files: pagedFiles,
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  } satisfies MediaListResponseDto;
});
