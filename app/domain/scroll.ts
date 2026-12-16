import { z } from 'zod';

export const ARTICLE_SCROLL_STORAGE_KEY = 'vakilemali_article_scroll_v1';
export const SCROLL_RESTORE_MAX_AGE_MS = 6 * 60 * 60 * 1000;
export const SCROLL_RESTORE_MIN_Y = 120;
export const MAX_STORED_SCROLL_ENTRIES = 25;

export const NavigationKindSchema = z.enum([
  'navigate',
  'reload',
  'back_forward',
  'prerender',
  'unknown',
]);
export type NavigationKind = z.infer<typeof NavigationKindSchema>;

export const ArticleScrollSnapshotSchema = z.object({
  path: z.string().min(1),
  scrollY: z.number().min(0),
  scrollRatio: z.number().min(0).max(1),
  viewportWidth: z.number().positive(),
  docHeight: z.number().positive(),
  savedAt: z.number().positive(),
});
export type ArticleScrollSnapshot = z.infer<typeof ArticleScrollSnapshotSchema>;

export const ArticleScrollStoreSchema = z.object({
  lastActivePath: z.string().nullable().default(null),
  entries: z.record(z.string(), ArticleScrollSnapshotSchema).default({}),
});
export type ArticleScrollStore = z.infer<typeof ArticleScrollStoreSchema>;
