<script setup lang="ts">
import {
  BookOpen,
  Clock,
  Eye,
  FileText,
  Globe,
  MessageSquare,
  MousePointerClick,
  Search,
  Smartphone,
  TrendingUp,
} from 'lucide-vue-next';
import { formatDurationSecondsFa } from '~/core/statsUtils';
import type { DashboardOverviewDto } from '~/domain/stats';

definePageMeta({
  layout: 'admin',
  middleware: 'admin',
});

useSeoMeta({
  title: 'داشبورد تحلیلی | پنل مدیریت وکیل مالی',
  robots: 'noindex, nofollow',
});

const { onAdminResponseError } = useAdminApi();

const { data, status, error, refresh } = await useFetch<DashboardOverviewDto>(
  '/api/admin/stats/overview',
  {
    key: 'admin-stats-overview',
    onResponseError: onAdminResponseError,
  },
);

const isLoading = computed(() => status.value === 'pending');

const totalChannelViews = computed(() => {
  const c = data.value?.channelBreakdown;
  return c ? c.google + c.social + c.direct : 0;
});

const totalDeviceViews = computed(() => {
  const d = data.value?.deviceBreakdown;
  return d ? d.mobile + d.desktop : 0;
});

const ratedInquiriesCount = computed(() => {
  const q = data.value?.inquiryQuality;
  return q ? q.qualified + q.converted + q.lowQuality : 0;
});

const highQualityInquiriesCount = computed(() => {
  const q = data.value?.inquiryQuality;
  return q ? q.qualified + q.converted : 0;
});

function pct(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 100);
}
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-6">
    <header>
      <h1 class="text-2xl font-bold text-primary md:text-3xl">داشبورد تحلیلی</h1>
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
          title="بازدید کل سایت امروز"
          :value="data.kpis.todayViews"
          :subtitle="`${toPersianDigits(data.kpis.todayPostViews)} مقاله • ${toPersianDigits(data.kpis.todayPageViews)} سایر صفحات`"
        >
          <template #icon>
            <Clock class="h-5 w-5 text-muted-foreground" />
          </template>
        </AdminStatKpiCard>

        <AdminStatKpiCard
          title="کلیک تبدیل امروز (CTA)"
          :value="data.kpis.todayConversions"
          :subtitle="`تماس، ایتا، واتساپ و فرم • ${toPersianDigits(data.kpis.todayIntents)} قصد اولیه`"
        >
          <template #icon>
            <MousePointerClick class="h-5 w-5 text-accent" />
          </template>
        </AdminStatKpiCard>

        <AdminStatKpiCard
          title="کل بازدیدهای ثبت‌شده"
          :value="data.kpis.totalViews"
          :subtitle="`میانگین مطالعه ماه: ${formatDurationSecondsFa(data.kpis.monthAvgEngagedSeconds)}`"
        >
          <template #icon>
            <Eye class="h-5 w-5 text-muted-foreground" />
          </template>
        </AdminStatKpiCard>

        <AdminStatKpiCard
          title="مقالات و دیدگاه‌ها"
          :value="data.kpis.totalPosts"
          :subtitle="`${toPersianDigits(data.kpis.approvedComments)} دیدگاه تایید • ${toPersianDigits(data.kpis.pendingComments)} در انتظار`"
        >
          <template #icon>
            <FileText class="h-5 w-5 text-muted-foreground" />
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

      <div class="col-span-12 rounded-2xl border border-border bg-surface p-5 shadow-card lg:col-span-6">
        <h2 class="mb-4 flex items-center gap-2 text-lg font-bold text-primary">
          <MousePointerClick class="h-5 w-5 text-accent" />
          <span>تحلیل جذب موکل و کلیک دکمه‌ها (۳۰ روز اخیر)</span>
        </h2>

        <UiAppEmptyState
          v-if="data.ctaByChannel.length === 0 && data.ctaIntentsByAction.length === 0"
          title="هنوز کلیکی ثبت نشده است"
          description="پس از کلیک کاربران عادی روی دکمه‌های تماس، ایتا، واتساپ یا باز کردن فرم/شماره، گزارش نمایش داده می‌شود."
        />

        <div v-else class="space-y-4">
          <div v-if="data.ctaByChannel.length > 0" class="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div
              v-for="item in data.ctaByChannel"
              :key="item.channel"
              class="rounded-xl border border-border bg-surface-subtle px-3 py-2.5 text-center"
            >
              <p class="text-[11px] font-bold text-muted-foreground">{{ item.label }}</p>
              <p class="mt-1 text-lg font-bold tabular-nums text-primary">
                {{ toPersianDigits(item.clicks) }}
              </p>
            </div>
          </div>

          <div v-if="data.ctaByPlacement.length > 0" class="space-y-2 border-t border-border pt-4">
            <p class="text-xs font-bold text-muted-foreground">بازدهی جایگاه دکمه‌ها (تبدیل نهایی):</p>
            <div
              v-for="pl in data.ctaByPlacement.slice(0, 8)"
              :key="pl.placement"
              class="flex items-center justify-between rounded-xl bg-surface-subtle/60 px-3 py-2 text-xs font-bold"
            >
              <span class="text-foreground">{{ pl.label }}</span>
              <span class="tabular-nums text-accent">{{ toPersianDigits(pl.clicks) }} کلیک</span>
            </div>
          </div>

          <div v-if="data.ctaIntentsByAction.length > 0" class="space-y-2.5 border-t border-border pt-4">
            <p class="text-xs font-bold text-muted-foreground">قصد اولیه (باز شدن فرم / نمایش شماره) بدون نیاز به اقدام نهایی:</p>
            <div class="grid grid-cols-2 gap-2.5">
              <div
                v-for="item in data.ctaIntentsByAction"
                :key="item.action"
                class="rounded-xl border border-border bg-surface-subtle/75 px-3 py-2 text-center"
              >
                <p class="text-[11px] font-bold text-muted-foreground">{{ item.label }}</p>
                <p class="mt-1 text-base font-bold tabular-nums text-primary">
                  {{ toPersianDigits(item.count) }}
                </p>
              </div>
            </div>

            <div v-if="data.ctaIntentsByPlacement.length > 0" class="space-y-1.5 pt-1">
              <div
                v-for="pl in data.ctaIntentsByPlacement"
                :key="pl.placement"
                class="flex items-center justify-between rounded-xl bg-surface-subtle/50 px-3 py-2 text-xs font-bold"
              >
                <span class="text-foreground">{{ pl.label }}</span>
                <span class="tabular-nums text-muted-foreground">
                  <strong class="text-primary">{{ toPersianDigits(pl.intents) }}</strong> قصد اولیه
                  •
                  <strong class="text-accent">{{ toPersianDigits(pl.conversions) }}</strong> تبدیل
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="col-span-12 lg:col-span-7">
        <AdminTopPostsWidget :top-posts="data.topPosts" />
      </div>

      <div class="col-span-12 rounded-2xl border border-border bg-surface p-5 shadow-card lg:col-span-5">
        <h2 class="mb-4 flex items-center gap-2 text-lg font-bold text-primary">
          <BookOpen class="h-5 w-5 text-accent" />
          <span>تحلیل دسته‌بندی‌ها</span>
        </h2>

        <UiAppEmptyState
          v-if="data.categoryPerformance.length === 0"
          title="دسته‌بندی‌ای ثبت نشده است"
        />

        <div v-else class="space-y-2">
          <div class="grid grid-cols-5 gap-3 border-b border-border px-2 pb-2 text-xs font-bold text-muted-foreground">
            <div class="col-span-3">عنوان دسته‌بندی</div>
            <div class="text-center">پست‌ها</div>
            <div class="text-center">بازدید کل</div>
          </div>

          <div
            v-for="cat in data.categoryPerformance.slice(0, 6)"
            :key="cat.id"
            class="grid grid-cols-5 items-center gap-3 rounded-xl px-2 py-2 text-sm transition-colors hover:bg-surface-subtle"
          >
            <div class="col-span-3 truncate font-bold text-foreground">{{ cat.name }}</div>
            <div class="text-center text-xs tabular-nums text-muted-foreground">
              {{ toPersianDigits(cat.postCount) }}
            </div>
            <div class="text-center text-xs font-bold tabular-nums text-accent">
              {{ formatPersianNumber(cat.totalViews) }}
            </div>
          </div>
        </div>
      </div>

      <div class="col-span-12 rounded-2xl border border-border bg-surface p-5 shadow-card lg:col-span-6">
        <h2 class="mb-4 flex items-center gap-2 text-lg font-bold text-primary">
          <TrendingUp class="h-5 w-5 text-accent" />
          <span>پربازده‌ترین مقالات از نظر تبدیل (۳۰ روز)</span>
        </h2>

        <UiAppEmptyState
          v-if="data.topConvertingPosts.length === 0"
          title="تبدیلی در این بازه ثبت نشده است"
        />

        <div v-else class="space-y-2">
          <NuxtLink
            v-for="item in data.topConvertingPosts"
            :key="item.id"
            :to="`/${item.slug}`"
            target="_blank"
            class="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle/50 px-3.5 py-2.5 text-xs transition-colors hover:border-primary"
          >
            <span class="min-w-0 flex-1 truncate font-bold text-foreground">{{ item.title }}</span>
            <div class="flex shrink-0 items-center gap-3 tabular-nums">
              <span class="text-muted-foreground">{{ toPersianDigits(item.views) }} بازدید</span>
              <span class="text-muted-foreground">{{ formatDurationSecondsFa(item.avgEngagedSeconds) }}</span>
              <span class="rounded-md bg-accent/15 px-2 py-0.5 font-bold text-accent">
                {{ toPersianDigits(item.conversions) }} تبدیل
              </span>
            </div>
          </NuxtLink>
        </div>
      </div>

      <div class="col-span-12 rounded-2xl border border-border bg-surface p-5 shadow-card lg:col-span-6">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 class="flex items-center gap-2 text-lg font-bold text-primary">
            <MousePointerClick class="h-5 w-5 text-accent" />
            <span>کیفیت درخواست‌ها و مقالات لیدساز (۳۰ روز)</span>
          </h2>
          <NuxtLink
            to="/admin/inquiries"
            class="text-xs font-bold text-accent-text hover:underline"
          >
            مدیریت درخواست‌ها ←
          </NuxtLink>
        </div>

        <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div class="rounded-xl border border-border bg-surface-subtle px-3 py-2.5 text-center">
            <p class="text-[11px] font-bold text-muted-foreground">کل درخواست‌ها</p>
            <p class="mt-1 text-lg font-bold tabular-nums text-primary">
              {{ toPersianDigits(data.inquiryQuality.total) }}
            </p>
          </div>
          <div class="rounded-xl border border-primary/20 bg-primary/5 px-3 py-2.5 text-center">
            <p class="text-[11px] font-bold text-primary">پرونده‌دار واقعی</p>
            <p class="mt-1 text-lg font-bold tabular-nums text-primary">
              {{ toPersianDigits(data.inquiryQuality.qualified) }}
            </p>
          </div>
          <div class="rounded-xl border border-success-border bg-success-surface px-3 py-2.5 text-center">
            <p class="text-[11px] font-bold text-success">تبدیل به مشاوره/وکالت</p>
            <p class="mt-1 text-lg font-bold tabular-nums text-success">
              {{ toPersianDigits(data.inquiryQuality.converted) }}
            </p>
          </div>
          <div class="rounded-xl border border-destructive-border bg-destructive-surface px-3 py-2.5 text-center">
            <p class="text-[11px] font-bold text-destructive">بی‌کیفیت / نامرتبط</p>
            <p class="mt-1 text-lg font-bold tabular-nums text-destructive">
              {{ toPersianDigits(data.inquiryQuality.lowQuality) }}
            </p>
          </div>
        </div>

        <div v-if="ratedInquiriesCount > 0" class="mt-3 rounded-xl bg-surface-subtle px-3.5 py-2 text-xs font-bold text-foreground">
          نرخ کیفیت لیدهای ارزیابی‌شده:
          <span class="text-primary tabular-nums">
            {{ toPersianDigits(pct(highQualityInquiriesCount, ratedInquiriesCount)) }}٪
          </span>
          <span class="text-[11px] font-normal text-muted-foreground">
            ({{ toPersianDigits(data.inquiryQuality.unrated) }} مورد در انتظار برچسب‌گذاری)
          </span>
        </div>

        <div class="mt-4 border-t border-border pt-4">
          <p class="mb-2 text-xs font-bold text-muted-foreground">مقالات تولیدکننده درخواست فرم:</p>
          <p v-if="data.topInquiryPosts.length === 0" class="text-xs text-muted-foreground">
            در این بازه درخواستی منتسب به مقاله ثبت نشده است.
          </p>
          <div v-else class="space-y-2">
            <NuxtLink
              v-for="item in data.topInquiryPosts"
              :key="item.id"
              :to="`/${item.slug}`"
              target="_blank"
              class="flex items-center justify-between gap-3 rounded-xl bg-surface-subtle/60 px-3 py-2 text-xs transition-colors hover:bg-surface-subtle"
            >
              <span class="min-w-0 flex-1 truncate font-bold text-foreground">{{ item.title }}</span>
              <div class="flex shrink-0 items-center gap-2 tabular-nums">
                <span class="rounded bg-primary/10 px-2 py-0.5 font-bold text-primary">
                  {{ toPersianDigits(item.qualifiedInquiries + item.convertedInquiries) }} مفید
                </span>
                <span
                  v-if="item.lowQualityInquiries > 0"
                  class="rounded bg-destructive-surface px-2 py-0.5 font-bold text-destructive"
                >
                  {{ toPersianDigits(item.lowQualityInquiries) }} پرت
                </span>
              </div>
            </NuxtLink>
          </div>
        </div>
      </div>

      <div class="col-span-12 rounded-2xl border border-border bg-surface p-5 shadow-card lg:col-span-6">
        <h2 class="mb-4 flex items-center gap-2 text-lg font-bold text-primary">
          <Search class="h-5 w-5 text-accent" />
          <span>جستجوهای کاربران (ایده محتوا)</span>
        </h2>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <p class="mb-2 text-xs font-bold text-muted-foreground">پرجستجوترین عبارات:</p>
            <p v-if="data.topSearchQueries.length === 0" class="text-xs text-muted-foreground">
              داده‌ای ثبت نشده است.
            </p>
            <div v-else class="space-y-1.5">
              <div
                v-for="q in data.topSearchQueries.slice(0, 5)"
                :key="q.query"
                class="flex items-center justify-between rounded-lg bg-surface-subtle px-2.5 py-1.5 text-xs"
              >
                <span class="truncate font-medium text-foreground">{{ q.query }}</span>
                <span class="shrink-0 font-bold tabular-nums text-primary">{{ toPersianDigits(q.searchCount) }}</span>
              </div>
            </div>
          </div>

          <div>
            <p class="mb-2 text-xs font-bold text-destructive">جستجوهای بدون نتیجه (نیاز به مقاله):</p>
            <p v-if="data.zeroResultQueries.length === 0" class="text-xs text-muted-foreground">
              همه جستجوها نتیجه داشته‌اند.
            </p>
            <div v-else class="space-y-1.5">
              <div
                v-for="q in data.zeroResultQueries.slice(0, 5)"
                :key="q.query"
                class="flex items-center justify-between rounded-lg border border-destructive-border bg-destructive-surface px-2.5 py-1.5 text-xs"
              >
                <span class="truncate font-bold text-destructive">{{ q.query }}</span>
                <span class="shrink-0 font-bold tabular-nums text-destructive">{{ toPersianDigits(q.searchCount) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="col-span-12 rounded-2xl border border-border bg-surface p-5 shadow-card lg:col-span-8">
        <h2 class="mb-4 text-lg font-bold text-primary">روند تولید محتوا از ابتدا</h2>
        <ClientOnly>
          <AdminContentTrendChart :points="data.contentTrend" />
          <template #fallback>
            <div class="h-72 w-full animate-pulse rounded-xl bg-muted" />
          </template>
        </ClientOnly>
      </div>

      <div class="col-span-12 rounded-2xl border border-border bg-surface p-5 shadow-card lg:col-span-4">
        <h2 class="mb-4 flex items-center gap-2 text-lg font-bold text-primary">
          <MessageSquare class="h-5 w-5 text-accent" />
          <span>دیدگاه‌های اخیر</span>
        </h2>

        <UiAppEmptyState
          v-if="data.recentComments.length === 0"
          title="دیدگاهی ثبت نشده است"
        />

        <div v-else class="space-y-4">
          <div
            v-for="comment in data.recentComments"
            :key="comment.id"
            class="flex items-start gap-3 border-b border-border pb-3 last:border-b-0 last:pb-0"
          >
            <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
              {{ comment.authorName.slice(0, 1) }}
            </div>
            <div class="min-w-0 flex-1 text-sm">
              <p class="leading-relaxed">
                <strong class="text-foreground">{{ comment.authorName }}</strong>
                در
                <NuxtLink
                  :to="`/${comment.postSlug}`"
                  target="_blank"
                  class="font-bold text-primary-light hover:underline"
                >
                  {{ comment.postTitle }}
                </NuxtLink>
              </p>
              <p class="mt-1 text-xs leading-relaxed text-muted-foreground">
                «{{ comment.contentSnippet }}»
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
