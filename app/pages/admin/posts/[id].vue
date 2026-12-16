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
import type { SimplePostItemDto } from '~/domain/common';
import type { CtaConfig, CtaMode } from '~/domain/cta';
import type { AdminPostDetailDto, AdminPostStatus } from '~/domain/postAdmin';
import type { TermPublicDto } from '~/domain/term';

definePageMeta({
  layout: 'admin',
  middleware: 'admin',
});

const route = useRoute();
const router = useRouter();
const toast = useAdminToast();
const confirmDialog = useAdminConfirm();
const badges = useAdminBadges();
const config = useRuntimeConfig();
const { adminRequest } = useAdminApi();
const media = useAdminMedia();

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
  videoLink: '',
  redirectUrl: '',
  categoryIds: [] as number[],
  ctaMode: 'auto' as CtaMode,
  ctaOverride: null as CtaConfig | null,
});

const isSubmitting = ref(false);
const activeEditorTab = ref<'html' | 'visual'>('html');
const isMediaOpen = ref(false);
const mediaTarget = ref<'thumbnail' | 'editor'>('thumbnail');
const tiptapRef = ref<{ insertImage: (src: string, alt?: string) => void } | null>(null);
const isCopied = ref(false);
const isDirty = ref(false);

const redirectResults = ref<SimplePostItemDto[]>([]);
const isSearchingRedirect = ref(false);
const showRedirectDropdown = ref(false);
let redirectTimer: ReturnType<typeof setTimeout> | null = null;

function applyDetail(detail: AdminPostDetailDto | null | undefined): void {
  if (!detail) {
    const queryTitle =
      isNewPost.value && typeof route.query.title === 'string'
        ? route.query.title.trim()
        : '';
    form.title = queryTitle;
    form.slug = queryTitle ? normalizeSlug(queryTitle, 60) : '';
    form.content = '';
    form.excerpt = '';
    form.thumbnail = '';
    form.status = 'published';
    form.videoLink = '';
    form.redirectUrl = '';
    form.categoryIds = [];
    form.ctaMode = 'auto';
    form.ctaOverride = null;
    isDirty.value = false;
    return;
  }

  form.title = detail.title;
  form.slug = detail.slug;
  form.content = detail.content;
  form.excerpt = detail.excerpt ?? '';
  form.thumbnail = detail.thumbnail ?? '';
  form.status = detail.status;
  form.videoLink = detail.videoLink ?? '';
  form.redirectUrl = detail.redirectUrl ?? '';
  form.categoryIds = [...detail.categoryIds];
  form.ctaMode = detail.ctaMode ?? 'auto';
  form.ctaOverride = detail.ctaOverride ?? null;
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
const postId = computed(() => postDetailData.value?.id ?? 0);
const postViewCount = computed(() => postDetailData.value?.viewCount ?? 0);
const postUpdatedAt = computed(() => postDetailData.value?.updatedAt ?? '');
const postComments = computed(() => postDetailData.value?.comments ?? []);
const isLoading = computed(() => !isNewPost.value && postFetchStatus.value === 'pending');
const loadError = computed(() => {
  if (isNewPost.value || !postFetchError.value) return null;
  return extractApiErrorMessage(postFetchError.value, 'خطا در بارگذاری اطلاعات نوشته.');
});

watch(
  postDetailData,
  (detail) => {
    applyDetail(detail);
  },
  { immediate: true },
);

function markDirty(): void {
  isDirty.value = true;
}

function switchEditorTab(tab: 'html' | 'visual'): void {
  activeEditorTab.value = tab;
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
      const res = await adminRequest<{ posts: SimplePostItemDto[] }>('/api/admin/posts/search-targets', {
        query: { q: value.trim() },
      });
      redirectResults.value = res.posts;
    } finally {
      isSearchingRedirect.value = false;
    }
  }, 400);
}

function openMediaLibrary(target: 'thumbnail' | 'editor' = 'thumbnail'): void {
  mediaTarget.value = target;
  isMediaOpen.value = true;
  void media.open();
}

function handleMediaSelect(url: string): void {
  if (mediaTarget.value === 'editor') {
    tiptapRef.value?.insertImage(url, form.title);
    markDirty();
    return;
  }
  form.thumbnail = url;
  markDirty();
}

async function handleMediaUpload(file: File): Promise<void> {
  const url = await media.uploadFile(file);
  if (url) {
    handleMediaSelect(url);
    isMediaOpen.value = false;
  }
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
    videoLink: form.videoLink || null,
    redirectUrl: form.redirectUrl || null,
    categoryIds: form.categoryIds,
    ctaMode: form.ctaMode,
    ctaOverride: form.ctaOverride,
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
      const res = await adminRequest<{ message: string }>(`/api/admin/posts/${postId.value}`, {
        method: 'PUT',
        body: payload,
      });
      isDirty.value = false;
      toast.success(res.message);
      await refreshPostDetail();
    }
  } catch (err: unknown) {
    toast.error(extractApiErrorMessage(err, 'خطا در ذخیره اطلاعات.'));
  } finally {
    isSubmitting.value = false;
  }
}

async function handleDeletePost(): Promise<void> {
  if (isNewPost.value || isSubmitting.value) return;
  const confirmed = await confirmDialog.ask({
    title: 'حذف کامل نوشته',
    message: 'آیا از حذف کامل این نوشته اطمینان دارید؟ تمام دیدگاه‌ها و آمار آن نیز حذف خواهد شد.',
    confirmLabel: 'حذف کامل',
    tone: 'danger',
  });
  if (!confirmed) return;

  isSubmitting.value = true;
  try {
    await adminRequest('/api/admin/posts/bulk', {
      method: 'POST',
      body: { action: 'delete', postIds: [postId.value] },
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
    if (postDetailData.value) {
      postDetailData.value = {
        ...postDetailData.value,
        comments: postDetailData.value.comments.map((c) =>
          c.id === commentId ? { ...c, status: nextStatus } : c,
        ),
      };
    }
    toast.success('وضعیت دیدگاه تغییر کرد.');
    void badges.refresh();
  } catch {
    toast.error('خطا در تغییر وضعیت دیدگاه.');
  }
}

async function copyShortlink(): Promise<void> {
  if (!import.meta.client || isNewPost.value) return;
  const siteBase = config.public.siteUrl.replace(/\/+$/, '');
  await navigator.clipboard.writeText(`${siteBase}/p/${postId.value}`);
  isCopied.value = true;
  setTimeout(() => {
    isCopied.value = false;
  }, 2000);
}

onBeforeUnmount(() => {
  if (redirectTimer) clearTimeout(redirectTimer);
});

onBeforeRouteLeave(async () => {
  if (isDirty.value && !isSubmitting.value) {
    return confirmDialog.ask({
      title: 'خروج بدون ذخیره',
      message: 'تغییرات ذخیره‌نشده وجود دارد. آیا مطمئن هستید که می‌خواهید صفحه را ترک کنید؟',
      confirmLabel: 'ترک صفحه',
      cancelLabel: 'ماندن در صفحه',
      tone: 'warning',
    });
  }
  return true;
});
</script>

<template>
  <div class="mx-auto max-w-7xl">
    <AdminMediaLibraryModal
      :is-open="isMediaOpen"
      :files="media.files.value"
      :page="media.page.value"
      :total-pages="media.totalPages.value"
      :search-query="media.searchQuery.value"
      :unused-only="media.unusedOnly.value"
      :is-loading="media.isLoading.value"
      :error-message="media.errorMessage.value"
      :is-uploading="media.isUploading.value"
      :deleting-path="media.deletingPath.value"
      @close="isMediaOpen = false"
      @select="handleMediaSelect"
      @update:search-query="media.setSearchQuery"
      @update:unused-only="media.setUnusedOnly"
      @page-change="media.loadMedia"
      @retry="media.loadMedia()"
      @upload="handleMediaUpload"
      @delete-file="media.deleteFile"
    />

    <div v-if="isLoading" class="space-y-4">
      <div class="h-16 animate-pulse rounded-2xl bg-muted" />
      <div class="grid grid-cols-12 gap-6">
        <div class="col-span-12 h-96 animate-pulse rounded-2xl bg-muted lg:col-span-8" />
        <div class="col-span-12 h-96 animate-pulse rounded-2xl bg-muted lg:col-span-4" />
      </div>
    </div>

    <UiAppErrorState v-else-if="loadError" :message="loadError" @retry="refreshPostDetail" />

    <form v-else class="space-y-6" @submit.prevent="handleSave">
      <header class="sticky top-0 z-20 -mx-4 flex flex-col justify-between gap-4 border-b border-border bg-background/90 px-4 py-4 backdrop-blur-md md:-mx-8 md:flex-row md:items-center md:px-8">
        <h1 class="truncate text-xl font-bold text-primary md:text-2xl">
          {{ isNewPost ? 'ایجاد نوشته جدید' : `ویرایش: ${form.title}` }}
        </h1>

        <div class="flex flex-wrap items-center gap-3">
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
          </div>

          <div
            v-if="!isNewPost"
            class="flex items-center justify-between gap-4 rounded-2xl border border-border bg-surface px-4 py-3 text-sm shadow-card"
          >
            <div class="flex min-w-0 items-center gap-2">
              <span class="shrink-0 font-bold text-muted-foreground">لینک کوتاه:</span>
              <code dir="ltr" class="truncate text-xs font-bold text-primary-light">
                {{ `${config.public.siteUrl.replace(/\/+$/, '')}/p/${postId}` }}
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
                :to="form.status === 'published' ? `/${form.slug}` : `/${form.slug}?preview=true`"
                target="_blank"
                class="rounded-lg bg-surface-subtle p-2 hover:bg-muted"
                :title="form.status === 'published' ? 'مشاهده مقاله' : 'پیش‌نمایش پیش‌نویس'"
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
                  @click="switchEditorTab('visual')"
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
              class="h-[480px] w-full rounded-xl border border-input-border bg-input-bg p-4 text-left text-sm text-foreground outline-none focus:border-primary"
              @input="markDirty"
            />

            <ClientOnly v-else>
              <AdminTiptapEditor
                ref="tiptapRef"
                :model-value="form.content"
                @update:model-value="
                  form.content = $event;
                  markDirty();
                "
                @request-image="openMediaLibrary('editor')"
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
              class="w-full rounded-xl border border-input-border bg-input-bg p-3 text-left text-xs text-foreground outline-none focus:border-primary"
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
          :title="form.title"
          :content="form.content"
          :excerpt="form.excerpt"
          :status="form.status"
          :slug="form.slug"
          :redirect-url="form.redirectUrl"
          :thumbnail="form.thumbnail"
          :category-ids="form.categoryIds"
          :cta-mode="form.ctaMode"
          :cta-override="form.ctaOverride"
          :is-new-post="isNewPost"
          :is-submitting="isSubmitting"
          :updated-at="postUpdatedAt"
          :view-count="postViewCount"
          :all-categories="allCategories"
          :comments="postComments"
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
          @update:cta-mode="
            form.ctaMode = $event;
            markDirty();
          "
          @update:cta-override="
            form.ctaOverride = $event;
            markDirty();
          "
          @toggle-category="toggleCategory"
          @open-media="openMediaLibrary('thumbnail')"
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
