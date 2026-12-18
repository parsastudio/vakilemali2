<script setup lang="ts">
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  Monitor,
  MousePointerClick,
  Plus,
  Search,
  Smartphone,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-vue-next';
import { FUNNEL_DAYS_OPTIONS } from '~/core/adminMeta';
import { formatDurationSecondsFa, formatRatePercentFa } from '~/core/statsUtils';
import type { FunnelDays, FunnelStatsDto } from '~/domain/stats';

definePageMeta({
  layout: 'admin',
  middleware: 'admin',
});

useSeoMeta({
  title: 'قیف جذب و جستجوها | پنل مدیریت وکیل مالی',
  robots: 'noindex, nofollow',
});

const { onAdminResponseError } = useAdminApi();
const selectedDays = ref<FunnelDays>('30');
const activeTab = ref<'funnel' | 'leads' | 'demand'>('funnel');
const showIntentBreakdown = ref(false);

const { data, status, error, refresh } = await useFetch<FunnelStatsDto>(
  '/api/admin/stats/funnel',
  {
    key: 'admin-stats-funnel',
    query: computed(() => ({ days: selectedDays.value })),
    onResponseError: onAdminResponseError,
  },
);

const isLoading = computed(() => status.value === 'pending' && !data.value);

const totalConversions = computed(
  () => data.value?.ctaByChannel.reduce((sum, item) => sum + item.clicks, 0) ?? 0,
);
const totalIntents = computed(
  () => data.value?.ctaIntentsByAction.reduce((sum, item) => sum + item.count, 0) ?? 0,
);

const ratedInquiriesCount = computed(() => {
  const q = data.value?.inquiryQuality;
  return q ? q.qualified + q.converted + q.lowQuality : 0;
});

const highQualityInquiriesCount = computed(() => {
  const q = data.value?.inquiryQuality;
  return q ? q.qualified + q.converted : 0;
});
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-6">
    <header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h1 class="text-2xl font-bold text-primary md:text-3xl">قیف جذب و رفتار مخاطب</h1>
        <p class="mt-1 text-xs font-medium text-muted-foreground">
          تحلیل پله‌ای مسیر تبدیل، کیفیت لیدها و تقاضای جستجوی کاربران در {{ toPersianDigits(selectedDays) }} روز اخیر
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <UiSegmentedTabs
          v-model="selectedDays"
          bordered
          :options="FUNNEL_DAYS_OPTIONS"
        />

        <NuxtLink
          to="/admin/statistics"
          class="inline-flex w-fit items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-bold text-foreground shadow-card transition-colors hover:border-primary hover:text-primary"
        >
          <span>داشبورد</span>
          <ArrowLeft class="h-4 w-4" />
        </NuxtLink>
      </div>
    </header>

    <div class="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-surface p-1.5 shadow-card">
      <button
        type="button"
        class="inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors sm:flex-initial sm:text-sm"
        :class="
          activeTab === 'funnel'
            ? 'bg-primary text-primary-foreground shadow-card'
            : 'text-muted-foreground hover:text-foreground'
        "
        @click="activeTab = 'funnel'"
      >
        <MousePointerClick class="h-4 w-4" />
        <span>۱. قیف تبدیل و جایگاه‌ها</span>
      </button>

      <button
        type="button"
        class="inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors sm:flex-initial sm:text-sm"
        :class="
          activeTab === 'leads'
            ? 'bg-primary text-primary-foreground shadow-card'
            : 'text-muted-foreground hover:text-foreground'
        "
        @click="activeTab = 'leads'"
      >
        <Sparkles class="h-4 w-4" />
        <span>۲. کیفیت لیدها و مقالات پول‌ساز</span>
      </button>

      <button
        type="button"
        class="inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors sm:flex-initial sm:text-sm"
        :class="
          activeTab === 'demand'
            ? 'bg-primary text-primary-foreground shadow-card'
            : 'text-muted-foreground hover:text-foreground'
        "
        @click="activeTab = 'demand'"
      >
        <Search class="h-4 w-4" />
        <span>۳. شکاف جستجو و دسته‌بندی‌ها</span>
        <span
          v-if="data && data.zeroResultQueries.length > 0"
          class="rounded-full px-1.5 py-0.5 text-[10px] tabular-nums"
          :class="activeTab === 'demand' ? 'bg-accent text-accent-foreground' : 'bg-destructive-surface text-destructive'"
        >
          {{ toPersianDigits(data.zeroResultQueries.length) }}
        </span>
      </button>
    </div>

    <div v-if="isLoading" class="grid grid-cols-12 gap-5">
      <div v-for="i in 2" :key="i" class="col-span-12 h-72 animate-pulse rounded-2xl bg-muted lg:col-span-6" />
    </div>

    <UiAppErrorState
      v-else-if="error"
      message="خطا در دریافت داده‌های قیف جذب و جستجوها."
      @retry="refresh"
    />

    <template v-else-if="data">
      <div v-if="activeTab === 'funnel'" class="space-y-5">
        <div class="rounded-2xl border border-border bg-surface p-5 shadow-card">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-lg font-bold text-primary">قیف رفتار مخاطب روی صفحات مقاله</h2>
              <p class="mt-0.5 text-xs text-muted-foreground">
                میانگین مطالعه واقعی در این بازه: <strong class="text-primary">{{ formatDurationSecondsFa(data.articleFunnel.avgEngagedSeconds) }}</strong>
              </p>
            </div>
            <span class="text-[11px] font-medium text-muted-foreground">
              داده‌های عمق ۵۰٪ و دیده‌شدن باکس از زمان فعال‌سازی نسخه ۲ جمع‌آوری می‌شوند
            </span>
          </div>

          <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div class="rounded-xl border border-border bg-surface-subtle/60 p-3.5 text-center">
              <p class="text-[11px] font-bold text-muted-foreground">۱. بازدید مقاله</p>
              <p class="mt-1 text-xl font-bold tabular-nums text-primary">
                {{ formatPersianNumber(data.articleFunnel.views) }}
              </p>
            </div>
            <div class="rounded-xl border border-border bg-surface-subtle/60 p-3.5 text-center">
              <p class="text-[11px] font-bold text-muted-foreground">۲. مطالعه واقعی</p>
              <p class="mt-1 text-xl font-bold tabular-nums text-secondary">
                {{ formatPersianNumber(data.articleFunnel.engagedReads) }}
              </p>
              <p class="mt-0.5 text-[11px] font-bold tabular-nums text-muted-foreground">
                {{ formatRatePercentFa(data.articleFunnel.engagedReads, data.articleFunnel.views, 0) }} بازدید
              </p>
            </div>
            <div class="rounded-xl border border-border bg-surface-subtle/60 p-3.5 text-center">
              <p class="text-[11px] font-bold text-muted-foreground">۳. رسیدن به ۵۰٪ متن</p>
              <p class="mt-1 text-xl font-bold tabular-nums text-primary">
                {{ formatPersianNumber(data.articleFunnel.article50Reads) }}
              </p>
              <p class="mt-0.5 text-[11px] font-bold tabular-nums text-muted-foreground">
                {{ formatRatePercentFa(data.articleFunnel.article50Reads, data.articleFunnel.views, 0) }} بازدید
              </p>
            </div>
            <div class="rounded-xl border border-border bg-surface-subtle/60 p-3.5 text-center">
              <p class="text-[11px] font-bold text-muted-foreground">۴. دیدن باکس (میانه/انتها)</p>
              <p class="mt-1 text-lg font-bold tabular-nums text-primary">
                {{ formatPersianNumber(data.articleFunnel.inlineImpressions) }} / {{ formatPersianNumber(data.articleFunnel.bottomImpressions) }}
              </p>
              <p class="mt-0.5 text-[11px] font-bold tabular-nums text-muted-foreground">
                انتها: {{ formatRatePercentFa(data.articleFunnel.bottomImpressions, data.articleFunnel.views, 0) }}
              </p>
            </div>
            <div class="rounded-xl border border-border bg-surface-subtle/60 p-3.5 text-center">
              <p class="text-[11px] font-bold text-muted-foreground">۵. قصد اولیه در مقاله</p>
              <p class="mt-1 text-xl font-bold tabular-nums text-accent-text">
                {{ formatPersianNumber(data.articleFunnel.intents) }}
              </p>
              <p class="mt-0.5 text-[11px] font-bold tabular-nums text-muted-foreground">
                {{ formatRatePercentFa(data.articleFunnel.intents, data.articleFunnel.views, 1) }} بازدید
              </p>
            </div>
            <div class="rounded-xl border border-accent/35 bg-accent/10 p-3.5 text-center">
              <p class="text-[11px] font-bold text-accent-text">۶. تبدیل منتسب به مقاله</p>
              <p class="mt-1 text-xl font-bold tabular-nums text-primary">
                {{ formatPersianNumber(data.articleFunnel.conversions) }}
              </p>
              <p class="mt-0.5 text-[11px] font-bold tabular-nums text-accent-text">
                {{ formatRatePercentFa(data.articleFunnel.conversions, data.articleFunnel.views, 1) }} بازدید
              </p>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div class="rounded-2xl border border-border bg-surface p-4 text-center shadow-card">
            <p class="text-[11px] font-bold text-muted-foreground">کل تبدیل‌های نهایی</p>
            <p class="mt-1.5 text-2xl font-bold tabular-nums text-primary">
              {{ formatPersianNumber(totalConversions) }}
            </p>
          </div>
          <div class="rounded-2xl border border-border bg-surface p-4 text-center shadow-card">
            <p class="text-[11px] font-bold text-muted-foreground">کل قصدهای اولیه</p>
            <p class="mt-1.5 text-2xl font-bold tabular-nums text-accent-text">
              {{ formatPersianNumber(totalIntents) }}
            </p>
          </div>
          <div
            v-for="item in data.ctaByChannel"
            :key="item.channel"
            class="rounded-2xl border border-border bg-surface p-4 text-center shadow-card"
          >
            <p class="text-[11px] font-bold text-muted-foreground">{{ item.label }}</p>
            <p class="mt-1.5 text-2xl font-bold tabular-nums text-primary">
              {{ formatPersianNumber(item.clicks) }}
            </p>
          </div>
        </div>

        <div class="rounded-2xl border border-border bg-surface p-5 shadow-card">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 class="text-lg font-bold text-primary">عملکرد یکپارچه جایگاه‌های CTA</h2>
              <p class="mt-0.5 text-xs text-muted-foreground">
                مقایسه قصد اولیه (باز کردن فرم/شماره) و تبدیل نهایی در تمام نقاط صفحه
              </p>
            </div>

            <button
              v-if="data.ctaIntentsByAction.length > 0"
              type="button"
              class="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-subtle px-3 py-2 text-xs font-bold text-foreground transition-colors hover:border-primary"
              @click="showIntentBreakdown = !showIntentBreakdown"
            >
              <span>تفکیک نوع قصد اولیه</span>
              <ChevronDown class="h-4 w-4 transition-transform" :class="showIntentBreakdown ? 'rotate-180' : ''" />
            </button>
          </div>

          <div
            v-if="showIntentBreakdown && data.ctaIntentsByAction.length > 0"
            class="mb-4 grid grid-cols-1 gap-3 rounded-xl border border-border bg-surface-subtle/60 p-3.5 sm:grid-cols-2"
          >
            <div
              v-for="item in data.ctaIntentsByAction"
              :key="item.action"
              class="flex items-center justify-between rounded-lg bg-surface px-3.5 py-2.5 text-xs font-bold"
            >
              <span class="text-foreground">{{ item.label }}</span>
              <span class="tabular-nums text-primary">{{ formatPersianNumber(item.count) }} مورد</span>
            </div>
          </div>

          <UiAppEmptyState
            v-if="data.placementFunnel.length === 0"
            title="هنوز کلیکی در این بازه ثبت نشده است"
            description="پس از تعامل کاربران عادی با دکمه‌های مشاوره، آمار جایگاه‌ها نمایش داده می‌شود."
          />

          <div v-else class="overflow-x-auto">
            <table class="w-full min-w-[600px] border-collapse text-right text-sm">
              <thead class="border-b border-border bg-surface-subtle text-xs font-bold text-muted-foreground">
                <tr>
                  <th class="p-3.5">جایگاه در سایت</th>
                  <th class="w-36 p-3.5 text-center">مستقیم (ایتا/واتساپ)</th>
                  <th class="w-28 p-3.5 text-center">قصد اولیه</th>
                  <th class="w-36 p-3.5 text-center">کل تبدیل نهایی</th>
                  <th class="w-36 p-3.5 text-center">نرخ تکمیل قیف</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border">
                <tr
                  v-for="row in data.placementFunnel"
                  :key="row.placement"
                  class="transition-colors hover:bg-surface-subtle/60"
                >
                  <td class="p-3.5 font-bold text-foreground">{{ row.label }}</td>
                  <td class="p-3.5 text-center tabular-nums text-muted-foreground">
                    {{ row.directClicks > 0 ? formatPersianNumber(row.directClicks) : '—' }}
                  </td>
                  <td class="p-3.5 text-center tabular-nums text-muted-foreground">
                    {{ row.intents > 0 ? formatPersianNumber(row.intents) : '—' }}
                  </td>
                  <td class="p-3.5 text-center tabular-nums">
                    <p class="font-bold text-primary">{{ formatPersianNumber(row.conversions) }}</p>
                    <p
                      v-if="row.assistedConversions > 0 && row.assistedConversions < row.conversions"
                      class="text-[10px] text-muted-foreground"
                    >
                      {{ toPersianDigits(row.assistedConversions) }} از قیف
                    </p>
                  </td>
                  <td class="p-3.5 text-center tabular-nums">
                    <span
                      v-if="row.funnelRatePercent !== null"
                      class="inline-block rounded-md bg-accent/15 px-2.5 py-0.5 text-xs font-bold text-accent-text"
                    >
                      {{ toPersianDigits(row.funnelRatePercent) }}٪
                    </span>
                    <span v-else class="text-xs text-muted-foreground">کلیک مستقیم</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="grid grid-cols-12 gap-5">
          <div class="col-span-12 rounded-2xl border border-border bg-surface p-5 shadow-card lg:col-span-7">
            <div class="mb-4">
              <h2 class="text-lg font-bold text-primary">تفکیک قیف بر اساس دستگاه (موبایل / دسکتاپ)</h2>
              <p class="mt-0.5 text-xs text-muted-foreground">
                در دسکتاپ، مشاهده شماره معمولاً بدون کلیک روی لینک تماس و با شماره‌گیری مستقیم با گوشی همراه است
              </p>
            </div>

            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div
                v-for="dev in data.deviceFunnel"
                :key="dev.deviceType"
                class="space-y-3 rounded-xl border border-border bg-surface-subtle/50 p-4"
              >
                <div class="flex items-center justify-between border-b border-border pb-2.5">
                  <span class="flex items-center gap-2 text-sm font-bold text-primary">
                    <Smartphone v-if="dev.deviceType === 'mobile'" class="h-4 w-4 text-accent" />
                    <Monitor v-else class="h-4 w-4 text-accent" />
                    <span>{{ dev.label }}</span>
                  </span>
                  <span class="text-xs font-bold tabular-nums text-muted-foreground">
                    {{ formatPersianNumber(dev.views) }} بازدید کل
                  </span>
                </div>

                <div class="space-y-1.5 text-xs tabular-nums">
                  <div class="flex items-center justify-between">
                    <span class="text-muted-foreground">مشاهده شماره -> کلیک تماس:</span>
                    <strong class="text-foreground">
                      {{ toPersianDigits(dev.phoneReveals) }} -> {{ toPersianDigits(dev.phoneClicks) }}
                    </strong>
                  </div>
                  <div class="flex items-center justify-between">
                    <span class="text-muted-foreground">مودال -> شروع فرم -> ثبت فرم:</span>
                    <strong class="text-foreground">
                      {{ toPersianDigits(dev.modalOpens) }} -> {{ toPersianDigits(dev.formStarts) }} -> {{ toPersianDigits(dev.contactFormSubmits) }}
                    </strong>
                  </div>
                  <div class="flex items-center justify-between">
                    <span class="text-muted-foreground">کلیک ایتا / واتساپ:</span>
                    <strong class="text-foreground">
                      {{ toPersianDigits(dev.eitaaClicks) }} / {{ toPersianDigits(dev.whatsappClicks) }}
                    </strong>
                  </div>
                  <div class="flex items-center justify-between border-t border-border/70 pt-2">
                    <span class="font-bold text-primary">جمع تبدیل نهایی:</span>
                    <strong class="rounded bg-accent/15 px-2 py-0.5 text-accent-text">
                      {{ toPersianDigits(dev.totalConversions) }}
                      ({{ formatRatePercentFa(dev.totalConversions, dev.views, 1) }})
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="col-span-12 space-y-5 lg:col-span-5">
            <div class="rounded-2xl border border-border bg-surface p-5 shadow-card">
              <h2 class="mb-1 flex items-center gap-2 text-lg font-bold text-primary">
                <Users class="h-4 w-4 text-accent" />
                <span>قیف نشست‌های یکتا (نسخه ۲)</span>
              </h2>
              <p class="mb-4 text-xs text-muted-foreground">
                نشست‌های دارای شناسه یکتا از آغاز فرم یا لینک تماس تا ثبت نهایی
              </p>

              <div
                v-if="data.sessionFunnel.intentSessions === 0 && data.sessionFunnel.convertingSessions === 0"
                class="rounded-xl border border-dashed border-border py-6 text-center text-xs text-muted-foreground"
              >
                هنوز نشست جدیدی در این بازه ثبت نشده است.
              </div>

              <div v-else class="grid grid-cols-2 gap-2.5 text-xs tabular-nums">
                <div class="rounded-xl bg-surface-subtle p-3">
                  <p class="text-muted-foreground">نشست بازکردن مودال</p>
                  <p class="mt-1 text-base font-bold text-primary">
                    {{ toPersianDigits(data.sessionFunnel.modalOpenSessions) }}
                  </p>
                </div>
                <div class="rounded-xl bg-surface-subtle p-3">
                  <p class="text-muted-foreground">نشست کلیک لینک تماس</p>
                  <p class="mt-1 text-base font-bold text-primary">
                    {{ toPersianDigits(data.sessionFunnel.contactLinkSessions) }}
                  </p>
                </div>
                <div class="rounded-xl bg-surface-subtle p-3">
                  <p class="text-muted-foreground">نشست شروع فرم</p>
                  <p class="mt-1 text-base font-bold text-primary">
                    {{ toPersianDigits(data.sessionFunnel.formStartSessions) }}
                  </p>
                </div>
                <div class="rounded-xl border border-accent/35 bg-accent/10 p-3">
                  <p class="text-accent-text">نشست تبدیل / ثبت فرم</p>
                  <p class="mt-1 text-base font-bold text-primary">
                    {{ toPersianDigits(data.sessionFunnel.convertingSessions) }} / {{ toPersianDigits(data.sessionFunnel.inquirySessions) }}
                  </p>
                </div>
              </div>
            </div>

            <div class="rounded-2xl border border-border bg-surface p-5 shadow-card">
              <h2 class="mb-3 text-base font-bold text-primary">عملکرد نوع متن CTA</h2>

              <div
                v-if="data.ctaVariantPerformance.length === 0"
                class="rounded-xl border border-dashed border-border py-5 text-center text-xs text-muted-foreground"
              >
                هنوز داده‌ای برای تفکیک نوع متن CTA ثبت نشده است.
              </div>

              <div v-else class="space-y-2 text-xs tabular-nums">
                <div
                  v-for="item in data.ctaVariantPerformance"
                  :key="item.variant"
                  class="flex items-center justify-between rounded-xl bg-surface-subtle px-3.5 py-2.5"
                >
                  <span class="font-bold text-foreground">{{ item.label }}</span>
                  <div class="flex items-center gap-2">
                    <span class="text-muted-foreground">{{ toPersianDigits(item.intents) }} قصد</span>
                    <span class="rounded bg-accent/15 px-2 py-0.5 font-bold text-accent-text">
                      {{ toPersianDigits(item.conversions) }} تبدیل
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-else-if="activeTab === 'leads'" class="space-y-5">
        <div class="rounded-2xl border border-border bg-surface p-5 shadow-card">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-lg font-bold text-primary">کیفیت درخواست‌های مشاوره</h2>
              <p class="mt-0.5 text-xs text-muted-foreground">
                ارزیابی نسبت لیدهای واقعی و تبدیل‌شده به پرونده
              </p>
            </div>
            <NuxtLink to="/admin/inquiries" class="text-xs font-bold text-accent-text hover:underline">
              مدیریت و برچسب‌گذاری درخواست‌ها ←
            </NuxtLink>
          </div>

          <div class="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div class="rounded-xl border border-border bg-surface-subtle px-3 py-3 text-center">
              <p class="text-[11px] font-bold text-muted-foreground">کل درخواست‌ها</p>
              <p class="mt-1 text-xl font-bold tabular-nums text-primary">
                {{ toPersianDigits(data.inquiryQuality.total) }}
              </p>
            </div>
            <div class="rounded-xl border border-primary/20 bg-primary/5 px-3 py-3 text-center">
              <p class="text-[11px] font-bold text-primary">پرونده‌دار واقعی</p>
              <p class="mt-1 text-xl font-bold tabular-nums text-primary">
                {{ toPersianDigits(data.inquiryQuality.qualified) }}
              </p>
            </div>
            <div class="rounded-xl border border-success-border bg-success-surface px-3 py-3 text-center">
              <p class="text-[11px] font-bold text-success">تبدیل به مشاوره/وکالت</p>
              <p class="mt-1 text-xl font-bold tabular-nums text-success">
                {{ toPersianDigits(data.inquiryQuality.converted) }}
              </p>
            </div>
            <div class="rounded-xl border border-destructive-border bg-destructive-surface px-3 py-3 text-center">
              <p class="text-[11px] font-bold text-destructive">بی‌کیفیت / نامرتبط</p>
              <p class="mt-1 text-xl font-bold tabular-nums text-destructive">
                {{ toPersianDigits(data.inquiryQuality.lowQuality) }}
              </p>
            </div>
            <div class="col-span-2 rounded-xl border border-border bg-surface-subtle px-3 py-3 text-center sm:col-span-1">
              <p class="text-[11px] font-bold text-muted-foreground">در انتظار برچسب</p>
              <p class="mt-1 text-xl font-bold tabular-nums text-foreground">
                {{ toPersianDigits(data.inquiryQuality.unrated) }}
              </p>
            </div>
          </div>

          <div v-if="ratedInquiriesCount > 0" class="mt-3 rounded-xl bg-surface-subtle px-3.5 py-2 text-xs font-bold text-foreground">
            نرخ کیفیت لیدهای ارزیابی‌شده:
            <span class="tabular-nums text-primary">
              {{ formatRatePercentFa(highQualityInquiriesCount, ratedInquiriesCount, 0) }}
            </span>
          </div>
        </div>

        <div class="grid grid-cols-12 gap-5">
          <div class="col-span-12 rounded-2xl border border-border bg-surface p-5 shadow-card lg:col-span-6">
            <h3 class="mb-4 text-base font-bold text-primary">مقالات تولیدکننده درخواست فرم</h3>

            <UiAppEmptyState
              v-if="data.topInquiryPosts.length === 0"
              title="درخواستی منتسب به مقاله ثبت نشده است"
            />

            <div v-else class="space-y-2.5">
              <NuxtLink
                v-for="item in data.topInquiryPosts"
                :key="item.id"
                :to="`/${item.slug}`"
                target="_blank"
                class="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle/50 px-3.5 py-2.5 text-xs transition-colors hover:border-primary"
              >
                <span class="min-w-0 flex-1 truncate font-bold text-foreground">{{ item.title }}</span>
                <div class="flex shrink-0 items-center gap-2 tabular-nums">
                  <span class="text-muted-foreground">{{ toPersianDigits(item.totalInquiries) }} کل</span>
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

          <div class="col-span-12 rounded-2xl border border-border bg-surface p-5 shadow-card lg:col-span-6">
            <h3 class="mb-4 flex items-center gap-2 text-base font-bold text-primary">
              <TrendingUp class="h-4 w-4 text-accent" />
              <span>پربازده‌ترین مقالات از نظر کلیک CTA</span>
            </h3>

            <UiAppEmptyState
              v-if="data.topConvertingPosts.length === 0"
              title="تبدیلی در این بازه ثبت نشده است"
            />

            <div v-else class="space-y-2.5">
              <NuxtLink
                v-for="item in data.topConvertingPosts"
                :key="item.id"
                :to="`/${item.slug}`"
                target="_blank"
                class="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle/50 px-3.5 py-2.5 text-xs transition-colors hover:border-primary"
              >
                <span class="min-w-0 flex-1 truncate font-bold text-foreground">{{ item.title }}</span>
                <div class="flex shrink-0 items-center gap-2.5 tabular-nums">
                  <span class="text-muted-foreground">{{ formatPersianNumber(item.views) }} بازدید</span>
                  <span class="hidden text-muted-foreground sm:inline">{{ formatDurationSecondsFa(item.avgEngagedSeconds) }}</span>
                  <span class="rounded-md bg-accent/15 px-2 py-0.5 font-bold text-accent-text">
                    {{ toPersianDigits(item.conversions) }} تبدیل
                    <template v-if="item.views > 0">
                      ({{ formatRatePercentFa(item.conversions, item.views, 1) }})
                    </template>
                  </span>
                </div>
              </NuxtLink>
            </div>
          </div>
        </div>
      </div>

      <div v-else class="space-y-5">
        <div class="grid grid-cols-12 gap-5">
          <div class="col-span-12 rounded-2xl border border-border bg-surface p-5 shadow-card lg:col-span-6">
            <h2 class="mb-1 text-lg font-bold text-destructive">جستجوهای بدون نتیجه (ایده مقاله جدید)</h2>
            <p class="mb-4 text-xs text-muted-foreground">
              موضوعاتی که کاربران جستجو کرده‌اند ولی هنوز مقاله‌ای برای آن‌ها پیدا نشده است
            </p>

            <UiAppEmptyState
              v-if="data.zeroResultQueries.length === 0"
              title="شکاف جستجویی یافت نشد"
              description="همه جستجوهای این بازه حداقل یک نتیجه داشته‌اند."
            />

            <div v-else class="space-y-2">
              <div
                v-for="q in data.zeroResultQueries"
                :key="q.query"
                class="flex items-center justify-between gap-2 rounded-xl border border-destructive-border bg-destructive-surface px-3.5 py-2.5 text-xs"
              >
                <span class="min-w-0 flex-1 truncate font-bold text-destructive">{{ q.query }}</span>
                <div class="flex shrink-0 items-center gap-2.5">
                  <span class="font-bold tabular-nums text-destructive">
                    {{ toPersianDigits(q.searchCount) }} جستجو
                  </span>
                  <NuxtLink
                    :to="{ path: '/admin/posts/new', query: { title: q.query } }"
                    class="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-[11px] font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                  >
                    <Plus class="h-3 w-3" />
                    <span>نگارش مقاله</span>
                  </NuxtLink>
                </div>
              </div>
            </div>
          </div>

          <div class="col-span-12 rounded-2xl border border-border bg-surface p-5 shadow-card lg:col-span-6">
            <h2 class="mb-1 text-lg font-bold text-primary">پرجستجوترین عبارات کاربران</h2>
            <p class="mb-4 text-xs text-muted-foreground">
              همراه با وضعیت تعداد نتایج فعلی سایت برای هر عبارت
            </p>

            <UiAppEmptyState
              v-if="data.topSearchQueries.length === 0"
              title="جستجویی در این بازه ثبت نشده است"
            />

            <div v-else class="space-y-2">
              <div
                v-for="q in data.topSearchQueries"
                :key="q.query"
                class="flex items-center justify-between gap-3 rounded-xl bg-surface-subtle px-3.5 py-2.5 text-xs"
              >
                <span class="min-w-0 flex-1 truncate font-bold text-foreground">{{ q.query }}</span>
                <div class="flex shrink-0 items-center gap-2 tabular-nums">
                  <span
                    v-if="q.lastResultCount !== undefined"
                    class="rounded-md px-2 py-0.5 text-[11px] font-bold"
                    :class="
                      q.lastResultCount === 0
                        ? 'bg-destructive-surface text-destructive'
                        : 'bg-surface text-muted-foreground'
                    "
                  >
                    {{
                      q.lastResultCount === 0
                        ? 'بدون نتیجه'
                        : q.lastResultCount >= 20
                          ? '+۲۰ نتیجه'
                          : `${toPersianDigits(q.lastResultCount)} نتیجه`
                    }}
                  </span>
                  <span class="font-bold text-primary">{{ toPersianDigits(q.searchCount) }} بار</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="rounded-2xl border border-border bg-surface p-5 shadow-card">
          <h2 class="mb-4 flex items-center gap-2 text-lg font-bold text-primary">
            <BookOpen class="h-5 w-5 text-accent" />
            <span>عملکرد دسته‌بندی‌ها (بازدید بازه و بازدید کل)</span>
          </h2>

          <UiAppEmptyState
            v-if="data.categoryPerformance.length === 0"
            title="دسته‌بندی‌ای ثبت نشده است"
          />

          <div v-else class="overflow-x-auto">
            <table class="w-full min-w-[480px] border-collapse text-right text-sm">
              <thead class="border-b border-border bg-surface-subtle text-xs font-bold text-muted-foreground">
                <tr>
                  <th class="p-3.5">عنوان دسته‌بندی</th>
                  <th class="w-28 p-3.5 text-center">مقالات</th>
                  <th class="w-36 p-3.5 text-center">بازدید {{ toPersianDigits(selectedDays) }} روز</th>
                  <th class="w-36 p-3.5 text-center">بازدید کل</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border">
                <tr
                  v-for="cat in data.categoryPerformance"
                  :key="cat.id"
                  class="transition-colors hover:bg-surface-subtle/60"
                >
                  <td class="p-3.5 font-bold text-foreground">{{ cat.name }}</td>
                  <td class="p-3.5 text-center text-xs tabular-nums text-muted-foreground">
                    {{ toPersianDigits(cat.postCount) }}
                  </td>
                  <td class="p-3.5 text-center font-bold tabular-nums text-primary">
                    {{ formatPersianNumber(cat.periodViews) }}
                  </td>
                  <td class="p-3.5 text-center text-xs font-bold tabular-nums text-accent-text">
                    {{ formatPersianNumber(cat.totalViews) }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
