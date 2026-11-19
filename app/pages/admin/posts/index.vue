<script setup lang="ts">
import { Edit, Eye, Filter, Layers, Plus, Search, Trash2, Zap } from 'lucide-vue-next';
import { formatJalaliDate } from '~/core/date';
import { toPersianDigits } from '~/core/normalize';
import type {
  AdminPostListResponseDto,
  AdminPostStatus,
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

const searchInput = ref(typeof route.query.q === 'string' ? route.query.q : '');
const statusInput = ref<AdminPostStatusFilter>(
  route.query.status === 'published' ||
    route.query.status === 'draft' ||
    route.query.status === 'archived'
    ? route.query.status
    : 'all',
);

const currentPage = computed(() => Math.max(1, Number(route.query.page) || 1));
const currentQ = computed(() => (typeof route.query.q === 'string' ? route.query.q : ''));
const currentStatus = computed<AdminPostStatusFilter>(() => {
  const s = route.query.status;
  return s === 'published' || s === 'draft' || s === 'archived' ? s : 'all';
});

const [{ data, status, error, refresh }, { data: termsData }] = await Promise.all([
  useFetch<AdminPostListResponseDto>('/api/admin/posts', {
    query: computed(() => ({
      page: currentPage.value,
      limit: 15,
      q: currentQ.value,
      status: currentStatus.value,
    })),
    watch: [currentPage, currentQ, currentStatus],
  }),
  useFetch<{ terms: TermPublicDto[] }>('/api/terms', { key: 'admin-all-terms' }),
]);

const isLoading = computed(() => status.value === 'pending');
const posts = computed(() => data.value?.posts ?? []);
const categories = computed(() => termsData.value?.terms ?? []);

const selectedIds = ref<number[]>([]);
const editingPostId = ref<number | null>(null);
const isMutating = ref(false);

const isAllSelected = computed(
  () => posts.value.length > 0 && selectedIds.value.length === posts.value.length,
);

watch(
  () => posts.value,
  () => {
    selectedIds.value = [];
    editingPostId.value = null;
  },
);

function applyFilters(): void {
  const query: Record<string, string> = {};
  if (searchInput.value.trim()) query.q = searchInput.value.trim();
  if (statusInput.value !== 'all') query.status = statusInput.value;
  router.push({ path: '/admin/posts', query });
}

function goToPage(page: number): void {
  const query: Record<string, string> = {};
  if (currentQ.value) query.q = currentQ.value;
  if (currentStatus.value !== 'all') query.status = currentStatus.value;
  if (page > 1) query.page = String(page);
  router.push({ path: '/admin/posts', query });
}

function toggleSelectAll(e: Event): void {
  const checked = (e.target as HTMLInputElement).checked;
  selectedIds.value = checked ? posts.value.map((p) => p.id) : [];
}

function toggleSelectOne(id: number): void {
  if (selectedIds.value.includes(id)) {
    selectedIds.value = selectedIds.value.filter((item) => item !== id);
  } else {
    selectedIds.value = [...selectedIds.value, id];
  }
}

async function runBulkAction(action: 'published' | 'draft' | 'archived' | 'delete', ids: number[]): Promise<void> {
  if (isMutating.value || ids.length === 0) return;
  if (!confirm(`آیا از انجام این عملیات روی ${ids.length} مورد اطمینان دارید؟`)) return;

  isMutating.value = true;
  try {
    const res = await $fetch<{ message: string }>('/api/admin/posts/bulk', {
      method: 'POST',
      body: { action, postIds: ids },
    });
    toast.success(res.message);
    selectedIds.value = [];
    await refresh();
  } catch (err: unknown) {
    const fetchErr = err as { data?: { message?: string } };
    toast.error(fetchErr?.data?.message || 'خطا در اجرای عملیات گروهی.');
  } finally {
    isMutating.value = false;
  }
}

function handleBulkSelect(e: Event): void {
  const select = e.target as HTMLSelectElement;
  const action = select.value as 'published' | 'draft' | 'archived' | 'delete' | '';
  select.value = '';
  if (!action) return;
  runBulkAction(action, selectedIds.value);
}

async function handleQuickEditSave(postId: number, payload: QuickEditPostInput): Promise<void> {
  if (isMutating.value) return;
  isMutating.value = true;
  try {
    const res = await $fetch<{ message: string }>(`/api/admin/posts/${postId}/quick-edit`, {
      method: 'PATCH',
      body: payload,
    });
    toast.success(res.message);
    editingPostId.value = null;
    await refresh();
  } catch (err: unknown) {
    const fetchErr = err as { data?: { message?: string } };
    toast.error(fetchErr?.data?.message || 'خطا در ویرایش سریع.');
  } finally {
    isMutating.value = false;
  }
}

function statusBadgeLabel(st: AdminPostStatus): string {
  if (st === 'published') return 'منتشر شده';
  if (st === 'archived') return 'بایگانی';
  return 'پیش‌نویس';
}

function statusBadgeClass(st: AdminPostStatus): string {
  if (st === 'published') return 'bg-success-surface text-success border-success-border';
  if (st === 'archived') return 'bg-surface-subtle text-muted-foreground border-border';
  return 'bg-warning-surface text-warning border-warning-border';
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
        <p class="mt-1 text-sm text-muted-foreground">مدیریت، ویرایش و انتشار مقالات وب‌سایت</p>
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
      class="flex flex-col items-end gap-4 rounded-2xl border border-border bg-surface p-4 shadow-card md:flex-row"
      @submit.prevent="applyFilters"
    >
      <div class="w-full flex-1">
        <label for="posts-search" class="mb-1.5 block text-xs font-bold text-muted-foreground">
          جستجو در عنوان و محتوا
        </label>
        <div class="relative">
          <Search class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            id="posts-search"
            v-model="searchInput"
            type="text"
            placeholder="عبارت جستجو..."
            class="h-11 w-full rounded-xl border border-input-border bg-surface-subtle pr-4 pl-10 text-sm text-foreground outline-none focus:border-primary focus:bg-input-bg"
          />
        </div>
      </div>

      <div class="w-full md:w-48">
        <label for="posts-status" class="mb-1.5 block text-xs font-bold text-muted-foreground">
          وضعیت
        </label>
        <select
          id="posts-status"
          v-model="statusInput"
          class="h-11 w-full rounded-xl border border-input-border bg-surface-subtle px-3 text-sm text-foreground outline-none focus:border-primary"
        >
          <option value="all">همه وضعیت‌ها</option>
          <option value="published">منتشر شده</option>
          <option value="draft">پیش‌نویس</option>
          <option value="archived">بایگانی</option>
        </select>
      </div>

      <button
        type="submit"
        class="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-secondary px-6 text-sm font-bold text-secondary-foreground transition-opacity hover:opacity-90 md:w-auto"
      >
        <Filter class="h-4 w-4" />
        <span>اعمال فیلتر</span>
      </button>
    </form>

    <div class="flex flex-col items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4 shadow-card sm:flex-row">
      <div class="flex w-full items-center gap-3 sm:w-auto">
        <select
          :disabled="selectedIds.length === 0 || isMutating"
          class="h-10 w-full rounded-xl border border-input-border bg-surface-subtle px-3 text-sm font-bold text-foreground outline-none disabled:opacity-50 sm:w-64"
          @change="handleBulkSelect"
        >
          <option value="">انتخاب عملیات گروهی...</option>
          <option value="published">تغییر وضعیت: منتشر شده</option>
          <option value="draft">تغییر وضعیت: پیش‌نویس</option>
          <option value="archived">تغییر وضعیت: بایگانی</option>
          <option value="delete">حذف موارد انتخاب‌شده</option>
        </select>

        <span
          v-if="selectedIds.length > 0"
          class="shrink-0 rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary"
        >
          {{ toPersianDigits(selectedIds.length) }} انتخاب شده
        </span>
      </div>

      <span class="text-xs font-medium text-muted-foreground">
        نمایش {{ toPersianDigits(posts.length) }} مورد از {{ toPersianDigits(data?.pagination.total ?? 0) }}
      </span>
    </div>

    <div v-if="isLoading" class="space-y-3">
      <div v-for="i in 6" :key="i" class="h-16 animate-pulse rounded-2xl bg-muted" />
    </div>

    <UiAppErrorState v-else-if="error" message="خطا در دریافت نوشته‌ها." @retry="refresh" />

    <UiAppEmptyState
      v-else-if="posts.length === 0"
      title="هیچ نوشته‌ای یافت نشد"
      description="فیلترهای جستجو را تغییر دهید یا نوشته جدیدی بسازید."
    />

    <template v-else>
      <div class="space-y-4 md:hidden">
        <label class="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-bold">
          <input type="checkbox" :checked="isAllSelected" class="h-4 w-4 accent-primary" @change="toggleSelectAll" />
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

          <div
            v-else
            class="overflow-hidden rounded-2xl border bg-surface shadow-card"
            :class="selectedIds.includes(post.id) ? 'border-primary' : 'border-border'"
          >
            <div class="flex items-start gap-3 p-4">
              <input
                type="checkbox"
                :checked="selectedIds.includes(post.id)"
                class="mt-1 h-5 w-5 accent-primary"
                @change="toggleSelectOne(post.id)"
              />
              <div class="min-w-0 flex-1">
                <NuxtLink :to="`/admin/posts/${post.id}`" class="block font-bold text-foreground hover:text-primary">
                  {{ post.title }}
                </NuxtLink>
                <div class="mt-2 flex flex-wrap items-center gap-2">
                  <span class="rounded-md border px-2 py-0.5 text-[11px] font-bold" :class="statusBadgeClass(post.status)">
                    {{ statusBadgeLabel(post.status) }}
                  </span>
                  <span class="text-xs text-muted-foreground">
                    {{ formatJalaliDate(post.createdAt, { format: 'numeric' }) }}
                  </span>
                  <span class="text-xs font-bold text-primary">
                    {{ toPersianDigits(post.viewCount) }} بازدید
                  </span>
                </div>
              </div>
            </div>

            <div class="grid grid-cols-4 divide-x divide-x-reverse border-t border-border text-xs font-bold">
              <button type="button" class="flex flex-col items-center gap-1 py-2.5 text-warning" @click="editingPostId = post.id">
                <Zap class="h-4 w-4" />
                <span>سریع</span>
              </button>
              <NuxtLink :to="`/admin/posts/${post.id}`" class="flex flex-col items-center gap-1 py-2.5 text-primary">
                <Edit class="h-4 w-4" />
                <span>ویرایش</span>
              </NuxtLink>
              <NuxtLink :to="`/${post.slug}`" target="_blank" class="flex flex-col items-center gap-1 py-2.5 text-success">
                <Eye class="h-4 w-4" />
                <span>نمایش</span>
              </NuxtLink>
              <button type="button" class="flex flex-col items-center gap-1 py-2.5 text-destructive" @click="runBulkAction('delete', [post.id])">
                <Trash2 class="h-4 w-4" />
                <span>حذف</span>
              </button>
            </div>
          </div>
        </template>
      </div>

      <div class="hidden overflow-hidden rounded-2xl border border-border bg-surface shadow-card md:block">
        <table class="w-full text-right">
          <thead class="border-b border-border bg-surface-subtle text-xs font-bold text-muted-foreground">
            <tr>
              <th class="w-12 p-4 text-center">
                <input type="checkbox" :checked="isAllSelected" class="h-4 w-4 accent-primary" @change="toggleSelectAll" />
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
                :class="selectedIds.includes(post.id) ? 'bg-primary/5' : ''"
              >
                <td class="p-4 text-center">
                  <input
                    type="checkbox"
                    :checked="selectedIds.includes(post.id)"
                    class="h-4 w-4 accent-primary"
                    @change="toggleSelectOne(post.id)"
                  />
                </td>

                <td class="p-4">
                  <NuxtLink :to="`/admin/posts/${post.id}`" class="line-clamp-1 font-bold text-foreground hover:text-primary">
                    {{ post.title }}
                  </NuxtLink>
                  <p dir="ltr" class="mt-0.5 truncate text-right font-mono text-xs text-muted-foreground">
                    /{{ post.slug }}
                  </p>
                </td>

                <td class="p-4 text-center">
                  <span class="inline-block rounded-lg border px-2.5 py-1 text-xs font-bold" :class="statusBadgeClass(post.status)">
                    {{ statusBadgeLabel(post.status) }}
                  </span>
                </td>

                <td class="p-4">
                  <div class="flex flex-wrap gap-1">
                    <span
                      v-for="name in post.categoryNames.slice(0, 3)"
                      :key="name"
                      class="rounded-md bg-surface-subtle px-2 py-0.5 text-xs text-foreground"
                    >
                      {{ name }}
                    </span>
                    <span v-if="post.categoryNames.length === 0" class="text-xs text-muted-foreground">
                      بدون دسته
                    </span>
                  </div>
                </td>

                <td class="p-4 text-center font-mono text-sm font-bold text-foreground">
                  {{ toPersianDigits(post.viewCount.toLocaleString('en-US')) }}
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
                      :to="`/${post.slug}`"
                      target="_blank"
                      title="مشاهده"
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
