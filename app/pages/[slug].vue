<script setup lang="ts">
import { CalendarDays, ChevronLeft, Clock, FolderOpen, User } from 'lucide-vue-next';
import {
  estimateReadingTimeMinutes,
  processArticleHtml,
  stripHtmlToText,
} from '~/core/htmlProcessor';
import { buildBlogPostingJsonLd, buildBreadcrumbListJsonLd } from '~/core/schemaOrg';
import { buildCommentTree } from '~/core/treeBuilder';
import type { CommentListResponseDto } from '~/domain/comment';
import type { PostPageResponseDto } from '~/domain/post';

const config = useRuntimeConfig();
const route = useRoute();
const rawSlug = computed(() => String(route.params.slug ?? ''));

const { data, error } = await useFetch<PostPageResponseDto>(
  () => `/api/posts/${encodeURIComponent(rawSlug.value)}`,
  {
    key: `post-detail-${rawSlug.value}`,
  },
);

if (error.value) {
  throw createError({
    statusCode: error.value.statusCode || 404,
    statusMessage: 'مقاله مورد نظر یافت نشد.',
    fatal: true,
  });
}

if (data.value?.redirectTo) {
  await navigateTo(data.value.redirectTo, {
    redirectCode: 301,
    external: /^https?:\/\//i.test(data.value.redirectTo),
  });
}

const post = computed(() => data.value?.post ?? null);
if (!post.value) {
  throw createError({
    statusCode: 404,
    statusMessage: 'مقاله مورد نظر یافت نشد.',
    fatal: true,
  });
}

const terms = computed(() => data.value?.terms ?? []);
const relatedPosts = computed(() => data.value?.relatedPosts ?? []);
const primaryCategory = computed(() => terms.value[0] ?? null);
const secondaryTerms = computed(() => terms.value.slice(1));
const processed = computed(() => processArticleHtml(post.value?.content));
const readingMinutes = computed(() => estimateReadingTimeMinutes(post.value?.content));
const isUpdated = computed(
  () => Boolean(post.value?.updatedAt && post.value.updatedAt !== post.value.createdAt),
);
const displayDate = computed(() => post.value?.updatedAt || post.value?.createdAt || '');
const formattedDate = computed(() =>
  displayDate.value ? formatJalaliDate(displayDate.value, { format: 'long' }) : '',
);

const siteUrl = config.public.siteUrl.replace(/\/+$/, '');
const canonicalUrl = computed(() => `${siteUrl}/${encodeURIComponent(post.value?.slug ?? rawSlug.value)}`);
const description = computed(
  () => post.value?.excerpt?.trim() || stripHtmlToText(post.value?.content, 155) || post.value?.title || '',
);
const ogImage = computed(() => {
  const thumb = post.value?.thumbnail || '/uploads/logo.webp';
  return /^https?:\/\//i.test(thumb) ? thumb : `${siteUrl}${thumb.startsWith('/') ? '' : '/'}${thumb}`;
});

useSeoMeta({
  title: () => post.value?.title ?? config.public.siteName,
  description: () => description.value,
  ogTitle: () => post.value?.title ?? '',
  ogDescription: () => description.value,
  ogUrl: () => canonicalUrl.value,
  ogSiteName: config.public.siteName,
  ogLocale: 'fa_IR',
  ogType: 'article',
  ogImage: () => ogImage.value,
  twitterCard: 'summary_large_image',
  twitterTitle: () => post.value?.title ?? '',
  twitterDescription: () => description.value,
  twitterImage: () => ogImage.value,
});

const siteSchemaConfig = {
  siteUrl: config.public.siteUrl,
  siteName: config.public.siteName,
  lawyerName: config.public.lawyerName,
  lawyerPhone: config.public.lawyerPhone,
};

useHead(() => ({
  link: [{ rel: 'canonical', href: canonicalUrl.value }],
  script: post.value
    ? [
        {
          type: 'application/ld+json',
          innerHTML: JSON.stringify(
            buildBlogPostingJsonLd(post.value, terms.value, siteSchemaConfig),
          ),
        },
        {
          type: 'application/ld+json',
          innerHTML: JSON.stringify(
            buildBreadcrumbListJsonLd(
              post.value.title,
              post.value.slug,
              primaryCategory.value,
              siteSchemaConfig,
            ),
          ),
        },
      ]
    : [],
}));

const { setEditPostId } = useCurrentEditPost();
const analytics = useAnalytics();
const postIdRef = computed(() => post.value?.id ?? null);

const {
  data: commentsData,
  status: commentsStatus,
  error: commentsError,
  refresh: refreshComments,
} = await useFetch<CommentListResponseDto>(
  () => `/api/comments/post/${post.value!.id}`,
  {
    key: `post-comments-${post.value.id}`,
  },
);

const commentTree = computed(() => buildCommentTree(commentsData.value?.comments ?? []));
const commentsTotalCount = computed(() => commentsData.value?.totalCount ?? 0);
const isCommentsLoading = computed(() => commentsStatus.value === 'pending');
const commentsErrorMessage = computed(() =>
  commentsError.value ? 'خطا در بارگذاری دیدگاه‌ها. لطفاً مجدداً تلاش کنید.' : null,
);
const commentsAction = usePostComments(postIdRef);

onMounted(() => {
  if (post.value?.id) {
    setEditPostId(post.value.id);
    analytics.setActiveArticle(route.path, post.value.id);
  }
});

onBeforeUnmount(() => {
  setEditPostId(null);
  analytics.setActiveArticle(route.path, null);
});
</script>

<template>
  <UiPageErrorBoundary>
    <div v-if="post" class="w-full pb-28 lg:pb-16">
      <div class="mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6 md:pt-14">
        <div class="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          <div class="min-w-0 lg:col-span-8">
            <article class="max-w-3xl">
              <header class="mb-8">
                <nav aria-label="مسیر صفحه" class="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                  <NuxtLink to="/" class="transition-colors hover:text-primary">صفحه اصلی</NuxtLink>
                  <ChevronLeft class="h-3.5 w-3.5" />
                  <NuxtLink to="/articles" class="transition-colors hover:text-primary">مقالات</NuxtLink>
                  <template v-if="primaryCategory">
                    <ChevronLeft class="h-3.5 w-3.5" />
                    <NuxtLink
                      :to="`/articles?category=${primaryCategory.slug}`"
                      class="font-bold text-accent-text transition-colors hover:text-primary"
                    >
                      {{ primaryCategory.name }}
                    </NuxtLink>
                  </template>
                </nav>

                <h1 class="mb-5 text-2xl font-bold leading-[1.4] text-primary sm:text-3xl md:text-4xl">
                  {{ post.title }}
                </h1>

                <div class="flex flex-wrap items-center gap-4 border-y border-border py-3.5 text-xs text-muted-foreground sm:text-sm">
                  <div class="flex items-center gap-1.5 font-medium text-foreground">
                    <User class="h-4 w-4 text-accent" />
                    <span>{{ config.public.lawyerName }} (وکیل پایه یک)</span>
                  </div>

                  <span class="h-3.5 w-px bg-border" />

                  <div class="flex items-center gap-1.5">
                    <CalendarDays class="h-4 w-4" />
                    <time :datetime="displayDate">{{ isUpdated ? 'به‌روزرسانی' : 'انتشار' }}: {{ formattedDate }}</time>
                  </div>

                  <span class="h-3.5 w-px bg-border" />

                  <div class="flex items-center gap-1.5">
                    <Clock class="h-4 w-4 text-accent" />
                    <span>مطالعه: {{ toPersianDigits(readingMinutes) }} دقیقه</span>
                  </div>
                </div>
              </header>

              <div v-if="post.thumbnail" class="mb-8 overflow-hidden rounded-2xl border border-border bg-surface-subtle">
                <div class="relative aspect-[16/9] w-full">
                  <UiAppImage
                    :src="post.thumbnail"
                    :alt="post.title"
                    priority
                    img-class="h-full w-full object-cover"
                  />
                </div>
              </div>

              <BlogLazyVideoEmbed v-if="post.videoLink" :embed-html="post.videoLink" />

              <div class="lg:hidden">
                <BlogTableOfContents :items="processed.toc" variant="inline" />
              </div>

              <div class="article-prose" v-html="processed.html" />

              <div
                v-if="secondaryTerms.length > 0"
                class="mt-8 flex flex-wrap items-center gap-2 border-t border-border pt-5 text-xs text-muted-foreground"
              >
                <FolderOpen class="h-3.5 w-3.5 text-accent" />
                <span>سایر موضوعات مرتبط:</span>
                <NuxtLink
                  v-for="cat in secondaryTerms"
                  :key="cat.id"
                  :to="`/articles?category=${cat.slug}`"
                  class="rounded-md border border-border bg-surface-subtle px-2.5 py-1 font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
                >
                  {{ cat.name }}
                </NuxtLink>
              </div>
            </article>

            <div class="max-w-3xl">
              <CtaConsultationCta
                :phone-number="config.public.lawyerPhone"
                :eitaa-id="config.public.eitaaId"
                :lawyer-name="config.public.lawyerName"
                :category-slug="primaryCategory?.slug"
                placement="article_cta"
                @track-cta="analytics.trackCta"
              />
            </div>

            <div class="mt-12 max-w-3xl space-y-14">
              <section v-if="relatedPosts.length > 0" class="border-t border-border pt-10">
                <h2 class="mb-6 text-xl font-bold text-primary">نوشتارهای مرتبط</h2>
                <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <BlogPostCard
                    v-for="rel in relatedPosts"
                    :key="rel.id"
                    :post="rel"
                    variant="compact"
                  />
                </div>
              </section>

              <CommentsCommentSection
                :comments="commentTree"
                :total-count="commentsTotalCount"
                :is-loading="isCommentsLoading"
                :error="commentsErrorMessage"
                :is-submitting="commentsAction.isSubmitting.value"
                :submit-message="commentsAction.submitMessage.value"
                @retry="refreshComments"
                @submit="commentsAction.submitComment"
                @clear-feedback="commentsAction.clearSubmitMessage"
              />
            </div>
          </div>

          <div class="hidden lg:sticky lg:top-24 lg:col-span-4 lg:block">
            <BlogArticleSidebar
              :toc-items="processed.toc"
              :phone-number="config.public.lawyerPhone"
              :eitaa-id="config.public.eitaaId"
              :lawyer-name="config.public.lawyerName"
              :category-slug="primaryCategory?.slug"
              @track-cta="analytics.trackCta"
            />
          </div>
        </div>
      </div>

      <CtaFloatingCta
        :phone-number="config.public.lawyerPhone"
        :eitaa-id="config.public.eitaaId"
        :lawyer-name="config.public.lawyerName"
        :category-slug="primaryCategory?.slug"
        :current-path="route.path"
        @track-cta="analytics.trackCta"
      />
    </div>
  </UiPageErrorBoundary>
</template>
