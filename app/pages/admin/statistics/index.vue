<script setup lang="ts">
import { BookOpen, Clock, Eye, FileText, MessageSquare } from 'lucide-vue-next';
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
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-6">
    <header>
      <h1 class="text-2xl font-bold text-primary md:text-3xl">داشبورد تحلیلی</h1>
      <p class="mt-1 text-sm text-muted-foreground">
        نمای کلی و به‌روز از عملکرد محتوا و بازدیدهای وب‌سایت
      </p>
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
        <AdminStatKpiCard title="پست‌های منتشرشده" :value="data.kpis.totalPosts">
          <template #icon>
            <FileText class="h-5 w-5 text-muted-foreground" />
          </template>
        </AdminStatKpiCard>

        <AdminStatKpiCard title="بازدید امروز (تهران)" :value="data.kpis.todayViews">
          <template #icon>
            <Clock class="h-5 w-5 text-muted-foreground" />
          </template>
        </AdminStatKpiCard>

        <AdminStatKpiCard title="کل بازدیدها" :value="data.kpis.totalViews">
          <template #icon>
            <Eye class="h-5 w-5 text-muted-foreground" />
          </template>
        </AdminStatKpiCard>

        <AdminStatKpiCard
          title="دیدگاه‌های تاییدشده"
          :value="data.kpis.approvedComments"
          :subtitle="`${toPersianDigits(data.kpis.pendingComments)} در انتظار تایید`"
        >
          <template #icon>
            <MessageSquare class="h-5 w-5 text-muted-foreground" />
          </template>
        </AdminStatKpiCard>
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
              {{ toPersianDigits(cat.totalViews.toLocaleString('en-US')) }}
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
        <h2 class="mb-4 text-lg font-bold text-primary">دیدگاه‌های اخیر</h2>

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
