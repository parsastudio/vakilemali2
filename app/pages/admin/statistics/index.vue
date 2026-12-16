<script setup lang="ts">
import {
  ArrowLeft,
  CheckCircle,
  Clock,
  Filter,
  Globe,
  ListChecks,
  MailQuestion,
  MessageSquare,
  MousePointerClick,
  Phone,
  ShieldAlert,
  Smartphone,
  TrendingDown,
  TrendingUp,
} from 'lucide-vue-next';
import { SOURCE_CHANNEL_LABELS } from '~/core/analyticsUtils';
import { buildWhatsappHref } from '~/core/ctaContent';
import { calculateRatePercent, formatDurationSecondsFa } from '~/core/statsUtils';
import type { CommentStatus } from '~/domain/commentAdmin';
import { CONTACT_SUBJECT_LABELS, type ContactSubject } from '~/domain/contact';
import type { DashboardOverviewDto } from '~/domain/stats';

definePageMeta({
  layout: 'admin',
  middleware: 'admin',
});

useSeoMeta({
  title: 'داشبورد تحلیلی | پنل مدیریت وکیل مالی',
  robots: 'noindex, nofollow',
});

const toast = useAdminToast();
const badges = useAdminBadges();
const { adminRequest, onAdminResponseError } = useAdminApi();

const { data, status, error, refresh } = await useFetch<DashboardOverviewDto>(
  '/api/admin/stats/overview',
  {
    key: 'admin-stats-overview',
    onResponseError: onAdminResponseError,
  },
);

const isLoading = computed(() => status.value === 'pending' && !data.value);
const updatingCommentId = ref<number | null>(null);
const updatingInquiryId = ref<number | null>(null);

const inboxTab = ref<'inquiries' | 'comments'>('inquiries');
const chartTab = ref<'traffic' | 'content'>('traffic');
const breakdownTab = ref<'sources' | 'pages'>('sources');

watch(
  data,
  (next) => {
    if (!next) return;
    if (next.newInquiriesList.length === 0 && next.pendingCommentsList.length > 0) {
      inboxTab.value = 'comments';
    }
  },
  { once: true },
);

const totalChannelViews = computed(() => {
  const c = data.value?.channelBreakdown;
  return c ? c.google + c.social + c.direct : 0;
});

const totalDeviceViews = computed(() => {
  const d = data.value?.deviceBreakdown;
  return d ? d.mobile + d.desktop : 0;
});

const totalPageViewsMonth = computed(
  () => data.value?.pageBreakdown.reduce((sum, p) => sum + p.views, 0) ?? 0,
);

function pct(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 100);
}

function formatDeltaMeta(delta: number | null): {
  text: string;
  pillClass: string;
  direction: 'up' | 'down' | 'flat';
} {
  if (delta === null) {
    return {
      text: '—',
      pillClass: 'border-border bg-surface-subtle text-muted-foreground',
      direction: 'flat',
    };
  }
  if (delta > 0) {
    return {
      text: `+${toPersianDigits(delta)}٪`,
      pillClass: 'border-success-border bg-success-surface text-success',
      direction: 'up',
    };
  }
  if (delta < 0) {
    return {
      text: `-${toPersianDigits(Math.abs(delta))}٪`,
      pillClass: 'border-destructive-border bg-destructive-surface text-destructive',
      direction: 'down',
    };
  }
  return {
    text: '۰٪',
    pillClass: 'border-border bg-surface-subtle text-muted-foreground',
    direction: 'flat',
  };
}

const growthIndicators = computed(() => {
  const k = data.value?.kpis;
  if (!k) return [];
  return [
    { label: 'رشد هفتگی بازدید', ...formatDeltaMeta(k.viewsDeltaPercent) },
    { label: 'رشد ماهانه بازدید', ...formatDeltaMeta(k.viewsMonthDeltaPercent) },
    { label: 'رشد هفتگی تبدیل', ...formatDeltaMeta(k.conversionsDeltaPercent) },
    { label: 'رشد ماهانه تبدیل', ...formatDeltaMeta(k.conversionsMonthDeltaPercent) },
  ];
});

function subjectLabel(key: string): string {
  return CONTACT_SUBJECT_LABELS[key as ContactSubject] || 'سایر موارد';
}

async function handlePendingCommentStatus(commentId: number, nextStatus: CommentStatus): Promise<void> {
  if (updatingCommentId.value !== null) return;
  updatingCommentId.value = commentId;
  try {
    const res = await adminRequest<{ message: string }>(`/api/admin/comments/${commentId}/status`, {
      method: 'PATCH',
      body: { status: nextStatus },
    });
    toast.success(res.message);
    await Promise.all([refresh(), badges.refresh()]);
  } catch (err: unknown) {
    toast.error(extractApiErrorMessage(err, 'خطا در تغییر وضعیت دیدگاه.'));
  } finally {
    updatingCommentId.value = null;
  }
}

async function handleMarkInquiryReviewed(inquiryId: number): Promise<void> {
  if (updatingInquiryId.value !== null) return;
  updatingInquiryId.value = inquiryId;
  try {
    const res = await adminRequest<{ message: string }>(`/api/admin/inquiries/${inquiryId}/status`, {
      method: 'PATCH',
      body: { status: 'reviewed' },
    });
    toast.success(res.message);
    await Promise.all([refresh(), badges.refresh()]);
  } catch (err: unknown) {
    toast.error(extractApiErrorMessage(err, 'خطا در به‌روزرسانی وضعیت درخواست.'));
  } finally {
    updatingInquiryId.value = null;
  }
}
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-6">
    <header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h1 class="text-2xl font-bold text-primary md:text-3xl">داشبورد تحلیلی</h1>
        <p class="mt-1 text-xs font-medium text-muted-foreground">
          نبض امروز سایت، صف درخواست‌ها و دیدگاه‌های نیازمند بررسی
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <NuxtLink
          to="/admin/statistics/funnel"
          class="inline-flex items-center gap-2 rounded-xl border border-accent/40 bg-accent/10 px-4 py-2 text-xs font-bold text-accent-text transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          <Filter class="h-4 w-4" />
          <span>قیف جذب و جستجوها</span>
        </NuxtLink>

        <NuxtLink
          to="/admin/statistics/list"
          class="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-bold text-foreground shadow-card transition-colors hover:border-primary hover:text-primary"
        >
          <ListChecks class="h-4 w-4 text-accent" />
          <span>گزارش بازدیدها</span>
        </NuxtLink>
      </div>
    </header>

    <div v-if="isLoading" class="space-y-5">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div v-for="i in 4" :key="i" class="h-30 animate-pulse rounded-2xl bg-muted" />
      </div>
      <div class="h-12 animate-pulse rounded-2xl bg-muted" />
      <div class="grid grid-cols-12 gap-5">
        <div class="col-span-12 h-80 animate-pulse rounded-2xl bg-muted lg:col-span-7" />
        <div class="col-span-12 h-80 animate-pulse rounded-2xl bg-muted lg:col-span-5" />
      </div>
    </div>

    <UiAppErrorState
      v-else-if="error"
      message="خطا در دریافت آمار داشبورد."
      @retry="refresh"
    />

    <div v-else-if="data" class="grid grid-cols-12 gap-5">
      <div class="col-span-12 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatKpiCard
          title="بازدید سایت امروز"
          :value="data.kpis.todayViews"
          :subtitle="`${toPersianDigits(data.kpis.todayPostViews)} مقاله • ${toPersianDigits(data.kpis.todayPageViews)} صفحه`"
          to="/admin/statistics/list"
        >
          <template #icon>
            <Clock class="h-3.5 w-3.5" />
          </template>
        </AdminStatKpiCard>

        <AdminStatKpiCard
          title="تبدیل CTA امروز"
          :value="data.kpis.todayConversions"
          :subtitle="`نرخ تبدیل امروز: ${toPersianDigits(calculateRatePercent(data.kpis.todayConversions, data.kpis.todayViews, 1))}٪`"
          :tone="data.kpis.todayConversions > 0 ? 'accent' : 'default'"
          to="/admin/statistics/funnel"
        >
          <template #icon>
            <MousePointerClick class="h-3.5 w-3.5" />
          </template>
        </AdminStatKpiCard>

        <AdminStatKpiCard
          title="درخواست‌های مشاوره جدید"
          :value="data.kpis.newInquiries"
          subtitle="نیازمند تماس و تعیین تکلیف"
          :tone="data.kpis.newInquiries > 0 ? 'accent' : 'default'"
          to="/admin/inquiries?status=new"
        >
          <template #icon>
            <MailQuestion class="h-3.5 w-3.5" />
          </template>
        </AdminStatKpiCard>

        <AdminStatKpiCard
          title="دیدگاه‌های در انتظار"
          :value="data.kpis.pendingComments"
          :subtitle="`تاییدشده کل: ${formatPersianNumber(data.kpis.approvedComments)}`"
          :tone="data.kpis.pendingComments > 0 ? 'warning' : 'default'"
          to="/admin/comments?status=pending"
        >
          <template #icon>
            <MessageSquare class="h-3.5 w-3.5" />
          </template>
        </AdminStatKpiCard>
      </div>

      <div class="col-span-12 overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
        <div class="flex flex-col divide-y divide-border lg:flex-row lg:items-stretch lg:divide-x lg:divide-x-reverse lg:divide-y-0">
          <div class="flex items-center justify-between gap-2 bg-surface-subtle/60 px-4 py-2.5 text-[11px] font-bold text-muted-foreground lg:w-52 lg:shrink-0 lg:justify-center">
            <span>روند دوره‌های کامل</span>
            <span class="rounded-md bg-surface px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
              بدون امروز
            </span>
          </div>

          <div class="grid flex-1 grid-cols-2 divide-x divide-x-reverse divide-y divide-border sm:grid-cols-4 sm:divide-y-0">
            <div
              v-for="item in growthIndicators"
              :key="item.label"
              class="flex items-center justify-between gap-2 px-4 py-2.5 sm:justify-center"
            >
              <span class="text-xs font-medium text-muted-foreground">{{ item.label }}</span>
              <span
                class="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-bold tabular-nums"
                :class="item.pillClass"
              >
                <TrendingUp v-if="item.direction === 'up'" class="h-3 w-3" />
                <TrendingDown v-else-if="item.direction === 'down'" class="h-3 w-3" />
                <span>{{ item.text }}</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      <div class="col-span-12 flex flex-col rounded-2xl border border-border bg-surface p-5 shadow-card lg:col-span-7">
        <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-1 rounded-xl bg-surface-subtle p-1 text-xs font-bold">
            <button
              type="button"
              class="rounded-lg px-3 py-1.5 transition-colors"
              :class="
                chartTab === 'traffic'
                  ? 'bg-primary text-primary-foreground shadow-card'
                  : 'text-muted-foreground hover:text-foreground'
              "
              @click="chartTab = 'traffic'"
            >
              روند بازدید و تبدیل (۳۰ روز)
            </button>
            <button
              type="button"
              class="rounded-lg px-3 py-1.5 transition-colors"
              :class="
                chartTab === 'content'
                  ? 'bg-primary text-primary-foreground shadow-card'
                  : 'text-muted-foreground hover:text-foreground'
              "
              @click="chartTab = 'content'"
            >
              روند انتشار مقالات
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-3 text-[11px] font-bold text-muted-foreground tabular-nums">
            <span>قصد اولیه امروز: <strong class="text-primary">{{ toPersianDigits(data.kpis.todayIntents) }}</strong></span>
            <span>•</span>
            <span>میانگین مطالعه ماه: <strong class="text-primary">{{ formatDurationSecondsFa(data.kpis.monthAvgEngagedSeconds) }}</strong></span>
          </div>
        </div>

        <ClientOnly>
          <AdminTrafficConversionChart v-if="chartTab === 'traffic'" :points="data.trafficTrend" />
          <AdminContentTrendChart v-else :points="data.contentTrend" />
          <template #fallback>
            <div class="h-72 w-full animate-pulse rounded-xl bg-muted" />
          </template>
        </ClientOnly>
      </div>

      <div class="col-span-12 flex flex-col rounded-2xl border border-border bg-surface p-5 shadow-card lg:col-span-5">
        <div class="mb-4 flex items-center justify-between gap-2">
          <div class="flex items-center gap-1 rounded-xl bg-surface-subtle p-1 text-xs font-bold">
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors"
              :class="
                inboxTab === 'inquiries'
                  ? 'bg-primary text-primary-foreground shadow-card'
                  : 'text-muted-foreground hover:text-foreground'
              "
              @click="inboxTab = 'inquiries'"
            >
              <span>درخواست‌های جدید</span>
              <span
                v-if="data.kpis.newInquiries > 0"
                class="rounded-full px-1.5 py-0.5 text-[10px] tabular-nums"
                :class="inboxTab === 'inquiries' ? 'bg-accent text-accent-foreground' : 'bg-accent/15 text-accent-text'"
              >
                {{ toPersianDigits(data.kpis.newInquiries) }}
              </span>
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors"
              :class="
                inboxTab === 'comments'
                  ? 'bg-primary text-primary-foreground shadow-card'
                  : 'text-muted-foreground hover:text-foreground'
              "
              @click="inboxTab = 'comments'"
            >
              <span>دیدگاه‌های منتظر</span>
              <span
                v-if="data.kpis.pendingComments > 0"
                class="rounded-full px-1.5 py-0.5 text-[10px] tabular-nums"
                :class="inboxTab === 'comments' ? 'bg-accent text-accent-foreground' : 'bg-warning-surface text-warning'"
              >
                {{ toPersianDigits(data.kpis.pendingComments) }}
              </span>
            </button>
          </div>

          <NuxtLink
            :to="inboxTab === 'inquiries' ? '/admin/inquiries?status=new' : '/admin/comments?status=pending'"
            class="inline-flex items-center gap-1 text-xs font-bold text-accent-text hover:underline"
          >
            <span>همه</span>
            <ArrowLeft class="h-3.5 w-3.5" />
          </NuxtLink>
        </div>

        <template v-if="inboxTab === 'inquiries'">
          <UiAppEmptyState
            v-if="data.newInquiriesList.length === 0"
            title="درخواست جدیدی در صف نیست"
            description="تمام درخواست‌های مشاوره اخیر بررسی شده‌اند."
          />

          <div v-else class="flex-1 space-y-2.5">
            <div
              v-for="inq in data.newInquiriesList"
              :key="inq.id"
              class="rounded-xl border border-border bg-surface-subtle/50 p-3.5 text-sm"
            >
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <strong class="text-foreground">{{ inq.name }}</strong>
                    <span class="rounded-md bg-accent/15 px-2 py-0.5 text-[10px] font-bold text-accent-text">
                      {{ subjectLabel(inq.subject) }}
                    </span>
                  </div>
                  <div class="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                    <a
                      :href="`tel:${inq.phone}`"
                      dir="ltr"
                      class="inline-flex items-center gap-1 font-bold tabular-nums text-primary hover:underline"
                    >
                      <Phone class="h-3 w-3 text-accent" />
                      <span>{{ toPersianDigits(inq.phone) }}</span>
                    </a>
                    <a
                      :href="buildWhatsappHref(inq.phone)"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="font-bold text-secondary hover:underline"
                    >
                      واتساپ
                    </a>
                    <span v-if="inq.sourceChannel">• {{ SOURCE_CHANNEL_LABELS[inq.sourceChannel] }}</span>
                  </div>
                </div>

                <button
                  type="button"
                  :disabled="updatingInquiryId === inq.id"
                  class="inline-flex shrink-0 items-center gap-1 rounded-lg border border-success-border bg-success-surface px-2.5 py-1 text-[11px] font-bold text-success transition-colors hover:bg-success hover:text-primary-foreground disabled:opacity-50"
                  @click="handleMarkInquiryReviewed(inq.id)"
                >
                  <CheckCircle class="h-3.5 w-3.5" />
                  <span>بررسی شد</span>
                </button>
              </div>

              <p class="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                {{ inq.messageSnippet }}
              </p>
            </div>
          </div>
        </template>

        <template v-else>
          <UiAppEmptyState
            v-if="data.pendingCommentsList.length === 0"
            title="همه دیدگاه‌ها بررسی شده‌اند"
            description="در حال حاضر دیدگاهی در صف انتظار تایید قرار ندارد."
          />

          <div v-else class="flex-1 space-y-2.5">
            <div
              v-for="comment in data.pendingCommentsList"
              :key="comment.id"
              class="rounded-xl border border-border bg-surface-subtle/50 p-3.5 text-sm"
            >
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <strong class="text-foreground">{{ comment.authorName }}</strong>
                    <span class="text-[11px] text-muted-foreground">
                      {{ formatJalaliDate(comment.createdAt, { format: 'numeric' }) }}
                    </span>
                  </div>
                  <NuxtLink
                    :to="`/${comment.postSlug}`"
                    target="_blank"
                    class="mt-0.5 block truncate text-xs font-bold text-primary-light hover:underline"
                  >
                    {{ comment.postTitle }}
                  </NuxtLink>
                </div>

                <div class="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    :disabled="updatingCommentId === comment.id"
                    class="inline-flex items-center gap-1 rounded-lg border border-success-border bg-success-surface px-2.5 py-1 text-[11px] font-bold text-success transition-colors hover:bg-success hover:text-primary-foreground disabled:opacity-50"
                    @click="handlePendingCommentStatus(comment.id, 'approved')"
                  >
                    <CheckCircle class="h-3.5 w-3.5" />
                    <span>تایید</span>
                  </button>
                  <button
                    type="button"
                    :disabled="updatingCommentId === comment.id"
                    class="inline-flex items-center gap-1 rounded-lg border border-destructive-border bg-destructive-surface px-2 py-1 text-[11px] font-bold text-destructive transition-colors hover:bg-destructive hover:text-primary-foreground disabled:opacity-50"
                    @click="handlePendingCommentStatus(comment.id, 'spam')"
                  >
                    <ShieldAlert class="h-3.5 w-3.5" />
                    <span>اسپم</span>
                  </button>
                </div>
              </div>

              <p class="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                «{{ comment.contentSnippet }}»
              </p>
            </div>
          </div>
        </template>
      </div>

      <div class="col-span-12 rounded-2xl border border-border bg-surface p-5 shadow-card lg:col-span-6">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 class="flex items-center gap-2 text-lg font-bold text-primary">
            <Globe class="h-5 w-5 text-accent" />
            <span>منابع و صفحات (۳۰ روز)</span>
          </h2>

          <div class="flex items-center gap-1 rounded-xl bg-surface-subtle p-1 text-xs font-bold">
            <button
              type="button"
              class="rounded-lg px-3 py-1.5 transition-colors"
              :class="
                breakdownTab === 'sources'
                  ? 'bg-primary text-primary-foreground shadow-card'
                  : 'text-muted-foreground hover:text-foreground'
              "
              @click="breakdownTab = 'sources'"
            >
              منابع و دستگاه
            </button>
            <button
              type="button"
              class="rounded-lg px-3 py-1.5 transition-colors"
              :class="
                breakdownTab === 'pages'
                  ? 'bg-primary text-primary-foreground shadow-card'
                  : 'text-muted-foreground hover:text-foreground'
              "
              @click="breakdownTab = 'pages'"
            >
              صفحات سایت
            </button>
          </div>
        </div>

        <div v-if="breakdownTab === 'sources'" class="space-y-4">
          <div class="space-y-3">
            <div
              v-for="ch in [
                { label: 'جستجوی گوگل', val: data.channelBreakdown.google, bar: 'bg-primary' },
                { label: 'شبکه‌های اجتماعی (ایتا/تلگرام/...)', val: data.channelBreakdown.social, bar: 'bg-accent' },
                { label: 'مستقیم / سایر', val: data.channelBreakdown.direct, bar: 'bg-secondary' },
              ]"
              :key="ch.label"
              class="space-y-1.5"
            >
              <div class="flex items-center justify-between text-xs font-bold">
                <span class="text-foreground">{{ ch.label }}</span>
                <span class="tabular-nums text-muted-foreground">
                  {{ formatPersianNumber(ch.val) }} ({{ toPersianDigits(pct(ch.val, totalChannelViews)) }}٪)
                </span>
              </div>
              <div class="h-2 overflow-hidden rounded-full bg-surface-subtle">
                <div
                  class="h-full rounded-full transition-all"
                  :class="ch.bar"
                  :style="{ width: `${pct(ch.val, totalChannelViews)}%` }"
                />
              </div>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3 border-t border-border pt-4 text-xs">
            <div class="flex items-center justify-between rounded-xl bg-surface-subtle px-3.5 py-2.5 font-bold">
              <span class="inline-flex items-center gap-1.5 text-foreground">
                <Smartphone class="h-4 w-4 text-accent" />
                <span>موبایل</span>
              </span>
              <span class="tabular-nums text-primary">
                {{ toPersianDigits(pct(data.deviceBreakdown.mobile, totalDeviceViews)) }}٪
              </span>
            </div>

            <div class="flex items-center justify-between rounded-xl bg-surface-subtle px-3.5 py-2.5 font-bold">
              <span class="text-foreground">دسکتاپ</span>
              <span class="tabular-nums text-primary">
                {{ toPersianDigits(pct(data.deviceBreakdown.desktop, totalDeviceViews)) }}٪
              </span>
            </div>
          </div>
        </div>

        <div v-else class="grid grid-cols-2 gap-3">
          <div
            v-for="pg in data.pageBreakdown"
            :key="pg.pageKey"
            class="flex flex-col justify-between rounded-xl border border-border bg-surface-subtle/60 p-4"
          >
            <span class="text-xs font-bold text-muted-foreground">{{ pg.label }}</span>
            <div class="mt-2 flex items-baseline justify-between">
              <span class="text-xl font-bold tabular-nums text-primary">
                {{ formatPersianNumber(pg.views) }}
              </span>
              <span class="text-[11px] font-bold tabular-nums text-accent-text">
                {{ toPersianDigits(pct(pg.views, totalPageViewsMonth)) }}٪
              </span>
            </div>
          </div>
        </div>
      </div>

      <div class="col-span-12 lg:col-span-6">
        <AdminTopPostsWidget :top-posts="data.topPosts" />
      </div>
    </div>
  </div>
</template>
