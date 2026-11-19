<script setup lang="ts">
import {
  Edit2,
  Eraser,
  FileText,
  FolderTree,
  Link2,
  Loader2,
  Plus,
  Save,
  Search,
  Tag,
  Trash2,
} from 'lucide-vue-next';
import { normalizeSlug, toPersianDigits } from '~/core/normalize';
import { buildTermTree, flattenTermTree } from '~/core/treeBuilder';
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
const searchQuery = ref('');

const { data, status, error, refresh } = await useFetch<{ terms: AdminTermItemDto[] }>(
  '/api/admin/terms',
  { key: 'admin-terms-list' },
);

const isLoading = computed(() => status.value === 'pending');
const allTerms = computed(() => data.value?.terms ?? []);

const editingTermId = ref<number | null>(null);
const selectedTerm = computed(
  () => allTerms.value.find((t) => t.id === editingTermId.value) ?? null,
);

const form = reactive({
  name: '',
  slug: '',
  parentId: null as number | null,
});
const isSubmitting = ref(false);

const hierarchicalTerms = computed(() => {
  const tree = buildTermTree(
    allTerms.value.map((t) => ({
      id: t.id,
      name: t.name,
      slug: t.slug,
      parentId: t.parentId,
    })),
  );
  const flattened = flattenTermTree(tree);
  const byId = new Map(allTerms.value.map((t) => [t.id, t]));
  return flattened.map((node) => ({
    ...node,
    postCount: byId.get(node.id)?.postCount ?? 0,
  }));
});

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
}

function startEdit(term: AdminTermItemDto | { id: number; name: string; slug: string; parentId: number | null }): void {
  editingTermId.value = term.id;
  form.name = term.name;
  form.slug = term.slug;
  form.parentId = term.parentId;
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
      const res = await $fetch<{ message: string }>(`/api/admin/terms/${editingTermId.value}`, {
        method: 'PUT',
        body: {
          name: form.name,
          slug: form.slug,
          parentId: form.parentId,
        },
      });
      toast.success(res.message);
    } else {
      const res = await $fetch<{ message: string }>('/api/admin/terms', {
        method: 'POST',
        body: {
          name: form.name,
          slug: form.slug,
          parentId: form.parentId,
        },
      });
      toast.success(res.message);
      startCreate();
    }
    await refresh();
  } catch (err: unknown) {
    const fetchErr = err as { data?: { message?: string } };
    toast.error(fetchErr?.data?.message || 'خطا در ذخیره دسته‌بندی.');
  } finally {
    isSubmitting.value = false;
  }
}

async function handleDelete(id: number): Promise<void> {
  if (isSubmitting.value) return;
  if (!confirm('آیا از حذف این دسته‌بندی اطمینان دارید؟')) return;

  isSubmitting.value = true;
  try {
    const res = await $fetch<{ message: string }>(`/api/admin/terms/${id}`, {
      method: 'DELETE',
    });
    toast.success(res.message);
    if (editingTermId.value === id) {
      startCreate();
    }
    await refresh();
  } catch (err: unknown) {
    const fetchErr = err as { data?: { message?: string } };
    toast.error(fetchErr?.data?.message || 'خطا در حذف دسته‌بندی.');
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
        <p class="mt-1 text-sm text-muted-foreground">ساختار درختی و طبقه‌بندی محتوای وب‌سایت</p>
      </div>

      <span class="inline-flex w-fit rounded-xl border border-accent/30 bg-accent/10 px-4 py-2 text-sm font-bold text-accent">
        مجموع: {{ toPersianDigits(allTerms.length) }} دسته‌بندی
      </span>
    </header>

    <div class="flex flex-col items-start gap-6 lg:flex-row">
      <div class="w-full lg:sticky lg:top-6 lg:w-96 lg:shrink-0">
        <div class="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
          <div class="flex items-center justify-between bg-primary px-5 py-4 text-primary-foreground">
            <h2 class="flex items-center gap-2 text-base font-bold">
              <Edit2 v-if="selectedTerm" class="h-4 w-4 text-accent" />
              <Plus v-else class="h-4 w-4 text-accent" />
              <span>{{ selectedTerm ? 'ویرایش دسته‌بندی' : 'دسته‌بندی جدید' }}</span>
            </h2>

            <button
              v-if="selectedTerm"
              type="button"
              class="inline-flex items-center gap-1 rounded-lg bg-primary-light/30 px-3 py-1 text-xs font-bold hover:bg-primary-light/50"
              @click="startCreate"
            >
              <Eraser class="h-3.5 w-3.5" />
              <span>انصراف</span>
            </button>
          </div>

          <div class="space-y-5 p-5">
            <form class="space-y-4" @submit.prevent="handleSubmit">
              <div class="space-y-1.5">
                <label class="flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <Tag class="h-3.5 w-3.5 text-accent" />
                  <span>عنوان دسته‌بندی</span>
                </label>
                <input
                  :value="form.name"
                  type="text"
                  required
                  :disabled="isSubmitting"
                  placeholder="مثال: دعاوی چک"
                  class="w-full rounded-xl border border-input-border bg-input-bg px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-primary"
                  @input="handleNameInput(($event.target as HTMLInputElement).value)"
                />
              </div>

              <div class="space-y-1.5">
                <label class="flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <Link2 class="h-3.5 w-3.5 text-accent" />
                  <span>نامک (Slug)</span>
                </label>
                <input
                  v-model="form.slug"
                  type="text"
                  dir="ltr"
                  required
                  :disabled="isSubmitting"
                  placeholder="category-slug"
                  class="w-full rounded-xl border border-input-border bg-input-bg px-3.5 py-2.5 text-left font-mono text-sm text-foreground outline-none focus:border-primary"
                />
              </div>

              <div class="space-y-1.5">
                <label class="text-xs font-bold text-foreground">والد (Parent)</label>
                <select
                  v-model="form.parentId"
                  :disabled="isSubmitting"
                  class="w-full rounded-xl border border-input-border bg-input-bg px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-primary"
                >
                  <option :value="null">-- ریشه (بدون والد) --</option>
                  <option v-for="opt in parentOptions" :key="opt.id" :value="opt.id">
                    {{ '› '.repeat(opt.depth) }}{{ opt.name }}
                  </option>
                </select>
              </div>

              <button
                type="submit"
                :disabled="isSubmitting"
                class="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-bold text-primary-foreground shadow-card hover:bg-primary-light disabled:opacity-60"
              >
                <Loader2 v-if="isSubmitting" class="h-4 w-4 animate-spin" />
                <Save v-else class="h-4 w-4" />
                <span>{{ selectedTerm ? 'ذخیره تغییرات' : 'افزودن دسته‌بندی' }}</span>
              </button>
            </form>

            <AdminTermPostManager v-if="selectedTerm" :term-id="selectedTerm.id" />
          </div>
        </div>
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
                <p class="text-xs text-muted-foreground">مدیریت ساختار درختی سایت</p>
              </div>
            </div>

            <div class="relative w-full sm:w-64">
              <Search class="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                v-model="searchQuery"
                type="text"
                placeholder="جستجو در نام و اسلاگ..."
                class="h-10 w-full rounded-xl border border-input-border bg-input-bg pr-3 pl-9 text-xs text-foreground outline-none focus:border-primary"
              />
            </div>
          </div>

          <div v-if="isLoading" class="space-y-3 p-6">
            <div v-for="i in 6" :key="i" class="h-12 animate-pulse rounded-xl bg-muted" />
          </div>

          <div v-else-if="error" class="p-6">
            <UiAppErrorState message="خطا در دریافت دسته‌بندی‌ها." @retry="refresh" />
          </div>

          <div v-else-if="displayedTerms.length === 0" class="p-6">
            <UiAppEmptyState title="دسته‌بندی‌ای یافت نشد" />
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
                  class="transition-colors"
                  :class="
                    editingTermId === term.id
                      ? 'bg-primary/5 border-r-4 border-r-primary'
                      : 'hover:bg-surface-subtle/60'
                  "
                >
                  <td class="p-4">
                    <div
                      class="flex items-center gap-2"
                      :style="{ paddingRight: searchQuery ? '0px' : `${term.depth * 24}px` }"
                    >
                      <span
                        class="text-sm"
                        :class="term.depth === 0 ? 'font-bold text-foreground' : 'font-medium text-muted-foreground'"
                      >
                        {{ term.name }}
                      </span>
                    </div>
                  </td>

                  <td dir="ltr" class="hidden p-4 text-right font-mono text-xs text-muted-foreground md:table-cell">
                    {{ term.slug }}
                  </td>

                  <td class="p-4 text-center">
                    <span class="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
                      <FileText class="h-3 w-3" />
                      {{ toPersianDigits(term.postCount) }}
                    </span>
                  </td>

                  <td class="p-4">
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
