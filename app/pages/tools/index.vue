<script setup lang="ts">
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  Compass,
  Scale,
  ShieldCheck,
} from 'lucide-vue-next';
import {
  getAvailableToolCategories,
  getLiveTools,
  getUpcomingTools,
  TOOL_CATEGORY_LABELS,
} from '~/core/tools/registry';
import { buildToolsHubBreadcrumbJsonLd } from '~/core/tools/schemaOrg';
import type { ToolCategory } from '~/domain/tools';

definePageMeta({
  middleware: 'tool-preview',
});

const config = useRuntimeConfig();
const analytics = useAnalytics();
const siteSchemaConfig = useSiteSchemaConfig();

const liveTools = computed(() => getLiveTools());
const upcomingTools = computed(() => getUpcomingTools());
const allCatalogTools = computed(() => [...liveTools.value, ...upcomingTools.value]);

const availableCategories = computed(() => getAvailableToolCategories(liveTools.value));
const selectedCategory = ref<'all' | ToolCategory>('all');

const filteredLiveTools = computed(() => {
  if (selectedCategory.value === 'all') return liveTools.value;
  return liveTools.value.filter((tool) => tool.category === selectedCategory.value);
});

const categoryTabOptions = computed(() => [
  { value: 'all' as const, label: 'همه ابزارها' },
  ...availableCategories.value.map((category) => ({
    value: category,
    label: TOOL_CATEGORY_LABELS[category],
  })),
]);

const methodologyItems = [
  {
    title: 'استناد دقیق به قانون جاری',
    desc: 'هر محاسبه‌گر پیش از انتشار بر اساس آخرین اصلاحات قانون مدنی، آیین دادرسی و آیین‌نامه‌های مرتبط طراحی و بررسی می‌شود.',
  },
  {
    title: 'نمایش دلیل حقوقی هر عدد',
    desc: 'به‌جای یک خروجی مبهم و خام، مبنای قانونی و نسبت‌های استفاده‌شده برای نتیجه شما به زبان ساده نمایش داده می‌شود.',
  },
  {
    title: 'تشخیص سریع نیاز به پیگیری قضایی',
    desc: 'در پرونده‌هایی که اختلاف، ملک مشاع یا ابهام سندی وجود دارد، دقیق‌ترین مسیر اقدام و مدارک لازم مشخص می‌گردد.',
  },
] as const;

usePageSeo({
  title: `ابزارها و محاسبه‌گرهای حقوقی | ${config.public.siteName}`,
  description:
    'مجموعه ابزارها و محاسبه‌گرهای تخصصی حقوقی موسسه وکیل مالی بر اساس قانون جاری ایران، همراه با توضیح مستند و بررسی نکات پرریسک هر پرونده.',
  pathname: '/tools',
  robots: () => (liveTools.value.length > 0 ? 'index, follow' : 'noindex, follow'),
  extraJsonLd: [buildToolsHubBreadcrumbJsonLd(siteSchemaConfig)],
});
</script>

<template>
  <div class="min-h-screen bg-background pb-20">
    <header class="border-b border-border bg-surface py-12 sm:py-16">
      <div class="mx-auto max-w-6xl px-4 sm:px-6">
        <div
          v-if="liveTools.length === 0"
          role="status"
          class="mb-5 rounded-xl border border-warning-border bg-warning-surface px-4 py-3 text-xs font-bold text-warning"
        >
          حالت پیش‌نمایش مدیریتی — تا انتشار حداقل یک ابزار فعال، این صفحه برای عموم و گوگل HTTP 404 برمی‌گرداند.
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
          <span aria-current="page" class="font-bold text-accent-text">
            ابزارهای حقوقی
          </span>
        </nav>

        <div class="grid items-end gap-8 lg:grid-cols-12">
          <div class="space-y-4 lg:col-span-8">
            <p class="inline-flex items-center gap-1.5 text-xs font-bold text-accent-text">
              <Scale aria-hidden="true" class="h-3.5 w-3.5" />
              <span>مرجع محاسبات کاربردی حقوقی</span>
            </p>
            <h1 class="text-3xl font-bold leading-[1.35] text-primary sm:text-4xl lg:text-5xl">
              ابزارها و محاسبه‌گرهای حقوقی {{ config.public.siteName }}
            </h1>
            <p class="max-w-2xl text-sm leading-8 text-muted-foreground sm:text-base">
              ابزارهای دقیق و مستند برای برآورد اولیه پرونده‌های مالی، ارث، دعاوی چک و امور ثبتی — طراحی‌شده و بازبینی‌شده توسط
              <strong class="text-primary">{{ config.public.lawyerName }}</strong>.
            </p>
          </div>

          <div class="flex flex-wrap gap-3 text-xs font-medium text-muted-foreground lg:col-span-4 lg:justify-end">
            <span class="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-foreground">
              <CheckCircle2 aria-hidden="true" class="h-3.5 w-3.5 text-secondary" />
              <span>مبتنی بر قانون جاری ایران</span>
            </span>
            <span class="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-foreground">
              <ShieldCheck aria-hidden="true" class="h-3.5 w-3.5 text-accent" />
              <span>بازبینی‌شده توسط وکیل پایه یک</span>
            </span>
          </div>
        </div>
      </div>
    </header>

    <div class="mx-auto max-w-6xl space-y-16 px-4 pt-10 sm:px-6 sm:pt-14">
      <UiPageErrorBoundary>
        <section aria-labelledby="tools-catalog-heading" class="space-y-6">
          <div
            v-if="liveTools.length > 0"
            class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
          >
            <h2 id="tools-catalog-heading" class="flex items-center gap-2 text-xl font-bold text-primary sm:text-2xl">
              <Compass aria-hidden="true" class="h-5 w-5 text-accent" />
              <span>محاسبه‌گرهای فعال</span>
            </h2>

            <UiSegmentedTabs
              v-if="availableCategories.length > 1"
              v-model="selectedCategory"
              bordered
              :options="categoryTabOptions"
            />
          </div>

          <div
            v-if="filteredLiveTools.length > 0"
            class="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
          >
            <ToolsToolCard
              v-for="tool in filteredLiveTools"
              :key="tool.slug"
              :tool="tool"
              variant="featured"
            />
          </div>

          <div
            v-if="allCatalogTools.length === 0"
            class="rounded-2xl border border-dashed border-border bg-surface p-8 text-center shadow-card sm:p-12"
          >
            <span class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-surface-subtle text-primary">
              <Scale aria-hidden="true" class="h-6 w-6 text-accent" />
            </span>
            <h2 id="tools-catalog-heading" class="text-xl font-bold text-primary sm:text-2xl">
              نخستین ابزار حقوقی در حال آماده‌سازی است
            </h2>
            <p class="mx-auto mt-2.5 max-w-xl text-sm leading-8 text-muted-foreground">
              محاسبه‌گرهای این بخش پس از پیاده‌سازی فرمول‌های دقیق، تست کامل سناریوهای استثنا و بازبینی حقوقی توسط {{ config.public.lawyerName }} منتشر می‌شوند. تا آن زمان می‌توانید از راهنماهای کاربردی سایت استفاده کنید.
            </p>
            <div class="mt-7 flex flex-wrap items-center justify-center gap-3">
              <NuxtLink
                to="/articles"
                class="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-light"
              >
                <span>مطالعه مقالات حقوقی</span>
                <ArrowLeft aria-hidden="true" class="h-4 w-4" />
              </NuxtLink>
              <NuxtLink
                to="/contact"
                class="inline-flex items-center gap-2 rounded-lg border border-border bg-surface-subtle px-5 py-3 text-sm font-bold text-primary transition-colors hover:border-primary"
                @click="analytics.trackCtaIntent('contact_link_click', 'tool_page')"
              >
                <span>ثبت درخواست بررسی پرونده</span>
              </NuxtLink>
            </div>
          </div>

          <div v-if="upcomingTools.length > 0" class="space-y-4 pt-6">
            <h2 class="text-lg font-bold text-primary">
              ابزارهای در حال آماده‌سازی
            </h2>
            <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              <ToolsToolCard
                v-for="tool in upcomingTools"
                :key="tool.slug"
                :tool="tool"
                variant="compact"
              />
            </div>
          </div>
        </section>
      </UiPageErrorBoundary>

      <section aria-labelledby="tools-methodology-heading" class="border-t border-border pt-12">
        <div class="mb-8 space-y-1.5">
          <p class="text-xs font-bold text-accent-text">استاندارد دقت و شفافیت</p>
          <h2 id="tools-methodology-heading" class="text-xl font-bold text-primary sm:text-2xl">
            چرا ساختار محاسبه‌گرهای {{ config.public.siteName }} متفاوت است؟
          </h2>
        </div>

        <div class="grid grid-cols-1 gap-5 md:grid-cols-3">
          <article
            v-for="(item, idx) in methodologyItems"
            :key="item.title"
            class="rounded-2xl border border-border bg-surface p-6 shadow-card"
          >
            <span class="mb-3 block text-lg font-bold tabular-nums text-accent-text">
              {{ toPersianDigits(String(idx + 1).padStart(2, '0')) }}
            </span>
            <h3 class="mb-2 text-base font-bold text-primary">
              {{ item.title }}
            </h3>
            <p class="text-sm leading-7 text-muted-foreground">
              {{ item.desc }}
            </p>
          </article>
        </div>
      </section>

      <section class="rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-10">
        <div class="grid items-center gap-8 lg:grid-cols-12">
          <div class="space-y-2 lg:col-span-6">
            <h2 class="text-xl font-bold text-primary sm:text-2xl">
              پرونده شما شرایط خاص یا تبصره پیچیده دارد؟
            </h2>
            <p class="text-sm leading-7 text-muted-foreground">
              هیچ ماشین‌حسابی جای بررسی اسناد اصلی را نمی‌گیرد. تصویر مدارک یا شرح کوتاهی از وضعیت پرونده را برای ارزیابی اولیه ارسال کنید.
            </p>
          </div>
          <div class="lg:col-span-6">
            <CtaHeroActions
              :phone-number="config.public.lawyerPhone"
              :eitaa-id="config.public.eitaaId"
              placement="tool_page"
              @track-cta="analytics.trackCta"
              @track-intent="analytics.trackCtaIntent"
            />
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
