import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';

export default defineEventHandler(async (event) => {
  const rawParam = getRouterParam(event, 'path');
  if (!rawParam) {
    throw createError({ statusCode: 404, message: 'فایل یافت نشد.' });
  }

  let decodedPath = rawParam;
  try {
    decodedPath = decodeURIComponent(rawParam);
  } catch {
    decodedPath = rawParam;
  }

  const mimeType = getImageMimeTypeForPath(decodedPath);
  if (!mimeType) {
    throw createError({ statusCode: 404, message: 'فرمت فایل مجاز نیست.' });
  }

  const primaryRoot = resolveUploadsRootDir(event);
  const fallbackPublicUploads = path.resolve(process.cwd(), 'public', 'uploads');

  const candidates = [
    resolveSafeSubpath(primaryRoot, decodedPath),
    resolveSafeSubpath(fallbackPublicUploads, decodedPath),
  ].filter((p): p is string => p !== null);

  for (const filePath of candidates) {
    try {
      const fileStat = await stat(filePath);
      if (!fileStat.isFile()) continue;

      const etag = `W/"${fileStat.size}-${Math.floor(fileStat.mtimeMs)}"`;
      if (getHeader(event, 'if-none-match') === etag) {
        setResponseStatus(event, 304);
        return '';
      }

      setResponseHeader(event, 'Content-Type', mimeType);
      setResponseHeader(event, 'Content-Length', String(fileStat.size));
      setResponseHeader(event, 'ETag', etag);
      setResponseHeader(event, 'Cache-Control', 'public, max-age=31536000, immutable');
      setResponseHeader(event, 'X-Content-Type-Options', 'nosniff');

      return sendStream(event, createReadStream(filePath));
    } catch {
      continue;
    }
  }

  throw createError({ statusCode: 404, message: 'تصویر مورد نظر یافت نشد.' });
});
