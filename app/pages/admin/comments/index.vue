<script setup lang="ts">
import {
  CheckCircle,
  Clock,
  LayoutList,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-vue-next';
import type { CommentReplyModalSubmitPayload } from '~/components/admin/CommentReplyModal.vue';
import { buildAdminCommentTree, flattenAdminCommentTreeIds } from '~/core/treeBuilder';
import type {
  AdminCommentItemDto,
  AdminCommentsResponseDto,
  AdminCommentStatusFilter,
  CommentStatus,
} from '~/domain/commentAdmin';

definePageMeta({
  layout: 'admin',
  middleware: 'admin',
});

useSeoMeta({
  title: 'مدیریت دیدگاه‌ها | پنل مدیریت وکیل مالی',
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
const currentStatus = computed<AdminCommentStatusFilter>(() => {
  const s = route.query.status;
  if (s === 'all' || s === 'pending' || s === 'approved' || s === 'spam') {
    return s;
  }
  return 'pending';
});

const { data, status, error, refresh } = await useFetch<AdminCommentsResponseDto>(
  '/api/admin/comments',
  {
    query: computed(() => ({
      page: currentPage.value,
      limit: 50,
      status: currentStatus.value,
      q: currentQ.value,
    })),
    onResponseError: onAdminResponseError,
  },
);

const isLoading = computed(() => status.value === 'pending' && !data.value);
const flatComments = computed(() => data.value?.comments ?? []);
const summary = computed(() => data.value?.summary ?? null);
const commentTree = computed(() => buildAdminCommentTree(flatComments.value));
const orderedIds = computed(() => flattenAdminCommentTreeIds(commentTree.value));
const shiftSelect = useShiftSelect(orderedIds);

const replyTarget = ref<AdminCommentItemDto | null>(null);
const isMutating = ref(false);

interface PendingDeleteEntry {
  timer: ReturnType<typeof setTimeout>;
  commit: () => Promise<void>;
}
const pendingDeletes = new Map<number, PendingDeleteEntry>();

function cloneCommentsSnapshot(snapshot: AdminCommentsResponseDto): AdminCommentsResponseDto {
  return {
    ...snapshot,
    comments: snapshot.comments.map((c) => ({ ...c })),
    pagination: { ...snapshot.pagination },
    ...(snapshot.summary ? { summary: { ...snapshot.summary } } : {}),
  };
}

function adjustSummaryCount(
  summaryObj: AdminCommentsResponseDto['summary'],
  statusKey: CommentStatus,
  delta: number,
): void {
  if (!summaryObj) return;
  summaryObj[statusKey] = Math.max(0, summaryObj[statusKey] + delta);
}

const statusTabs = computed(() => [
  { id: 'pending' as const, label: 'در انتظار تایید', count: summary.value?.pending },
  { id: 'approved' as const, label: 'تایید شده', count: summary.value?.approved },
  { id: 'spam' as const, label: 'اسپم', count: summary.value?.spam },
  { id: 'all' as const, label: 'همه', count: summary.value?.all },
]);

function pushCommentsRoute(overrides: {
  status?: AdminCommentStatusFilter;
  q?: string;
  page?: number;
}): void {
  shiftSelect.clearSelection();
  const nextStatus = overrides.status ?? currentStatus.value;
  const nextQ = overrides.q !== undefined ? overrides.q : currentQ.value;
  const nextPage = overrides.page ?? 1;

  router.push({
    path: '/admin/comments',
    query: cleanRouteQuery({
      status: nextStatus !== 'pending' ? nextStatus : '',
      q: nextQ.trim(),
      page: nextPage > 1 ? nextPage : '',
    }),
  });
}

function setFilterStatus(nextStatus: AdminCommentStatusFilter): void {
  pushCommentsRoute({ status: nextStatus, page: 1 });
}

function applySearch(): void {
  pushCommentsRoute({ q: searchInput.value, page: 1 });
}

function clearSearch(): void {
  searchInput.value = '';
  pushCommentsRoute({ q: '', page: 1 });
}

function goToPage(page: number): void {
  pushCommentsRoute({ page });
}

async function runBulkAction(
  action: 'approved' | 'pending' | 'spam' | 'delete',
  ids: readonly number[] = shiftSelect.selectedIds.value,
): Promise<void> {
  if (isMutating.value || ids.length === 0) return;
  if (action === 'delete') {
    const confirmed = await confirmDialog.ask({
      title: 'حذف گروهی دیدگاه‌ها',
      message: `آیا از حذف ${toPersianDigits(ids.length)} دیدگاه انتخاب‌شده اطمینان دارید؟ این عملیات قابل بازگشت نیست.`,
      confirmLabel: 'حذف شوند',
      tone: 'danger',
    });
    if (!confirmed) return;
  }

  const targetIds = new Set(ids);
  const previousSnapshot = data.value ? cloneCommentsSnapshot(data.value) : null;

  if (data.value) {
    const affected = data.value.comments.filter((c) => targetIds.has(c.id));
    if (action === 'delete') {
      for (const item of affected) {
        adjustSummaryCount(data.value.summary, item.status, -1);
        if (data.value.summary) {
          data.value.summary.all = Math.max(0, data.value.summary.all - 1);
        }
      }
      data.value.comments = data.value.comments.filter((c) => !targetIds.has(c.id));
    } else {
      for (const item of affected) {
        if (item.status !== action) {
          adjustSummaryCount(data.value.summary, item.status, -1);
          adjustSummaryCount(data.value.summary, action, 1);
          item.status = action;
        }
      }
      if (currentStatus.value !== 'all' && action !== currentStatus.value) {
        data.value.comments = data.value.comments.filter((c) => !targetIds.has(c.id));
      }
    }
  }
  shiftSelect.clearSelection();

  isMutating.value = true;
  try {
    const res = await adminRequest<{ message: string }>('/api/admin/comments/bulk', {
      method: 'POST',
      body: { action, commentIds: [...ids] },
    });
    toast.success(res.message);
    void badges.refresh();
  } catch (err: unknown) {
    if (previousSnapshot) {
      data.value = previousSnapshot;
    }
    toast.error(extractApiErrorMessage(err, 'خطا در اجرای عملیات روی دیدگاه‌ها.'));
  } finally {
    isMutating.value = false;
  }
}

function handleSingleDelete(commentId: number): void {
  if (!data.value || pendingDeletes.has(commentId)) return;

  const index = data.value.comments.findIndex((c) => c.id === commentId);
  if (index === -1) return;

  const removedComment = data.value.comments[index];
  if (!removedComment) return;

  data.value.comments.splice(index, 1);
  adjustSummaryCount(data.value.summary, removedComment.status, -1);
  if (data.value.summary) {
    data.value.summary.all = Math.max(0, data.value.summary.all - 1);
  }
  if (shiftSelect.isSelected(commentId)) {
    shiftSelect.handleSelect(commentId, false);
  }

  const commit = async (): Promise<void> => {
    pendingDeletes.delete(commentId);
    try {
      await adminRequest<{ message: string }>('/api/admin/comments/bulk', {
        method: 'POST',
        body: { action: 'delete', commentIds: [commentId] },
      });
      void badges.refresh();
    } catch (err: unknown) {
      if (data.value && !data.value.comments.some((c) => c.id === commentId)) {
        const restoreIdx = Math.min(index, data.value.comments.length);
        data.value.comments.splice(restoreIdx, 0, removedComment);
        adjustSummaryCount(data.value.summary, removedComment.status, 1);
        if (data.value.summary) {
          data.value.summary.all += 1;
        }
      }
      toast.error(extractApiErrorMessage(err, 'خطا در حذف دیدگاه.'));
    }
  };

  const timer = setTimeout(() => {
    void commit();
  }, 4500);

  pendingDeletes.set(commentId, { timer, commit });

  toast.success('دیدگاه حذف شد.', {
    durationMs: 4500,
    action: {
      label: 'بازگردانی',
      onClick: () => {
        const entry = pendingDeletes.get(commentId);
        if (!entry) return;
        clearTimeout(entry.timer);
        pendingDeletes.delete(commentId);

        if (data.value && !data.value.comments.some((c) => c.id === commentId)) {
          const restoreIdx = Math.min(index, data.value.comments.length);
          data.value.comments.splice(restoreIdx, 0, removedComment);
          adjustSummaryCount(data.value.summary, removedComment.status, 1);
          if (data.value.summary) {
            data.value.summary.all += 1;
          }
        }
      },
    },
  });
}

function flushPendingDeletesWithKeepalive(): void {
  if (pendingDeletes.size === 0) return;
  const ids = Array.from(pendingDeletes.keys());
  for (const entry of pendingDeletes.values()) {
    clearTimeout(entry.timer);
  }
  pendingDeletes.clear();

  if (import.meta.client && typeof fetch === 'function') {
    void fetch('/api/admin/comments/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete', commentIds: ids }),
      keepalive: true,
    }).catch(() => undefined);
  }
}

onBeforeUnmount(() => {
  flushPendingDeletesWithKeepalive();
});

async function handleReplyOrEditSubmit(payload: CommentReplyModalSubmitPayload): Promise<void> {
  if (isMutating.value) return;
  isMutating.value = true;

  try {
    let message = '';

    if (payload.edit) {
      const editRes = await adminRequest<{ message: string }>(
        `/api/admin/comments/${payload.edit.id}`,
        {
          method: 'PATCH',
          body: { ...payload.edit.payload },
        },
      );
      message = editRes.message;

      if (data.value) {
        const target = data.value.comments.find((c) => c.id === payload.edit?.id);
        if (target) {
          target.authorName = payload.edit.payload.authorName;
          target.authorEmail = payload.edit.payload.authorEmail;
          target.content = payload.edit.payload.content;
        }
      }
    }

    if (payload.reply) {
      const replyRes = await adminRequest<{ message: string }>('/api/admin/comments/reply', {
        method: 'POST',
        body: { ...payload.reply },
      });
      message = payload.edit ? 'تغییرات دیدگاه و پاسخ شما با موفقیت ثبت شد.' : replyRes.message;
    }

    toast.success(message || 'تغییرات با موفقیت ذخیره شد.');
    replyTarget.value = null;

    if (payload.reply) {
      await Promise.all([refresh(), badges.refresh()]);
    }
  } catch (err: unknown) {
    toast.error(extractApiErrorMessage(err, 'خطا در ذخیره تغییرات دیدگاه.'));
  } finally {
    isMutating.value = false;
  }
}

async function handleQuickStatusChange(commentId: number, nextStatus: CommentStatus): Promise<void> {
  if (!data.value) return;
  const target = data.value.comments.find((c) => c.id === commentId);
  if (!target || target.status === nextStatus) return;

  const previousSnapshot = cloneCommentsSnapshot(data.value);
  const oldStatus = target.status;

  adjustSummaryCount(data.value.summary, oldStatus, -1);
  adjustSummaryCount(data.value.summary, nextStatus, 1);
  target.status = nextStatus;

  if (currentStatus.value !== 'all' && nextStatus !== currentStatus.value) {
    data.value.comments = data.value.comments.filter((c) => c.id !== commentId);
  }

  try {
    await adminRequest<{ message: string }>(`/api/admin/comments/${commentId}/status`, {
      method: 'PATCH',
      body: { status: nextStatus },
    });
    void badges.refresh();
  } catch (err: unknown) {
    data.value = previousSnapshot;
    toast.error(extractApiErrorMessage(err, 'خطا در تغییر وضعیت دیدگاه.'));
  }
}
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-6">
    <AdminCommentReplyModal
      :parent-comment="replyTarget"
      :is-submitting="isMutating"
      @close="replyTarget = null"
      @submit="handleReplyOrEditSubmit"
    />

    <header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h1 class="flex items-center gap-2.5 text-2xl font-bold text-primary md:text-3xl">
          <LayoutList class="h-7 w-7 text-accent" />
          <span>مدیریت دیدگاه‌ها</span>
        </h1>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <form class="relative" @submit.prevent="applySearch">
          <input
            v-model="searchInput"
            type="text"
            placeholder="جستجو کاربر، متن یا مقاله..."
            class="h-10 w-56 rounded-xl border border-border bg-surface pr-3 pl-9 text-xs text-foreground shadow-card outline-none focus:border-primary"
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
          v-if="currentQ"
          type="button"
          class="inline-flex h-10 items-center gap-1 rounded-xl border border-border bg-surface-subtle px-3 text-xs font-bold text-muted-foreground hover:text-destructive"
          @click="clearSearch"
        >
          <X class="h-3.5 w-3.5" />
          <span>پاک کردن</span>
        </button>
      </div>
    </header>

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
        @click="setFilterStatus(tab.id)"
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

    <div class="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
      <div
        v-if="shiftSelect.selectedIds.value.length > 0"
        class="flex flex-wrap items-center justify-between gap-3 border-b border-primary/20 bg-primary/5 px-4 py-3"
      >
        <div class="flex items-center gap-3">
          <button
            type="button"
            class="rounded-full p-1 text-primary hover:bg-primary/10"
            @click="shiftSelect.clearSelection"
          >
            <X class="h-4 w-4" />
          </button>
          <span class="text-sm font-bold text-primary">
            {{ toPersianDigits(shiftSelect.selectedIds.value.length) }} مورد انتخاب شده
          </span>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            title="تایید"
            :disabled="isMutating"
            class="inline-flex items-center gap-1 rounded-lg bg-surface px-2.5 py-1.5 text-xs font-bold text-success shadow-card hover:bg-success-surface"
            @click="runBulkAction('approved')"
          >
            <CheckCircle class="h-4 w-4" />
            <span>تایید</span>
          </button>
          <button
            type="button"
            title="در انتظار"
            :disabled="isMutating"
            class="inline-flex items-center gap-1 rounded-lg bg-surface px-2.5 py-1.5 text-xs font-bold text-warning shadow-card hover:bg-warning-surface"
            @click="runBulkAction('pending')"
          >
            <Clock class="h-4 w-4" />
            <span>انتظار</span>
          </button>
          <button
            type="button"
            title="اسپم"
            :disabled="isMutating"
            class="inline-flex items-center gap-1 rounded-lg bg-surface px-2.5 py-1.5 text-xs font-bold text-destructive shadow-card hover:bg-destructive-surface"
            @click="runBulkAction('spam')"
          >
            <ShieldAlert class="h-4 w-4" />
            <span>اسپم</span>
          </button>
          <button
            type="button"
            title="حذف"
            :disabled="isMutating"
            class="inline-flex items-center gap-1 rounded-lg bg-surface px-2.5 py-1.5 text-xs font-bold text-destructive shadow-card hover:bg-destructive hover:text-primary-foreground"
            @click="runBulkAction('delete')"
          >
            <Trash2 class="h-4 w-4" />
            <span>حذف</span>
          </button>
        </div>
      </div>

      <div v-if="isLoading" class="space-y-3 p-6">
        <div v-for="i in 6" :key="i" class="h-16 animate-pulse rounded-xl bg-muted" />
      </div>

      <div v-else-if="error" class="p-6">
        <UiAppErrorState message="خطا در دریافت لیست دیدگاه‌ها." @retry="refresh" />
      </div>

      <div v-else-if="flatComments.length === 0" class="p-6">
        <UiAppEmptyState
          title="هیچ دیدگاهی یافت نشد"
          :description="
            currentStatus === 'pending' && !currentQ
              ? 'تمام دیدگاه‌های در انتظار بررسی شده‌اند.'
              : 'در این فیلتر دیدگاهی وجود ندارد.'
          "
        >
          <template #action>
            <div class="flex flex-wrap justify-center gap-2">
              <button
                v-if="currentQ"
                type="button"
                class="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
                @click="clearSearch"
              >
                پاک کردن جستجو
              </button>
              <button
                v-if="currentStatus === 'pending'"
                type="button"
                class="rounded-xl border border-border bg-surface px-4 py-2 text-xs font-bold text-foreground hover:border-primary"
                @click="setFilterStatus('all')"
              >
                مشاهده همه دیدگاه‌ها
              </button>
            </div>
          </template>
        </UiAppEmptyState>
      </div>

      <template v-else>
        <div class="hidden overflow-x-auto md:block">
          <table class="w-full text-right text-sm">
            <thead class="border-b border-border bg-surface-subtle text-xs font-bold text-muted-foreground">
              <tr>
                <th class="w-12 p-4 text-center">
                  <input
                    type="checkbox"
                    :checked="shiftSelect.isAllSelected.value"
                    class="h-4 w-4 cursor-pointer accent-primary"
                    @change="shiftSelect.toggleAll(($event.target as HTMLInputElement).checked)"
                  >
                </th>
                <th class="p-4">کاربر و تاریخ</th>
                <th class="p-4">متن دیدگاه</th>
                <th class="p-4">مطلب</th>
                <th class="p-4">وضعیت</th>
                <th class="w-60 p-4">عملیات</th>
              </tr>
            </thead>
            <tbody>
              <AdminCommentDesktopRow
                v-for="item in commentTree"
                :key="item.id"
                :comment="item"
                :is-selected-fn="shiftSelect.isSelected"
                @toggle-select="(id, shift) => shiftSelect.handleSelect(id, shift)"
                @reply="replyTarget = $event"
                @delete="handleSingleDelete"
                @change-status="handleQuickStatusChange"
              />
            </tbody>
          </table>
        </div>

        <div class="divide-y divide-border md:hidden">
          <AdminCommentMobileCard
            v-for="c in flatComments"
            :key="c.id"
            :comment="c"
            :selected="shiftSelect.isSelected(c.id)"
            @toggle-select="(id, shift) => shiftSelect.handleSelect(id, shift)"
            @reply="replyTarget = $event"
            @delete="handleSingleDelete"
            @change-status="handleQuickStatusChange"
          />        </div>
      </template>
    </div>

    <UiAppPagination
      v-if="data"
      :current-page="data.pagination.page"
      :total-pages="data.pagination.totalPages"
      @change="goToPage"
    />
  </div>
</template>
