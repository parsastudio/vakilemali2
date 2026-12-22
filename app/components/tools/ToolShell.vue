<script setup lang="ts">
import { useIntersectionObserver } from '@vueuse/core';
import { CalendarDays, ChevronLeft, Compass, Scale } from 'lucide-vue-next';
import { formatToolReviewDate, TOOL_CATEGORY_LABELS } from '~/core/tools/registry';
import type { CtaChannel, CtaIntentAction, CtaPlacement } from '~/domain/analytics';
import type { ResolvedCtaCopy } from '~/domain/cta';
import type { PostCardDto } from '~/domain/post';
import type {
  ToolFaqItem,
  ToolFormulaSection,
  ToolMeta,
  ToolMistakeItem,
} from '~/domain/tools';

const props = withDefaults(
  defineProps<{
    meta: ToolMeta;
    ctaCopy: ResolvedCtaCopy;
    currentPath: string;
    phoneNumber: string;
    eitaaId: string;
    lawyerName: string;
    formula?: ToolFormulaSection;
    mistakes?: readonly ToolMistakeItem[];
    faqs?: readonly ToolFaqItem[];
    relatedArticles?: readonly PostCardDto[];
    isRelatedLoading?: boolean;
    relatedError?: string | null;
    otherTools?: readonly ToolMeta[];
    showFloatingCta?: boolean;
  }>(),
  {
    formula: undefined,
    mistakes: () => [],
    faqs: () => [],
    relatedArticles: () => [],
    isRelatedLoading: false,
    relatedError: null,
    otherTools: () => [],
    showFloatingCta: true,
  },
);

const emit = defineEmits<{
  openTriage: [];
  trackCta: [channel: CtaChannel, placement: CtaPlacement];
  trackIntent: [action: CtaIntentAction, placement: CtaPlacement];
  retryRelated: [];
}>();

const categoryLabel = computed(() => TOOL_CATEGORY_LABELS[props.meta.category]);
const formattedReviewDate = computed(() =>
  formatJalaliDate(formatToolReviewDate(props.meta.lastReviewedIso), { format: 'long' }),
);

const bottomCtaRef = ref<HTMLElement | null>(null);
const isBottomCtaVisible = ref(false);
const hasPassedBottomCta = ref(false);

const isFloatingSuppressed = computed(
  () => isBottomCtaVisible.value || hasPassedBottomCta.value,
);

useIntersectionObserver(
  bottomCtaRef,
  ([entry]) => {
    if (!entry) return;
    isBottomCtaVisible.value = entry.isIntersecting;
    hasPassedBottomCta.value = !entry.isIntersecting && entry.boundingClientRect.top < 0;
  },
  { threshold: 0.05 },
);
</script>

<template>
  <div class="w-full bg-background pb-28 lg:pb-20 print:bg-white print:pb-0">
    <header class="border-b border-border bg-surface pt-8 pb-7 sm:pt-10 sm:pb-9 print:hidden">
      <div class="mx-auto max-w-5xl px-4 sm:px-6">
        <div
          v-if="meta.status !== 'live'"
          role="status"
          class="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-warning-border bg-warning-surface px-4 py-3 text-xs font-bold text-warning"
        >
          <span>حالت پیش‌نمایش مدیریتی — این ابزار فعلاً برای عموم و موتورهای جستجو در دسترس نیست (HTTP 404).</span>
          <NuxtLink
            to="/tools"
            class="rounded-lg bg-surface px-3 py-1 text-primary shadow-card transition-colors hover:bg-surface-subtle"
          >
            فهرست ابزارها
          </NuxtLink>
        </div>

        <nav
          aria-label="مسیر صفحه"
          class="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
        >
          <NuxtLink
            to="/"
            class="transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            صفحه اصلی
          </NuxtLink>
          <ChevronLeft aria-hidden="true" class="h-3.5 w-3.5" />
          <NuxtLink
            to="/tools"
            class="transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            ابزارهای حقوقی
          </NuxtLink>
          <ChevronLeft aria-hidden="true" class="h-3.5 w-3.5" />
          <span aria-current="page" class="font-bold text-accent-text">
            {{ meta.shortTitle }}
          </span>
        </nav>

        <div class="max-w-3xl space-y-3">
          <span class="inline-flex rounded-md border border-accent/30 bg-accent/10 px-2.5 py-0.5 text-[11px] font-bold text-accent-text">
            {{ categoryLabel }}
          </span>

          <h1 class="text-2xl font-bold leading-[1.4] text-primary sm:text-3xl md:text-4xl">
            {{ meta.title }}
          </h1>

          <p class="text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8">
            {{ meta.description }}
          </p>
        </div>

        <div class="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2.5 border-t border-border/80 pt-4 text-xs text-muted-foreground">
          <div class="flex items-center gap-2 font-medium text-foreground">
            <span class="h-7 w-7 shrink-0 overflow-hidden rounded-full border border-border bg-surface-subtle">
              <UiAppImage
                src="/lawyer-avatar.webp"
                :alt="lawyerName"
                img-class="h-full w-full object-cover"
              />
            </span>
            <span>بازبینی حقوقی: <strong class="text-primary">{{ lawyerName }}</strong> (وکیل پایه یک)</span>
          </div>

          <span class="hidden h-3.5 w-px bg-border sm:inline-block" aria-hidden="true" />

          <div class="flex items-center gap-1.5">
            <Scale aria-hidden="true" class="h-3.5 w-3.5 text-accent" />
            <span>{{ meta.legalBasis }}</span>
          </div>

          <span class="hidden h-3.5 w-px bg-border sm:inline-block" aria-hidden="true" />

          <div class="flex items-center gap-1.5">
            <CalendarDays aria-hidden="true" class="h-3.5 w-3.5" />
            <time :datetime="meta.lastReviewedIso">
              آخرین بازبینی: {{ formattedReviewDate }}
            </time>
          </div>
        </div>
      </div>
    </header>

    <div class="mx-auto max-w-5xl px-4 pt-7 sm:px-6 sm:pt-9 print:max-w-none print:p-0">
      <UiPageErrorBoundary>
        <section
          aria-label="محیط محاسبه ابزار"
          class="relative overflow-hidden rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-8 md:p-10 print:overflow-visible print:rounded-none print:border-0 print:bg-transparent print:p-0 print:shadow-none"
        >
          <span
            aria-hidden="true"
            class="pointer-events-none absolute inset-x-10 top-0 h-0.5 bg-gradient-to-l from-transparent via-accent/60 to-transparent print:hidden"
          />
          <slot />
        </section>
      </UiPageErrorBoundary>

      <div v-if="$slots.afterTool" class="mt-4 print:hidden">
        <slot name="afterTool" />
      </div>
    </div>

    <div class="mx-auto mt-12 max-w-4xl space-y-12 px-4 sm:mt-14 sm:space-y-14 sm:px-6 print:hidden">
      <ToolsFormulaSection v-if="formula" :section="formula">
        <slot name="formula" />
      </ToolsFormulaSection>

      <ToolsCommonMistakes
        v-if="mistakes.length > 0"
        :mistakes="mistakes"
      />

      <div ref="bottomCtaRef">
        <CtaConsultationCta
          :phone-number="phoneNumber"
          :eitaa-id="eitaaId"
          :lawyer-name="lawyerName"
          :cta-copy="ctaCopy"
          placement="tool_page"
          class="!my-0"
          @open-triage="emit('openTriage')"
          @track-cta="(channel, placement) => emit('trackCta', channel, placement)"
          @track-intent="(action, placement) => emit('trackIntent', action, placement)"
        />
      </div>

      <ToolsFaqAccordion
        v-if="faqs.length > 0"
        :faqs="faqs"
      />

      <UiPageErrorBoundary
        v-if="isRelatedLoading || relatedError || relatedArticles.length > 0"
      >
        <section aria-labelledby="tool-related-heading" class="space-y-5 border-t border-border pt-10">
          <div class="flex items-end justify-between gap-3">
            <h2 id="tool-related-heading" class="text-xl font-bold text-primary">
              مقالات و راهنماهای مرتبط
            </h2>
            <NuxtLink
              to="/articles"
              class="text-xs font-bold text-muted-foreground transition-colors hover:text-primary"
            >
              آرشیو مقالات ←
            </NuxtLink>
          </div>

          <div v-if="isRelatedLoading" class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <BlogPostCardSkeleton v-for="i in 4" :key="i" variant="ranked" />
          </div>

          <UiAppErrorState
            v-else-if="relatedError"
            :message="relatedError"
            @retry="emit('retryRelated')"
          />

          <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <BlogPostCard
              v-for="article in relatedArticles"
              :key="article.id"
              :post="article"
              variant="compact"
            />
          </div>
        </section>
      </UiPageErrorBoundary>

      <section
        v-if="otherTools.length > 0"
        aria-labelledby="tool-others-heading"
        class="space-y-5 border-t border-border pt-10"
      >
        <div class="flex items-end justify-between gap-3">
          <h2 id="tool-others-heading" class="flex items-center gap-2 text-xl font-bold text-primary">
            <Compass aria-hidden="true" class="h-5 w-5 text-accent" />
            <span>سایر ابزارهای حقوقی</span>
          </h2>
          <NuxtLink
            to="/tools"
            class="text-xs font-bold text-muted-foreground transition-colors hover:text-primary"
          >
            مشاهده همه ←
          </NuxtLink>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <ToolsToolCard
            v-for="tool in otherTools"
            :key="tool.slug"
            :tool="tool"
            variant="compact"
          />
        </div>
      </section>
    </div>

    <CtaFloatingCta
      v-if="showFloatingCta"
      class="print:hidden"
      :phone-number="phoneNumber"
      :eitaa-id="eitaaId"
      :lawyer-name="lawyerName"
      :cta-copy="ctaCopy"
      :current-path="currentPath"
      :suppressed="isFloatingSuppressed"
      @track-cta="(channel, placement) => emit('trackCta', channel, placement)"
    />
  </div>
</template>
