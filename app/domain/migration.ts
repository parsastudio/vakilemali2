import { z } from 'zod';

export const LegacyPostStatusSchema = z.enum(['published', 'draft', 'archived']);
export const LegacyPostTypeSchema = z.enum(['post', 'page']);
export const LegacyCommentStatusSchema = z.enum(['pending', 'approved', 'spam']);

export const RawMysqlPostSchema = z.object({
  id: z.coerce.number().int().positive(),
  title: z.string().nullable().optional(),
  slug: z.string().nullable().optional(),
  content: z.string().nullable().optional(),
  excerpt: z.string().nullable().optional(),
  thumbnail: z.string().nullable().optional(),
  video_link: z.string().nullable().optional(),
  redirect_url: z.string().nullable().optional(),
  status: z.string().nullable().optional(),
  type: z.string().nullable().optional(),
  approved: z.union([z.boolean(), z.number(), z.string()]).nullable().optional(),
  view_count: z.coerce.number().int().nonnegative().nullable().optional(),
  created_at: z.union([z.date(), z.string()]).nullable().optional(),
  updated_at: z.union([z.date(), z.string()]).nullable().optional(),
});
export type RawMysqlPost = z.infer<typeof RawMysqlPostSchema>;

export const CleanPgPostSchema = z.object({
  id: z.number().int().positive(),
  title: z.string().min(1),
  slug: z.string().min(1).max(255),
  content: z.string(),
  excerpt: z.string().nullable(),
  thumbnail: z.string().max(500).nullable(),
  videoLink: z.string().nullable(),
  redirectUrl: z.string().max(500).nullable(),
  status: LegacyPostStatusSchema,
  type: LegacyPostTypeSchema,
  approved: z.boolean(),
  viewCount: z.number().int().nonnegative(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type CleanPgPost = z.infer<typeof CleanPgPostSchema>;

export const RawMysqlTermSchema = z.object({
  id: z.coerce.number().int().positive(),
  name: z.string().nullable().optional(),
  slug: z.string().nullable().optional(),
  parent_id: z.coerce.number().int().nullable().optional(),
});
export type RawMysqlTerm = z.infer<typeof RawMysqlTermSchema>;

export const CleanPgTermSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1).max(255),
  slug: z.string().min(1).max(255),
  parentId: z.number().int().positive().nullable(),
});
export type CleanPgTerm = z.infer<typeof CleanPgTermSchema>;

export const RawMysqlPostTermSchema = z.object({
  post_id: z.coerce.number().int().positive(),
  term_id: z.coerce.number().int().positive(),
});
export type RawMysqlPostTerm = z.infer<typeof RawMysqlPostTermSchema>;

export const CleanPgPostTermSchema = z.object({
  postId: z.number().int().positive(),
  termId: z.number().int().positive(),
});
export type CleanPgPostTerm = z.infer<typeof CleanPgPostTermSchema>;

export const RawMysqlCommentSchema = z.object({
  id: z.coerce.number().int().positive(),
  post_id: z.coerce.number().int().positive(),
  parent_id: z.coerce.number().int().nullable().optional(),
  author_name: z.string().nullable().optional(),
  author_email: z.string().nullable().optional(),
  author_ip: z.string().nullable().optional(),
  content: z.string().nullable().optional(),
  status: z.string().nullable().optional(),
  approved: z.union([z.boolean(), z.number(), z.string()]).nullable().optional(),
  created_at: z.union([z.date(), z.string()]).nullable().optional(),
});
export type RawMysqlComment = z.infer<typeof RawMysqlCommentSchema>;

export const CleanPgCommentSchema = z.object({
  id: z.number().int().positive(),
  postId: z.number().int().positive(),
  parentId: z.number().int().positive().nullable(),
  authorName: z.string().min(1).max(255),
  authorEmail: z.string().max(255).nullable(),
  authorIp: z.string().max(64).nullable(),
  content: z.string().min(1),
  status: LegacyCommentStatusSchema,
  createdAt: z.string(),
});
export type CleanPgComment = z.infer<typeof CleanPgCommentSchema>;

export const RawMysqlPostViewSchema = z.object({
  post_id: z.coerce.number().int().positive(),
  view_date: z.union([z.date(), z.string()]),
  view_count: z.coerce.number().int().nonnegative(),
});
export type RawMysqlPostView = z.infer<typeof RawMysqlPostViewSchema>;

export const CleanPgPostViewSchema = z.object({
  postId: z.number().int().positive(),
  viewDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  viewCount: z.number().int().nonnegative(),
});
export type CleanPgPostView = z.infer<typeof CleanPgPostViewSchema>;

export const CleanMigrationDatasetSchema = z.object({
  posts: z.array(CleanPgPostSchema),
  terms: z.array(CleanPgTermSchema),
  postTerms: z.array(CleanPgPostTermSchema),
  comments: z.array(CleanPgCommentSchema),
  postViews: z.array(CleanPgPostViewSchema),
});
export type CleanMigrationDataset = z.infer<typeof CleanMigrationDatasetSchema>;
