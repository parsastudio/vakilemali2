import type { MediaUploadResponseDto } from '~/domain/media';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const parts = await readMultipartFormData(event);
  const filePart = parts?.find((p) => p.name === 'file' && p.data);

  if (!filePart || !filePart.data) {
    throw createError({
      statusCode: 400,
      message: 'فایلی برای آپلود ارسال نشده است.',
    });
  }

  const uploadsRoot = resolveUploadsRootDir(event);
  const saved = await processAndSaveUploadedImage(
    filePart.data,
    filePart.filename || 'upload-image',
    uploadsRoot,
  );
  await invalidateMediaIndexCache();

  return saved satisfies MediaUploadResponseDto;
});
