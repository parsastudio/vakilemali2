<script setup lang="ts">
import {
  CheckCircle,
  Clock,
  LayoutList,
  Pencil,
  Reply,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-vue-next';
import { formatJalaliDate } from '~/core/date';
import { toPersianDigits } from '~/core/normalize';
import type {
  AdminCommentItemDto,
  AdminCommentsResponseDto,
  AdminCommentStatusFilter,
  AdminCommentTreeNode,
  EditCommentInput,
  ReplyCommentInput,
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

const currentPage = computed(() => Math.max(1, Number(route.query.page) || 1));
const currentStatus = computed<AdminCommentStatusFilter>(() => {
  const s = route.query.status;
  return s === 'pending' || s === 'approved' || s === 'spam' ? s : 'all';
});

const { data, status, error, refresh } = await useFetch<AdminCommentsResponseDto>(
  '/api/admin/comments',
  {
    query: computed(() => ({
      page: currentPage.value,
      limit: 50,
      status: currentStatus.value,
    })),
    watch: [currentPage, currentStatus],
  },
);

const isLoading = computed(() => status.value === 'pending');
const flatComments = computed(() => data.value?.comments ?? []);
const orderedIds = computed(() => flatComments.value.map((c) => c.id));
const shiftSelect = useShiftSelect(orderedIds);

const commentTree = computed<AdminCommentTreeNode[]>(() => {
  const map = new Map<number, AdminCommentTreeNode>();
  const roots: AdminCommentTreeNode[] = [];

  for (const c of flatComments.value) {
    map.set(c.id, { ...c, children: [] });
  }
  for (const c of flatComments.value) {
    const node = map.get(c.id);
    if (!node) continue;
    if (c.parentId !== null && map.has(c.parentId)) {
      map.get(c.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
});

watch(flatComments, () => {
  shiftSelect.clearSelection();
});

const editTarget = ref<AdminCommentItemDto | null>(null);
const replyTarget = ref<AdminCommentItemDto | null>(null);
const isMutating = ref(false);

function setFilterStatus(nextStatus: AdminCommentStatusFilter): void {
  const query: Record<string, string> = {};
  if (nextStatus !== 'all') query.status = nextStatus;
  router.push({ path: '/admin/comments', query });
}

function goToPage(page: number): void {
  const query: Record<string, string> = {};
  if (currentStatus.value !== 'all') query.status = currentStatus.value;
  if (page > 1) query.page = String(page);
  router.push({ path: '/admin/comments', query });
}

async function runBulkAction(
  action: 'approved' | 'pending' | 'spam' | 'delete',
  ids: readonly number[] = shiftSelect.selectedIds.value,
): Promise<void> {
  if (isMutating.value || ids.length === 0) return;
  if (action === 'delete' && !confirm(`آیا از حذف ${ids.length} دیدگاه اطمینان دارید؟`)) return;

  isMutating.value = true;
  try {
    const res = await $fetch<{ message: string }>('/api/admin/comments/bulk', {
      method: 'POST',
      body: { action, commentIds: [...ids] },
    });
    toast.success(res.message);
    shiftSelect.clearSelection();
    await refresh();
  } catch (err: unknown) {
    const fetchErr = err as { data?: { message?: string } };
    toast.error(fetchErr?.data?.message || 'خطا در اجرای عملیات روی دیدگاه‌ها.');
  } finally {
    isMutating.value = false;
  }
}

async function handleEditSave(id: number, payload: EditCommentInput): Promise<void> {
  if (isMutating.value) return;
  isMutating.value = true;
  try {
    const res = await $fetch<{ message: string }>(`/api/admin/comments/${id}`, {
      method: 'PATCH',
      body: payload,
    });
    toast.success(res.message);
    editTarget.value = null;
    await refresh();
  } catch (err: unknown) {
    const fetchErr = err as { data?: { message?: string } };
    toast.error(fetchErr?.data?.message || 'خطا در ویرایش دیدگاه.');
  } finally {
    isMutating.value = false;
  }
}

async function handleReplySubmit(payload: ReplyCommentInput): Promise<void> {
  if (isMutating.value) return;
  isMutating.value = true;
  try {
    const res = await $fetch<{ message: string }>('/api/admin/comments/reply', {
      method: 'POST',
      body: payload,
    });
    toast.success(res.message);
    replyTarget.value = null;
    await refresh();
  } catch (err: unknown) {
    const fetchErr = err as { data?: { message?: string } };
    toast.error(fetchErr?.data?.message || 'خطا در ثبت پاسخ.');
  } finally {
    isMutating.value = false;
  }
}
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-6">
    <AdminCommentEditModal
      :comment="editTarget"
      :is-submitting="isMutating"
      @close="editTarget = null"
      @save="handleEditSave"
    />

    <AdminCommentReplyModal
      :parent-comment="replyTarget"
      :is-submitting="isMutating"
      @close="replyTarget = null"
      @submit="handleReplySubmit"
    />

    <header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <h1 class="flex items-center gap-2.5 text-2xl font-bold text-primary md:text-3xl">
          <LayoutList class="h-7 w-7 text-accent" />
          <span>مدیریت دیدگاه‌ها</span>
        </h1>
        <p class="mt-1 text-sm text-muted-foreground">
          بررسی، تایید، ویرایش و پاسخ به نظرات کاربران (پشتیبانی از Shift+Click برای انتخاب بازه‌ای)
        </p>
      </div>

      <div class="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-bold shadow-card">
        تعداد کل: <span class="text-primary">{{ toPersianDigits(data?.pagination.total ?? 0) }}</span>
      </div>
    </header>

    <div class="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
      <div class="border-b border-border p-4">
        <div
          v-if="shiftSelect.selectedIds.value.length > 0"
          class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-2.5"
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
              class="rounded-lg bg-surface p-2 text-success shadow-card hover:bg-success-surface"
              @click="runBulkAction('approved')"
            >
              <CheckCircle class="h-4 w-4" />
            </button>
            <button
              type="button"
              title="در انتظار"
              :disabled="isMutating"
              class="rounded-lg bg-surface p-2 text-warning shadow-card hover:bg-warning-surface"
              @click="runBulkAction('pending')"
            >
              <Clock class="h-4 w-4" />
            </button>
            <button
              type="button"
              title="اسپم"
              :disabled="isMutating"
              class="rounded-lg bg-surface p-2 text-destructive shadow-card hover:bg-destructive-surface"
              @click="runBulkAction('spam')"
            >
              <ShieldAlert class="h-4 w-4" />
            </button>
            <button
              type="button"
              title="حذف"
              :disabled="isMutating"
              class="rounded-lg bg-surface p-2 text-destructive shadow-card hover:bg-destructive hover:text-primary-foreground"
              @click="runBulkAction('delete')"
            >
              <Trash2 class="h-4 w-4" />
            </button>
          </div>
        </div>

        <div v-else class="flex flex-wrap items-center justify-between gap-3">
          <span class="text-sm font-bold text-muted-foreground">فیلتر وضعیت:</span>
          <select
            :value="currentStatus"
            class="w-48 rounded-xl border border-input-border bg-surface-subtle px-3 py-2 text-sm font-bold text-foreground outline-none focus:border-primary"
            @change="setFilterStatus(($event.target as HTMLSelectElement).value as AdminCommentStatusFilter)"
          >
            <option value="all">همه نظرات</option>
            <option value="pending">در انتظار تایید</option>
            <option value="approved">تایید شده</option>
            <option value="spam">اسپم</option>
          </select>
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
          description="در این فیلتر دیدگاهی وجود ندارد."
        />
      </div>

      <template v-else>
        <div class="hidden overflow-x-auto md:block">
          <table class="w-full text-right text-sm">
            <thead class="border-b border-border bg-surface-subtle text-xs font-bold text-muted-foreground">
              <tr>
                <th class="w-14 p-4 text-center">
                  <input
                    type="checkbox"
                    :checked="shiftSelect.isAllSelected.value"
                    class="h-4 w-4 cursor-pointer accent-primary"
                    @change="shiftSelect.toggleAll(($event.target as HTMLInputElement).checked)"
                  />
                </th>
                <th class="p-4">کاربر</th>
                <th class="p-4">متن دیدگاه</th>
                <th class="p-4">مطلب</th>
                <th class="p-4">وضعیت و تاریخ</th>
                <th class="w-32 p-4">عملیات</th>
              </tr>
            </thead>
            <tbody>
              <AdminCommentDesktopRow
                v-for="item in commentTree"
                :key="item.id"
                :comment="item"
                :is-selected-fn="shiftSelect.isSelected"
                @toggle-select="(id, shift) => shiftSelect.handleSelect(id, shift)"
                @edit="editTarget = $event"
                @reply="replyTarget = $event"
                @delete="runBulkAction('delete', [$event])"
              />
            </tbody>
          </table>
        </div>

        <div class="divide-y divide-border md:hidden">
          <div
            v-for="c in flatComments"
            :key="c.id"
            class="space-y-3 p-4"
            :class="shiftSelect.isSelected(c.id) ? 'bg-primary/5' : ''"
          >
            <div class="flex items-start justify-between gap-2">
              <div class="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  :checked="shiftSelect.isSelected(c.id)"
                  class="h-4 w-4 accent-primary"
                  @change="shiftSelect.handleSelect(c.id)"
                />
                <div>
                  <p class="text-sm font-bold text-foreground">{{ c.authorName }}</p>
                  <p class="text-[11px] text-muted-foreground">
                    {{ formatJalaliDate(c.createdAt, { format: 'numeric' }) }}
                  </p>
                </div>
              </div>

              <div class="flex items-center gap-1">
                <button type="button" class="rounded-lg p-1.5 text-primary" @click="replyTarget = c">
                  <Reply class="h-4 w-4" />
                </button>
                <button type="button" class="rounded-lg p-1.5 text-warning" @click="editTarget = c">
                  <Pencil class="h-4 w-4" />
                </button>
                <button type="button" class="rounded-lg p-1.5 text-destructive" @click="runBulkAction('delete', [c.id])">
                  <Trash2 class="h-4 w-4" />
                </button>
              </div>
            </div>

            <p class="text-sm leading-relaxed text-foreground/90">{{ c.content }}</p>

            <div class="flex items-center justify-between text-xs">
              <NuxtLink :to="`/${c.postSlug}`" class="max-w-[60%] truncate font-bold text-primary-light">
                {{ c.postTitle }}
              </NuxtLink>
              <span class="rounded-md bg-surface-subtle px-2 py-0.5 font-bold text-muted-foreground">
                {{ c.status === 'approved' ? 'تایید شده' : c.status === 'spam' ? 'اسپم' : 'در انتظار' }}
              </span>
            </div>
          </div>
        </div>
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
