<script setup lang="ts">
import { CalendarDays, FolderOpen, User } from 'lucide-vue-next';
import { processArticleHtml, stripHtmlToText } from '~/core/htmlProcessor';
import { buildBlogPostingJsonLd } from '~/core/schemaOrg';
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
const processed = computed(() => processArticleHtml(post.value?.content));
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
  keywords: () => terms.value.map((t) => t.name).join(', '),
  robots: 'index, follow',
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

useHead(() => ({
  link: [{ rel: 'canonical', href: canonicalUrl.value }],
  script: post.value
    ? [
        {
          type: 'application/ld+json',
          innerHTML: JSON.stringify(
            buildBlogPostingJsonLd(post.value, terms.value, {
              siteUrl: config.public.siteUrl,
              siteName: config.public.siteName,
              lawyerName: config.public.lawyerName,
              lawyerPhone: config.public.lawyerPhone,
            }),
          ),
        },
      ]
    : [],
}));

const { setEditPostId } = useCurrentEditPost();
const postIdRef = computed(() => post.value?.id ?? null);

const { data: initialCommentsData } = await useFetch<CommentListResponseDto>(
  () => `/api/comments/post/${post.value!.id}`,
  {
    key: `post-comments-${post.value.id}`,
  },
);

const commentsState = usePostComments(postIdRef, initialCommentsData);

onMounted(() => {
  if (post.value?.id) {
    setEditPostId(post.value.id);
    $fetch(`/api/posts/${post.value.id}/view`, { method: 'POST' }).catch(() => undefined);
  }
});

onBeforeUnmount(() => {
  setEditPostId(null);
});
</script>

<template>
  <NuxtErrorBoundary>
    <div v-if="post" class="w-full pb-20">
      <article class="mx-auto w-full bg-surface px-4 py-8 sm:my-6 sm:max-w-4xl sm:rounded-2xl sm:border sm:border-border sm:px-10 sm:py-12 sm:shadow-card">
        <div v-if="post.thumbnail" class="mb-10 flex w-full justify-center">
          <div class="relative w-full max-w-md overflow-hidden rounded-2xl border border-border bg-surface-subtle shadow-elevated sm:max-w-lg">
            <div class="relative aspect-square w-full">
              <UiAppImage
                :src="post.thumbnail"
                :alt="post.title"
                priority
                img-class="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>

        <header class="mb-8">
          <div v-if="terms.length > 0" class="mb-4 flex flex-wrap items-center gap-2 text-sm font-bold text-secondary">
            <FolderOpen class="h-4 w-4" />
            <template v-for="(cat, idx) in terms" :key="cat.id">
              <NuxtLink :to="`/articles?category=${cat.slug}`" class="transition-colors hover:text-primary">
                {{ cat.name }}
              </NuxtLink>
              <span v-if="idx < terms.length - 1">،</span>
            </template>
          </div>

          <h1 class="mb-6 text-2xl font-bold leading-snug text-primary md:text-4xl">
            {{ post.title }}
          </h1>

          <div class="flex flex-wrap items-center gap-5 border-b border-border pb-6 text-sm text-muted-foreground">
            <div class="flex items-center gap-2">
              <CalendarDays class="h-4 w-4" />
              <time :datetime="displayDate">{{ formattedDate }}</time>
            </div>

            <span class="hidden h-1 w-1 rounded-full bg-border sm:inline-block" />

            <div class="flex items-center gap-1.5">
              <User class="h-4 w-4" />
              <span>{{ config.public.lawyerName }}</span>
            </div>
          </div>
        </header>

        <BlogLazyVideoEmbed v-if="post.videoLink" :embed-html="post.videoLink" />

        <BlogTableOfContents :items="processed.toc" />

        <div class="article-prose" v-html="processed.html" />
      </article>

      <div class="mx-auto w-full px-4 sm:max-w-4xl sm:px-0">
        <CtaConsultationCta
          :phone-number="config.public.lawyerPhone"
          :eitaa-id="config.public.eitaaId"
          :lawyer-name="config.public.lawyerName"
          :category-slug="primaryCategory?.slug"
        />
      </div>

      <div class="mx-auto mt-10 w-full space-y-12 px-4 sm:max-w-4xl sm:px-0">
        <section v-if="relatedPosts.length > 0">
          <h2 class="mb-6 text-center text-2xl font-bold text-primary">مطالب پیشنهادی</h2>
          <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <BlogPostCard v-for="rel in relatedPosts" :key="rel.id" :post="rel" />
          </div>
        </section>

        <CommentsCommentSection
          :comments="commentsState.commentTree.value"
          :total-count="commentsState.totalCount.value"
          :is-loading="commentsState.isLoading.value"
          :error="commentsState.error.value"
          :is-submitting="commentsState.isSubmitting.value"
          :submit-message="commentsState.submitMessage.value"
          @retry="commentsState.fetchComments"
          @submit="commentsState.submitComment"
          @clear-feedback="commentsState.clearSubmitMessage"
        />
      </div>

      <CtaFloatingCta
        :phone-number="config.public.lawyerPhone"
        :eitaa-id="config.public.eitaaId"
        :category-slug="primaryCategory?.slug"
        :current-path="route.path"
      />
    </div>

    <template #error="{ clearError }">
      <div class="mx-auto max-w-3xl px-4 py-12">
        <UiAppErrorState @retry="clearError" />
      </div>
    </template>
  </NuxtErrorBoundary>
</template>
