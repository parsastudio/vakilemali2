import { normalizeText } from '~/core/normalize';
import { MediaListQuerySchema, MediaListResponseDtoSchema } from '~/domain/media';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);
  setResponseHeader(event, 'Cache-Control', 'private, no-cache, no-store, must-revalidate');

  const rawQuery = getQuery(event);
  const parsed = MediaListQuerySchema.safeParse({
    page: rawQuery.page,
    limit: rawQuery.limit,
    q: typeof rawQuery.q === 'string' ? normalizeText(rawQuery.q) : '',
  });

  if (!parsed.success) {
    throw createError({ statusCode: 400, message: 'پارامترهای جستجوی رسانه نامعتبر است.' });
  }

  const { page, limit, q } = parsed.data;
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

  return MediaListResponseDtoSchema.parse({
    files: pagedFiles,
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  });
});
