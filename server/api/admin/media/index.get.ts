import { MediaListResponseDtoSchema } from '~/domain/media';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);
  setResponseHeader(event, 'Cache-Control', 'private, no-cache, no-store, must-revalidate');

  const files = await scanUploadsDirectory();
  return MediaListResponseDtoSchema.parse({ files });
});
