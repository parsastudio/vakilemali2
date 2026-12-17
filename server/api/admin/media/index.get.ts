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
    const { usedThumbnails, usedRelativePaths } = await collectUsedMediaRefs();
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
