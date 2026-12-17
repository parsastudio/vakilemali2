import { and, eq, ne } from 'drizzle-orm';
import type { H3Event } from 'h3';
import type { z } from 'zod';
import { getDb, schema } from '#server/db';
import { normalizeSlug, normalizeText } from '~/core/normalize';
import { PositiveIdSchema } from '~/domain/common';

export const CACHE_CONTROL_PUBLIC_REVALIDATE = 'public, max-age=0, must-revalidate';
export const CACHE_CONTROL_PRIVATE_NO_STORE = 'private, no-cache, no-store, must-revalidate';

export function buildPaginationMeta(page: number, limit: number, total: number) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
}

export async function readJsonBody(event: H3Event): Promise<Record<string, unknown>> {
  const rawBody = await readBody<unknown>(event).catch(() => null);
  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    throw createError({ statusCode: 400, message: 'بدنه درخواست نامعتبر است.' });
  }
  return rawBody as Record<string, unknown>;
}

export function validateWithSchema<TSchema extends z.ZodTypeAny>(
  schema: TSchema,
  input: unknown,
  fallbackMessage = 'اطلاعات ارسالی نامعتبر است.',
): z.infer<TSchema> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      message: parsed.error.issues[0]?.message || fallbackMessage,
    });
  }
  return parsed.data as z.infer<TSchema>;
}

export async function readValidatedBody<TSchema extends z.ZodTypeAny>(
  event: H3Event,
  schema: TSchema,
  fallbackMessage = 'اطلاعات ارسالی نامعتبر است.',
): Promise<z.infer<TSchema>> {
  const rawBody = await readJsonBody(event);
  return validateWithSchema(schema, rawBody, fallbackMessage);
}

export function readPositiveIdParam(
  event: H3Event,
  paramName = 'id',
  errorMessage = 'شناسه نامعتبر است.',
): number {
  const parsed = PositiveIdSchema.safeParse(getRouterParam(event, paramName));
  if (!parsed.success) {
    throw createError({ statusCode: 400, message: errorMessage });
  }
  return parsed.data;
}

export async function getPostSlugById(postId: number): Promise<string | null> {
  const db = getDb();
  const [row] = await db
    .select({ slug: schema.posts.slug })
    .from(schema.posts)
    .where(eq(schema.posts.id, postId))
    .limit(1);
  return row?.slug ?? null;
}

export function resolveBodyWithFallbackSlug(
  rawBody: Record<string, unknown>,
  sourceField: 'title' | 'name',
  maxSlugLength: number,
): Record<string, unknown> {
  const sourceValue = rawBody[sourceField];
  const sourceText = typeof sourceValue === 'string' ? normalizeText(sourceValue) : '';
  const rawSlug = typeof rawBody.slug === 'string' ? rawBody.slug.trim() : '';
  return {
    ...rawBody,
    slug: rawSlug || normalizeSlug(sourceText, maxSlugLength),
  };
}

export async function ensureUniqueEntitySlug(
  entity: 'post' | 'term',
  slug: string,
  excludeId?: number,
  conflictMessage = 'این نامک (Slug) قبلاً ثبت شده است.',
): Promise<void> {
  const db = getDb();
  const [duplicate] =
    entity === 'post'
      ? await db
          .select({ id: schema.posts.id })
          .from(schema.posts)
          .where(
            excludeId !== undefined
              ? and(eq(schema.posts.slug, slug), ne(schema.posts.id, excludeId))
              : eq(schema.posts.slug, slug),
          )
          .limit(1)
      : await db
          .select({ id: schema.terms.id })
          .from(schema.terms)
          .where(
            excludeId !== undefined
              ? and(eq(schema.terms.slug, slug), ne(schema.terms.id, excludeId))
              : eq(schema.terms.slug, slug),
          )
          .limit(1);

  if (duplicate) {
    throw createError({ statusCode: 409, message: conflictMessage });
  }
}

export function normalizeRedirectTarget(rawTarget: string): string {
  const trimmed = rawTarget.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  if (trimmed.startsWith('//')) {
    return `/${trimmed.replace(/^\/+/, '')}`;
  }
  if (trimmed.startsWith('/')) {
    return trimmed;
  }
  return `/${trimmed}`;
}

export function encodeRedirectTarget(rawTarget: string): string {
  const normalized = normalizeRedirectTarget(rawTarget);
  try {
    return encodeURI(decodeURI(normalized));
  } catch {
    return encodeURI(normalized);
  }
}
