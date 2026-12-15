import { MediaListQuerySchema, type MediaListResponseDto } from '~/domain/media';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);
  setResponseHeader(event, 'Cache-Control', 'private, no-cache, no-store, must-revalidate');

  const { page, limit, q } = validateWithSchema(
    MediaListQuerySchema,
    getQuery(event),
    'پارامترهای جستجوی رسانه نامعتبر است.',
  );
  const uploadsRoot = resolveUploadsRootDir(event);
  const allFiles = await scanUploadsDirectory(uploadsRoot);

  const queryLower = q.toLowerCase();
  const filtered = queryLower
    ? allFiles.filter(
        (f) =>
          f.name.toLowerCase().includes(queryLower) ||
          f.relativePath.toLowerCase().includes(queryLower),
      )
    : allFiles;

  const total = filtered.length;
  const totalPages = Math.ceil(total / limit);
  const offset = (page - 1) * limit;
  const pagedFiles = filtered.slice(offset, offset + limit);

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
