<script setup lang="ts">
import {
  ArrowUpRight,
  BarChart3,
  Calendar,
  ChevronDown,
  Eye,
  TrendingUp,
} from 'lucide-vue-next';
import { jalaliToGregorianDateKey } from '~/core/date';
import { formatDurationSecondsFa, formatRatePercentFa } from '~/core/statsUtils';
import type { PeriodPostStatItem, PostChartSeriesDto, StatsListDto, StatsPeriod } from '~/domain/stats';

definePageMeta({
  layout: 'admin',
  middleware: 'admin',
});

useSeoMeta({
  title: 'گزارش بازدیدها | پنل مدیریت وکیل مالی',
  robots: 'noindex, nofollow',
});

const route = useRoute();
const router = useRouter();
const { adminRequest, onAdminResponseError } = useAdminApi();

const activePeriod = computed<StatsPeriod>(() => {
  const p = route.query.period;
  if (p === 'yesterday' || p === 'week' || p === 'month' || p === 'year' || p === 'custom') {
    return p;
  }
  return 'today';
});

const customStartDate = ref(typeof route.query.startDate === 'string' ? route.query.startDate : '');
const customEndDate = ref(typeof route.query.endDate === 'string' ? route.query.endDate : '');
const customRangeError = ref<string | null>(null);
const showCustomRange = ref(activePeriod.value === 'custom');
const showBreakdownDetails = ref(false);
const showMainChart = ref(false);
const mainChartMetric = ref<'views' | 'duration'>('views');

const tableSearch = ref('');
const tableSort = ref<
  'views_desc' | 'conversions_desc' | 'engaged_desc' | 'article50_desc' | 'avg_time_desc'
>('views_desc');
const tablePage = ref(1);
const PAGE_SIZE = 20;

const tableSortOptions = [
  { value: 'views_desc', label: 'بیشترین بازدید' },
  { value: 'conversions_desc', label: 'بیشترین تبدیل CTA' },
  { value: 'engaged_desc', label: 'بیشترین مطالعه واقعی' },
  { value: 'article50_desc', label: 'بیشترین ۵۰٪ متن' },
  { value: 'avg_time_desc', label: 'بیشترین زمان مطالعه' },
] as const;

const { data, status, error, refresh } = await useFetch<StatsListDto>('/api/admin/stats/list', {
  query: computed(() => ({
    period: activePeriod.value,
    startDate: typeof route.query.startDate === 'string' ? route.query.startDate : '',
    endDate: typeof route.query.endDate === 'string' ? route.query.endDate : '',
  })),
  onResponseError: onAdminResponseError,
});

const isLoading = computed(() => status.value === 'pending' && !data.value);

const filteredAndSortedPosts = computed(() => {
  const list = data.value?.posts ?? [];
  const q = tableSearch.value.trim().toLowerCase();
  const filtered = q
    ? list.filter(
        (item) => item.title.toLowerCase().includes(q) || item.slug.toLowerCase().includes(q),
      )
    : list;

  return [...filtered].sort((a, b) => {
    if (tableSort.value === 'conversions_desc') {
      return b.conversions - a.conversions || b.periodViews - a.periodViews;
    }
    if (tableSort.value === 'engaged_desc') {
      return b.engagedReads - a.engagedReads || b.periodViews - a.periodViews;
    }
    if (tableSort.value === 'article50_desc') {
      return b.article50Reads - a.article50Reads || b.periodViews - a.periodViews;
    }
    if (tableSort.value === 'avg_time_desc') {
      return b.avgEngagedSeconds - a.avgEngagedSeconds || b.periodViews - a.periodViews;
    }
    return b.periodViews - a.periodViews;
  });
});

const totalTablePages = computed(() =>
  Math.ceil(filteredAndSortedPosts.value.length / PAGE_SIZE),
);

const pagedPosts = computed(() => {
  const start = (tablePage.value - 1) * PAGE_SIZE;
  return filteredAndSortedPosts.value.slice(start, start + PAGE_SIZE);
});

watch([tableSearch, tableSort, () => data.value?.period, () => data.value?.rangeLabel], () => {
  tablePage.value = 1;
});

function setPeriod(period: StatsPeriod): void {
  customRangeError.value = null;
  if (period !== 'custom') {
    showCustomRange.value = false;
  }
  router.push({
    path: '/admin/statistics/list',
    query: { period },
  });
}

function applyCustomRange(): void {
  customRangeError.value = null;
  const start = customStartDate.value.trim();
  const end = customEndDate.value.trim();
  if (!start || !end) {
    customRangeError.value = 'لطفاً هر دو تاریخ شروع و پایان شمسی را وارد کنید.';
    return;
  }
  if (!jalaliToGregorianDateKey(start) || !jalaliToGregorianDateKey(end)) {
    customRangeError.value = 'فرمت تاریخ شمسی معتبر نیست (مثال: 1405/01/01).';
    return;
  }
  router.push({
    path: '/admin/statistics/list',
    query: {
      period: 'custom',
      startDate: start,
      endDate: end,
    },
  });
}

const modalOpen = ref(false);
const modalPeriod = ref<'month' | 'year'>('month');
const selectedPost = ref<PeriodPostStatItem | null>(null);
const modalSeries = ref<PostChartSeriesDto | null>(null);
const modalLoading = ref(false);
const modalError = ref<string | null>(null);

async function openPostChart(post: PeriodPostStatItem): Promise<void> {
  selectedPost.value = post;
  modalPeriod.value = activePeriod.value === 'year' ? 'year' : 'month';
  modalOpen.value = true;
  await fetchPostChart(post.id);
}

async function handleModalPeriodChange(nextPeriod: 'month' | 'year'): Promise<void> {
  if (modalPeriod.value === nextPeriod || !selectedPost.value) return;
  modalPeriod.value = nextPeriod;
  await fetchPostChart(selectedPost.value.id);
}

async function fetchPostChart(postId: number): Promise<void> {
  modalLoading.value = true;
  modalError.value = null;
  try {
    modalSeries.value = await adminRequest<PostChartSeriesDto>(`/api/admin/stats/posts/${postId}`, {
      query: { period: modalPeriod.value },
    });
  } catch {
    modalError.value = 'خطا در دریافت نمودار اختصاصی این مقاله.';
  } finally {
    modalLoading.value = false;
  }
}
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-6">
    <div class="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <div class="flex flex-col justify-between rounded-3xl border border-border bg-surface p-6 shadow-card lg:col-span-2 md:p-8">
        <div>
          <h1 class="text-2xl font-bold text-primary md:text-3xl">گزارش بازدیدها</h1>
          <p class="mt-2 flex items-center gap-2 text-sm font-bold text-muted-foreground">
            <Calendar class="h-4 w-4 text-accent" />
            <span>{{ data?.rangeLabel ?? 'در حال محاسبه بازه زمانی...' }}</span>
          </p>
        </div>

        <div class="mt-6 space-y-3">
          <div class="flex flex-wrap gap-2">
            <button
              v-for="p in [
                { id: 'today', label: 'امروز' },
                { id: 'yesterday', label: 'دیروز' },
                { id: 'week', label: 'هفته' },
                { id: 'month', label: 'ماه' },
                { id: 'year', label: 'سال' },
              ] as const"
              :key="p.id"
              type="button"
              class="rounded-xl px-4 py-2 text-xs font-bold transition-all md:px-5 md:text-sm"
              :class="
                activePeriod === p.id
                  ? 'bg-primary text-primary-foreground shadow-card'
                  : 'bg-surface-subtle text-muted-foreground hover:text-foreground'
              "
              @click="setPeriod(p.id)"
            >
              {{ p.label }}
            </button>

            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold transition-colors md:text-sm"
              :class="
                showCustomRange || activePeriod === 'custom'
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border bg-surface text-muted-foreground hover:text-foreground'
              "
              @click="showCustomRange = !showCustomRange"
            >
              <Calendar class="h-4 w-4" />
              <span>بازه شمسی</span>
            </button>

            <button
              type="button"
              class="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-xs font-bold text-accent-foreground shadow-card transition-colors hover:bg-accent-hover md:px-5 md:text-sm"
              @click="showMainChart = !showMainChart"
            >
              <BarChart3 class="h-4 w-4" />
              <span>{{ showMainChart ? 'نمایش جدول' : 'نمودار کلی' }}</span>
            </button>
          </div>

          <form
            v-if="showCustomRange"
            class="space-y-2 border-t border-border pt-3"
            @submit.prevent="applyCustomRange"
          >
            <div class="flex flex-wrap items-center gap-2">
              <input
                v-model="customStartDate"
                type="text"
                dir="ltr"
                placeholder="از: 1405/01/01"
                class="h-10 w-36 rounded-xl border border-input-border bg-input-bg px-3 text-center text-xs text-foreground outline-none focus:border-primary"
              >
              <input
                v-model="customEndDate"
                type="text"
                dir="ltr"
                placeholder="تا: 1405/01/31"
                class="h-10 w-36 rounded-xl border border-input-border bg-input-bg px-3 text-center text-xs text-foreground outline-none focus:border-primary"
              >
              <button
                type="submit"
                class="h-10 rounded-xl bg-secondary px-4 text-xs font-bold text-secondary-foreground transition-opacity hover:opacity-90"
              >
                اعمال بازه
              </button>
            </div>
            <p v-if="customRangeError" class="text-xs font-bold text-destructive">
              {{ customRangeError }}
            </p>
          </form>
        </div>
      </div>

      <div class="relative flex min-h-52 flex-col items-center justify-center overflow-hidden rounded-3xl bg-primary p-6 text-primary-foreground shadow-elevated">
        <Eye class="absolute -bottom-6 -left-6 h-36 w-36 opacity-10" />
        <p class="mb-2 text-xs font-bold tracking-wider text-primary-foreground/75">
          کل بازدید سایت در بازه
        </p>
        <p class="text-5xl font-bold tabular-nums text-accent md:text-6xl">
          {{ formatPersianNumber(data?.totalSiteViews ?? 0) }}
        </p>
        <div v-if="data" class="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs tabular-nums">
          <span class="rounded-lg bg-primary-light/30 px-2.5 py-1">
            {{ formatPersianNumber(data.totalViews) }} مقاله
          </span>
          <span class="rounded-lg bg-primary-light/30 px-2.5 py-1">
            {{ formatPersianNumber(data.totalConversions) }} تبدیل
            ({{ formatRatePercentFa(data.totalConversions, data.totalSiteViews, 1) }})
          </span>
        </div>
      </div>
    </div>

    <div v-if="data" class="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
      <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
        <div class="flex flex-wrap items-center gap-x-5 gap-y-1.5 font-bold tabular-nums">
          <span class="text-muted-foreground">
            مطالعه واقعی:
            <strong class="text-secondary">{{ formatPersianNumber(data.totalEngagedReads) }} مورد</strong>
            <template v-if="data.totalViews > 0">
              ({{ formatRatePercentFa(data.totalEngagedReads, data.totalViews, 0) }})
            </template>
          </span>
          <span class="text-muted-foreground">
            ۵۰٪ متن:
            <strong class="text-primary">{{ formatPersianNumber(data.totalArticle50Reads) }}</strong>
            <template v-if="data.totalViews > 0">
              ({{ formatRatePercentFa(data.totalArticle50Reads, data.totalViews, 0) }})
            </template>
          </span>
          <span class="text-muted-foreground">
            دیده‌شدن باکس (میانه/انتها):
            <strong class="text-primary">
              {{ formatPersianNumber(data.totalInlineImpressions) }} / {{ formatPersianNumber(data.totalBottomImpressions) }}
            </strong>
          </span>
          <span class="text-muted-foreground">
            میانگین زمان مطالعه:
            <strong class="text-primary">{{ formatDurationSecondsFa(data.avgEngagedSeconds) }}</strong>
          </span>
          <span class="text-muted-foreground">
            صفحات ثابت: <strong class="text-primary">{{ formatPersianNumber(data.totalPageViews) }}</strong>
          </span>
          <span class="text-muted-foreground">
            قصد اولیه CTA: <strong class="text-primary">{{ formatPersianNumber(data.totalIntents) }}</strong>
          </span>
        </div>

        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg bg-surface-subtle px-3 py-1.5 text-xs font-bold text-primary transition-colors hover:bg-muted"
          @click="showBreakdownDetails = !showBreakdownDetails"
        >
          <span>جزئیات صفحات، منابع و موبایل</span>
          <ChevronDown class="h-3.5 w-3.5 transition-transform" :class="showBreakdownDetails ? 'rotate-180' : ''" />
        </button>
      </div>

      <div
        v-if="showBreakdownDetails"
        class="grid grid-cols-2 gap-3 border-t border-border bg-surface-subtle/40 p-4 sm:grid-cols-4 lg:grid-cols-7"
      >
        <div
          v-for="pg in data.pageBreakdown"
          :key="pg.pageKey"
          class="rounded-xl border border-border bg-surface px-3 py-2 text-center"
        >
          <p class="text-[11px] font-bold text-muted-foreground">{{ pg.label }}</p>
          <p class="mt-1 text-sm font-bold tabular-nums text-primary">{{ formatPersianNumber(pg.views) }}</p>
        </div>
        <div class="rounded-xl border border-border bg-surface px-3 py-2 text-center">
          <p class="text-[11px] font-bold text-muted-foreground">گوگل</p>
          <p class="mt-1 text-sm font-bold tabular-nums text-primary">{{ formatPersianNumber(data.channelBreakdown.google) }}</p>
        </div>
        <div class="rounded-xl border border-border bg-surface px-3 py-2 text-center">
          <p class="text-[11px] font-bold text-muted-foreground">شبکه اجتماعی</p>
          <p class="mt-1 text-sm font-bold tabular-nums text-accent-text">{{ formatPersianNumber(data.channelBreakdown.social) }}</p>
        </div>
        <div class="rounded-xl border border-border bg-surface px-3 py-2 text-center">
          <p class="text-[11px] font-bold text-muted-foreground">موبایل</p>
          <p class="mt-1 text-sm font-bold tabular-nums text-primary">{{ formatPersianNumber(data.deviceBreakdown.mobile) }}</p>
        </div>
      </div>
    </div>

    <div v-if="isLoading" class="h-96 w-full animate-pulse rounded-3xl bg-muted" />

    <UiAppErrorState
      v-else-if="error"
      message="خطا در دریافت گزارش بازدیدها."
      @retry="refresh"
    />

    <div
      v-else-if="showMainChart && data"
      class="h-[440px] rounded-3xl border border-border bg-surface p-6 shadow-card"
    >
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <h2 class="flex items-center gap-2 text-lg font-bold text-primary">
            <TrendingUp class="h-5 w-5 text-accent" />
            <span>{{ mainChartMetric === 'duration' ? 'روند میانگین زمان مطالعه سایت' : 'روند ترافیک سایت' }}</span>
          </h2>
          <span
            v-if="activePeriod === 'today' || activePeriod === 'yesterday' || activePeriod === 'week'"
            class="rounded-md bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
          >
            نمایش ۳۰ روز منتهی به پایان بازه
          </span>
        </div>

        <UiSegmentedTabs
          v-model="mainChartMetric"
          :options="[
            { value: 'views', label: 'تعداد بازدید' },
            { value: 'duration', label: 'مدت زمان مطالعه' },
          ]"
        />
      </div>

      <div class="h-[340px]">
        <ClientOnly>
          <AdminTrafficAreaChart
            :series="data.overallTrend"
            :metric="mainChartMetric"
            :tone="mainChartMetric === 'duration' ? 'accent' : 'primary'"
          />
          <template #fallback>
            <div class="h-full w-full animate-pulse rounded-xl bg-muted" />
          </template>
        </ClientOnly>
      </div>
    </div>

    <div v-else-if="data" class="space-y-4">
      <div class="flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-border bg-surface p-4 shadow-card sm:flex-row sm:items-center">
        <AdminSearchInputForm
          v-model="tableSearch"
          placeholder="جستجو در عنوان یا نامک مقاله..."
          wrapper-class="relative flex-1 sm:max-w-sm"
          width-class="w-full"
          input-class="h-10 rounded-xl border border-input-border bg-surface-subtle pr-3 text-xs text-foreground outline-none focus:border-primary"
        />

        <div class="flex items-center gap-3">
          <span class="text-xs font-bold text-muted-foreground">
            {{ toPersianDigits(filteredAndSortedPosts.length) }} مقاله
          </span>
          <UiAppSelect
            v-model="tableSort"
            :options="tableSortOptions"
            trigger-class="h-10 w-44 rounded-xl border border-input-border bg-surface-subtle px-3 text-xs font-bold text-foreground"
          />
        </div>
      </div>

      <div class="overflow-hidden rounded-3xl border border-border bg-surface shadow-card">
        <UiAppEmptyState
          v-if="pagedPosts.length === 0"
          title="مقاله‌ای با این مشخصات یافت نشد"
          description="عبارت جستجو یا بازه زمانی را تغییر دهید."
          :action-label="tableSearch ? 'پاک کردن جستجو' : undefined"
          @action="tableSearch = ''"
        />

        <template v-else>
          <div class="divide-y divide-border md:hidden">
            <div
              v-for="(post, index) in pagedPosts"
              :key="post.id"
              class="space-y-3 p-4"
            >
              <div class="flex items-start justify-between gap-2">
                <NuxtLink
                  :to="`/${post.slug}`"
                  target="_blank"
                  class="text-sm font-bold leading-6 text-primary hover:underline"
                >
                  {{ toPersianDigits((tablePage - 1) * PAGE_SIZE + index + 1) }}. {{ post.title }}
                </NuxtLink>
                <span class="shrink-0 rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-bold tabular-nums text-primary">
                  {{ formatPersianNumber(post.periodViews) }} بازدید
                </span>
              </div>

              <div class="grid grid-cols-2 gap-2 rounded-xl bg-surface-subtle/60 p-2.5 text-center text-[11px] tabular-nums">
                <div>
                  <p class="text-muted-foreground">مطالعه واقعی</p>
                  <p class="mt-0.5 font-bold text-foreground">
                    {{ formatRatePercentFa(post.engagedReads, post.periodViews, 0) }}
                    ({{ formatDurationSecondsFa(post.avgEngagedSeconds) }})
                  </p>
                </div>
                <div>
                  <p class="text-muted-foreground">۵۰٪ متن / باکس (میانه-انتها)</p>
                  <p class="mt-0.5 font-bold text-foreground">
                    {{ formatRatePercentFa(post.article50Reads, post.periodViews, 0) }}
                    • {{ toPersianDigits(post.inlineImpressions) }}/{{ toPersianDigits(post.bottomImpressions) }}
                  </p>
                </div>
                <div>
                  <p class="text-muted-foreground">تبدیل CTA</p>
                  <p class="mt-0.5 font-bold text-accent-text">
                    {{ toPersianDigits(post.conversions) }}
                    <template v-if="post.periodViews > 0 && post.conversions > 0">
                      ({{ formatRatePercentFa(post.conversions, post.periodViews, 1) }})
                    </template>
                  </p>
                </div>
                <div>
                  <p class="text-muted-foreground">گوگل / اجتماعی</p>
                  <p class="mt-0.5 font-bold text-foreground">
                    {{ toPersianDigits(post.googleViews) }} / {{ toPersianDigits(post.socialViews) }}
                  </p>
                </div>
              </div>

              <button
                type="button"
                class="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface py-2 text-xs font-bold text-foreground"
                @click="openPostChart(post)"
              >
                <BarChart3 class="h-4 w-4 text-accent" />
                <span>نمودار اختصاصی</span>
              </button>
            </div>
          </div>

          <div class="hidden overflow-x-auto md:block">
            <table class="w-full border-collapse text-right">
              <thead class="border-b border-border bg-surface-subtle text-xs font-bold text-muted-foreground">
                <tr>
                  <th class="w-12 p-4">#</th>
                  <th class="p-4">عنوان مقاله</th>
                  <th class="w-24 p-4 text-center">بازدید</th>
                  <th class="w-36 p-4 text-center">کیفیت مطالعه</th>
                  <th class="w-36 p-4 text-center">عمق و دیده‌شدن باکس</th>
                  <th class="w-32 p-4 text-center">تبدیل CTA</th>
                  <th class="w-28 p-4 text-center">گوگل / شبکه</th>
                  <th class="w-32 p-4 text-center">روند</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border">
                <tr
                  v-for="(post, index) in pagedPosts"
                  :key="post.id"
                  class="group transition-colors hover:bg-surface-subtle/60"
                >
                  <td class="p-4 text-xs text-muted-foreground tabular-nums">
                    {{ toPersianDigits((tablePage - 1) * PAGE_SIZE + index + 1) }}
                  </td>
                  <td class="p-4">
                    <NuxtLink
                      :to="`/${post.slug}`"
                      target="_blank"
                      class="inline-flex items-center gap-1.5 text-sm font-bold text-foreground hover:text-primary"
                    >
                      <span class="line-clamp-1">{{ post.title }}</span>
                      <ArrowUpRight class="h-4 w-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                    </NuxtLink>
                  </td>
                  <td class="p-4 text-center text-base font-bold tabular-nums text-primary">
                    {{ formatPersianNumber(post.periodViews) }}
                  </td>
                  <td class="p-4 text-center text-xs tabular-nums">
                    <p class="font-bold text-foreground">
                      {{ toPersianDigits(post.engagedReads) }} خواندن
                      <span class="text-[11px] text-secondary">
                        ({{ formatRatePercentFa(post.engagedReads, post.periodViews, 0) }})
                      </span>
                    </p>
                    <p class="text-muted-foreground">{{ formatDurationSecondsFa(post.avgEngagedSeconds) }}</p>
                  </td>
                  <td class="p-4 text-center text-xs tabular-nums">
                    <p class="font-bold text-foreground">
                      ۵۰٪ متن: {{ toPersianDigits(post.article50Reads) }}
                      <span class="text-[11px] text-muted-foreground">
                        ({{ formatRatePercentFa(post.article50Reads, post.periodViews, 0) }})
                      </span>
                    </p>
                    <p class="text-[11px] text-muted-foreground">
                      میانه {{ toPersianDigits(post.inlineImpressions) }} • انتها {{ toPersianDigits(post.bottomImpressions) }}
                    </p>
                  </td>
                  <td class="p-4 text-center">
                    <div class="flex flex-col items-center gap-0.5 tabular-nums">
                      <span
                        class="inline-block rounded-md px-2.5 py-0.5 text-xs font-bold"
                        :class="post.conversions > 0 ? 'bg-accent/15 text-accent-text' : 'bg-surface-subtle text-muted-foreground'"
                      >
                        {{ toPersianDigits(post.conversions) }} تبدیل
                        <template v-if="post.periodViews > 0 && post.conversions > 0">
                          ({{ formatRatePercentFa(post.conversions, post.periodViews, 1) }})
                        </template>
                      </span>
                      <span v-if="post.intents > 0" class="text-[11px] text-muted-foreground">
                        {{ toPersianDigits(post.intents) }} قصد
                      </span>
                    </div>
                  </td>
                  <td class="p-4 text-center text-xs font-bold tabular-nums">
                    <span class="text-primary">{{ toPersianDigits(post.googleViews) }}</span>
                    <span class="mx-1 text-muted-foreground">/</span>
                    <span class="text-accent-text">{{ toPersianDigits(post.socialViews) }}</span>
                  </td>
                  <td class="p-4 text-center">
                    <button
                      type="button"
                      class="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-bold text-foreground shadow-card transition-colors hover:border-primary hover:text-primary"
                      @click="openPostChart(post)"
                    >
                      <BarChart3 class="h-4 w-4 text-accent" />
                      <span>نمودار</span>
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
      </div>

      <UiAppPagination
        :current-page="tablePage"
        :total-pages="totalTablePages"
        @change="tablePage = $event"
      />
    </div>

    <AdminPostChartModal
      :is-open="modalOpen"
      :post-title="selectedPost?.title ?? ''"
      :period="modalPeriod"
      :chart-data="modalSeries"
      :is-loading="modalLoading"
      :error="modalError"
      @close="modalOpen = false"
      @change-period="handleModalPeriodChange"
      @retry="selectedPost && fetchPostChart(selectedPost.id)"
    />
  </div>
</template>
