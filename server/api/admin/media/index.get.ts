import { MediaListQuerySchema, type MediaListResponseDto } from '~/domain/media';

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

  let isFileUsed: ((file: { url: string; relativePath: string }) => boolean) | null = null;
  if (allFiles.length > 0) {
    const db = getDb();
    const postRefs = await db
      .select({
        thumbnail: schema.posts.thumbnail,
        content: schema.posts.content,
      })
      .from(schema.posts);

    const usedThumbnails = new Set(
      postRefs.map((p) => p.thumbnail?.trim()).filter((t): t is string => Boolean(t)),
    );
    const combinedContents = postRefs.map((p) => p.content).join('\n');

    isFileUsed = (f) =>
      usedThumbnails.has(f.url) ||
      combinedContents.includes(f.url) ||
      combinedContents.includes(f.relativePath);
  }

  const pool = unusedOnly && isFileUsed ? allFiles.filter((f) => !isFileUsed(f)) : allFiles;

  const queryLower = q.toLowerCase();
  const filtered = queryLower
    ? pool.filter(
        (f) =>
          f.name.toLowerCase().includes(queryLower) ||
          f.relativePath.toLowerCase().includes(queryLower),
      )
    : pool;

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
