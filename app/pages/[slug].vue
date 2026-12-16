<script setup lang="ts">
import { CalendarDays, ChevronLeft, Clock, FolderOpen, User } from 'lucide-vue-next';
import { LEGAL_SERVICES, resolveArticleCtaCopy } from '~/core/ctaContent';
import {
  estimateReadingTimeMinutes,
  processArticleHtml,
  stripHtmlToText,
} from '~/core/htmlProcessor';
import { buildBlogPostingJsonLd, buildBreadcrumbListJsonLd } from '~/core/schemaOrg';
import { buildCommentTree } from '~/core/treeBuilder';
import { parseVideoEmbedDescriptor } from '~/core/videoEmbed';
import type { CtaPlacement } from '~/domain/analytics';
import type { CommentListResponseDto } from '~/domain/comment';
import type { ContactSubject } from '~/domain/contact';
import type { PostPageResponseDto } from '~/domain/post';

const config = useRuntimeConfig();
const route = useRoute();
const rawSlug = computed(() => String(route.params.slug ?? ''));
const isPreviewQuery = computed(() => route.query.preview === 'true');

const { data, error } = await useFetch<PostPageResponseDto>(
  () => `/api/posts/${encodeURIComponent(rawSlug.value)}`,
  {
    key: `post-detail-${rawSlug.value}-${route.query.preview === 'true' ? 'preview' : 'pub'}`,
    query: computed(() => (isPreviewQuery.value ? { preview: 'true' } : {})),
  },
);

if (error.value) {
  throw createError({
    statusCode: error.value.statusCode || 404,
    statusMessage: 'مقاله مورد نظر یافت نشد.',
    fatal: true,
  });
}

const redirectTo = computed(() => data.value?.redirectTo ?? null);
if (redirectTo.value) {
  await navigateTo(redirectTo.value, {
    redirectCode: 301,
    external: /^https?:\/\//i.test(redirectTo.value),
  });
}

const post = computed(() => data.value?.post ?? null);
if (!redirectTo.value && !post.value) {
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
const resolvedCtaCategorySlug = computed(
  () => data.value?.ctaCategorySlug ?? primaryCategory.value?.slug ?? null,
);
const ctaCopy = computed(() =>
  resolveArticleCtaCopy({
    ctaMode: post.value?.ctaMode,
    ctaOverride: post.value?.ctaOverride,
    categorySlug: resolvedCtaCategorySlug.value,
    categoryCtaConfig: data.value?.categoryCtaConfig,
    articleTitle: post.value?.title,
  }),
);
const defaultContactSubject = computed<ContactSubject>(() => {
  const matched = LEGAL_SERVICES.find((s) => s.slug === resolvedCtaCategorySlug.value);
  return matched?.contactSubject ?? 'other';
});
const processed = computed(() => processArticleHtml(post.value?.content));
const readingMinutes = computed(() => estimateReadingTimeMinutes(post.value?.content));
const hasValidVideoEmbed = computed(
  () => parseVideoEmbedDescriptor(post.value?.videoLink) !== null,
);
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
  const thumb = post.value?.thumbnail || '/lawyer-full.jpg';
  return /^https?:\/\//i.test(thumb) ? thumb : `${siteUrl}${thumb.startsWith('/') ? '' : '/'}${thumb}`;
});

useSeoMeta({
  title: () => post.value?.title ?? config.public.siteName,
  description: () => description.value,
  robots: () => (isPreviewQuery.value || data.value?.isPreview ? 'noindex, nofollow' : 'index, follow'),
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

const { editPostId, setEditPostId } = useCurrentEditPost();
const { setActiveArticleCta, clearActiveArticleCta } = useActiveArticleCta();
const analytics = useAnalytics();
const inquiry = useContactInquiry();
useArticleScrollRestore(computed(() => (post.value ? route.path : null)));
const postIdRef = computed(() => post.value?.id ?? null);
let mountedArticlePath: string | null = null;
let mountedPostId: number | null = null;

const isTriageOpen = ref(false);
const triagePlacement = ref<CtaPlacement>('article_cta');
const inlineCtaRef = ref<HTMLElement | null>(null);
const bottomCtaRef = ref<HTMLElement | null>(null);
const isInlineCtaVisible = ref(false);
const isBottomCtaVisible = ref(false);
const hasPassedBottomCta = ref(false);
let ctaVisibilityObserver: IntersectionObserver | null = null;

const isFloatingCtaSuppressed = computed(
  () => isInlineCtaVisible.value || isBottomCtaVisible.value || hasPassedBottomCta.value,
);

function openTriageModal(placement: CtaPlacement): void {
  triagePlacement.value = placement;
  inquiry.reset();
  isTriageOpen.value = true;
  analytics.trackCtaIntent('modal_open', placement);
}

async function handleTriageSubmit(payload: {
  name: string;
  phone: string;
  subject: ContactSubject;
  message: string;
}): Promise<void> {
  await inquiry.submitInquiry({
    ...payload,
    placement: triagePlacement.value,
  });
}

const {
  data: commentsData,
  status: commentsStatus,
  error: commentsError,
  refresh: refreshComments,
} = await useAsyncData<CommentListResponseDto | null>(
  `post-comments-${rawSlug.value}`,
  async () => {
    if (!post.value) return null;
    return $fetch<CommentListResponseDto>(`/api/comments/post/${post.value.id}`);
  },
  {
    watch: [() => post.value?.id],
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
    mountedArticlePath = route.path;
    mountedPostId = post.value.id;
    setEditPostId(post.value.id);
    analytics.setActiveArticle(mountedArticlePath, post.value.id);
    setActiveArticleCta({
      path: mountedArticlePath,
      articleTitle: post.value.title,
      ctaCopy: ctaCopy.value,
    });
  }
  if (typeof IntersectionObserver !== 'undefined') {
    ctaVisibilityObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === inlineCtaRef.value) {
            isInlineCtaVisible.value = entry.isIntersecting;
          } else if (entry.target === bottomCtaRef.value) {
            isBottomCtaVisible.value = entry.isIntersecting;
            hasPassedBottomCta.value = !entry.isIntersecting && entry.boundingClientRect.top < 0;
          }
        }
      },
      { threshold: 0.05 },
    );
    if (inlineCtaRef.value) {
      ctaVisibilityObserver.observe(inlineCtaRef.value);
    }
    if (bottomCtaRef.value) {
      ctaVisibilityObserver.observe(bottomCtaRef.value);
    }
  }
});

onBeforeUnmount(() => {
  ctaVisibilityObserver?.disconnect();
  if (mountedPostId !== null && editPostId.value === mountedPostId) {
    setEditPostId(null);
  }
  if (mountedArticlePath) {
    analytics.setActiveArticle(mountedArticlePath, null);
    clearActiveArticleCta(mountedArticlePath);
  }
});
</script>

<template>
  <UiPageErrorBoundary>
    <div v-if="post" class="w-full pb-28 lg:pb-16">
      <div class="mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6 md:pt-14">
        <div
          v-if="data?.isPreview"
          class="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning-border bg-warning-surface px-4 py-3 text-xs font-bold text-warning"
        >
          <span>حالت پیش‌نمایش پیش‌نویس (این صفحه در حال حاضر برای عموم و موتورهای جستجو قابل دسترسی نیست)</span>
          <NuxtLink
            :to="`/admin/posts/${post.id}`"
            class="rounded-lg bg-surface px-3 py-1 text-primary shadow-card hover:bg-surface-subtle"
          >
            بازگشت به ویرایشگر
          </NuxtLink>
        </div>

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

              <ClientOnly v-if="hasValidVideoEmbed">
                <BlogLazyVideoEmbed :embed-html="post.videoLink" />
                <template #fallback>
                  <div class="my-8 aspect-video w-full animate-pulse rounded-2xl border border-border bg-muted" />
                </template>
              </ClientOnly>

              <div class="lg:hidden">
                <BlogTableOfContents :items="processed.toc" variant="inline" />
              </div>

              <template v-if="processed.hasInlineSplit">
                <div class="article-prose" v-html="processed.htmlBeforeInline" />
                <div ref="inlineCtaRef">
                  <CtaInlineArticleCta
                    :cta-copy="ctaCopy"
                    :phone-number="config.public.lawyerPhone"
                    :eitaa-id="config.public.eitaaId"
                    @open-triage="openTriageModal('article_inline')"
                    @track-cta="analytics.trackCta"
                  />
                </div>
                <div class="article-prose" v-html="processed.htmlAfterInline" />
              </template>
              <div v-else class="article-prose" v-html="processed.html" />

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

            <div ref="bottomCtaRef" class="max-w-3xl">
              <CtaConsultationCta
                :key="post.id"
                :phone-number="config.public.lawyerPhone"
                :eitaa-id="config.public.eitaaId"
                :lawyer-name="config.public.lawyerName"
                :cta-copy="ctaCopy"
                :category-slug="resolvedCtaCategorySlug"
                placement="article_cta"
                @open-triage="openTriageModal('article_cta')"
                @track-cta="analytics.trackCta"
                @track-intent="analytics.trackCtaIntent"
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
                @open-triage="openTriageModal('article_cta')"
              />
            </div>
          </div>

          <div class="hidden lg:sticky lg:top-24 lg:col-span-4 lg:block">
            <BlogArticleSidebar
              :key="post.id"
              :toc-items="processed.toc"
              :phone-number="config.public.lawyerPhone"
              :eitaa-id="config.public.eitaaId"
              :lawyer-name="config.public.lawyerName"
              :cta-copy="ctaCopy"
              :category-slug="resolvedCtaCategorySlug"
              @open-triage="openTriageModal('article_sidebar')"
              @track-cta="analytics.trackCta"
              @track-intent="analytics.trackCtaIntent"
            />
          </div>
        </div>
      </div>

      <CtaFloatingCta
        :key="post.id"
        :phone-number="config.public.lawyerPhone"
        :eitaa-id="config.public.eitaaId"
        :lawyer-name="config.public.lawyerName"
        :cta-copy="ctaCopy"
        :category-slug="resolvedCtaCategorySlug"
        :current-path="route.path"
        :suppressed="isFloatingCtaSuppressed"
        @track-cta="analytics.trackCta"
      />

      <CtaArticleTriageModal
        :is-open="isTriageOpen"
        :cta-copy="ctaCopy"
        :default-subject="defaultContactSubject"
        :article-title="post.title"
        :phone-number="config.public.lawyerPhone"
        :eitaa-id="config.public.eitaaId"
        :lawyer-name="config.public.lawyerName"
        :placement="triagePlacement"
        :is-submitting="inquiry.isSubmitting.value"
        :is-success="inquiry.isSuccess.value"
        :success-message="inquiry.successMessage.value"
        :error-message="inquiry.errorMessage.value"
        @close="isTriageOpen = false"
        @submit="handleTriageSubmit"
        @reset-form="inquiry.reset"
        @track-cta="analytics.trackCta"
        @track-intent="analytics.trackCtaIntent"
      />
    </div>
  </UiPageErrorBoundary>
</template>
