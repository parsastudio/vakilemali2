<script setup lang="ts">
import {
  Archive,
  Check,
  CheckCircle,
  ChevronDown,
  Copy,
  MailQuestion,
  Phone,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-vue-next';
import { CTA_PLACEMENT_LABELS, SOURCE_CHANNEL_LABELS } from '~/core/analyticsUtils';
import { buildWhatsappHref } from '~/core/ctaContent';
import { CONTACT_SUBJECT_LABELS, type ContactSubject } from '~/domain/contact';
import type {
  AdminInquiriesResponseDto,
  InquiryStatus,
  InquiryStatusFilter,
  InquirySubjectFilter,
  LeadQuality,
  LeadQualityFilter,
} from '~/domain/contactAdmin';

definePageMeta({
  layout: 'admin',
  middleware: 'admin',
});

useSeoMeta({
  title: 'درخواست‌های مشاوره | پنل مدیریت وکیل مالی',
  robots: 'noindex, nofollow',
});

const route = useRoute();
const router = useRouter();
const toast = useAdminToast();
const confirmDialog = useAdminConfirm();
const badges = useAdminBadges();
const { adminRequest, onAdminResponseError } = useAdminApi();

const searchInput = ref(typeof route.query.q === 'string' ? route.query.q : '');

const currentPage = computed(() => Math.max(1, Number(route.query.page) || 1));
const currentQ = computed(() => (typeof route.query.q === 'string' ? route.query.q : ''));
const currentStatus = computed<InquiryStatusFilter>(() => {
  const s = route.query.status;
  if (s === 'all' || s === 'new' || s === 'reviewed' || s === 'archived') {
    return s;
  }
  return 'new';
});
const currentQuality = computed<LeadQualityFilter>(() => {
  const q = route.query.quality;
  return q === 'unrated' || q === 'qualified' || q === 'converted' || q === 'low_quality'
    ? q
    : 'all';
});
const currentSubject = computed<InquirySubjectFilter>(() => {
  const s = route.query.subject;
  return s === 'check' ||
    s === 'family' ||
    s === 'real-estate' ||
    s === 'contracts' ||
    s === 'criminal' ||
    s === 'other'
    ? s
    : 'all';
});

const showAdvancedFilters = ref(
  currentQuality.value !== 'all' || currentSubject.value !== 'all',
);
const expandedInquiryIds = ref<number[]>([]);

const { data, status, error, refresh } = await useFetch<AdminInquiriesResponseDto>(
  '/api/admin/inquiries',
  {
    query: computed(() => ({
      page: currentPage.value,
      limit: 20,
      status: currentStatus.value,
      quality: currentQuality.value,
      subject: currentSubject.value,
      q: currentQ.value,
    })),
    onResponseError: onAdminResponseError,
  },
);

const isLoading = computed(() => status.value === 'pending' && !data.value);
const inquiries = computed(() => data.value?.inquiries ?? []);
const summary = computed(() => data.value?.summary ?? null);
const isMutating = ref(false);
const copiedInquiryId = ref<number | null>(null);

const hasActiveSecondaryFilters = computed(
  () =>
    currentQ.value.trim().length > 0 ||
    currentQuality.value !== 'all' ||
    currentSubject.value !== 'all',
);

const inquiryStatusOptions: ReadonlyArray<{ value: InquiryStatus; label: string }> = [
  { value: 'new', label: 'جدید' },
  { value: 'reviewed', label: 'بررسی‌شده' },
  { value: 'archived', label: 'بایگانی' },
];

const leadQualityOptions: ReadonlyArray<{ value: LeadQuality; label: string }> = [
  { value: 'unrated', label: 'ارزیابی‌نشده' },
  { value: 'qualified', label: 'لید واقعی (پرونده‌دار)' },
  { value: 'converted', label: 'تبدیل به مشاوره/وکالت' },
  { value: 'low_quality', label: 'بی‌کیفیت / نامرتبط' },
];

const leadQualityFilterOptions: ReadonlyArray<{ value: LeadQualityFilter; label: string }> = [
  { value: 'all', label: 'همه کیفیت‌ها' },
  ...leadQualityOptions,
];

const subjectFilterOptions: ReadonlyArray<{ value: InquirySubjectFilter; label: string }> = [
  { value: 'all', label: 'همه موضوعات' },
  ...(Object.entries(CONTACT_SUBJECT_LABELS) as Array<[ContactSubject, string]>).map(
    ([value, label]) => ({ value, label }),
  ),
];

const statusTabs = computed(() => [
  { id: 'new' as const, label: 'جدید', count: summary.value?.new },
  { id: 'reviewed' as const, label: 'بررسی‌شده', count: summary.value?.reviewed },
  { id: 'archived' as const, label: 'بایگانی', count: summary.value?.archived },
  { id: 'all' as const, label: 'همه', count: summary.value?.all },
]);

function subjectLabel(key: string): string {
  return CONTACT_SUBJECT_LABELS[key as ContactSubject] || 'سایر موارد حقوقی';
}

function isExpanded(id: number): boolean {
  return expandedInquiryIds.value.includes(id);
}

function toggleExpand(id: number): void {
  if (isExpanded(id)) {
    expandedInquiryIds.value = expandedInquiryIds.value.filter((item) => item !== id);
  } else {
    expandedInquiryIds.value = [...expandedInquiryIds.value, id];
  }
}

function pushFilters(overrides: {
  status?: InquiryStatusFilter;
  quality?: LeadQualityFilter;
  subject?: InquirySubjectFilter;
  q?: string;
  page?: number;
}): void {
  expandedInquiryIds.value = [];
  const nextStatus = overrides.status ?? currentStatus.value;
  const nextQuality = overrides.quality ?? currentQuality.value;
  const nextSubject = overrides.subject ?? currentSubject.value;
  const nextQ = overrides.q !== undefined ? overrides.q : currentQ.value;
  const nextPage = overrides.page ?? 1;

  router.push({
    path: '/admin/inquiries',
    query: cleanRouteQuery({
      status: nextStatus !== 'new' ? nextStatus : '',
      quality: nextQuality !== 'all' ? nextQuality : '',
      subject: nextSubject !== 'all' ? nextSubject : '',
      q: nextQ.trim(),
      page: nextPage > 1 ? nextPage : '',
    }),
  });
}

function setStatusFilter(next: InquiryStatusFilter): void {
  pushFilters({ status: next, page: 1 });
}

function setQualityFilter(next: LeadQualityFilter): void {
  pushFilters({ quality: next, page: 1 });
}

function setSubjectFilter(next: InquirySubjectFilter): void {
  pushFilters({ subject: next, page: 1 });
}

function applySearch(): void {
  pushFilters({ q: searchInput.value, page: 1 });
}

function resetSecondaryFilters(): void {
  searchInput.value = '';
  showAdvancedFilters.value = false;
  pushFilters({ q: '', quality: 'all', subject: 'all', page: 1 });
}

function goToPage(page: number): void {
  pushFilters({ page });
}

async function updateStatus(id: number, nextStatus: InquiryStatus): Promise<void> {
  if (isMutating.value) return;
  isMutating.value = true;
  try {
    const res = await adminRequest<{ message: string }>(`/api/admin/inquiries/${id}/status`, {
      method: 'PATCH',
      body: { status: nextStatus },
    });
    toast.success(res.message);
    await Promise.all([refresh(), badges.refresh()]);
  } catch {
    toast.error('خطا در تغییر وضعیت درخواست.');
  } finally {
    isMutating.value = false;
  }
}

async function updateQuality(id: number, nextQuality: LeadQuality): Promise<void> {
  if (isMutating.value) return;
  isMutating.value = true;
  try {
    const res = await adminRequest<{ message: string }>(`/api/admin/inquiries/${id}/quality`, {
      method: 'PATCH',
      body: { leadQuality: nextQuality },
    });
    toast.success(res.message);
    await refresh();
  } catch {
    toast.error('خطا در ثبت کیفیت لید.');
  } finally {
    isMutating.value = false;
  }
}

async function deleteInquiry(id: number): Promise<void> {
  if (isMutating.value) return;
  const confirmed = await confirmDialog.ask({
    title: 'حذف درخواست مشاوره',
    message: 'آیا از حذف این درخواست مشاوره اطمینان دارید؟',
    confirmLabel: 'حذف شود',
    tone: 'danger',
  });
  if (!confirmed) return;

  isMutating.value = true;
  try {
    const res = await adminRequest<{ message: string }>(`/api/admin/inquiries/${id}`, {
      method: 'DELETE',
    });
    toast.success(res.message);
    await Promise.all([refresh(), badges.refresh()]);
  } catch {
    toast.error('خطا در حذف درخواست.');
  } finally {
    isMutating.value = false;
  }
}

async function copyPhone(inquiryId: number, phone: string): Promise<void> {
  if (!import.meta.client) return;
  await navigator.clipboard.writeText(phone);
  copiedInquiryId.value = inquiryId;
  setTimeout(() => {
    if (copiedInquiryId.value === inquiryId) {
      copiedInquiryId.value = null;
    }
  }, 1800);
}
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-5">
    <header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h1 class="flex items-center gap-2.5 text-2xl font-bold text-primary md:text-3xl">
          <MailQuestion class="h-7 w-7 text-accent" />
          <span>درخواست‌های مشاوره</span>
        </h1>
        <p v-if="summary" class="mt-1 text-xs font-medium text-muted-foreground tabular-nums">
          ارزیابی‌نشده: <strong class="text-foreground">{{ toPersianDigits(summary.unrated) }}</strong>
          • لید واقعی: <strong class="text-primary">{{ toPersianDigits(summary.qualified) }}</strong>
          • تبدیل‌شده: <strong class="text-success">{{ toPersianDigits(summary.converted) }}</strong>
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <form class="relative" @submit.prevent="applySearch">
          <input
            v-model="searchInput"
            type="text"
            placeholder="جستجو نام، شماره یا متن..."
            class="h-10 w-52 rounded-xl border border-border bg-surface pr-3 pl-9 text-xs text-foreground shadow-card outline-none focus:border-primary"
          >
          <button
            type="submit"
            aria-label="جستجو"
            class="absolute top-1/2 left-2.5 -translate-y-1/2 text-muted-foreground hover:text-primary"
          >
            <Search class="h-4 w-4" />
          </button>
        </form>

        <button
          type="button"
          class="inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold shadow-card transition-colors"
          :class="
            showAdvancedFilters || currentQuality !== 'all' || currentSubject !== 'all'
              ? 'border-primary bg-primary/10 text-primary'
              : 'border-border bg-surface text-foreground hover:border-primary'
          "
          @click="showAdvancedFilters = !showAdvancedFilters"
        >
          <SlidersHorizontal class="h-3.5 w-3.5" />
          <span>فیلتر پیشرفته</span>
        </button>

        <button
          v-if="hasActiveSecondaryFilters"
          type="button"
          class="inline-flex h-10 items-center gap-1 rounded-xl border border-border bg-surface-subtle px-3 text-xs font-bold text-muted-foreground hover:text-destructive"
          @click="resetSecondaryFilters"
        >
          <X class="h-3.5 w-3.5" />
          <span>پاک کردن</span>
        </button>
      </div>
    </header>

    <div
      v-if="showAdvancedFilters"
      class="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface p-3.5 shadow-card"
    >
      <div class="flex items-center gap-2">
        <span class="text-xs font-bold text-muted-foreground">موضوع:</span>
        <UiAppSelect
          :model-value="currentSubject"
          :options="subjectFilterOptions"
          trigger-class="h-9 w-44 rounded-xl border border-input-border bg-surface-subtle px-3 text-xs font-bold text-foreground"
          @update:model-value="setSubjectFilter"
        />
      </div>

      <div class="flex items-center gap-2">
        <span class="text-xs font-bold text-muted-foreground">کیفیت لید:</span>
        <UiAppSelect
          :model-value="currentQuality"
          :options="leadQualityFilterOptions"
          trigger-class="h-9 w-48 rounded-xl border border-input-border bg-surface-subtle px-3 text-xs font-bold text-foreground"
          @update:model-value="setQualityFilter"
        />
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-1.5 rounded-2xl border border-border bg-surface p-1.5 shadow-card">
      <button
        v-for="tab in statusTabs"
        :key="tab.id"
        type="button"
        class="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors"
        :class="
          currentStatus === tab.id
            ? 'bg-primary text-primary-foreground shadow-card'
            : 'text-muted-foreground hover:text-foreground'
        "
        @click="setStatusFilter(tab.id)"
      >
        <span>{{ tab.label }}</span>
        <span
          v-if="tab.count !== undefined"
          class="rounded-full px-1.5 py-0.5 text-[10px] tabular-nums"
          :class="
            currentStatus === tab.id
              ? 'bg-accent text-accent-foreground'
              : 'bg-surface-subtle text-foreground'
          "
        >
          {{ toPersianDigits(tab.count) }}
        </span>
      </button>
    </div>

    <div v-if="isLoading" class="space-y-3">
      <div v-for="i in 5" :key="i" class="h-28 animate-pulse rounded-2xl bg-muted" />
    </div>

    <UiAppErrorState v-else-if="error" message="خطا در دریافت درخواست‌ها." @retry="refresh" />

    <UiAppEmptyState
      v-else-if="inquiries.length === 0"
      title="درخواستی یافت نشد"
      :description="
        currentStatus === 'new' && !hasActiveSecondaryFilters
          ? 'تمام درخواست‌های جدید بررسی شده‌اند.'
          : 'با فیلترهای انتخاب‌شده موردی پیدا نشد.'
      "
    >
      <template #action>
        <div class="flex flex-wrap justify-center gap-2">
          <button
            v-if="hasActiveSecondaryFilters"
            type="button"
            class="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
            @click="resetSecondaryFilters"
          >
            پاک کردن فیلترها
          </button>
          <button
            v-if="currentStatus === 'new'"
            type="button"
            class="rounded-xl border border-border bg-surface px-4 py-2 text-xs font-bold text-foreground hover:border-primary"
            @click="setStatusFilter('all')"
          >
            مشاهده همه درخواست‌ها
          </button>
        </div>
      </template>
    </UiAppEmptyState>

    <div v-else class="space-y-3">
      <article
        v-for="item in inquiries"
        :key="item.id"
        class="rounded-2xl border border-border bg-surface p-4 shadow-card transition-colors sm:p-5"
      >
        <div class="flex flex-col justify-between gap-3 md:flex-row md:items-start">
          <div class="min-w-0 flex-1 space-y-2">
            <div class="flex flex-wrap items-center gap-2">
              <strong class="text-base text-primary">{{ item.name }}</strong>
              <span class="rounded-lg bg-accent/15 px-2.5 py-0.5 text-xs font-bold text-accent-text">
                {{ subjectLabel(item.subject) }}
              </span>
              <span class="text-[11px] text-muted-foreground">
                {{ formatJalaliDate(item.createdAt, { format: 'numeric' }) }}
              </span>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <a
                :href="`tel:${item.phone}`"
                dir="ltr"
                class="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-bold tabular-nums text-primary hover:bg-primary hover:text-primary-foreground"
              >
                <Phone class="h-3.5 w-3.5" />
                <span>{{ toPersianDigits(item.phone) }}</span>
              </a>

              <button
                type="button"
                title="کپی شماره"
                class="rounded-lg border border-border bg-surface-subtle p-1.5 text-muted-foreground transition-colors hover:text-primary"
                @click="copyPhone(item.id, item.phone)"
              >
                <Check v-if="copiedInquiryId === item.id" class="h-3.5 w-3.5 text-success" />
                <Copy v-else class="h-3.5 w-3.5" />
              </button>

              <a
                :href="buildWhatsappHref(item.phone)"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-subtle px-2.5 py-1 text-[11px] font-bold text-secondary hover:border-secondary"
              >
                <UiWhatsappIcon class="h-3.5 w-3.5" />
                <span>واتساپ</span>
              </a>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button
              v-if="item.status === 'new'"
              type="button"
              :disabled="isMutating"
              class="inline-flex h-9 items-center gap-1.5 rounded-xl border border-success-border bg-success-surface px-3 text-xs font-bold text-success transition-colors hover:bg-success hover:text-primary-foreground disabled:opacity-50"
              @click="updateStatus(item.id, 'reviewed')"
            >
              <CheckCircle class="h-3.5 w-3.5" />
              <span>بررسی شد</span>
            </button>

            <button
              v-else-if="item.status === 'reviewed'"
              type="button"
              :disabled="isMutating"
              class="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface-subtle px-3 text-xs font-bold text-foreground transition-colors hover:border-primary disabled:opacity-50"
              @click="updateStatus(item.id, 'archived')"
            >
              <Archive class="h-3.5 w-3.5" />
              <span>بایگانی</span>
            </button>

            <UiAppSelect
              :model-value="item.leadQuality"
              :options="leadQualityOptions"
              :disabled="isMutating"
              aria-label="ارزیابی کیفیت لید"
              trigger-class="h-9 w-44 rounded-xl border border-input-border bg-surface-subtle px-2.5 text-xs font-bold text-foreground"
              @update:model-value="updateQuality(item.id, $event)"
            />

            <button
              type="button"
              class="inline-flex h-9 items-center gap-1 rounded-xl border border-border bg-surface px-2.5 text-xs font-bold text-muted-foreground transition-colors hover:border-primary hover:text-primary"
              @click="toggleExpand(item.id)"
            >
              <span>{{ isExpanded(item.id) ? 'بستن' : 'جزئیات' }}</span>
              <ChevronDown
                class="h-3.5 w-3.5 transition-transform"
                :class="isExpanded(item.id) ? 'rotate-180' : ''"
              />
            </button>
          </div>
        </div>

        <p
          class="mt-3 text-sm leading-7 text-foreground/90"
          :class="isExpanded(item.id) ? 'whitespace-pre-line' : 'line-clamp-2'"
        >
          {{ item.message }}
        </p>

        <div
          v-if="isExpanded(item.id)"
          class="mt-4 flex flex-col justify-between gap-3 border-t border-border pt-3 text-xs sm:flex-row sm:items-center"
        >
          <div class="flex flex-wrap items-center gap-2 text-muted-foreground">
            <span>ثبت: {{ formatJalaliDate(item.createdAt, { includeTime: true }) }}</span>
            <span v-if="item.sourceChannel" class="rounded-md bg-surface-subtle px-2 py-0.5 font-bold text-foreground">
              ورودی: {{ SOURCE_CHANNEL_LABELS[item.sourceChannel] }}
            </span>
            <span v-if="item.placement" class="rounded-md bg-surface-subtle px-2 py-0.5 font-bold text-foreground">
              جایگاه: {{ CTA_PLACEMENT_LABELS[item.placement] }}
            </span>
            <span v-if="item.sourcePostTitle && item.sourcePostSlug">
              مقاله:
              <NuxtLink
                :to="`/${item.sourcePostSlug}`"
                target="_blank"
                class="font-bold text-primary hover:underline"
              >
                {{ item.sourcePostTitle }}
              </NuxtLink>
            </span>
          </div>

          <div class="flex items-center gap-2">
            <UiAppSelect
              :model-value="item.status"
              :options="inquiryStatusOptions"
              :disabled="isMutating"
              aria-label="تغییر وضعیت درخواست"
              trigger-class="h-8 w-28 rounded-lg border border-input-border bg-surface-subtle px-2.5 text-xs font-bold text-foreground"
              @update:model-value="updateStatus(item.id, $event)"
            />

            <button
              type="button"
              :disabled="isMutating"
              class="inline-flex h-8 items-center gap-1 rounded-lg border border-destructive-border bg-destructive-surface px-2.5 text-xs font-bold text-destructive disabled:opacity-50"
              @click="deleteInquiry(item.id)"
            >
              <Trash2 class="h-3.5 w-3.5" />
              <span>حذف</span>
            </button>
          </div>
        </div>
      </article>
    </div>

    <UiAppPagination
      v-if="data"
      :current-page="data.pagination.page"
      :total-pages="data.pagination.totalPages"
      @change="goToPage"
    />
  </div>
</template>
