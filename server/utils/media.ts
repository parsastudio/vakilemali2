import { mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { normalizeSlug } from '~/core/normalize';
import type { MediaFileDto } from '~/domain/media';

export type DetectedImageFormat = 'jpeg' | 'png' | 'gif' | 'webp';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_EXT_REGEX = /\.(jpg|jpeg|png|gif|webp)$/i;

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

export function getUploadsDirectories(): { publicDir: string; uploadsDir: string } {
  const publicDir = path.resolve(process.cwd(), 'public');
  const uploadsDir = path.resolve(publicDir, 'uploads');
  return { publicDir, uploadsDir };
}

export async function scanUploadsDirectory(): Promise<MediaFileDto[]> {
  const { publicDir, uploadsDir } = getUploadsDirectories();

  async function walk(dir: string): Promise<MediaFileDto[]> {
    const resolvedDir = path.resolve(dir);
    if (resolvedDir !== uploadsDir && !resolvedDir.startsWith(`${uploadsDir}${path.sep}`)) {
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
            const rel = path.relative(publicDir, fullPath).split(path.sep).join('/');
            return [
              {
                url: `/${rel}`,
                name: entry.name,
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

  const files = await walk(uploadsDir);
  files.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return files;
}

export async function processAndSaveUploadedImage(
  buffer: Buffer,
  originalFilename: string,
): Promise<{ url: string; name: string }> {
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

  const { uploadsDir } = getUploadsDirectories();
  const targetDir = path.resolve(uploadsDir, year, month);
  if (!targetDir.startsWith(`${uploadsDir}${path.sep}`)) {
    throw createError({ statusCode: 400, message: 'مسیر ذخیره‌سازی نامعتبر است.' });
  }

  await mkdir(targetDir, { recursive: true });
  const targetFile = path.resolve(targetDir, finalName);
  if (!targetFile.startsWith(`${targetDir}${path.sep}`)) {
    throw createError({ statusCode: 400, message: 'نام فایل نامعتبر است.' });
  }

  let outputBuffer: Buffer;
  if (format === 'gif') {
    outputBuffer = await sharp(buffer, { animated: true })
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .gif()
      .toBuffer();
  } else {
    outputBuffer = await sharp(buffer)
      .rotate()
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer();
  }

  await writeFile(targetFile, outputBuffer);

  return {
    url: `/uploads/${year}/${month}/${finalName}`,
    name: finalName,
  };
}
