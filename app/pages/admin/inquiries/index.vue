<script setup lang="ts">
import { MailQuestion, Phone, Trash2 } from 'lucide-vue-next';
import { CTA_PLACEMENT_LABELS, SOURCE_CHANNEL_LABELS } from '~/core/analyticsUtils';
import { CONTACT_SUBJECT_LABELS, type ContactSubject } from '~/domain/contact';
import type {
  AdminInquiriesResponseDto,
  InquiryStatus,
  InquiryStatusFilter,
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

const currentPage = computed(() => Math.max(1, Number(route.query.page) || 1));
const currentStatus = computed<InquiryStatusFilter>(() => {
  const s = route.query.status;
  return s === 'new' || s === 'reviewed' || s === 'archived' ? s : 'all';
});
const currentQuality = computed<LeadQualityFilter>(() => {
  const q = route.query.quality;
  return q === 'unrated' || q === 'qualified' || q === 'converted' || q === 'low_quality'
    ? q
    : 'all';
});

const { data, status, error, refresh } = await useFetch<AdminInquiriesResponseDto>(
  '/api/admin/inquiries',
  {
    query: computed(() => ({
      page: currentPage.value,
      limit: 20,
      status: currentStatus.value,
      quality: currentQuality.value,
    })),
    onResponseError: onAdminResponseError,
  },
);

const isLoading = computed(() => status.value === 'pending');
const inquiries = computed(() => data.value?.inquiries ?? []);
const isMutating = ref(false);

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

const LEAD_QUALITY_BADGE: Record<LeadQuality, { label: string; classes: string }> = {
  unrated: {
    label: 'ارزیابی‌نشده',
    classes: 'bg-surface-subtle text-muted-foreground border-border',
  },
  qualified: {
    label: 'لید واقعی',
    classes: 'bg-primary/10 text-primary border-primary/25',
  },
  converted: {
    label: 'تبدیل‌شده',
    classes: 'bg-success-surface text-success border-success-border',
  },
  low_quality: {
    label: 'بی‌کیفیت',
    classes: 'bg-destructive-surface text-destructive border-destructive-border',
  },
};

function subjectLabel(key: string): string {
  return CONTACT_SUBJECT_LABELS[key as ContactSubject] || 'سایر موارد حقوقی';
}

function setStatusFilter(next: InquiryStatusFilter): void {
  router.push({
    path: '/admin/inquiries',
    query: cleanRouteQuery({
      status: next !== 'all' ? next : '',
      quality: currentQuality.value !== 'all' ? currentQuality.value : '',
    }),
  });
}

function setQualityFilter(next: LeadQualityFilter): void {
  router.push({
    path: '/admin/inquiries',
    query: cleanRouteQuery({
      status: currentStatus.value !== 'all' ? currentStatus.value : '',
      quality: next !== 'all' ? next : '',
    }),
  });
}

function goToPage(page: number): void {
  router.push({
    path: '/admin/inquiries',
    query: cleanRouteQuery({
      status: currentStatus.value !== 'all' ? currentStatus.value : '',
      quality: currentQuality.value !== 'all' ? currentQuality.value : '',
      page: page > 1 ? page : '',
    }),
  });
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
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-6">
    <header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <h1 class="flex items-center gap-2.5 text-2xl font-bold text-primary md:text-3xl">
          <MailQuestion class="h-7 w-7 text-accent" />
          <span>درخواست‌های مشاوره</span>
        </h1>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <UiAppSelect
          :model-value="currentQuality"
          :options="leadQualityFilterOptions"
          trigger-class="h-10 w-44 rounded-xl border border-border bg-surface px-3 text-xs font-bold text-foreground shadow-card"
          @update:model-value="setQualityFilter"
        />

        <div class="flex flex-wrap gap-1.5 rounded-xl border border-border bg-surface p-1 shadow-card">
          <button
            v-for="tab in [
              { id: 'all', label: 'همه' },
              { id: 'new', label: 'جدید' },
              { id: 'reviewed', label: 'بررسی‌شده' },
              { id: 'archived', label: 'بایگانی' },
            ] as const"
            :key="tab.id"
            type="button"
            class="rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors"
            :class="
              currentStatus === tab.id
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            "
            @click="setStatusFilter(tab.id)"
          >
            {{ tab.label }}
          </button>
        </div>
      </div>
    </header>

    <div v-if="isLoading" class="space-y-3">
      <div v-for="i in 5" :key="i" class="h-24 animate-pulse rounded-2xl bg-muted" />
    </div>

    <UiAppErrorState v-else-if="error" message="خطا در دریافت درخواست‌ها." @retry="refresh" />

    <UiAppEmptyState
      v-else-if="inquiries.length === 0"
      title="درخواستی یافت نشد"
      description="در این وضعیت پیامی ثبت نشده است."
    />

    <div v-else class="space-y-4">
      <div
        v-for="item in inquiries"
        :key="item.id"
        class="rounded-2xl border border-border bg-surface p-5 shadow-card"
      >
        <div class="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div class="flex flex-wrap items-center gap-3">
            <strong class="text-base text-primary">{{ item.name }}</strong>
            <a
              :href="`tel:${item.phone}`"
              dir="ltr"
              class="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-bold tabular-nums text-primary hover:bg-primary hover:text-primary-foreground"
            >
              <Phone class="h-3.5 w-3.5" />
              <span>{{ toPersianDigits(item.phone) }}</span>
            </a>
            <span class="rounded-lg bg-accent/15 px-2.5 py-1 text-xs font-bold text-accent">
              {{ subjectLabel(item.subject) }}
            </span>
            <span
              class="rounded-lg border px-2 py-0.5 text-[11px] font-bold"
              :class="LEAD_QUALITY_BADGE[item.leadQuality].classes"
            >
              {{ LEAD_QUALITY_BADGE[item.leadQuality].label }}
            </span>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <span class="text-xs text-muted-foreground">
              {{ formatJalaliDate(item.createdAt, { includeTime: true }) }}
            </span>
            <UiAppSelect
              :model-value="item.leadQuality"
              :options="leadQualityOptions"
              :disabled="isMutating"
              trigger-class="h-8 w-40 rounded-lg border border-input-border bg-surface-subtle px-2.5 text-xs font-bold text-foreground"
              @update:model-value="updateQuality(item.id, $event)"
            />
            <UiAppSelect
              :model-value="item.status"
              :options="inquiryStatusOptions"
              :disabled="isMutating"
              trigger-class="h-8 w-28 rounded-lg border border-input-border bg-surface-subtle px-2.5 text-xs font-bold text-foreground"
              @update:model-value="updateStatus(item.id, $event)"
            />
            <button
              type="button"
              :disabled="isMutating"
              class="rounded-lg border border-destructive-border bg-destructive-surface p-1.5 text-destructive"
              @click="deleteInquiry(item.id)"
            >
              <Trash2 class="h-4 w-4" />
            </button>
          </div>
        </div>

        <p class="text-sm leading-7 text-foreground/90">{{ item.message }}</p>

        <div
          v-if="item.sourcePostTitle || item.sourceChannel || item.placement"
          class="mt-3 flex flex-wrap items-center gap-3 border-t border-border pt-2.5 text-xs text-muted-foreground"
        >
          <span v-if="item.sourceChannel" class="rounded-md bg-surface-subtle px-2 py-0.5 font-bold text-foreground">
            ورودی: {{ SOURCE_CHANNEL_LABELS[item.sourceChannel] }}
          </span>
          <span v-if="item.placement" class="rounded-md bg-surface-subtle px-2 py-0.5 font-bold text-foreground">
            جایگاه: {{ CTA_PLACEMENT_LABELS[item.placement] }}
          </span>
          <span v-if="item.sourcePostTitle && item.sourcePostSlug">
            مقاله مبدأ:
            <NuxtLink
              :to="`/${item.sourcePostSlug}`"
              target="_blank"
              class="font-bold text-primary hover:underline"
            >
              {{ item.sourcePostTitle }}
            </NuxtLink>
          </span>
        </div>
      </div>
    </div>

    <UiAppPagination
      v-if="data"
      :current-page="data.pagination.page"
      :total-pages="data.pagination.totalPages"
      @change="goToPage"
    />
  </div>
</template>
