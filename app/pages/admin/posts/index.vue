<script setup lang="ts">
import {
  Archive,
  CheckCircle,
  Clock,
  Edit,
  Eye,
  Layers,
  Plus,
  Search,
  Trash2,
  X,
  Zap,
} from 'lucide-vue-next';
import { POST_STATUS_META, POST_STATUS_OPTIONS } from '~/core/adminMeta';
import type {
  AdminPostListResponseDto,
  AdminPostSort,
  AdminPostStatusFilter,
  QuickEditPostInput,
} from '~/domain/postAdmin';
import type { TermPublicDto } from '~/domain/term';

definePageMeta({
  layout: 'admin',
  middleware: 'admin',
});

useSeoMeta({
  title: 'مدیریت نوشته‌ها | پنل مدیریت وکیل مالی',
  robots: 'noindex, nofollow',
});

const route = useRoute();
const router = useRouter();
const toast = useAdminToast();
const confirmDialog = useAdminConfirm();
const { adminRequest, onAdminResponseError } = useAdminApi();

const searchInput = ref(typeof route.query.q === 'string' ? route.query.q : '');
const statusInput = ref<AdminPostStatusFilter>(
  route.query.status === 'published' ||
    route.query.status === 'draft' ||
    route.query.status === 'archived'
    ? route.query.status
    : 'all',
);
const categoryInput = ref<number | ''>(
  typeof route.query.categoryId === 'string' && /^\d+$/.test(route.query.categoryId)
    ? Number(route.query.categoryId)
    : '',
);
const sortInput = ref<AdminPostSort>(
  route.query.sort === 'views_desc' ||
    route.query.sort === 'views_asc' ||
    route.query.sort === 'updated'
    ? route.query.sort
    : 'newest',
);

const currentPage = computed(() => Math.max(1, Number(route.query.page) || 1));
const currentQ = computed(() => (typeof route.query.q === 'string' ? route.query.q : ''));
const currentStatus = computed<AdminPostStatusFilter>(() => {
  const s = route.query.status;
  return s === 'published' || s === 'draft' || s === 'archived' ? s : 'all';
});
const currentCategoryId = computed(() =>
  typeof route.query.categoryId === 'string' && /^\d+$/.test(route.query.categoryId)
    ? Number(route.query.categoryId)
    : undefined,
);
const currentSort = computed<AdminPostSort>(() => {
  const s = route.query.sort;
  return s === 'views_desc' || s === 'views_asc' || s === 'updated' ? s : 'newest';
});

watch([currentQ, currentStatus, currentCategoryId, currentSort], ([q, s, catId, sort]) => {
  searchInput.value = q;
  statusInput.value = s;
  categoryInput.value = catId ?? '';
  sortInput.value = sort;
});

const hasActiveFilters = computed(
  () =>
    currentQ.value.trim().length > 0 ||
    currentStatus.value !== 'all' ||
    currentCategoryId.value !== undefined ||
    currentSort.value !== 'newest',
);

const [{ data, status, error, refresh }, { data: termsData }] = await Promise.all([
  useFetch<AdminPostListResponseDto>('/api/admin/posts', {
    query: computed(() => ({
      page: currentPage.value,
      limit: 15,
      q: currentQ.value,
      status: currentStatus.value,
      categoryId: currentCategoryId.value,
      sort: currentSort.value,
    })),
    onResponseError: onAdminResponseError,
  }),
  useFetch<{ terms: TermPublicDto[] }>('/api/terms', { key: 'admin-all-terms' }),
]);

const isLoading = computed(() => status.value === 'pending' && !data.value);
const posts = computed(() => data.value?.posts ?? []);
const categories = computed(() => termsData.value?.terms ?? []);
const orderedIds = computed(() => posts.value.map((p) => p.id));
const shiftSelect = useShiftSelect(orderedIds);

const editingPostId = ref<number | null>(null);
const isMutating = ref(false);

const statusFilterOptions: ReadonlyArray<{ value: AdminPostStatusFilter; label: string }> = [
  { value: 'all', label: 'همه وضعیت‌ها' },
  ...POST_STATUS_OPTIONS,
];

const categoryFilterOptions = computed<ReadonlyArray<{ value: number | ''; label: string }>>(() => [
  { value: '', label: 'همه دسته‌بندی‌ها' },
  ...categories.value.map((c) => ({ value: c.id, label: c.name })),
]);

const sortFilterOptions: ReadonlyArray<{ value: AdminPostSort; label: string }> = [
  { value: 'newest', label: 'جدیدترین' },
  { value: 'updated', label: 'آخرین ویرایش' },
  { value: 'views_desc', label: 'پربازدیدترین' },
  { value: 'views_asc', label: 'کم‌بازدیدترین' },
];

function resetTransientUi(): void {
  shiftSelect.clearSelection();
  editingPostId.value = null;
}

function applyFilters(): void {
  resetTransientUi();
  router.push({
    path: '/admin/posts',
    query: cleanRouteQuery({
      q: searchInput.value.trim(),
      status: statusInput.value !== 'all' ? statusInput.value : '',
      categoryId: categoryInput.value !== '' ? categoryInput.value : '',
      sort: sortInput.value !== 'newest' ? sortInput.value : '',
    }),
  });
}

function resetFilters(): void {
  searchInput.value = '';
  statusInput.value = 'all';
  categoryInput.value = '';
  sortInput.value = 'newest';
  resetTransientUi();
  router.push({ path: '/admin/posts' });
}

function goToPage(page: number): void {
  resetTransientUi();
  router.push({
    path: '/admin/posts',
    query: cleanRouteQuery({
      q: currentQ.value,
      status: currentStatus.value !== 'all' ? currentStatus.value : '',
      categoryId: currentCategoryId.value ?? '',
      sort: currentSort.value !== 'newest' ? currentSort.value : '',
      page: page > 1 ? page : '',
    }),
  });
}

function handlePostCheckboxClick(postId: number, e: MouseEvent): void {
  if (e.shiftKey && typeof window !== 'undefined') {
    window.getSelection()?.removeAllRanges();
  }
  const target = e.currentTarget as HTMLInputElement;
  shiftSelect.handleSelect(postId, e.shiftKey);
  void nextTick(() => {
    target.checked = shiftSelect.isSelected(postId);
  });
}

async function runBulkAction(
  action: 'published' | 'draft' | 'archived' | 'delete',
  ids: readonly number[] = shiftSelect.selectedIds.value,
): Promise<void> {
  if (isMutating.value || ids.length === 0) return;
  const confirmed = await confirmDialog.ask({
    title: action === 'delete' ? 'حذف نوشته' : 'تایید عملیات گروهی',
    message:
      action === 'delete'
        ? ids.length === 1
          ? 'آیا از حذف این نوشته اطمینان دارید؟ این عملیات قابل بازگشت نیست.'
          : `آیا از حذف ${toPersianDigits(ids.length)} نوشته انتخاب‌شده اطمینان دارید؟`
        : `آیا از تغییر وضعیت ${toPersianDigits(ids.length)} نوشته انتخاب‌شده اطمینان دارید؟`,
    confirmLabel: action === 'delete' ? 'حذف شود' : 'اعمال تغییرات',
    tone: action === 'delete' ? 'danger' : 'warning',
  });
  if (!confirmed) return;

  isMutating.value = true;
  try {
    const res = await adminRequest<{ message: string }>('/api/admin/posts/bulk', {
      method: 'POST',
      body: { action, postIds: [...ids] },
    });
    toast.success(res.message);
    shiftSelect.clearSelection();
    await refresh();
  } catch (err: unknown) {
    toast.error(extractApiErrorMessage(err, 'خطا در اجرای عملیات گروهی.'));
  } finally {
    isMutating.value = false;
  }
}

async function handleQuickEditSave(postId: number, payload: QuickEditPostInput): Promise<void> {
  if (isMutating.value) return;
  isMutating.value = true;
  try {
    const res = await adminRequest<{ message: string }>(`/api/admin/posts/${postId}/quick-edit`, {
      method: 'PATCH',
      body: { ...payload },
    });
    toast.success(res.message);
    editingPostId.value = null;
    await refresh();
  } catch (err: unknown) {
    toast.error(extractApiErrorMessage(err, 'خطا در ویرایش سریع.'));
  } finally {
    isMutating.value = false;
  }
}
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-6">
    <header class="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h1 class="flex items-center gap-2.5 text-2xl font-bold text-primary md:text-3xl">
          <Layers class="h-7 w-7 text-accent" />
          <span>مدیریت نوشته‌ها</span>
        </h1>
      </div>

      <NuxtLink
        to="/admin/posts/new"
        class="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-card transition-colors hover:bg-primary-light sm:w-auto"
      >
        <Plus class="h-5 w-5" />
        <span>نوشته جدید</span>
      </NuxtLink>
    </header>

    <form
      class="flex flex-col items-stretch gap-3 rounded-2xl border border-border bg-surface p-4 shadow-card lg:flex-row lg:items-center"
      @submit.prevent="applyFilters"
    >
      <div class="relative flex-1">
        <input
          id="posts-search"
          v-model="searchInput"
          type="text"
          placeholder="جستجو در عنوان و محتوای نوشته‌ها..."
          class="h-10 w-full rounded-xl border border-input-border bg-surface-subtle pr-3.5 pl-10 text-xs text-foreground outline-none focus:border-primary focus:bg-input-bg"
        >
        <button
          type="submit"
          aria-label="جستجو"
          class="absolute top-1/2 left-2.5 -translate-y-1/2 text-muted-foreground hover:text-primary"
        >
          <Search class="h-4 w-4" />
        </button>
      </div>

      <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:flex lg:items-center">
        <UiAppSelect
          id="posts-status"
          :model-value="statusInput"
          :options="statusFilterOptions"
          aria-label="وضعیت"
          trigger-class="h-10 w-full rounded-xl border border-input-border bg-surface-subtle px-3 text-xs font-bold text-foreground lg:w-40"
          @update:model-value="
            statusInput = $event;
            applyFilters();
          "
        />

        <UiAppSelect
          id="posts-category"
          :model-value="categoryInput"
          :options="categoryFilterOptions"
          aria-label="دسته‌بندی"
          trigger-class="h-10 w-full rounded-xl border border-input-border bg-surface-subtle px-3 text-xs font-bold text-foreground lg:w-44"
          @update:model-value="
            categoryInput = $event;
            applyFilters();
          "
        />

        <UiAppSelect
          id="posts-sort"
          :model-value="sortInput"
          :options="sortFilterOptions"
          aria-label="مرتب‌سازی"
          trigger-class="h-10 w-full rounded-xl border border-input-border bg-surface-subtle px-3 text-xs font-bold text-foreground lg:w-36"
          @update:model-value="
            sortInput = $event;
            applyFilters();
          "
        />
      </div>

      <button
        v-if="hasActiveFilters"
        type="button"
        class="inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-xl border border-border bg-surface-subtle px-3 text-xs font-bold text-muted-foreground hover:text-destructive"
        @click="resetFilters"
      >
        <X class="h-3.5 w-3.5" />
        <span>پاک کردن</span>
      </button>
    </form>

    <div
      v-if="shiftSelect.selectedIds.value.length > 0"
      class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/5 px-4 py-3 shadow-card"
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
          {{ toPersianDigits(shiftSelect.selectedIds.value.length) }} نوشته انتخاب شده
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          :disabled="isMutating"
          class="inline-flex items-center gap-1 rounded-lg bg-surface px-2.5 py-1.5 text-xs font-bold text-success shadow-card hover:bg-success-surface"
          @click="runBulkAction('published')"
        >
          <CheckCircle class="h-3.5 w-3.5" />
          <span>انتشار</span>
        </button>
        <button
          type="button"
          :disabled="isMutating"
          class="inline-flex items-center gap-1 rounded-lg bg-surface px-2.5 py-1.5 text-xs font-bold text-warning shadow-card hover:bg-warning-surface"
          @click="runBulkAction('draft')"
        >
          <Clock class="h-3.5 w-3.5" />
          <span>پیش‌نویس</span>
        </button>
        <button
          type="button"
          :disabled="isMutating"
          class="inline-flex items-center gap-1 rounded-lg bg-surface px-2.5 py-1.5 text-xs font-bold text-foreground shadow-card hover:bg-surface-subtle"
          @click="runBulkAction('archived')"
        >
          <Archive class="h-3.5 w-3.5" />
          <span>بایگانی</span>
        </button>
        <button
          type="button"
          :disabled="isMutating"
          class="inline-flex items-center gap-1 rounded-lg bg-surface px-2.5 py-1.5 text-xs font-bold text-destructive shadow-card hover:bg-destructive hover:text-primary-foreground"
          @click="runBulkAction('delete')"
        >
          <Trash2 class="h-3.5 w-3.5" />
          <span>حذف</span>
        </button>
      </div>
    </div>

    <div v-else class="flex items-center justify-between px-1 text-xs font-medium text-muted-foreground">
      <span>
        نمایش {{ toPersianDigits(posts.length) }} مورد از {{ formatPersianNumber(data?.pagination.total ?? 0) }} نوشته
      </span>
      <span class="hidden sm:inline">انتخاب محدوده چندتایی با نگه داشتن کلید Shift</span>
    </div>

    <div v-if="isLoading" class="space-y-3">
      <div v-for="i in 6" :key="i" class="h-16 animate-pulse rounded-2xl bg-muted" />
    </div>

    <UiAppErrorState v-else-if="error" message="خطا در دریافت نوشته‌ها." @retry="refresh" />

    <UiAppEmptyState
      v-else-if="posts.length === 0"
      title="هیچ نوشته‌ای یافت نشد"
      description="فیلترهای جستجو را تغییر دهید یا نوشته جدیدی بسازید."
    >
      <template v-if="hasActiveFilters" #action>
        <button
          type="button"
          class="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
          @click="resetFilters"
        >
          پاک کردن فیلترها
        </button>
      </template>
    </UiAppEmptyState>

    <template v-else>
      <div class="space-y-4 md:hidden">
        <label class="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-bold">
          <input
            type="checkbox"
            :checked="shiftSelect.isAllSelected.value"
            class="h-4 w-4 accent-primary"
            @change="shiftSelect.toggleAll(($event.target as HTMLInputElement).checked)"
          >
          <span>انتخاب همه</span>
        </label>

        <template v-for="post in posts" :key="post.id">
          <AdminPostQuickEditRow
            v-if="editingPostId === post.id"
            :post="post"
            :categories="categories"
            :is-submitting="isMutating"
            @cancel="editingPostId = null"
            @save="handleQuickEditSave"
          />

          <AdminPostMobileCard
            v-else
            :post="post"
            :selected="shiftSelect.isSelected(post.id)"
            @toggle-select="(id, shift) => shiftSelect.handleSelect(id, shift)"
            @quick-edit="editingPostId = $event"
            @delete="runBulkAction('delete', [$event])"
          />
        </template>
      </div>

      <div class="hidden overflow-hidden rounded-2xl border border-border bg-surface shadow-card md:block">
        <table class="w-full text-right">
          <thead class="border-b border-border bg-surface-subtle text-xs font-bold text-muted-foreground">
            <tr>
              <th class="w-12 p-4 text-center">
                <input
                  type="checkbox"
                  :checked="shiftSelect.isAllSelected.value"
                  class="h-4 w-4 accent-primary"
                  @change="shiftSelect.toggleAll(($event.target as HTMLInputElement).checked)"
                >
              </th>
              <th class="p-4">عنوان و نامک</th>
              <th class="w-32 p-4 text-center">وضعیت</th>
              <th class="w-56 p-4">دسته‌بندی‌ها</th>
              <th class="w-28 p-4 text-center">بازدید</th>
              <th class="w-32 p-4">تاریخ</th>
              <th class="w-44 p-4 text-left">عملیات</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-border">
            <template v-for="post in posts" :key="post.id">
              <tr v-if="editingPostId === post.id">
                <td colspan="7" class="p-0">
                  <AdminPostQuickEditRow
                    :post="post"
                    :categories="categories"
                    :is-submitting="isMutating"
                    @cancel="editingPostId = null"
                    @save="handleQuickEditSave"
                  />
                </td>
              </tr>

              <tr
                v-else
                class="transition-colors hover:bg-surface-subtle/60"
                :class="shiftSelect.isSelected(post.id) ? 'bg-primary/5' : ''"
              >
                <td class="select-none p-4 text-center">
                  <input
                    type="checkbox"
                    :checked="shiftSelect.isSelected(post.id)"
                    :aria-label="`انتخاب نوشته ${post.title}`"
                    class="h-4 w-4 cursor-pointer accent-primary"
                    @click="handlePostCheckboxClick(post.id, $event)"
                  >
                </td>

                <td class="p-4">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <NuxtLink :to="`/admin/posts/${post.id}`" class="line-clamp-1 font-bold text-foreground hover:text-primary">
                      {{ post.title }}
                    </NuxtLink>
                    <span
                      v-if="post.hasRedirect"
                      class="shrink-0 rounded border border-primary/25 bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary"
                    >
                      ریدارکت ۳۰۱
                    </span>
                    <span
                      v-if="post.hasCustomCta || (post.ctaMode && post.ctaMode !== 'auto')"
                      class="shrink-0 rounded border border-accent/35 bg-accent/10 px-1.5 py-0.5 text-[10px] font-bold text-accent-text"
                    >
                      CTA سفارشی
                    </span>
                  </div>
                  <p dir="ltr" class="mt-0.5 max-w-md truncate text-right text-xs text-muted-foreground">
                    /{{ post.slug }}
                  </p>
                </td>

                <td class="p-4 text-center">
                  <span class="inline-block rounded-lg border px-2.5 py-1 text-xs font-bold" :class="POST_STATUS_META[post.status].classes">
                    {{ POST_STATUS_META[post.status].label }}
                  </span>
                </td>

                <td class="p-4">
                  <div class="flex flex-wrap gap-1" :title="post.categoryNames.join('، ')">
                    <span
                      v-for="name in post.categoryNames.slice(0, 2)"
                      :key="name"
                      class="rounded-md bg-surface-subtle px-2 py-0.5 text-xs text-foreground"
                    >
                      {{ name }}
                    </span>
                    <span
                      v-if="post.categoryNames.length > 2"
                      class="rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary"
                    >
                      +{{ toPersianDigits(post.categoryNames.length - 2) }}
                    </span>
                    <span v-if="post.categoryNames.length === 0" class="text-xs text-muted-foreground">
                      بدون دسته
                    </span>
                  </div>
                </td>

                <td class="p-4 text-center text-sm font-bold tabular-nums text-foreground">
                  {{ formatPersianNumber(post.viewCount) }}
                </td>

                <td class="p-4 text-xs text-muted-foreground">
                  {{ formatJalaliDate(post.createdAt, { format: 'numeric' }) }}
                </td>

                <td class="p-4">
                  <div class="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      title="ویرایش سریع"
                      class="rounded-lg border border-warning-border bg-warning-surface p-2 text-warning"
                      @click="editingPostId = post.id"
                    >
                      <Zap class="h-4 w-4" />
                    </button>
                    <NuxtLink
                      :to="post.status === 'published' ? `/${post.slug}` : `/${post.slug}?preview=true`"
                      target="_blank"
                      :title="post.status === 'published' ? 'مشاهده' : 'پیش‌نمایش پیش‌نویس'"
                      class="rounded-lg border border-success-border bg-success-surface p-2 text-success"
                    >
                      <Eye class="h-4 w-4" />
                    </NuxtLink>
                    <NuxtLink
                      :to="`/admin/posts/${post.id}`"
                      title="ویرایش کامل"
                      class="rounded-lg border border-border bg-surface-subtle p-2 text-primary"
                    >
                      <Edit class="h-4 w-4" />
                    </NuxtLink>
                    <button
                      type="button"
                      title="حذف"
                      class="rounded-lg border border-destructive-border bg-destructive-surface p-2 text-destructive"
                      @click="runBulkAction('delete', [post.id])"
                    >
                      <Trash2 class="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>

      <UiAppPagination
        v-if="data"
        :current-page="data.pagination.page"
        :total-pages="data.pagination.totalPages"
        @change="goToPage"
      />
    </template>
  </div>
</template>
