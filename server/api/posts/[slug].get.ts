import { and, desc, eq, ne, notInArray, sql } from 'drizzle-orm';
import { PostPageResponseDtoSchema, type PostCardDto } from '~/domain/post';
import { getDb, schema } from '../../db';
import { toPostCardDto, toPostDetailDto, toTermPublicDto } from '../../utils/dto';
import { publishedMainPostWhere } from '../../utils/postFilters';

export default defineEventHandler(async (event) => {
  const rawSlug = getRouterParam(event, 'slug');
  if (!rawSlug) {
    throw createError({ statusCode: 400, message: 'نامک مقاله ارسال نشده است.' });
  }

  let decodedSlug = rawSlug;
  try {
    decodedSlug = decodeURIComponent(rawSlug);
  } catch {
    decodedSlug = rawSlug;
  }

  const db = getDb();
  const [post] = await db
    .select()
    .from(schema.posts)
    .where(eq(schema.posts.slug, decodedSlug))
    .limit(1);

  if (!post) {
    throw createError({ statusCode: 404, message: 'مقاله مورد نظر یافت نشد.' });
  }

  if (post.redirectUrl && post.redirectUrl.trim() !== '') {
    const rawTarget = post.redirectUrl.trim();
    const redirectTo =
      rawTarget.startsWith('http://') || rawTarget.startsWith('https://') || rawTarget.startsWith('/')
        ? rawTarget
        : `/${encodeURI(rawTarget)}`;

    return PostPageResponseDtoSchema.parse({
      redirectTo,
      post: null,
      terms: [],
      relatedPosts: [],
    });
  }

  if (post.status !== 'published') {
    throw createError({ statusCode: 404, message: 'مقاله مورد نظر در دسترس نیست.' });
  }

  const termRows = await db
    .select({
      id: schema.terms.id,
      name: schema.terms.name,
      slug: schema.terms.slug,
      parentId: schema.terms.parentId,
    })
    .from(schema.terms)
    .innerJoin(schema.postTerms, eq(schema.postTerms.termId, schema.terms.id))
    .where(eq(schema.postTerms.postId, post.id))
    .orderBy(schema.terms.id);

  const primaryTerm = termRows[0] ?? null;
  const relatedLimit = 4;
  const relatedList: PostCardDto[] = [];

  if (primaryTerm) {
    const sameCategoryRows = await db
      .select({
        id: schema.posts.id,
        title: schema.posts.title,
        slug: schema.posts.slug,
        thumbnail: schema.posts.thumbnail,
      })
      .from(schema.posts)
      .innerJoin(schema.postTerms, eq(schema.postTerms.postId, schema.posts.id))
      .where(
        and(
          publishedMainPostWhere(),
          ne(schema.posts.id, post.id),
          eq(schema.postTerms.termId, primaryTerm.id),
        ),
      )
      .orderBy(desc(schema.posts.createdAt))
      .limit(relatedLimit);

    for (const r of sameCategoryRows) {
      relatedList.push(
        toPostCardDto({
          ...r,
          categoryName: primaryTerm.name,
          categorySlug: primaryTerm.slug,
        }),
      );
    }
  }

  if (relatedList.length < relatedLimit) {
    const excludeIds = [post.id, ...relatedList.map((p) => p.id)];
    const backfillRows = await db
      .select({
        id: schema.posts.id,
        title: schema.posts.title,
        slug: schema.posts.slug,
        thumbnail: schema.posts.thumbnail,
        categoryName: sql<string | null>`(
          SELECT t.name
          FROM terms t
          INNER JOIN post_terms pt ON pt.term_id = t.id
          WHERE pt.post_id = ${schema.posts.id}
          ORDER BY t.id ASC
          LIMIT 1
        )`,
        categorySlug: sql<string | null>`(
          SELECT t.slug
          FROM terms t
          INNER JOIN post_terms pt ON pt.term_id = t.id
          WHERE pt.post_id = ${schema.posts.id}
          ORDER BY t.id ASC
          LIMIT 1
        )`,
      })
      .from(schema.posts)
      .where(and(publishedMainPostWhere(), notInArray(schema.posts.id, excludeIds)))
      .orderBy(desc(schema.posts.createdAt))
      .limit(relatedLimit - relatedList.length);

    for (const r of backfillRows) {
      relatedList.push(toPostCardDto(r));
    }
  }

  return PostPageResponseDtoSchema.parse({
    redirectTo: null,
    post: toPostDetailDto(post),
    terms: termRows.map(toTermPublicDto),
    relatedPosts: relatedList,
  });
});
