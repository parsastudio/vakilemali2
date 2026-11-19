<script setup lang="ts">
import { ChevronDown, Search } from 'lucide-vue-next';
import type { ArchivePostsDto, PostSort } from '~/domain/post';
import type { TermPublicDto } from '~/domain/term';

useSeoMeta({
  title: 'وبلاگ وکیل مالی | جدیدترین مقالات حقوقی',
  description:
    'جدیدترین مقالات حقوقی در حوزه مالیات، طلاق و خانواده، چک و سفته، ارث و میراث، دعاوی کیفری و قراردادها به قلم وکلای پایه یک دادگستری.',
});

const route = useRoute();
const router = useRouter();

const isDropdownOpen = ref(false);
const categorySearch = ref('');

const currentPage = computed(() => Math.max(1, Number(route.query.page) || 1));
const currentCategory = computed(() =>
  typeof route.query.category === 'string' ? route.query.category : '',
);
const currentSort = computed<PostSort>(() => {
  const s = route.query.sort;
  return s === 'popular' || s === 'random' ? s : 'newest';
});

const { data: termsData } = await useFetch<{ terms: TermPublicDto[] }>('/api/terms', {
  key: 'public-terms',
});

const { data: archiveData, status, error, refresh } = await useFetch<ArchivePostsDto>('/api/posts', {
  query: computed(() => ({
    page: currentPage.value,
    limit: 24,
    sort: currentSort.value,
    category: currentCategory.value,
  })),
  watch: [currentPage, currentSort, currentCategory],
});

const isLoading = computed(() => status.value === 'pending');
const errorMessage = computed(() => (error.value ? 'خطا در دریافت لیست مقالات.' : null));

const categories = computed(() => termsData.value?.terms ?? []);
const filteredCategories = computed(() => {
  const q = categorySearch.value.trim().toLowerCase();
  if (!q) return categories.value;
  return categories.value.filter((c) => c.name.toLowerCase().includes(q));
});

const selectedCategoryName = computed(() => {
  if (!currentCategory.value) return 'همه دسته‌بندی‌ها';
  const match = categories.value.find(
    (c) => c.slug === currentCategory.value || String(c.id) === currentCategory.value,
  );
  return match?.name ?? 'همه دسته‌بندی‌ها';
});

function updateQuery(next: { category?: string; sort?: PostSort; page?: number }): void {
  const query: Record<string, string> = {};
  const nextCategory = next.category !== undefined ? next.category : currentCategory.value;
  const nextSort = next.sort !== undefined ? next.sort : currentSort.value;
  const nextPage = next.page !== undefined ? next.page : 1;

  if (nextCategory) query.category = nextCategory;
  if (nextSort && nextSort !== 'newest') query.sort = nextSort;
  if (nextPage > 1) query.page = String(nextPage);

  router.push({ path: '/articles', query });
}
</script>

<template>
  <NuxtErrorBoundary>
    <section class="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <div class="mb-8 text-center">
        <h1 class="mb-3 text-3xl font-bold text-primary md:text-4xl">آرشیو مقالات</h1>
        <p class="text-sm text-muted-foreground md:text-base">
          جدیدترین مطالب حقوقی را در دسته‌بندی‌های مختلف جستجو و مطالعه کنید.
        </p>
      </div>

      <div class="mb-8 flex flex-col items-center justify-between gap-4 md:flex-row">
        <div class="relative w-full md:w-72">
          <button
            type="button"
            class="flex w-full items-center justify-between rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-bold text-foreground shadow-card"
            @click="isDropdownOpen = !isDropdownOpen"
          >
            <span>{{ selectedCategoryName }}</span>
            <ChevronDown
              class="h-4 w-4 text-muted-foreground transition-transform"
              :class="isDropdownOpen ? 'rotate-180' : ''"
            />
          </button>

          <div
            v-if="isDropdownOpen"
            class="absolute top-full z-20 mt-2 w-full rounded-xl border border-border bg-surface p-2 shadow-elevated"
          >
            <div class="relative mb-2">
              <input
                v-model="categorySearch"
                type="text"
                placeholder="جستجوی دسته‌بندی..."
                class="w-full rounded-lg border border-input-border bg-surface-subtle py-1.5 pr-3 pl-8 text-xs text-foreground outline-none focus:border-primary"
              />
              <Search class="absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            </div>

            <ul class="max-h-60 overflow-y-auto text-sm">
              <li
                class="cursor-pointer rounded-lg px-3 py-2 hover:bg-surface-subtle"
                @click="
                  updateQuery({ category: '', page: 1 });
                  isDropdownOpen = false;
                "
              >
                همه دسته‌بندی‌ها
              </li>
              <li
                v-for="cat in filteredCategories"
                :key="cat.id"
                class="cursor-pointer rounded-lg px-3 py-2 hover:bg-surface-subtle"
                @click="
                  updateQuery({ category: cat.slug, page: 1 });
                  isDropdownOpen = false;
                "
              >
                {{ cat.name }}
              </li>
            </ul>
          </div>
        </div>

        <div class="flex items-center gap-1.5 rounded-xl border border-border bg-surface p-1 shadow-card">
          <button
            v-for="opt in [
              { value: 'newest', label: 'جدیدترین' },
              { value: 'popular', label: 'پربازدیدترین' },
              { value: 'random', label: 'تصادفی' },
            ] as const"
            :key="opt.value"
            type="button"
            class="rounded-lg px-4 py-1.5 text-sm font-bold transition-colors"
            :class="
              currentSort === opt.value
                ? 'bg-primary text-primary-foreground'
                : 'text-foreground hover:bg-surface-subtle'
            "
            @click="updateQuery({ sort: opt.value, page: 1 })"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>

      <BlogPostsGrid
        :posts="archiveData?.posts ?? []"
        :is-loading="isLoading"
        :error="errorMessage"
        :skeleton-count="12"
        empty-title="مقاله‌ای یافت نشد!"
        empty-description="لطفاً فیلترهای دسته‌بندی یا مرتب‌سازی را تغییر دهید."
        @retry="refresh"
      >
        <template #emptyAction>
          <button
            type="button"
            class="rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground"
            @click="updateQuery({ category: '', sort: 'newest', page: 1 })"
          >
            پاک کردن فیلترها
          </button>
        </template>
      </BlogPostsGrid>

      <UiAppPagination
        v-if="archiveData"
        :current-page="archiveData.pagination.page"
        :total-pages="archiveData.pagination.totalPages"
        @change="updateQuery({ page: $event })"
      />
    </section>

    <template #error="{ clearError }">
      <div class="mx-auto max-w-3xl px-4 py-12">
        <UiAppErrorState @retry="clearError" />
      </div>
    </template>
  </NuxtErrorBoundary>
</template>
