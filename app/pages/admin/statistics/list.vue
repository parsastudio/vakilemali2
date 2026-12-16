<script setup lang="ts">
import { ArrowUpRight, BarChart3, Calendar, Eye, TrendingUp } from 'lucide-vue-next';
import { calculateRatePercent, formatDurationSecondsFa } from '~/core/statsUtils';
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
const showMainChart = ref(false);

const { data, status, error, refresh } = await useFetch<StatsListDto>('/api/admin/stats/list', {
  query: computed(() => ({
    period: activePeriod.value,
    startDate: typeof route.query.startDate === 'string' ? route.query.startDate : '',
    endDate: typeof route.query.endDate === 'string' ? route.query.endDate : '',
  })),
  onResponseError: onAdminResponseError,
});

const isLoading = computed(() => status.value === 'pending');
const periodEngagedReads = computed(
  () => data.value?.posts.reduce((sum, item) => sum + item.engagedReads, 0) ?? 0,
);

function setPeriod(period: StatsPeriod): void {
  router.push({
    path: '/admin/statistics/list',
    query: { period },
  });
}

function applyCustomRange(): void {
  if (!customStartDate.value.trim() || !customEndDate.value.trim()) return;
  router.push({
    path: '/admin/statistics/list',
    query: {
      period: 'custom',
      startDate: customStartDate.value.trim(),
      endDate: customEndDate.value.trim(),
    },
  });
}

const modalOpen = ref(false);
const selectedPost = ref<PeriodPostStatItem | null>(null);
const modalSeries = ref<PostChartSeriesDto | null>(null);
const modalLoading = ref(false);
const modalError = ref<string | null>(null);

async function openPostChart(post: PeriodPostStatItem): Promise<void> {
  selectedPost.value = post;
  modalOpen.value = true;
  await fetchPostChart(post.id);
}

async function fetchPostChart(postId: number): Promise<void> {
  modalLoading.value = true;
  modalError.value = null;
  try {
    modalSeries.value = await adminRequest<PostChartSeriesDto>(`/api/admin/stats/posts/${postId}`, {
      query: { period: activePeriod.value },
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

        <div class="mt-6 space-y-4">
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
              class="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-xs font-bold text-accent-foreground shadow-card transition-colors hover:bg-accent-hover md:px-5 md:text-sm"
              @click="showMainChart = !showMainChart"
            >
              <BarChart3 class="h-4 w-4" />
              <span>{{ showMainChart ? 'نمایش جدول' : 'نمودار کلی' }}</span>
            </button>
          </div>

          <form class="flex flex-wrap items-center gap-2 border-t border-border pt-4" @submit.prevent="applyCustomRange">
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
              اعمال بازه شمسی
            </button>
          </form>
        </div>
      </div>

      <div class="relative flex min-h-56 flex-col items-center justify-center overflow-hidden rounded-3xl bg-primary p-6 text-primary-foreground shadow-elevated">
        <Eye class="absolute -bottom-6 -left-6 h-36 w-36 opacity-10" />
        <p class="mb-2 text-xs font-bold tracking-wider text-primary-foreground/75">
          کل بازدید سایت در بازه
        </p>
        <p class="text-5xl font-bold tabular-nums text-accent md:text-6xl">
          {{ formatPersianNumber(data?.totalSiteViews ?? 0) }}
        </p>
        <p v-if="data" class="mt-3 text-xs text-primary-foreground/80 tabular-nums">
          {{ toPersianDigits(data.totalViews) }} مقاله • {{ toPersianDigits(data.totalPageViews) }} صفحات • {{ toPersianDigits(data.totalConversions) }} تبدیل ({{ toPersianDigits(calculateRatePercent(data.totalConversions, data.totalSiteViews, 1)) }}٪)
        </p>
        <p v-if="data && data.totalViews > 0" class="mt-1 text-[11px] text-primary-foreground/65 tabular-nums">
          نرخ مطالعه واقعی مقالات: {{ toPersianDigits(calculateRatePercent(periodEngagedReads, data.totalViews, 0)) }}٪ • {{ toPersianDigits(data.totalIntents) }} قصد اولیه
        </p>
      </div>
    </div>

    <div
      v-if="data"
      class="grid grid-cols-2 gap-3 rounded-2xl border border-border bg-surface p-4 shadow-card sm:grid-cols-4 lg:grid-cols-7"
    >
      <div
        v-for="pg in data.pageBreakdown"
        :key="pg.pageKey"
        class="rounded-xl bg-surface-subtle px-3 py-2 text-center"
      >
        <p class="text-[11px] font-bold text-muted-foreground">{{ pg.label }}</p>
        <p class="mt-1 text-sm font-bold tabular-nums text-primary">{{ toPersianDigits(pg.views) }}</p>
      </div>
      <div class="rounded-xl bg-surface-subtle px-3 py-2 text-center">
        <p class="text-[11px] font-bold text-muted-foreground">گوگل</p>
        <p class="mt-1 text-sm font-bold tabular-nums text-primary">{{ toPersianDigits(data.channelBreakdown.google) }}</p>
      </div>
      <div class="rounded-xl bg-surface-subtle px-3 py-2 text-center">
        <p class="text-[11px] font-bold text-muted-foreground">شبکه اجتماعی</p>
        <p class="mt-1 text-sm font-bold tabular-nums text-accent">{{ toPersianDigits(data.channelBreakdown.social) }}</p>
      </div>
      <div class="rounded-xl bg-surface-subtle px-3 py-2 text-center">
        <p class="text-[11px] font-bold text-muted-foreground">موبایل</p>
        <p class="mt-1 text-sm font-bold tabular-nums text-primary">{{ toPersianDigits(data.deviceBreakdown.mobile) }}</p>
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
      <h2 class="mb-4 flex items-center gap-2 text-lg font-bold text-primary">
        <TrendingUp class="h-5 w-5 text-accent" />
        <span>روند ترافیک سایت</span>
      </h2>
      <div class="h-[340px]">
        <ClientOnly>
          <AdminTrafficAreaChart :series="data.overallTrend" tone="primary" />
          <template #fallback>
            <div class="h-full w-full animate-pulse rounded-xl bg-muted" />
          </template>
        </ClientOnly>
      </div>
    </div>

    <div v-else-if="data" class="overflow-hidden rounded-3xl border border-border bg-surface shadow-card">
      <UiAppEmptyState
        v-if="data.posts.length === 0"
        title="بازدیدی در این بازه ثبت نشده است"
        description="فیلتر زمانی دیگری را انتخاب کنید."
      />

      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[820px] border-collapse text-right">
          <thead class="border-b border-border bg-surface-subtle text-xs font-bold text-muted-foreground">
            <tr>
              <th class="w-14 p-4">#</th>
              <th class="p-4">عنوان مقاله</th>
              <th class="w-24 p-4 text-center">بازدید</th>
              <th class="w-40 p-4 text-center">مطالعه واقعی / زمان</th>
              <th class="w-32 p-4 text-center">گوگل / اجتماعی</th>
              <th class="w-28 p-4 text-center">تبدیل / قصد CTA</th>
              <th class="w-40 p-4 text-center">عملیات</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr
              v-for="(post, index) in data.posts"
              :key="post.id"
              class="group transition-colors hover:bg-surface-subtle/60"
            >
              <td class="p-4 text-sm text-muted-foreground">{{ toPersianDigits(index + 1) }}</td>
              <td class="p-4">
                <NuxtLink
                  :to="`/${post.slug}`"
                  target="_blank"
                  class="inline-flex items-center gap-1.5 text-sm font-bold text-foreground hover:text-primary"
                >
                  <span>{{ post.title }}</span>
                  <ArrowUpRight class="h-4 w-4 opacity-0 transition-opacity group-hover:opacity-100" />
                </NuxtLink>
              </td>
              <td class="p-4 text-center text-base font-bold tabular-nums text-primary">
                {{ formatPersianNumber(post.periodViews) }}
              </td>
              <td class="p-4 text-center text-xs tabular-nums">
                <p class="font-bold text-foreground">
                  {{ toPersianDigits(post.engagedReads) }} خواندن
                  <span class="text-[11px] text-secondary">
                    ({{ toPersianDigits(calculateRatePercent(post.engagedReads, post.periodViews, 0)) }}٪)
                  </span>
                </p>
                <p class="text-muted-foreground">{{ formatDurationSecondsFa(post.avgEngagedSeconds) }}</p>
              </td>
              <td class="p-4 text-center text-xs font-bold tabular-nums">
                <span class="text-primary">{{ toPersianDigits(post.googleViews) }}</span>
                <span class="mx-1 text-muted-foreground">/</span>
                <span class="text-accent">{{ toPersianDigits(post.socialViews) }}</span>
              </td>
              <td class="p-4 text-center">
                <div class="flex flex-col items-center gap-0.5 tabular-nums">
                  <span
                    class="inline-block rounded-md px-2.5 py-0.5 text-xs font-bold"
                    :class="post.conversions > 0 ? 'bg-accent/15 text-accent' : 'bg-surface-subtle text-muted-foreground'"
                  >
                    {{ toPersianDigits(post.conversions) }} تبدیل
                    <template v-if="post.periodViews > 0 && post.conversions > 0">
                      ({{ toPersianDigits(calculateRatePercent(post.conversions, post.periodViews, 1)) }}٪)
                    </template>
                  </span>
                  <span v-if="post.intents > 0" class="text-[11px] text-muted-foreground">
                    {{ toPersianDigits(post.intents) }} قصد ({{ toPersianDigits(calculateRatePercent(post.conversions, post.intents, 0)) }}٪ تکمیل)
                  </span>
                </div>
              </td>
              <td class="p-4 text-center">
                <button
                  type="button"
                  class="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-bold text-foreground shadow-card transition-colors hover:border-primary hover:text-primary"
                  @click="openPostChart(post)"
                >
                  <BarChart3 class="h-4 w-4 text-accent" />
                  <span>نمودار اختصاصی</span>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <AdminPostChartModal
      :is-open="modalOpen"
      :post-title="selectedPost?.title ?? ''"
      :chart-data="modalSeries"
      :is-loading="modalLoading"
      :error="modalError"
      @close="modalOpen = false"
      @retry="selectedPost && fetchPostChart(selectedPost.id)"
    />
  </div>
</template>
