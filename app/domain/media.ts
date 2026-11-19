import { z } from 'zod';

export const MediaFileDtoSchema = z.object({
  url: z.string(),
  name: z.string(),
  createdAt: z.string(),
});
export type MediaFileDto = z.infer<typeof MediaFileDtoSchema>;

export const MediaListResponseDtoSchema = z.object({
  files: z.array(MediaFileDtoSchema),
});
export type MediaListResponseDto = z.infer<typeof MediaListResponseDtoSchema>;

export const MediaUploadResponseDtoSchema = z.object({
  url: z.string(),
  name: z.string(),
});
export type MediaUploadResponseDto = z.infer<typeof MediaUploadResponseDtoSchema>;
