import { eq } from 'drizzle-orm';
import { MediaDeleteInputSchema } from '~/domain/media';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const rawBody = await readBody<Record<string, unknown>>(event).catch(() => null);
  const parsed = MediaDeleteInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      message: parsed.error.issues[0]?.message || 'مسیر فایل نامعتبر است.',
    });
  }

  const { relativePath, force } = parsed.data;
  const targetUrl = `/uploads/${relativePath}`;

  if (!force) {
    const db = getDb();
    const [inUsePost] = await db
      .select({ id: schema.posts.id, title: schema.posts.title })
      .from(schema.posts)
      .where(eq(schema.posts.thumbnail, targetUrl))
      .limit(1);

    if (inUsePost) {
      throw createError({
        statusCode: 409,
        message: `این تصویر به عنوان تصویر شاخص در نوشته «${inUsePost.title}» استفاده شده است.`,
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

  return {
    success: true,
    message: 'تصویر با موفقیت حذف شد.',
  };
});
