import { and, eq, inArray, isNull, or, sql, type SQL } from 'drizzle-orm';
import type { AppDatabase } from '#server/db';
import { collectDescendantIds } from '~/core/treeBuilder';
import { postTerms, posts, terms } from '../db/schema';

export function publishedMainPostWhere(): SQL {
  return and(
    eq(posts.status, 'published'),
    eq(posts.type, 'post'),
    or(isNull(posts.redirectUrl), eq(posts.redirectUrl, '')),
  )!;
}

export function publishedPublicWhere(): SQL {
  return and(
    eq(posts.status, 'published'),
    or(isNull(posts.redirectUrl), eq(posts.redirectUrl, '')),
  )!;
}

export const postCardSelectFields = {
  id: posts.id,
  title: posts.title,
  slug: posts.slug,
  thumbnail: posts.thumbnail,
  excerpt: posts.excerpt,
  updatedAt: posts.updatedAt,
  categoryName: sql<string | null>`(
    SELECT t.name
    FROM terms t
    INNER JOIN post_terms pt ON pt.term_id = t.id
    WHERE pt.post_id = ${posts.id}
    ORDER BY t.id ASC
    LIMIT 1
  )`,
  categorySlug: sql<string | null>`(
    SELECT t.slug
    FROM terms t
    INNER JOIN post_terms pt ON pt.term_id = t.id
    WHERE pt.post_id = ${posts.id}
    ORDER BY t.id ASC
    LIMIT 1
  )`,
};

export function postHasTermWhere(termId: number): SQL {
  return sql`EXISTS (SELECT 1 FROM post_terms pt WHERE pt.post_id = ${posts.id} AND pt.term_id = ${termId})`;
}

export function postMissingTermWhere(termId: number): SQL {
  return sql`NOT EXISTS (SELECT 1 FROM post_terms pt WHERE pt.post_id = ${posts.id} AND pt.term_id = ${termId})`;
}

type PostTermsWriter = Pick<AppDatabase, 'insert' | 'delete'>;
type PostTermsStore = Pick<AppDatabase, 'select' | 'insert' | 'delete'>;

export async function insertUniquePostTerms(
  dbOrTx: PostTermsWriter,
  postId: number,
  categoryIds: readonly number[],
): Promise<number[]> {
  const uniqueCats = Array.from(new Set(categoryIds));
  if (uniqueCats.length > 0) {
    await dbOrTx.insert(postTerms).values(
      uniqueCats.map((termId) => ({
        postId,
        termId,
      })),
    );
  }
  return uniqueCats;
}

export async function replacePostTerms(
  dbOrTx: PostTermsWriter,
  postId: number,
  previousCategoryIds: readonly number[],
  nextCategoryIds: readonly number[],
): Promise<number[]> {
  await dbOrTx.delete(postTerms).where(eq(postTerms.postId, postId));
  const uniqueCats = await insertUniquePostTerms(dbOrTx, postId, nextCategoryIds);
  return Array.from(new Set([...previousCategoryIds, ...uniqueCats]));
}

export async function syncPostTerms(
  dbOrTx: PostTermsStore,
  postId: number,
  nextCategoryIds: readonly number[],
): Promise<number[]> {
  const prevTerms = await dbOrTx
    .select({ termId: postTerms.termId })
    .from(postTerms)
    .where(eq(postTerms.postId, postId));

  return replacePostTerms(
    dbOrTx,
    postId,
    prevTerms.map((t) => t.termId),
    nextCategoryIds,
  );
}

export async function findDescendantTermPostSlugs(
  dbOrTx: Pick<AppDatabase, 'selectDistinct'>,
  allTerms: ReadonlyArray<{ id: number; parentId: number | null }>,
  termId: number,
): Promise<string[]> {
  const affectedTermIds = Array.from(collectDescendantIds(allTerms, [termId]));
  if (affectedTermIds.length === 0) return [];

  const connectedPosts = await dbOrTx
    .selectDistinct({ slug: posts.slug })
    .from(posts)
    .innerJoin(postTerms, eq(posts.id, postTerms.postId))
    .where(inArray(postTerms.termId, affectedTermIds));

  return connectedPosts.map((p) => p.slug);
}
