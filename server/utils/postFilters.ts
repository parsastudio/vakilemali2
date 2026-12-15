import { and, eq, isNull, or, sql, type SQL } from 'drizzle-orm';
import type { AppDatabase } from '#server/db';
import { postTerms, posts } from '../db/schema';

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

type PostTermsWriter = Pick<AppDatabase, 'insert' | 'delete'>;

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
