<script setup lang="ts">
import {
  BarChart2,
  Check,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  LayoutList,
  Library,
  Link as LinkIcon,
  Loader2,
  MessageSquare,
  Plus,
  Save,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-vue-next';
import { formatJalaliDate } from '~/core/date';
import { normalizeSlug, toPersianDigits } from '~/core/normalize';
import type { CommentStatus } from '~/domain/commentAdmin';
import type {
  AdminPostComment,
  AdminPostDetailDto,
  AdminPostStatus,
  RedirectTargetDto,
} from '~/domain/postAdmin';
import type { TermPublicDto } from '~/domain/term';

definePageMeta({
  layout: 'admin',
  middleware: 'admin',
});

const route = useRoute();
const router = useRouter();
const toast = useAdminToast();
const config = useRuntimeConfig();

const rawId = computed(() => String(route.params.id ?? ''));
const isNewPost = computed(() => rawId.value === 'new');

useSeoMeta({
  title: () => (isNewPost.value ? 'نوشته جدید | پنل مدیریت' : 'ویرایش نوشته | پنل مدیریت'),
  robots: 'noindex, nofollow',
});

const form = reactive({
  title: '',
  slug: '',
  content: '',
  excerpt: '',
  thumbnail: '',
  status: 'published' as AdminPostStatus,
  approved: false,
  videoLink: '',
  redirectUrl: '',
  categoryIds: [] as number[],
});

const postMeta = reactive({
  id: 0,
  viewCount: 0,
  updatedAt: '',
  comments: [] as Array<{
    id: number;
    authorName: string;
    content: string;
    createdAt: string;
    status: CommentStatus;
  }>,
});

const isLoading = ref(!isNewPost.value);
const loadError = ref<string | null>(null);
const isSubmitting = ref(false);
const activeEditorTab = ref<'html' | 'visual'>('html');
const isMediaOpen = ref(false);
const isCopied = ref(false);
const categorySearch = ref('');
const isDirty = ref(false);

const redirectResults = ref<RedirectTargetDto[]>([]);
const isSearchingRedirect = ref(false);
const showRedirectDropdown = ref(false);
let redirectTimer: ReturnType<typeof setTimeout> | null = null;

const { data: termsData } = await useFetch<{ terms: TermPublicDto[] }>('/api/terms', {
  key: 'admin-editor-terms',
});
const allCategories = computed(() => termsData.value?.terms ?? []);
const filteredCategories = computed(() => {
  const q = categorySearch.value.trim().toLowerCase();
  if (!q) return allCategories.value;
  return allCategories.value.filter((c) => c.name.toLowerCase().includes(q));
});

async function loadPost(): Promise<void> {
  if (isNewPost.value) {
    isLoading.value = false;
    isDirty.value = false;
    return;
  }

  isLoading.value = true;
  loadError.value = null;
  try {
    const detail = await $fetch<AdminPostDetailDto>(`/api/admin/posts/${rawId.value}`);
    form.title = detail.title;
    form.slug = detail.slug;
    form.content = detail.content;
    form.excerpt = detail.excerpt ?? '';
    form.thumbnail = detail.thumbnail ?? '';
    form.status = detail.status;
    form.approved = detail.approved;
    form.videoLink = detail.videoLink ?? '';
    form.redirectUrl = detail.redirectUrl ?? '';
    form.categoryIds = [...detail.categoryIds];

    postMeta.id = detail.id;
    postMeta.viewCount = detail.viewCount;
    postMeta.updatedAt = detail.updatedAt;
    postMeta.comments = detail.comments;
    await nextTick();
    isDirty.value = false;
  } catch (err: unknown) {
    const fetchErr = err as { data?: { message?: string } };
    loadError.value = fetchErr?.data?.message || 'خطا در بارگذاری اطلاعات نوشته.';
  } finally {
    isLoading.value = false;
  }
}

await loadPost();

function markDirty(): void {
  isDirty.value = true;
}

function handleTitleInput(value: string): void {
  form.title = value;
  if (isNewPost.value || !form.slug.trim()) {
    form.slug = normalizeSlug(value, 60);
  }
  markDirty();
}

function handleExcerptInput(value: string): void {
  form.excerpt = value.slice(0, 160);
  markDirty();
}

function toggleCategory(id: number): void {
  if (form.categoryIds.includes(id)) {
    form.categoryIds = form.categoryIds.filter((c) => c !== id);
  } else {
    form.categoryIds = [...form.categoryIds, id];
  }
  markDirty();
}

function handleRedirectInput(value: string): void {
  form.redirectUrl = value;
  markDirty();

  if (redirectTimer) clearTimeout(redirectTimer);
  if (value.trim().length < 2) {
    redirectResults.value = [];
    showRedirectDropdown.value = false;
    return;
  }

  isSearchingRedirect.value = true;
  showRedirectDropdown.value = true;
  redirectTimer = setTimeout(async () => {
    try {
      const res = await $fetch<{ posts: RedirectTargetDto[] }>('/api/admin/posts/search-targets', {
        query: { q: value.trim() },
      });
      redirectResults.value = res.posts;
    } finally {
      isSearchingRedirect.value = false;
    }
  }, 400);
}

async function handleSave(): Promise<void> {
  if (isSubmitting.value) return;
  isSubmitting.value = true;

  const payload = {
    title: form.title,
    slug: form.slug,
    content: form.content,
    excerpt: form.excerpt || null,
    thumbnail: form.thumbnail || null,
    status: form.status,
    approved: form.approved,
    videoLink: form.videoLink || null,
    redirectUrl: form.redirectUrl || null,
    categoryIds: form.categoryIds,
  };

  try {
    if (isNewPost.value) {
      const res = await $fetch<{ postId: number; message: string }>('/api/admin/posts', {
        method: 'POST',
        body: payload,
      });
      isDirty.value = false;
      toast.success(res.message);
      await router.replace(`/admin/posts/${res.postId}`);
    } else {
      const res = await $fetch<{ message: string }>(`/api/admin/posts/${postMeta.id}`, {
        method: 'PUT',
        body: payload,
      });
      isDirty.value = false;
      toast.success(res.message);
      await loadPost();
    }
  } catch (err: unknown) {
    const fetchErr = err as { data?: { message?: string } };
    toast.error(fetchErr?.data?.message || 'خطا در ذخیره اطلاعات.');
  } finally {
    isSubmitting.value = false;
  }
}

async function handleDeletePost(): Promise<void> {
  if (isNewPost.value || isSubmitting.value) return;
  if (!confirm('آیا از حذف کامل این نوشته اطمینان دارید؟')) return;

  isSubmitting.value = true;
  try {
    await $fetch('/api/admin/posts/bulk', {
      method: 'POST',
      body: { action: 'delete', postIds: [postMeta.id] },
    });
    isDirty.value = false;
    toast.success('نوشته با موفقیت حذف شد.');
    await router.push('/admin/posts');
  } catch {
    toast.error('خطا در حذف نوشته.');
  } finally {
    isSubmitting.value = false;
  }
}

async function handleCommentStatus(commentId: number, nextStatus: CommentStatus): Promise<void> {
  if (isSubmitting.value) return;
  try {
    await $fetch(`/api/admin/comments/${commentId}/status`, {
      method: 'PATCH',
      body: { status: nextStatus },
    });
    postMeta.comments = postMeta.comments.map((c) =>
      c.id === commentId ? { ...c, status: nextStatus } : c,
    );
    toast.success('وضعیت دیدگاه تغییر کرد.');
  } catch {
    toast.error('خطا در تغییر وضعیت دیدگاه.');
  }
}

async function copyShortlink(): Promise<void> {
  if (!import.meta.client || isNewPost.value) return;
  const siteBase = config.public.siteUrl.replace(/\/+$/, '');
  await navigator.clipboard.writeText(`${siteBase}/?p=${postMeta.id}`);
  isCopied.value = true;
  setTimeout(() => {
    isCopied.value = false;
  }, 2000);
}

onBeforeRouteLeave(() => {
  if (isDirty.value && !isSubmitting.value) {
    return confirm('تغییرات ذخیره‌نشده وجود دارد. آیا مطمئن هستید که می‌خواهید صفحه را ترک کنید؟');
  }
  return true;
});
</script>

<template>
  <div class="mx-auto max-w-7xl">
    <AdminMediaLibraryModal
      :is-open="isMediaOpen"
      @close="isMediaOpen = false"
      @select="
        form.thumbnail = $event;
        markDirty();
      "
    />

    <div v-if="isLoading" class="space-y-4">
      <div class="h-16 animate-pulse rounded-2xl bg-muted" />
      <div class="grid grid-cols-12 gap-6">
        <div class="col-span-12 h-96 animate-pulse rounded-2xl bg-muted lg:col-span-8" />
        <div class="col-span-12 h-96 animate-pulse rounded-2xl bg-muted lg:col-span-4" />
      </div>
    </div>

    <UiAppErrorState v-else-if="loadError" :message="loadError" @retry="loadPost" />

    <form v-else class="space-y-6" @submit.prevent="handleSave">
      <header class="sticky top-0 z-20 -mx-4 flex flex-col justify-between gap-4 border-b border-border bg-background/90 px-4 py-4 backdrop-blur-md md:-mx-8 md:flex-row md:items-center md:px-8">
        <h1 class="truncate text-xl font-bold text-primary md:text-2xl">
          {{ isNewPost ? 'ایجاد نوشته جدید' : `ویرایش: ${form.title}` }}
        </h1>

        <div class="flex flex-wrap items-center gap-3">
          <label class="flex cursor-pointer items-center gap-2 select-none">
            <input
              v-model="form.approved"
              type="checkbox"
              class="sr-only"
              :disabled="isSubmitting"
              @change="markDirty"
            />
            <span
              class="relative inline-flex h-6 w-12 items-center rounded-full transition-colors"
              :class="form.approved ? 'bg-success' : 'bg-muted'"
            >
              <span
                class="h-4 w-4 rounded-full bg-surface shadow-card transition-transform"
                :class="form.approved ? '-translate-x-7' : '-translate-x-1'"
              />
            </span>
            <span class="text-xs font-bold" :class="form.approved ? 'text-success' : 'text-muted-foreground'">
              {{ form.approved ? 'تایید شده' : 'در انتظار' }}
            </span>
          </label>

          <button
            v-if="!isNewPost"
            type="button"
            :disabled="isSubmitting"
            class="inline-flex items-center gap-1.5 rounded-xl border border-destructive-border bg-destructive-surface px-3.5 py-2 text-xs font-bold text-destructive disabled:opacity-50"
            @click="handleDeletePost"
          >
            <Trash2 class="h-4 w-4" />
            <span>حذف</span>
          </button>

          <button
            type="submit"
            :disabled="isSubmitting"
            class="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-card hover:bg-primary-light disabled:opacity-60"
          >
            <Loader2 v-if="isSubmitting" class="h-4 w-4 animate-spin" />
            <Plus v-else-if="isNewPost" class="h-4 w-4" />
            <Save v-else class="h-4 w-4" />
            <span>{{ isSubmitting ? 'در حال ذخیره...' : isNewPost ? 'ایجاد نوشته' : 'به‌روزرسانی' }}</span>
          </button>
        </div>
      </header>

      <div class="grid grid-cols-12 gap-6">
        <div class="col-span-12 space-y-6 lg:col-span-8">
          <div class="rounded-2xl border border-border bg-surface p-5 shadow-card">
            <label for="post-title" class="mb-2 block text-sm font-bold text-foreground">عنوان نوشته</label>
            <input
              id="post-title"
              :value="form.title"
              type="text"
              required
              :disabled="isSubmitting"
              class="w-full rounded-xl border border-input-border bg-input-bg px-4 py-3 text-xl font-bold text-foreground outline-none focus:border-primary"
              @input="handleTitleInput(($event.target as HTMLInputElement).value)"
            />
            <p class="mt-1.5 text-left text-xs text-muted-foreground">
              {{ toPersianDigits(form.title.length) }} کاراکتر
            </p>
          </div>

          <div
            v-if="!isNewPost"
            class="flex items-center justify-between gap-4 rounded-2xl border border-border bg-surface px-4 py-3 text-sm shadow-card"
          >
            <div class="flex min-w-0 items-center gap-2">
              <span class="shrink-0 font-bold text-muted-foreground">لینک کوتاه:</span>
              <code dir="ltr" class="truncate text-xs font-bold text-primary-light">
                {{ `${config.public.siteUrl.replace(/\/+$/, '')}/?p=${postMeta.id}` }}
              </code>
            </div>
            <div class="flex shrink-0 items-center gap-2">
              <button
                type="button"
                class="rounded-lg bg-surface-subtle p-2 hover:bg-muted"
                title="کپی لینک کوتاه"
                @click="copyShortlink"
              >
                <Check v-if="isCopied" class="h-4 w-4 text-success" />
                <Copy v-else class="h-4 w-4 text-foreground" />
              </button>
              <NuxtLink
                :to="`/${form.slug}`"
                target="_blank"
                class="rounded-lg bg-surface-subtle p-2 hover:bg-muted"
                title="مشاهده مقاله"
              >
                <ExternalLink class="h-4 w-4 text-foreground" />
              </NuxtLink>
            </div>
          </div>

          <div class="rounded-2xl border border-border bg-surface p-5 shadow-card">
            <div class="mb-3 flex items-center justify-between border-b border-border pb-3">
              <span class="text-sm font-bold text-primary">محتوای اصلی نوشته</span>
              <div class="flex rounded-xl bg-surface-subtle p-1 text-xs font-bold">
                <button
                  type="button"
                  class="rounded-lg px-3 py-1.5 transition-colors"
                  :class="activeEditorTab === 'html' ? 'bg-surface text-primary shadow-card' : 'text-muted-foreground'"
                  @click="activeEditorTab = 'html'"
                >
                  کد HTML خام
                </button>
                <button
                  type="button"
                  class="rounded-lg px-3 py-1.5 transition-colors"
                  :class="activeEditorTab === 'visual' ? 'bg-surface text-primary shadow-card' : 'text-muted-foreground'"
                  @click="activeEditorTab = 'visual'"
                >
                  ویرایشگر دیداری
                </button>
              </div>
            </div>

            <textarea
              v-if="activeEditorTab === 'html'"
              v-model="form.content"
              rows="18"
              dir="ltr"
              required
              :disabled="isSubmitting"
              placeholder="کد HTML محتوای مقاله را وارد کنید..."
              class="h-[480px] w-full rounded-xl border border-input-border bg-input-bg p-4 text-left font-mono text-sm text-foreground outline-none focus:border-primary"
              @input="markDirty"
            />

            <ClientOnly v-else>
              <AdminTiptapEditor
                :model-value="form.content"
                @update:model-value="
                  form.content = $event;
                  markDirty();
                "
              />
              <template #fallback>
                <div class="h-[460px] animate-pulse rounded-xl bg-muted" />
              </template>
            </ClientOnly>
          </div>

          <div class="rounded-2xl border border-border bg-surface p-5 shadow-card">
            <div class="mb-3 flex items-center gap-2 text-sm font-bold text-primary">
              <Library class="h-4 w-4 text-accent" />
              <span>محتوای ویدئویی (کد Embed آپارات)</span>
            </div>
            <textarea
              v-model="form.videoLink"
              rows="4"
              dir="ltr"
              :disabled="isSubmitting"
              placeholder="کد embed ویدیو..."
              class="w-full rounded-xl border border-input-border bg-input-bg p-3 text-left font-mono text-xs text-foreground outline-none focus:border-primary"
              @input="markDirty"
            />
          </div>

          <div class="rounded-2xl border border-border bg-surface p-5 shadow-card">
            <div class="mb-3 flex items-center gap-2 text-sm font-bold text-primary">
              <FileText class="h-4 w-4 text-accent" />
              <span>خلاصه نوشته (توضیحات سئو)</span>
            </div>
            <textarea
              :value="form.excerpt"
              rows="3"
              maxlength="160"
              :disabled="isSubmitting"
              placeholder="توضیحات متا جهت نمایش در نتایج گوگل..."
              class="w-full rounded-xl border border-input-border bg-input-bg p-3 text-sm text-foreground outline-none focus:border-primary"
              @input="handleExcerptInput(($event.target as HTMLTextAreaElement).value)"
            />
            <p class="mt-1.5 text-left text-xs text-muted-foreground">
              {{ toPersianDigits(form.excerpt.length) }} / ۱۶۰
            </p>
          </div>
        </div>

        <aside class="col-span-12 space-y-6 lg:col-span-4">
          <div class="rounded-2xl border border-border bg-surface p-5 shadow-card">
            <h2 class="mb-4 flex items-center gap-2 text-base font-bold text-primary">
              <Settings class="h-4 w-4 text-accent" />
              <span>تنظیمات انتشار</span>
            </h2>

            <div class="space-y-4">
              <div>
                <label class="mb-1.5 block text-xs font-bold text-muted-foreground">وضعیت نمایش</label>
                <select
                  v-model="form.status"
                  :disabled="isSubmitting"
                  class="w-full rounded-xl border border-input-border bg-surface-subtle px-3 py-2.5 text-sm font-bold text-foreground outline-none focus:border-primary"
                  @change="markDirty"
                >
                  <option value="published">منتشر شده</option>
                  <option value="draft">پیش‌نویس</option>
                  <option value="archived">بایگانی شده</option>
                </select>
              </div>

              <div>
                <label class="mb-1.5 block text-xs font-bold text-muted-foreground">نامک (Slug)</label>
                <input
                  v-model="form.slug"
                  type="text"
                  dir="ltr"
                  required
                  :disabled="isSubmitting"
                  class="w-full rounded-xl border border-input-border bg-input-bg px-3 py-2.5 text-left font-mono text-sm text-foreground outline-none focus:border-primary"
                  @input="markDirty"
                />
              </div>

              <div v-if="!isNewPost" class="space-y-2 rounded-xl border border-dashed border-border bg-surface-subtle p-3 text-xs text-muted-foreground">
                <div class="flex items-center justify-between">
                  <span class="inline-flex items-center gap-1"><Clock class="h-3.5 w-3.5" /> آخرین ویرایش:</span>
                  <span class="font-bold text-foreground">{{ formatJalaliDate(postMeta.updatedAt, { format: 'numeric' }) }}</span>
                </div>
                <div class="flex items-center justify-between">
                  <span class="inline-flex items-center gap-1"><BarChart2 class="h-3.5 w-3.5" /> تعداد بازدید:</span>
                  <span class="font-bold text-primary">{{ toPersianDigits(postMeta.viewCount.toLocaleString('en-US')) }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="rounded-2xl border border-border bg-surface p-5 shadow-card">
            <h2 class="mb-4 flex items-center gap-2 text-base font-bold text-primary">
              <LayoutList class="h-4 w-4 text-accent" />
              <span>دسته‌بندی‌ها</span>
            </h2>

            <div class="relative mb-3">
              <Search class="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                v-model="categorySearch"
                type="text"
                placeholder="جستجو در دسته‌بندی‌ها..."
                class="w-full rounded-xl border border-input-border bg-surface-subtle py-2 pr-3 pl-9 text-xs text-foreground outline-none focus:border-primary"
              />
            </div>

            <div class="max-h-60 space-y-1 overflow-y-auto">
              <label
                v-for="cat in filteredCategories"
                :key="cat.id"
                class="flex cursor-pointer items-center gap-2.5 rounded-lg p-2 text-sm transition-colors hover:bg-surface-subtle"
              >
                <input
                  type="checkbox"
                  :checked="form.categoryIds.includes(cat.id)"
                  class="h-4 w-4 accent-primary"
                  @change="toggleCategory(cat.id)"
                />
                <span :class="form.categoryIds.includes(cat.id) ? 'font-bold text-primary' : 'text-foreground'">
                  {{ cat.name }}
                </span>
              </label>
            </div>
          </div>

          <div class="relative rounded-2xl border border-border bg-surface p-5 shadow-card">
            <h2 class="mb-3 flex items-center gap-2 text-base font-bold text-primary">
              <LinkIcon class="h-4 w-4 text-accent" />
              <span>تنظیمات ریدارکت (۳۰۱)</span>
            </h2>

            <input
              :value="form.redirectUrl"
              type="text"
              autocomplete="off"
              placeholder="جستجوی عنوان مقاله مقصد یا درج مسیر..."
              class="w-full rounded-xl border border-input-border bg-input-bg px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
              @input="handleRedirectInput(($event.target as HTMLInputElement).value)"
            />

            <div
              v-if="showRedirectDropdown"
              class="mt-2 max-h-52 overflow-y-auto rounded-xl border border-border bg-surface shadow-elevated"
            >
              <div v-if="isSearchingRedirect" class="p-4 text-center text-xs text-muted-foreground">
                در حال جستجو...
              </div>
              <button
                v-for="target in redirectResults"
                v-else-if="redirectResults.length > 0"
                :key="target.id"
                type="button"
                class="flex w-full flex-col border-b border-border px-3 py-2.5 text-right last:border-b-0 hover:bg-surface-subtle"
                @click="
                  form.redirectUrl = target.slug;
                  showRedirectDropdown = false;
                  markDirty();
                "
              >
                <span class="truncate text-xs font-bold text-foreground">{{ target.title }}</span>
                <span dir="ltr" class="truncate text-left font-mono text-[11px] text-muted-foreground">/{{ target.slug }}</span>
              </button>
              <div v-else class="p-4 text-center text-xs text-muted-foreground">
                نتیجه‌ای یافت نشد.
              </div>
            </div>
          </div>

          <div class="rounded-2xl border border-border bg-surface p-5 shadow-card">
            <h2 class="mb-4 flex items-center gap-2 text-base font-bold text-primary">
              <ImageIcon class="h-4 w-4 text-accent" />
              <span>تصویر شاخص</span>
            </h2>

            <div v-if="form.thumbnail" class="group relative mb-3 aspect-video w-full overflow-hidden rounded-xl border border-border">
              <img :src="form.thumbnail" alt="تصویر شاخص" class="h-full w-full object-cover" />
              <div class="absolute inset-0 flex items-center justify-center gap-2 bg-shell-dark/55 opacity-0 transition-opacity group-hover:opacity-100">
                <button
                  type="button"
                  class="rounded-full bg-surface p-2 text-primary"
                  @click="isMediaOpen = true"
                >
                  <ImageIcon class="h-4 w-4" />
                </button>
                <button
                  type="button"
                  class="rounded-full bg-destructive p-2 text-primary-foreground"
                  @click="
                    form.thumbnail = '';
                    markDirty();
                  "
                >
                  <X class="h-4 w-4" />
                </button>
              </div>
            </div>

            <button
              v-else
              type="button"
              class="mb-3 flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary"
              @click="isMediaOpen = true"
            >
              <ImageIcon class="h-8 w-8 opacity-60" />
              <span class="text-xs font-bold">انتخاب از کتابخانه رسانه</span>
            </button>

            <input
              v-model="form.thumbnail"
              type="text"
              dir="ltr"
              placeholder="لینک تصویر..."
              class="w-full rounded-xl border border-input-border bg-surface-subtle px-3 py-2 text-left text-xs text-foreground outline-none focus:border-primary"
              @input="markDirty"
            />
          </div>

          <div v-if="!isNewPost" class="rounded-2xl border border-border bg-surface p-5 shadow-card">
            <h2 class="mb-4 flex items-center gap-2 text-base font-bold text-primary">
              <MessageSquare class="h-4 w-4 text-accent" />
              <span>دیدگاه‌های این نوشته ({{ toPersianDigits(postMeta.comments.length) }})</span>
            </h2>

            <div v-if="postMeta.comments.length === 0" class="py-4 text-center text-xs text-muted-foreground">
              هنوز دیدگاهی ثبت نشده است.
            </div>

            <div v-else class="max-h-72 space-y-3 overflow-y-auto">
              <div
                v-for="c in postMeta.comments"
                :key="c.id"
                class="rounded-xl border border-border bg-surface-subtle p-3 text-xs"
              >
                <div class="mb-1.5 flex items-center justify-between">
                  <strong class="text-foreground">{{ c.authorName }}</strong>
                  <span
                    class="rounded-full px-2 py-0.5 text-[10px] font-bold"
                    :class="
                      c.status === 'approved'
                        ? 'bg-success-surface text-success'
                        : c.status === 'pending'
                          ? 'bg-warning-surface text-warning'
                          : 'bg-destructive-surface text-destructive'
                    "
                  >
                    {{ c.status === 'approved' ? 'تایید' : c.status === 'pending' ? 'در انتظار' : 'اسپم' }}
                  </span>
                </div>
                <p class="mb-2 line-clamp-2 text-muted-foreground">{{ c.content }}</p>
                <div class="flex justify-end gap-1.5">
                  <button
                    v-if="c.status !== 'approved'"
                    type="button"
                    class="rounded-md bg-success-surface p-1 text-success"
                    title="تایید"
                    @click="handleCommentStatus(c.id, 'approved')"
                  >
                    <Check class="h-3.5 w-3.5" />
                  </button>
                  <button
                    v-if="c.status !== 'spam'"
                    type="button"
                    class="rounded-md bg-destructive-surface p-1 text-destructive"
                    title="اسپم"
                    @click="handleCommentStatus(c.id, 'spam')"
                  >
                    <X class="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </form>
  </div>
</template>
