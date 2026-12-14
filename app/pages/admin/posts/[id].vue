<script setup lang="ts">
import {
  Check,
  Copy,
  ExternalLink,
  FileText,
  Library,
  Loader2,
  Plus,
  Save,
  Trash2,
} from 'lucide-vue-next';
import { normalizeSlug } from '~/core/normalize';
import type { CommentStatus } from '~/domain/commentAdmin';
import type {
  AdminPostDetailDto,
  AdminPostInlineCommentDto,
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
const { adminRequest } = useAdminApi();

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
  comments: [] as AdminPostInlineCommentDto[],
});

const isSubmitting = ref(false);
const activeEditorTab = ref<'html' | 'visual'>('html');
const isMediaOpen = ref(false);
const isCopied = ref(false);
const isDirty = ref(false);

const redirectResults = ref<RedirectTargetDto[]>([]);
const isSearchingRedirect = ref(false);
const showRedirectDropdown = ref(false);
let redirectTimer: ReturnType<typeof setTimeout> | null = null;

function applyDetail(detail: AdminPostDetailDto | null | undefined): void {
  if (!detail) {
    form.title = '';
    form.slug = '';
    form.content = '';
    form.excerpt = '';
    form.thumbnail = '';
    form.status = 'published';
    form.approved = false;
    form.videoLink = '';
    form.redirectUrl = '';
    form.categoryIds = [];
    postMeta.id = 0;
    postMeta.viewCount = 0;
    postMeta.updatedAt = '';
    postMeta.comments = [];
    isDirty.value = false;
    return;
  }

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
  isDirty.value = false;
}

const [
  { data: termsData },
  {
    data: postDetailData,
    status: postFetchStatus,
    error: postFetchError,
    refresh: refreshPostDetail,
  },
] = await Promise.all([
  useFetch<{ terms: TermPublicDto[] }>('/api/terms', {
    key: 'admin-editor-terms',
  }),
  useAsyncData<AdminPostDetailDto | null>(
    `admin-post-detail-${rawId.value}`,
    async () => {
      if (isNewPost.value) return null;
      return adminRequest<AdminPostDetailDto>(`/api/admin/posts/${rawId.value}`);
    },
    { watch: [rawId] },
  ),
]);

const allCategories = computed(() => termsData.value?.terms ?? []);
const isLoading = computed(() => !isNewPost.value && postFetchStatus.value === 'pending');
const loadError = computed(() => {
  if (isNewPost.value || !postFetchError.value) return null;
  const fetchErr = postFetchError.value as { data?: { message?: string } };
  return fetchErr?.data?.message || 'خطا در بارگذاری اطلاعات نوشته.';
});

watch(
  postDetailData,
  (detail) => {
    applyDetail(detail);
  },
  { immediate: true },
);

async function loadPost(): Promise<void> {
  await refreshPostDetail();
}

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
      const res = await adminRequest<{ posts: RedirectTargetDto[] }>('/api/admin/posts/search-targets', {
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
      const res = await adminRequest<{ postId: number; message: string }>('/api/admin/posts', {
        method: 'POST',
        body: payload,
      });
      isDirty.value = false;
      toast.success(res.message);
      await router.replace(`/admin/posts/${res.postId}`);
    } else {
      const res = await adminRequest<{ message: string }>(`/api/admin/posts/${postMeta.id}`, {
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
    await adminRequest('/api/admin/posts/bulk', {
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
    await adminRequest(`/api/admin/comments/${commentId}/status`, {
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
            >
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
            >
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

        <AdminPostEditorSidebar
          :status="form.status"
          :slug="form.slug"
          :redirect-url="form.redirectUrl"
          :thumbnail="form.thumbnail"
          :category-ids="form.categoryIds"
          :is-new-post="isNewPost"
          :is-submitting="isSubmitting"
          :updated-at="postMeta.updatedAt"
          :view-count="postMeta.viewCount"
          :all-categories="allCategories"
          :comments="postMeta.comments"
          :redirect-results="redirectResults"
          :is-searching-redirect="isSearchingRedirect"
          :show-redirect-dropdown="showRedirectDropdown"
          @update:status="
            form.status = $event;
            markDirty();
          "
          @update:slug="
            form.slug = $event;
            markDirty();
          "
          @update:redirect-url="handleRedirectInput"
          @update:thumbnail="
            form.thumbnail = $event;
            markDirty();
          "
          @toggle-category="toggleCategory"
          @open-media="isMediaOpen = true"
          @select-redirect="
            form.redirectUrl = $event;
            showRedirectDropdown = false;
            markDirty();
          "
          @update-comment-status="handleCommentStatus"
        />
      </div>
    </form>
  </div>
</template>
