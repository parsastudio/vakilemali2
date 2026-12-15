<script setup lang="ts">
import { ChevronDown, Search } from 'lucide-vue-next';
import { LEGAL_SERVICES } from '~/core/ctaContent';
import { buildCanonicalUrl } from '~/core/routeUtils';
import { buildTermTree, flattenTermTree } from '~/core/treeBuilder';
import type { ArchivePostsDto, PostSort } from '~/domain/post';
import type { TermPublicDto } from '~/domain/term';

const config = useRuntimeConfig();
const route = useRoute();
const router = useRouter();

const isDropdownOpen = ref(false);
const categorySearch = ref('');
const dropdownRef = ref<HTMLElement | null>(null);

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

const categories = computed(() => termsData.value?.terms ?? []);
const activeCategoryTerm = computed(() => {
  if (!currentCategory.value) return null;
  return (
    categories.value.find(
      (c) => c.slug === currentCategory.value || String(c.id) === currentCategory.value,
    ) ?? null
  );
});

const siteUrl = config.public.siteUrl.replace(/\/+$/, '');
const archiveCanonicalUrl = computed(() =>
  currentSort.value === 'random'
    ? buildCanonicalUrl(siteUrl, '/articles')
    : buildCanonicalUrl(siteUrl, '/articles', {
        category: currentCategory.value,
        sort: currentSort.value === 'popular' ? 'popular' : '',
        page: currentPage.value > 1 ? currentPage.value : '',
      }),
);

const archiveHeading = computed(() =>
  activeCategoryTerm.value
    ? `مقالات تخصصی ${activeCategoryTerm.value.name}`
    : 'آرشیو مقالات و رویه‌های قضایی',
);

const archiveTitle = computed(() => {
  const base = activeCategoryTerm.value
    ? `مقالات و رویه‌های قضایی ${activeCategoryTerm.value.name}`
    : 'آرشیو مقالات و رویه‌های قضایی';
  const pageSuffix = currentPage.value > 1 ? ` - صفحه ${toPersianDigits(currentPage.value)}` : '';
  return `${base}${pageSuffix} | ${config.public.siteName}`;
});

const archiveDescription = computed(() => {
  const pageSuffix =
    currentPage.value > 1 ? ` (صفحه ${toPersianDigits(currentPage.value)})` : '';
  if (activeCategoryTerm.value) {
    return `مجموعه مقالات و نکات کاربردی ${activeCategoryTerm.value.name} به قلم ${config.public.lawyerName}، وکیل پایه یک دادگستری${pageSuffix}.`;
  }
  return `جدیدترین مقالات حقوقی در حوزه چک و سفته، املاک، قراردادها، ارث و میراث، دعاوی کیفری و خانواده به قلم وکلای پایه یک دادگستری${pageSuffix}.`;
});

const archiveOgImage = `${siteUrl}/lawyer-full.jpg`;

useSeoMeta({
  title: () => archiveTitle.value,
  description: () => archiveDescription.value,
  robots: () => (currentSort.value === 'random' ? 'noindex, follow' : 'index, follow'),
  ogTitle: () => archiveTitle.value,
  ogDescription: () => archiveDescription.value,
  ogUrl: () => archiveCanonicalUrl.value,
  ogSiteName: config.public.siteName,
  ogLocale: 'fa_IR',
  ogType: 'website',
  ogImage: archiveOgImage,
  twitterCard: 'summary_large_image',
  twitterTitle: () => archiveTitle.value,
  twitterDescription: () => archiveDescription.value,
  twitterImage: archiveOgImage,
});

useHead(() => ({
  link: [{ rel: 'canonical', href: archiveCanonicalUrl.value }],
}));

const { data: archiveData, status, error, refresh } = await useFetch<ArchivePostsDto>('/api/posts', {
  query: computed(() => ({
    page: currentPage.value,
    limit: 24,
    sort: currentSort.value,
    category: currentCategory.value,
  })),
});

const isLoading = computed(() => status.value === 'pending');
const errorMessage = computed(() => (error.value ? 'خطا در دریافت لیست مقالات.' : null));

const hierarchicalTerms = computed(() => flattenTermTree(buildTermTree(categories.value)));
const filteredCategories = computed(() => {
  const q = categorySearch.value.trim().toLowerCase();
  if (!q) return hierarchicalTerms.value;
  return hierarchicalTerms.value.filter((c) => c.name.toLowerCase().includes(q));
});

function closeDropdown(): void {
  isDropdownOpen.value = false;
  categorySearch.value = '';
}

function selectCategory(slug: string): void {
  updateQuery({ category: slug, page: 1 });
  closeDropdown();
}

function handleDocumentPointerDown(e: PointerEvent): void {
  if (!isDropdownOpen.value) return;
  if (dropdownRef.value && !dropdownRef.value.contains(e.target as Node)) {
    closeDropdown();
  }
}

function handleDocumentKeyDown(e: KeyboardEvent): void {
  if (e.key === 'Escape' && isDropdownOpen.value) {
    closeDropdown();
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', handleDocumentPointerDown);
  document.addEventListener('keydown', handleDocumentKeyDown);
});

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handleDocumentPointerDown);
  document.removeEventListener('keydown', handleDocumentKeyDown);
});

const selectedCategoryName = computed(
  () => activeCategoryTerm.value?.name ?? 'همه دسته‌بندی‌ها',
);

function updateQuery(next: { category?: string; sort?: PostSort; page?: number }): void {
  const nextCategory = next.category !== undefined ? next.category : currentCategory.value;
  const nextSort = next.sort !== undefined ? next.sort : currentSort.value;
  const nextPage = next.page !== undefined ? next.page : 1;

  router.push({
    path: '/articles',
    query: cleanRouteQuery({
      category: nextCategory,
      sort: nextSort !== 'newest' ? nextSort : '',
      page: nextPage > 1 ? nextPage : '',
    }),
  });
}
</script>

<template>
  <UiPageErrorBoundary>
    <section class="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 md:py-16">
      <header class="mb-10 border-b border-border pb-8">
        <p class="mb-2 text-xs font-bold text-accent-text">بانک دانش حقوقی</p>
        <h1 class="mb-2 text-3xl font-bold text-primary md:text-4xl">{{ archiveHeading }}</h1>
        <p class="max-w-2xl text-sm leading-7 text-muted-foreground md:text-base">
          راهنمای کاربردی پرونده‌های مالی، ملکی، قراردادها، ارث و امور خانواده به قلم {{ config.public.lawyerName }}.
        </p>
      </header>

      <div class="mb-5 flex flex-col items-stretch justify-between gap-4 md:flex-row md:items-center">
        <div ref="dropdownRef" class="relative w-full md:w-72">
          <button
            type="button"
            :aria-expanded="isDropdownOpen"
            aria-haspopup="listbox"
            class="flex w-full items-center justify-between rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-bold text-foreground transition-colors hover:border-primary"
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
            role="listbox"
            aria-label="انتخاب دسته‌بندی"
            class="absolute top-full z-20 mt-2 w-full rounded-xl border border-border bg-surface p-2 shadow-elevated"
          >
            <div class="relative mb-2">
              <input
                v-model="categorySearch"
                type="text"
                placeholder="جستجوی دسته‌بندی..."
                class="w-full rounded-lg border border-input-border bg-surface-subtle py-1.5 pr-3 pl-8 text-xs text-foreground outline-none focus:border-primary"
              >
              <Search class="absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            </div>

            <ul class="max-h-60 space-y-0.5 overflow-y-auto text-sm">
              <li>
                <button
                  type="button"
                  class="flex w-full items-center rounded-lg px-3 py-2 text-right transition-colors hover:bg-surface-subtle"
                  :class="!currentCategory ? 'bg-primary/10 font-bold text-primary' : ''"
                  @click="selectCategory('')"
                >
                  همه دسته‌بندی‌ها
                </button>
              </li>
              <li v-for="cat in filteredCategories" :key="cat.id">
                <button
                  type="button"
                  class="flex w-full items-center rounded-lg py-2 pl-3 text-right transition-colors hover:bg-surface-subtle"
                  :style="{
                    paddingRight: categorySearch.trim() ? '12px' : `${12 + cat.depth * 14}px`,
                  }"
                  :class="
                    currentCategory === cat.slug || currentCategory === String(cat.id)
                      ? 'bg-primary/10 font-bold text-primary'
                      : cat.depth === 0
                        ? 'font-medium text-foreground'
                        : 'text-xs text-muted-foreground'
                  "
                  @click="selectCategory(cat.slug)"
                >
                  <span v-if="!categorySearch.trim() && cat.depth > 0" class="ml-1.5 text-muted-foreground/60">
                    ›
                  </span>
                  <span>{{ cat.name }}</span>
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div class="flex items-center gap-1 rounded-lg border border-border bg-surface p-1">
          <button
            v-for="opt in [
              { value: 'newest', label: 'جدیدترین' },
              { value: 'popular', label: 'پربازدیدترین' },
              { value: 'random', label: 'تصادفی' },
            ] as const"
            :key="opt.value"
            type="button"
            class="rounded-md px-4 py-1.5 text-xs font-bold transition-colors sm:text-sm"
            :class="
              currentSort === opt.value
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            "
            @click="updateQuery({ sort: opt.value, page: 1 })"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>

      <div class="mb-9 flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors"
          :class="
            !currentCategory
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border bg-surface text-foreground hover:border-primary'
          "
          @click="selectCategory('')"
        >
          همه موضوعات
        </button>

        <button
          v-for="service in LEGAL_SERVICES"
          :key="service.slug"
          type="button"
          class="rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors"
          :class="
            currentCategory === service.slug
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border bg-surface text-foreground hover:border-primary'
          "
          @click="selectCategory(service.slug)"
        >
          {{ service.title }}
        </button>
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

  </UiPageErrorBoundary>
</template>
