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
  ShieldAlert,
  Smartphone,
} from 'lucide-vue-next';
import { formatDurationSecondsFa } from '~/core/statsUtils';
import type { CommentStatus } from '~/domain/commentAdmin';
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

const totalChannelViews = computed(() => {
  const c = data.value?.channelBreakdown;
  return c ? c.google + c.social + c.direct : 0;
});

const totalDeviceViews = computed(() => {
  const d = data.value?.deviceBreakdown;
  return d ? d.mobile + d.desktop : 0;
});

function pct(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 100);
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
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-6">
    <header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h1 class="text-2xl font-bold text-primary md:text-3xl">داشبورد تحلیلی</h1>
        <p class="mt-1 text-xs font-medium text-muted-foreground">
          خلاصه وضعیت امروز، صف کارهای در انتظار و منابع ترافیک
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

    <div v-if="isLoading" class="space-y-6">
      <div class="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <div v-for="i in 4" :key="i" class="h-32 animate-pulse rounded-2xl bg-muted" />
      </div>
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
      <div class="col-span-12 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatKpiCard
          title="بازدید سایت امروز"
          :value="data.kpis.todayViews"
          :delta-percent="data.kpis.viewsDeltaPercent"
          :subtitle="`${toPersianDigits(data.kpis.todayPostViews)} مقاله • ${toPersianDigits(data.kpis.todayPageViews)} صفحه • دیروز: ${formatPersianNumber(data.kpis.yesterdayViews)}`"
          to="/admin/statistics/list"
        >
          <template #icon>
            <Clock class="h-5 w-5 text-muted-foreground" />
          </template>
        </AdminStatKpiCard>

        <AdminStatKpiCard
          title="کلیک تبدیل امروز (CTA)"
          :value="data.kpis.todayConversions"
          :delta-percent="data.kpis.conversionsDeltaPercent"
          :subtitle="`${toPersianDigits(data.kpis.todayIntents)} قصد اولیه • مطالعه ماه: ${formatDurationSecondsFa(data.kpis.monthAvgEngagedSeconds)}`"
          to="/admin/statistics/funnel"
        >
          <template #icon>
            <MousePointerClick class="h-5 w-5 text-accent" />
          </template>
        </AdminStatKpiCard>

        <AdminStatKpiCard
          title="درخواست‌های مشاوره جدید"
          :value="data.kpis.newInquiries"
          subtitle="نیازمند بررسی و تماس با متقاضی"
          to="/admin/inquiries?status=new"
        >
          <template #icon>
            <MailQuestion class="h-5 w-5 text-accent" />
          </template>
        </AdminStatKpiCard>

        <AdminStatKpiCard
          title="دیدگاه‌های در انتظار تایید"
          :value="data.kpis.pendingComments"
          :subtitle="`${toPersianDigits(data.kpis.approvedComments)} تاییدشده • ${toPersianDigits(data.kpis.totalPosts)} مقاله`"
          to="/admin/comments?status=pending"
        >
          <template #icon>
            <MessageSquare class="h-5 w-5 text-warning" />
          </template>
        </AdminStatKpiCard>
      </div>

      <div class="col-span-12 rounded-2xl border border-border bg-surface p-5 shadow-card lg:col-span-6">
        <h2 class="mb-4 flex items-center gap-2 text-lg font-bold text-primary">
          <Globe class="h-5 w-5 text-accent" />
          <span>منابع ورودی و دستگاه‌ها (۳۰ روز اخیر)</span>
        </h2>

        <div class="space-y-4">
          <div class="space-y-2.5">
            <div
              v-for="ch in [
                { label: 'جستجوی گوگل', val: data.channelBreakdown.google, bar: 'bg-primary' },
                { label: 'شبکه‌های اجتماعی (ایتا/تلگرام/...)', val: data.channelBreakdown.social, bar: 'bg-accent' },
                { label: 'مستقیم / سایر', val: data.channelBreakdown.direct, bar: 'bg-secondary' },
              ]"
              :key="ch.label"
              class="space-y-1"
            >
              <div class="flex items-center justify-between text-xs font-bold">
                <span class="text-foreground">{{ ch.label }}</span>
                <span class="tabular-nums text-muted-foreground">
                  {{ toPersianDigits(ch.val) }} ({{ toPersianDigits(pct(ch.val, totalChannelViews)) }}٪)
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

          <div class="grid grid-cols-2 gap-2 border-t border-border pt-4 sm:grid-cols-4">
            <div
              v-for="pg in data.pageBreakdown"
              :key="pg.pageKey"
              class="rounded-xl border border-border bg-surface-subtle/60 px-3 py-2 text-center"
            >
              <p class="text-[11px] font-bold text-muted-foreground">{{ pg.label }}</p>
              <p class="mt-1 text-sm font-bold tabular-nums text-primary">
                {{ formatPersianNumber(pg.views) }}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div class="col-span-12 lg:col-span-6">
        <AdminTopPostsWidget :top-posts="data.topPosts" />
      </div>

      <div class="col-span-12 rounded-2xl border border-border bg-surface p-5 shadow-card lg:col-span-7">
        <div class="mb-4 flex items-center justify-between gap-2">
          <h2 class="text-lg font-bold text-primary">روند بازدید و تبدیل ۳۰ روز اخیر</h2>
          <span class="text-xs font-medium text-muted-foreground">مقایسه ترافیک روزانه با کلیک CTA</span>
        </div>
        <ClientOnly>
          <AdminTrafficConversionChart :points="data.trafficTrend" />
          <template #fallback>
            <div class="h-72 w-full animate-pulse rounded-xl bg-muted" />
          </template>
        </ClientOnly>
      </div>

      <div class="col-span-12 flex flex-col rounded-2xl border border-border bg-surface p-5 shadow-card lg:col-span-5">
        <div class="mb-4 flex items-center justify-between gap-2">
          <h2 class="flex items-center gap-2 text-lg font-bold text-primary">
            <MessageSquare class="h-5 w-5 text-warning" />
            <span>دیدگاه‌های در انتظار بررسی</span>
          </h2>
          <NuxtLink
            to="/admin/comments?status=pending"
            class="inline-flex items-center gap-1 text-xs font-bold text-accent-text hover:underline"
          >
            <span>همه</span>
            <ArrowLeft class="h-3.5 w-3.5" />
          </NuxtLink>
        </div>

        <UiAppEmptyState
          v-if="data.pendingCommentsList.length === 0"
          title="همه دیدگاه‌ها بررسی شده‌اند"
          description="در حال حاضر دیدگاهی در صف انتظار تایید قرار ندارد."
        />

        <div v-else class="flex-1 space-y-3">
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

            <p class="mt-2 text-xs leading-relaxed text-muted-foreground">
              «{{ comment.contentSnippet }}»
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
