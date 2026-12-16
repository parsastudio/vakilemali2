import { eq } from 'drizzle-orm';
import type { H3Event } from 'h3';
import type { z } from 'zod';
import { getDb, schema } from '#server/db';
import { PositiveIdSchema } from '~/domain/common';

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

export function normalizeRedirectTarget(rawTarget: string): string {
  const trimmed = rawTarget.trim();
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }
  return `/${trimmed}`;
}
