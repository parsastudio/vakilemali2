import { MediaDeleteInputSchema } from '~/domain/media';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const { relativePath, force } = await readValidatedBody(
    event,
    MediaDeleteInputSchema,
    'مسیر فایل نامعتبر است.',
  );

  if (!force) {
    const inUsePost = await findPostUsingMedia(relativePath);

    if (inUsePost) {
      const locationLabel =
        inUsePost.usedIn === 'thumbnail' ? 'به عنوان تصویر شاخص' : 'در متن';
      throw createError({
        statusCode: 409,
        message: `این تصویر ${locationLabel} در نوشته «${inUsePost.title}» استفاده شده است.`,
      });
    }
  }

  const uploadsRoot = resolveUploadsRootDir(event);
  const removed = await deleteUploadedFile(uploadsRoot, relativePath);
  if (!removed) {
    throw createError({
      statusCode: 404,
      message: 'فایل مورد نظر یافت نشد یا قابل حذف نیست.',
    });
  }
  await invalidateMediaIndexCache();

  return {
    success: true,
    message: 'تصویر با موفقیت حذف شد.',
  };
});
