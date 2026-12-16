<script setup lang="ts">
import {
  ArrowLeft,
  BookOpen,
  MousePointerClick,
  Plus,
  Search,
  TrendingUp,
} from 'lucide-vue-next';
import { calculateRatePercent, formatDurationSecondsFa } from '~/core/statsUtils';
import type { FunnelStatsDto } from '~/domain/stats';

definePageMeta({
  layout: 'admin',
  middleware: 'admin',
});

useSeoMeta({
  title: 'قیف جذب و جستجوها | پنل مدیریت وکیل مالی',
  robots: 'noindex, nofollow',
});

const { onAdminResponseError } = useAdminApi();

const { data, status, error, refresh } = await useFetch<FunnelStatsDto>(
  '/api/admin/stats/funnel',
  {
    key: 'admin-stats-funnel',
    onResponseError: onAdminResponseError,
  },
);

const isLoading = computed(() => status.value === 'pending');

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
    <header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h1 class="text-2xl font-bold text-primary md:text-3xl">قیف جذب و رفتار مخاطب</h1>
        <p class="mt-1 text-xs font-medium text-muted-foreground">
          تحلیل عملکرد دکمه‌های CTA، کیفیت درخواست‌های مشاوره و جستجوهای کاربران در ۳۰ روز اخیر
        </p>
      </div>

      <NuxtLink
        to="/admin/statistics"
        class="inline-flex w-fit items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-bold text-foreground shadow-card transition-colors hover:border-primary hover:text-primary"
      >
        <span>بازگشت به داشبورد</span>
        <ArrowLeft class="h-4 w-4" />
      </NuxtLink>
    </header>

    <div v-if="isLoading" class="grid grid-cols-12 gap-5">
      <div v-for="i in 4" :key="i" class="col-span-12 h-72 animate-pulse rounded-2xl bg-muted lg:col-span-6" />
    </div>

    <UiAppErrorState
      v-else-if="error"
      message="خطا در دریافت داده‌های قیف جذب و جستجوها."
      @retry="refresh"
    />

    <div v-else-if="data" class="grid grid-cols-12 gap-5">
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
                  <strong class="text-primary">{{ toPersianDigits(pl.intents) }}</strong> قصد
                  •
                  <strong class="text-accent">{{ toPersianDigits(pl.conversions) }}</strong> تبدیل
                  <template v-if="pl.intents > 0">
                    ({{ toPersianDigits(calculateRatePercent(pl.conversions, pl.intents, 0)) }}٪ تکمیل)
                  </template>
                </span>
              </div>
            </div>
          </div>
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
          <span class="tabular-nums text-primary">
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
                <template v-if="item.views > 0">
                  ({{ toPersianDigits(calculateRatePercent(item.conversions, item.views, 1)) }}٪)
                </template>
              </span>
            </div>
          </NuxtLink>
        </div>
      </div>

      <div class="col-span-12 rounded-2xl border border-border bg-surface p-5 shadow-card lg:col-span-6">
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

      <div class="col-span-12 rounded-2xl border border-border bg-surface p-5 shadow-card">
        <h2 class="mb-4 flex items-center gap-2 text-lg font-bold text-primary">
          <Search class="h-5 w-5 text-accent" />
          <span>جستجوهای کاربران (ایده محتوا)</span>
        </h2>

        <div class="grid gap-6 md:grid-cols-2">
          <div>
            <p class="mb-2 text-xs font-bold text-muted-foreground">پرجستجوترین عبارات:</p>
            <p v-if="data.topSearchQueries.length === 0" class="text-xs text-muted-foreground">
              داده‌ای ثبت نشده است.
            </p>
            <div v-else class="space-y-1.5">
              <div
                v-for="q in data.topSearchQueries"
                :key="q.query"
                class="flex items-center justify-between rounded-lg bg-surface-subtle px-3 py-2 text-xs"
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
                v-for="q in data.zeroResultQueries"
                :key="q.query"
                class="flex items-center justify-between gap-2 rounded-lg border border-destructive-border bg-destructive-surface px-3 py-2 text-xs"
              >
                <span class="min-w-0 flex-1 truncate font-bold text-destructive">{{ q.query }}</span>
                <div class="flex shrink-0 items-center gap-2">
                  <span class="font-bold tabular-nums text-destructive">{{ toPersianDigits(q.searchCount) }}</span>
                  <NuxtLink
                    :to="{ path: '/admin/posts/new', query: { title: q.query } }"
                    class="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-1 text-[11px] font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                  >
                    <Plus class="h-3 w-3" />
                    <span>نگارش مقاله</span>
                  </NuxtLink>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
