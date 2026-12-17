import { and, desc, eq, ne, notInArray } from 'drizzle-orm';
import { resolveTermCtaSource } from '~/core/ctaContent';
import { normalizeWordPressHtml, processArticleHtml } from '#server/utils/htmlProcessor';
import { estimateReadingTimeMinutes } from '~/core/htmlProcessor';
import { safeDecodeUriComponent } from '~/core/routeUtils';
import type { PostCardDto, PostPageResponseDto } from '~/domain/post';

export default defineEventHandler(async (event) => {
  const rawSlug = getRouterParam(event, 'slug');
  if (!rawSlug) {
    throw createError({ statusCode: 400, message: 'نامک مقاله ارسال نشده است.' });
  }

  const decodedSlug = safeDecodeUriComponent(rawSlug);
  const previewRequested = getQuery(event).preview === 'true';
  const session = previewRequested ? await getAdminSession(event) : null;
  const isAdminPreview = Boolean(previewRequested && session?.authenticated);

  async function loadPostData(allowUnpublished: boolean): Promise<PostPageResponseDto> {
    const db = getDb();
    const [post] = await db
      .select({
        id: schema.posts.id,
        title: schema.posts.title,
        slug: schema.posts.slug,
        content: schema.posts.content,
        excerpt: schema.posts.excerpt,
        thumbnail: schema.posts.thumbnail,
        videoLink: schema.posts.videoLink,
        redirectUrl: schema.posts.redirectUrl,
        ctaMode: schema.posts.ctaMode,
        ctaOverride: schema.posts.ctaOverride,
        status: schema.posts.status,
        createdAt: schema.posts.createdAt,
        updatedAt: schema.posts.updatedAt,
      })
      .from(schema.posts)
      .where(eq(schema.posts.slug, decodedSlug))
      .limit(1);

    if (!post) {
      throw createError({ statusCode: 404, message: 'مقاله مورد نظر یافت نشد.' });
    }

    if (!allowUnpublished && post.redirectUrl && post.redirectUrl.trim() !== '') {
      return {
        redirectTo: encodeRedirectTarget(post.redirectUrl),
        post: null,
        terms: [],
        relatedPosts: [],
        ctaCategorySlug: null,
        categoryCtaConfig: null,
        processed: null,
        readingMinutes: 1,
      } satisfies PostPageResponseDto;
    }

    if (!allowUnpublished && post.status !== 'published') {
      throw createError({ statusCode: 404, message: 'مقاله مورد نظر در دسترس نیست.' });
    }

    const [termRows, allTerms] = await Promise.all([
      db
        .select({
          id: schema.terms.id,
          name: schema.terms.name,
          slug: schema.terms.slug,
          parentId: schema.terms.parentId,
          ctaConfig: schema.terms.ctaConfig,
        })
        .from(schema.terms)
        .innerJoin(schema.postTerms, eq(schema.postTerms.termId, schema.terms.id))
        .where(eq(schema.postTerms.postId, post.id))
        .orderBy(schema.terms.id),
      db
        .select({
          id: schema.terms.id,
          slug: schema.terms.slug,
          parentId: schema.terms.parentId,
          ctaConfig: schema.terms.ctaConfig,
        })
        .from(schema.terms),
    ]);

    const { ctaCategorySlug, categoryCtaConfig } = resolveTermCtaSource(termRows, allTerms);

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
          excerpt: schema.posts.excerpt,
          updatedAt: schema.posts.updatedAt,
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
        .select(postCardSelectFields)
        .from(schema.posts)
        .where(and(publishedMainPostWhere(), notInArray(schema.posts.id, excludeIds)))
        .orderBy(desc(schema.posts.createdAt))
        .limit(relatedLimit - relatedList.length);

      for (const r of backfillRows) {
        relatedList.push(toPostCardDto(r));
      }
    }

    const sanitizedContent = sanitizeArticleHtml(normalizeWordPressHtml(post.content));
    const processed = processArticleHtml(sanitizedContent);
    const readingMinutes = estimateReadingTimeMinutes(sanitizedContent);

    return {
      redirectTo: null,
      post: toPostDetailDto({
        ...post,
        content: sanitizedContent,
      }),
      terms: termRows.map(toTermPublicDto),
      relatedPosts: relatedList,
      ctaCategorySlug,
      categoryCtaConfig,
      processed,
      readingMinutes,
      isPreview: allowUnpublished && post.status !== 'published',
    } satisfies PostPageResponseDto;
  }

  if (isAdminPreview) {
    setResponseHeader(event, 'Cache-Control', CACHE_CONTROL_PRIVATE_NO_STORE);
    setResponseHeader(event, 'X-Robots-Tag', 'noindex, nofollow');
    return loadPostData(true);
  }

  setResponseHeader(event, 'Cache-Control', CACHE_CONTROL_PUBLIC_REVALIDATE);
  return getTimelessCached(buildPostDataIsrKey(decodedSlug), () => loadPostData(false));
});
