import { mkdir, readdir, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { and, isNotNull, ne, sql } from 'drizzle-orm';
import type { H3Event } from 'h3';
import sharp from 'sharp';
import { getDb, schema } from '#server/db';
import { normalizeSlug } from '~/core/normalize';
import { safeDecodeUriComponent } from '~/core/routeUtils';
import type { MediaFileDto } from '~/domain/media';

export type DetectedImageFormat = 'jpeg' | 'png' | 'gif' | 'webp';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_EXT_REGEX = /\.(jpg|jpeg|png|gif|webp)$/i;

const MIME_BY_EXT: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
};

export function getImageMimeTypeForPath(filePath: string): string | null {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_BY_EXT[ext] ?? null;
}

export function detectImageFormatFromBuffer(buffer: Buffer): DetectedImageFormat | null {
  if (buffer.length < 12) {
    return null;
  }

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpeg';
  }

  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }

  const header6 = buffer.subarray(0, 6).toString('ascii');
  if (header6 === 'GIF87a' || header6 === 'GIF89a') {
    return 'gif';
  }

  const riff = buffer.subarray(0, 4).toString('ascii');
  const webp = buffer.subarray(8, 12).toString('ascii');
  if (riff === 'RIFF' && webp === 'WEBP') {
    return 'webp';
  }

  return null;
}

export function resolveUploadsRootDir(event?: H3Event): string {
  const configured =
    event && typeof useRuntimeConfig === 'function'
      ? useRuntimeConfig(event).uploadsDir
      : '';
  const rawDir = configured || process.env.NUXT_UPLOADS_DIR || './storage/uploads';
  return path.resolve(process.cwd(), rawDir);
}

export function resolveSafeSubpath(rootDir: string, unsafeRelativePath: string): string | null {
  const normalized = unsafeRelativePath.replace(/\\/g, '/').replace(/^\/+/, '');
  if (!normalized || normalized.includes('\0')) {
    return null;
  }

  const resolvedRoot = path.resolve(rootDir);
  const candidate = path.resolve(resolvedRoot, normalized);
  if (candidate !== resolvedRoot && !candidate.startsWith(`${resolvedRoot}${path.sep}`)) {
    return null;
  }

  return candidate;
}

export async function scanUploadsDirectory(uploadsRoot: string): Promise<MediaFileDto[]> {
  const resolvedRoot = path.resolve(uploadsRoot);

  async function walk(dir: string): Promise<MediaFileDto[]> {
    const resolvedDir = path.resolve(dir);
    if (resolvedDir !== resolvedRoot && !resolvedDir.startsWith(`${resolvedRoot}${path.sep}`)) {
      return [];
    }

    const entries = await readdir(resolvedDir, { withFileTypes: true }).catch(() => []);
    const nested = await Promise.all(
      entries.map(async (entry) => {
        const fullPath = path.join(resolvedDir, entry.name);
        if (entry.isDirectory()) {
          return walk(fullPath);
        }
        if (entry.isFile() && ALLOWED_IMAGE_EXT_REGEX.test(entry.name)) {
          try {
            const info = await stat(fullPath);
            const rel = path.relative(resolvedRoot, fullPath).split(path.sep).join('/');
            return [
              {
                url: `/uploads/${rel}`,
                relativePath: rel,
                name: entry.name,
                sizeBytes: info.size,
                createdAt: info.mtime.toISOString(),
              },
            ];
          } catch {
            return [];
          }
        }
        return [];
      }),
    );

    return nested.flat();
  }

  const files = await walk(resolvedRoot);
  files.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return files;
}

const MEDIA_INDEX_CACHE_KEY = 'media:files-index';

export async function getCachedMediaFiles(uploadsRoot: string): Promise<MediaFileDto[]> {
  const storage = useStorage('cache');
  const cached = await storage.getItem<MediaFileDto[]>(MEDIA_INDEX_CACHE_KEY);
  if (Array.isArray(cached)) {
    return cached;
  }

  const fresh = await scanUploadsDirectory(uploadsRoot);
  await storage.setItem(MEDIA_INDEX_CACHE_KEY, fresh, { ttl: 120 });
  return fresh;
}

export async function invalidateMediaIndexCache(): Promise<void> {
  const storage = useStorage('cache');
  await storage.removeItem(MEDIA_INDEX_CACHE_KEY);
}

export async function processAndSaveUploadedImage(
  buffer: Buffer,
  originalFilename: string,
  uploadsRoot: string,
): Promise<{ url: string; relativePath: string; name: string; sizeBytes: number }> {
  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
    throw createError({
      statusCode: 400,
      message: 'حجم فایل باید بین ۱ بایت تا ۱۰ مگابایت باشد.',
    });
  }

  const format = detectImageFormatFromBuffer(buffer);
  if (!format) {
    throw createError({
      statusCode: 400,
      message: 'فرمت واقعی فایل نامعتبر است. فقط تصاویر استاندارد JPEG، PNG، GIF و WebP مجاز هستند.',
    });
  }

  const parsedName = path.parse(originalFilename || 'image');
  const baseSlug = normalizeSlug(parsedName.name, 48) || 'media';
  const uniqueId = randomUUID().slice(0, 8);
  const ext = format === 'gif' ? '.gif' : '.webp';
  const finalName = `${baseSlug}-${Date.now()}-${uniqueId}${ext}`;

  const now = new Date();
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const relativePath = `${year}/${month}/${finalName}`;

  const targetFile = resolveSafeSubpath(uploadsRoot, relativePath);
  if (!targetFile) {
    throw createError({ statusCode: 400, message: 'مسیر ذخیره‌سازی نامعتبر است.' });
  }

  await mkdir(path.dirname(targetFile), { recursive: true });

  let outputBuffer: Buffer;
  if (format === 'gif') {
    outputBuffer = await sharp(buffer, { animated: true })
      .resize({ width: 1080, height: 1080, fit: 'inside', withoutEnlargement: true })
      .gif()
      .toBuffer();
  } else {
    outputBuffer = await sharp(buffer)
      .rotate()
      .resize({ width: 1080, height: 1080, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82, effort: 5 })
      .toBuffer();
  }

  await writeFile(targetFile, outputBuffer);

  return {
    url: `/uploads/${relativePath}`,
    relativePath,
    name: finalName,
    sizeBytes: outputBuffer.length,
  };
}

export function normalizeMediaRefPath(rawRef: string): string | null {
  const withoutHashQuery = rawRef.split('#')[0]?.split('?')[0]?.trim() ?? '';
  if (!withoutHashQuery) return null;

  const decoded = safeDecodeUriComponent(withoutHashQuery);
  const uploadsMarkerIndex = decoded.toLowerCase().indexOf('uploads/');
  if (uploadsMarkerIndex === -1) {
    return decoded.replace(/^\/+/, '');
  }
  return decoded.slice(uploadsMarkerIndex + 'uploads/'.length).replace(/^\/+/, '');
}

export async function collectUsedMediaRefs(): Promise<{
  usedThumbnails: Set<string>;
  usedRelativePaths: Set<string>;
}> {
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

  return { usedThumbnails, usedRelativePaths };
}

export async function findPostUsingMedia(
  relativePath: string,
): Promise<{ id: number; title: string; usedIn: 'thumbnail' | 'content' } | null> {
  const normalizedTarget = normalizeMediaRefPath(relativePath);
  if (!normalizedTarget) {
    return null;
  }

  const db = getDb();
  const [thumbRows, contentRefRows] = await Promise.all([
    db
      .select({
        id: schema.posts.id,
        title: schema.posts.title,
        thumbnail: schema.posts.thumbnail,
      })
      .from(schema.posts)
      .where(and(isNotNull(schema.posts.thumbnail), ne(schema.posts.thumbnail, ''))),
    db.execute<{ id: number; title: string; ref: string }>(sql`
      SELECT ${schema.posts.id} AS id, ${schema.posts.title} AS title, m[1] AS ref
      FROM ${schema.posts},
      LATERAL regexp_matches(${schema.posts.content}, 'uploads/([^"''\\s<>?#)]+)', 'gi') AS m
      WHERE ${schema.posts.content} ILIKE '%uploads/%'
    `),
  ]);

  for (const row of thumbRows) {
    const rawThumb = row.thumbnail?.trim();
    if (!rawThumb) continue;
    if (normalizeMediaRefPath(rawThumb) === normalizedTarget) {
      return { id: row.id, title: row.title, usedIn: 'thumbnail' };
    }
  }

  for (const row of contentRefRows) {
    const rawRef = typeof row.ref === 'string' ? row.ref.trim() : '';
    if (!rawRef) continue;
    if (normalizeMediaRefPath(rawRef) === normalizedTarget) {
      return { id: Number(row.id), title: String(row.title), usedIn: 'content' };
    }
  }

  return null;
}

export async function deleteUploadedFile(uploadsRoot: string, relativePath: string): Promise<boolean> {
  const targetFile = resolveSafeSubpath(uploadsRoot, relativePath);
  if (!targetFile) {
    return false;
  }

  const mime = getImageMimeTypeForPath(targetFile);
  if (!mime) {
    return false;
  }

  try {
    await unlink(targetFile);
    return true;
  } catch {
    return false;
  }
}
