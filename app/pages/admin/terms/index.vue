<script setup lang="ts">
import {
  Edit2,
  FileText,
  FolderTree,
  Search,
  Trash2,
} from 'lucide-vue-next';
import { resolveArticleCtaCopy, resolveTermCtaSource } from '~/core/ctaContent';
import { normalizeSlug } from '~/core/normalize';
import { buildTermTree, flattenTermTree } from '~/core/treeBuilder';
import type { CtaConfig } from '~/domain/cta';
import type { AdminTermItemDto } from '~/domain/termAdmin';

definePageMeta({
  layout: 'admin',
  middleware: 'admin',
});

useSeoMeta({
  title: 'مدیریت دسته‌بندی‌ها | پنل مدیریت وکیل مالی',
  robots: 'noindex, nofollow',
});

const toast = useAdminToast();
const confirmDialog = useAdminConfirm();
const { adminRequest, onAdminResponseError } = useAdminApi();
const searchQuery = ref('');

const { data, status, error, refresh } = await useFetch<{ terms: AdminTermItemDto[] }>(
  '/api/admin/terms',
  {
    key: 'admin-terms-list',
    onResponseError: onAdminResponseError,
  },
);

const isLoading = computed(() => status.value === 'pending');
const allTerms = computed(() => data.value?.terms ?? []);

const editingTermId = ref<number | null>(null);
const selectedTerm = computed(
  () => allTerms.value.find((t) => t.id === editingTermId.value) ?? null,
);
const termPosts = useAdminTermPosts(editingTermId, {
  onChanged: () => refresh(),
});

const form = reactive({
  name: '',
  slug: '',
  parentId: null as number | null,
  ctaConfig: null as CtaConfig | null,
});
const isSubmitting = ref(false);

const resolvedTermCtaPreview = computed(() => {
  const virtualTerm = {
    id: editingTermId.value ?? -1,
    slug: form.slug || 'default',
    parentId: form.parentId,
    ctaConfig: form.ctaConfig,
  };
  const { ctaCategorySlug, categoryCtaConfig } = resolveTermCtaSource([virtualTerm], allTerms.value);
  return resolveArticleCtaCopy({
    ctaMode: 'auto',
    ctaOverride: null,
    categorySlug: ctaCategorySlug,
    categoryCtaConfig: form.ctaConfig ?? categoryCtaConfig,
  });
});

const hierarchicalTerms = computed(() => flattenTermTree(buildTermTree(allTerms.value)));

const displayedTerms = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  if (!q) return hierarchicalTerms.value;
  return hierarchicalTerms.value.filter(
    (t) => t.name.toLowerCase().includes(q) || t.slug.toLowerCase().includes(q),
  );
});

const parentOptions = computed(() =>
  editingTermId.value === null
    ? hierarchicalTerms.value
    : hierarchicalTerms.value.filter((t) => t.id !== editingTermId.value),
);

function startCreate(): void {
  editingTermId.value = null;
  form.name = '';
  form.slug = '';
  form.parentId = null;
  form.ctaConfig = null;
}

function startEdit(term: AdminTermItemDto): void {
  editingTermId.value = term.id;
  form.name = term.name;
  form.slug = term.slug;
  form.parentId = term.parentId;
  form.ctaConfig = term.ctaConfig ? { ...term.ctaConfig } : null;
}

function handleNameInput(value: string): void {
  form.name = value;
  if (editingTermId.value === null || !form.slug.trim()) {
    form.slug = normalizeSlug(value, 80);
  }
}

async function handleSubmit(): Promise<void> {
  if (isSubmitting.value) return;
  isSubmitting.value = true;

  try {
    if (editingTermId.value !== null) {
      const res = await adminRequest<{ message: string }>(`/api/admin/terms/${editingTermId.value}`, {
        method: 'PUT',
        body: {
          name: form.name,
          slug: form.slug,
          parentId: form.parentId,
          ctaConfig: form.ctaConfig,
        },
      });
      toast.success(res.message);
    } else {
      const res = await adminRequest<{ message: string }>('/api/admin/terms', {
        method: 'POST',
        body: {
          name: form.name,
          slug: form.slug,
          parentId: form.parentId,
          ctaConfig: form.ctaConfig,
        },
      });
      toast.success(res.message);
      startCreate();
    }
    await refresh();
  } catch (err: unknown) {
    toast.error(extractApiErrorMessage(err, 'خطا در ذخیره دسته‌بندی.'));
  } finally {
    isSubmitting.value = false;
  }
}

async function handleDelete(id: number): Promise<void> {
  if (isSubmitting.value) return;
  const confirmed = await confirmDialog.ask({
    title: 'حذف دسته‌بندی',
    message: 'آیا از حذف این دسته‌بندی اطمینان دارید؟ نوشته‌های متصل به آن حذف نخواهند شد.',
    confirmLabel: 'حذف شود',
    tone: 'danger',
  });
  if (!confirmed) return;

  isSubmitting.value = true;
  try {
    const res = await adminRequest<{ message: string }>(`/api/admin/terms/${id}`, {
      method: 'DELETE',
    });
    toast.success(res.message);
    if (editingTermId.value === id) {
      startCreate();
    }
    await refresh();
  } catch (err: unknown) {
    toast.error(extractApiErrorMessage(err, 'خطا در حذف دسته‌بندی.'));
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-6">
    <header class="flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-end">
      <div>
        <h1 class="text-2xl font-bold text-primary md:text-3xl">مدیریت دسته‌بندی‌ها</h1>
      </div>

      <span class="inline-flex w-fit rounded-xl border border-accent/30 bg-accent/10 px-4 py-2 text-sm font-bold text-accent">
        مجموع: {{ toPersianDigits(allTerms.length) }} دسته‌بندی
      </span>
    </header>

    <div class="flex flex-col items-start gap-6 lg:flex-row">
      <div class="w-full lg:sticky lg:top-6 lg:w-96 lg:shrink-0">
        <AdminTermFormCard
          :selected-term="selectedTerm"
          :name="form.name"
          :slug="form.slug"
          :parent-id="form.parentId"
          :cta-config="form.ctaConfig"
          :resolved-cta-preview="resolvedTermCtaPreview"
          :parent-options="parentOptions"
          :is-submitting="isSubmitting"
          @update:name="handleNameInput"
          @update:slug="form.slug = $event"
          @update:parent-id="form.parentId = $event"
          @update:cta-config="form.ctaConfig = $event"
          @reset="startCreate"
          @submit="handleSubmit"
        >
          <template v-if="selectedTerm" #postsManager>
            <AdminTermPostManager
              :connected-posts="termPosts.connectedPosts.value"
              :is-loading="termPosts.isLoading.value"
              :error-message="termPosts.errorMessage.value"
              :search-text="termPosts.searchText.value"
              :search-results="termPosts.searchResults.value"
              :is-searching="termPosts.isSearching.value"
              @update:search-text="termPosts.setSearchText"
              @attach="termPosts.attachPost"
              @detach="termPosts.detachPost"
              @retry="termPosts.retryLoad"
            />
          </template>
        </AdminTermFormCard>
      </div>

      <div class="min-w-0 flex-1">
        <div class="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
          <div class="flex flex-col items-center justify-between gap-4 border-b border-border bg-surface-subtle p-5 sm:flex-row">
            <div class="flex items-center gap-3">
              <div class="rounded-xl bg-primary/10 p-2.5 text-primary">
                <FolderTree class="h-5 w-5" />
              </div>
              <div>
                <h2 class="text-base font-bold text-primary">لیست دسته‌بندی‌ها</h2>
              </div>
            </div>

            <div class="relative w-full sm:w-64">
              <Search class="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                v-model="searchQuery"
                type="text"
                placeholder="جستجو در نام و اسلاگ..."
                class="h-10 w-full rounded-xl border border-input-border bg-input-bg pr-3 pl-9 text-xs text-foreground outline-none focus:border-primary"
              >
            </div>
          </div>

          <div v-if="isLoading" class="space-y-3 p-6">
            <div v-for="i in 6" :key="i" class="h-12 animate-pulse rounded-xl bg-muted" />
          </div>

          <div v-else-if="error" class="p-6">
            <UiAppErrorState message="خطا در دریافت دسته‌بندی‌ها." @retry="refresh" />
          </div>

          <div v-else-if="displayedTerms.length === 0" class="p-6">
            <UiAppEmptyState
              title="دسته‌بندی‌ای یافت نشد"
              description="عبارت جستجو را تغییر دهید یا فیلتر را پاک کنید."
            >
              <template v-if="searchQuery" #action>
                <button
                  type="button"
                  class="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
                  @click="searchQuery = ''"
                >
                  پاک کردن جستجو
                </button>
              </template>
            </UiAppEmptyState>
          </div>

          <div v-else class="overflow-x-auto">
            <table class="w-full min-w-[540px] border-collapse text-right">
              <thead class="border-b border-border bg-surface-subtle text-xs font-bold text-muted-foreground">
                <tr>
                  <th class="p-4">عنوان دسته‌بندی</th>
                  <th class="hidden p-4 md:table-cell">اسلاگ</th>
                  <th class="w-24 p-4 text-center">مقالات</th>
                  <th class="w-28 p-4 text-center">عملیات</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border">
                <tr
                  v-for="term in displayedTerms"
                  :key="term.id"
                  class="cursor-pointer transition-colors"
                  :class="
                    editingTermId === term.id
                      ? 'bg-primary/5 border-r-4 border-r-primary'
                      : 'hover:bg-surface-subtle/60'
                  "
                  @click="startEdit(term)"
                >
                  <td class="p-4">
                    <div
                      class="flex flex-wrap items-center gap-2"
                      :style="{ paddingRight: searchQuery ? '0px' : `${term.depth * 22}px` }"
                    >
                      <span
                        v-if="!searchQuery && term.depth > 0"
                        class="text-xs text-muted-foreground/70"
                      >
                        └
                      </span>
                      <span
                        class="text-sm"
                        :class="term.depth === 0 ? 'font-bold text-foreground' : 'font-medium text-muted-foreground'"
                      >
                        {{ term.name }}
                      </span>
                      <span
                        v-if="term.ctaConfig && Object.keys(term.ctaConfig).length > 0"
                        class="rounded border border-accent/35 bg-accent/10 px-1.5 py-0.5 text-[10px] font-bold text-accent-text"
                      >
                        CTA سفارشی
                      </span>
                    </div>
                  </td>

                  <td dir="ltr" class="hidden p-4 text-right text-xs text-muted-foreground md:table-cell">
                    {{ term.slug }}
                  </td>

                  <td class="p-4 text-center">
                    <span class="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2.5 py-1 text-xs font-bold tabular-nums text-primary">
                      <FileText class="h-3 w-3" />
                      {{ formatPersianNumber(term.postCount) }}
                    </span>
                  </td>

                  <td class="p-4" @click.stop>
                    <div class="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        title="ویرایش"
                        class="rounded-lg border border-border bg-surface-subtle p-2 text-primary hover:bg-primary hover:text-primary-foreground"
                        @click="startEdit(term)"
                      >
                        <Edit2 class="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        title="حذف"
                        :disabled="isSubmitting"
                        class="rounded-lg border border-destructive-border bg-destructive-surface p-2 text-destructive hover:bg-destructive hover:text-primary-foreground"
                        @click="handleDelete(term.id)"
                      >
                        <Trash2 class="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
