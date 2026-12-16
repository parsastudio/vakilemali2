<script setup lang="ts">
import { useClipboard, useDebounceFn } from '@vueuse/core';
import {
  ChevronDown,
  ExternalLink,
  FileText,
  Film,
  Link2,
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

const EDITOR_MODE_STORAGE_KEY = 'vakilemali_editor_mode';

const isSubmitting = ref(false);
const activeEditorTab = ref<'html' | 'visual'>('html');
const isMediaOpen = ref(false);
const mediaTarget = ref<'thumbnail' | 'editor'>('thumbnail');
const tiptapRef = ref<{ insertImage: (src: string, alt?: string) => void } | null>(null);
const { copy: copyShortlinkText, copied: isCopied } = useClipboard({ copiedDuring: 2000 });
const isDirty = ref(false);

const showSeoPanel = ref(false);
const showAdvancedPanel = ref(false);

const redirectResults = ref<SimplePostItemDto[]>([]);
const isSearchingRedirect = ref(false);
const showRedirectDropdown = ref(false);

onMounted(() => {
  try {
    const saved = localStorage.getItem(EDITOR_MODE_STORAGE_KEY);
    if (saved === 'visual' || saved === 'html') {
      activeEditorTab.value = saved;
    }
  } catch {
    // Ignore storage access errors
  }
});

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
  showSeoPanel.value = Boolean(form.excerpt.trim());
  showAdvancedPanel.value = Boolean(form.videoLink.trim() || form.redirectUrl.trim());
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
  if (import.meta.client) {
    try {
      localStorage.setItem(EDITOR_MODE_STORAGE_KEY, tab);
    } catch {
      // Ignore storage access errors
    }
  }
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

const debouncedSearchRedirect = useDebounceFn(async (query: string) => {
  if (form.redirectUrl.trim() !== query) return;
  try {
    const res = await adminRequest<{ posts: SimplePostItemDto[] }>('/api/admin/posts/search-targets', {
      query: { q: query },
    });
    if (form.redirectUrl.trim() === query) {
      redirectResults.value = res.posts;
    }
  } finally {
    isSearchingRedirect.value = false;
  }
}, 400);

function handleRedirectInput(value: string): void {
  form.redirectUrl = value;
  markDirty();

  const trimmed = value.trim();
  if (trimmed.length < 2) {
    redirectResults.value = [];
    showRedirectDropdown.value = false;
    isSearchingRedirect.value = false;
    return;
  }

  isSearchingRedirect.value = true;
  showRedirectDropdown.value = true;
  void debouncedSearchRedirect(trimmed);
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

function copyShortlink(): void {
  if (isNewPost.value) return;
  const siteBase = config.public.siteUrl.replace(/\/+$/, '');
  void copyShortlinkText(`${siteBase}/p/${postId.value}`);
}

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
      <header class="sticky top-0 z-20 -mx-4 flex flex-col justify-between gap-3 border-b border-border bg-background/90 px-4 py-3.5 backdrop-blur-md md:-mx-8 md:flex-row md:items-center md:px-8">
        <div class="flex min-w-0 items-center gap-3">
          <h1 class="truncate text-lg font-bold text-primary md:text-2xl">
            {{ isNewPost ? 'ایجاد نوشته جدید' : `ویرایش: ${form.title}` }}
          </h1>
          <span
            v-if="isDirty"
            class="shrink-0 rounded-md border border-warning-border bg-warning-surface px-2 py-0.5 text-[11px] font-bold text-warning"
          >
            ذخیره‌نشده
          </span>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <NuxtLink
            v-if="!isNewPost && form.slug"
            :to="form.status === 'published' ? `/${form.slug}` : `/${form.slug}?preview=true`"
            target="_blank"
            class="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-bold text-foreground shadow-card transition-colors hover:border-primary hover:text-primary"
          >
            <ExternalLink class="h-3.5 w-3.5 text-accent" />
            <span>{{ form.status === 'published' ? 'مشاهده' : 'پیش‌نمایش' }}</span>
          </NuxtLink>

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
        <div class="col-span-12 space-y-5 lg:col-span-8">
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

          <div class="rounded-2xl border border-border bg-surface p-5 shadow-card">
            <div class="mb-3 flex items-center justify-between border-b border-border pb-3">
              <span class="text-sm font-bold text-primary">محتوای اصلی نوشته</span>
              <div class="flex rounded-xl bg-surface-subtle p-1 text-xs font-bold">
                <button
                  type="button"
                  class="rounded-lg px-3 py-1.5 transition-colors"
                  :class="activeEditorTab === 'html' ? 'bg-surface text-primary shadow-card' : 'text-muted-foreground'"
                  @click="switchEditorTab('html')"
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
              class="h-[500px] w-full rounded-xl border border-input-border bg-input-bg p-4 text-left text-sm text-foreground outline-none focus:border-primary"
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
                <div class="h-[480px] animate-pulse rounded-xl bg-muted" />
              </template>
            </ClientOnly>
          </div>

          <div class="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
            <button
              type="button"
              class="flex w-full items-center justify-between gap-2 px-5 py-4 text-right transition-colors hover:bg-surface-subtle/60"
              :aria-expanded="showSeoPanel"
              @click="showSeoPanel = !showSeoPanel"
            >
              <span class="flex items-center gap-2 text-sm font-bold text-primary">
                <FileText class="h-4 w-4 text-accent" />
                <span>توضیحات متا سئو (Meta Description)</span>
              </span>
              <span class="flex items-center gap-2">
                <span
                  class="rounded-md border px-2 py-0.5 text-[11px] font-bold tabular-nums"
                  :class="
                    form.excerpt.length >= 70 && form.excerpt.length <= 160
                      ? 'border-success-border bg-success-surface text-success'
                      : form.excerpt.length > 0
                        ? 'border-warning-border bg-warning-surface text-warning'
                        : 'border-border bg-surface-subtle text-muted-foreground'
                  "
                >
                  {{ form.excerpt.length > 0 ? `${toPersianDigits(form.excerpt.length)} / ۱۶۰` : 'تنظیم‌نشده' }}
                </span>
                <ChevronDown
                  class="h-4 w-4 text-muted-foreground transition-transform"
                  :class="showSeoPanel ? 'rotate-180' : ''"
                />
              </span>
            </button>

            <div v-show="showSeoPanel" class="border-t border-border p-5">
              <textarea
                :value="form.excerpt"
                rows="3"
                maxlength="160"
                :disabled="isSubmitting"
                placeholder="توضیحات کوتاه و جذاب جهت نمایش در نتایج گوگل (پیشنهادی: ۷۰ تا ۱۶۰ کاراکتر)..."
                class="w-full rounded-xl border border-input-border bg-input-bg p-3 text-sm text-foreground outline-none focus:border-primary"
                @input="handleExcerptInput(($event.target as HTMLTextAreaElement).value)"
              />
            </div>
          </div>

          <div class="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
            <button
              type="button"
              class="flex w-full items-center justify-between gap-2 px-5 py-4 text-right transition-colors hover:bg-surface-subtle/60"
              :aria-expanded="showAdvancedPanel"
              @click="showAdvancedPanel = !showAdvancedPanel"
            >
              <span class="flex items-center gap-2 text-sm font-bold text-primary">
                <Film class="h-4 w-4 text-accent" />
                <span>ویدیو آپارات و ریدارکت ۳۰۱ (پیشرفته)</span>
              </span>
              <span class="flex items-center gap-2">
                <span
                  v-if="form.videoLink.trim()"
                  class="rounded-md border border-accent/35 bg-accent/10 px-2 py-0.5 text-[10px] font-bold text-accent-text"
                >
                  ویدیو فعال
                </span>
                <span
                  v-if="form.redirectUrl.trim()"
                  class="rounded-md border border-primary/25 bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary"
                >
                  ریدارکت فعال
                </span>
                <ChevronDown
                  class="h-4 w-4 text-muted-foreground transition-transform"
                  :class="showAdvancedPanel ? 'rotate-180' : ''"
                />
              </span>
            </button>

            <div v-show="showAdvancedPanel" class="space-y-5 border-t border-border p-5">
              <div class="space-y-2">
                <label class="flex items-center gap-2 text-xs font-bold text-primary">
                  <Film class="h-3.5 w-3.5 text-accent" />
                  <span>کد Embed ویدیوی آپارات (اختیاری)</span>
                </label>
                <textarea
                  v-model="form.videoLink"
                  rows="3"
                  dir="ltr"
                  :disabled="isSubmitting"
                  placeholder="کد iframe یا script آپارات..."
                  class="w-full rounded-xl border border-input-border bg-input-bg p-3 text-left text-xs text-foreground outline-none focus:border-primary"
                  @input="markDirty"
                />
              </div>

              <div class="space-y-2 border-t border-border pt-4">
                <label class="flex items-center gap-2 text-xs font-bold text-primary">
                  <Link2 class="h-3.5 w-3.5 text-accent" />
                  <span>تنظیمات ریدارکت ۳۰۱ (انتقال دائمی به مقاله یا آدرس دیگر)</span>
                </label>
                <input
                  :value="form.redirectUrl"
                  type="text"
                  autocomplete="off"
                  :disabled="isSubmitting"
                  placeholder="جستجوی عنوان مقاله مقصد یا درج مسیر / آدرس کامل..."
                  class="w-full rounded-xl border border-input-border bg-input-bg px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
                  @input="handleRedirectInput(($event.target as HTMLInputElement).value)"
                >

                <div
                  v-if="showRedirectDropdown"
                  class="max-h-52 overflow-y-auto rounded-xl border border-border bg-surface shadow-elevated"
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
                    <span dir="ltr" class="truncate text-left text-[11px] text-muted-foreground">/{{ target.slug }}</span>
                  </button>
                  <div v-else class="p-4 text-center text-xs text-muted-foreground">
                    نتیجه‌ای یافت نشد.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <AdminPostEditorSidebar
          :post-id="postId"
          :title="form.title"
          :content="form.content"
          :excerpt="form.excerpt"
          :status="form.status"
          :slug="form.slug"
          :thumbnail="form.thumbnail"
          :category-ids="form.categoryIds"
          :cta-mode="form.ctaMode"
          :cta-override="form.ctaOverride"
          :is-new-post="isNewPost"
          :is-submitting="isSubmitting"
          :updated-at="postUpdatedAt"
          :view-count="postViewCount"
          :shortlink-copied="isCopied"
          :all-categories="allCategories"
          :comments="postComments"
          @update:status="
            form.status = $event;
            markDirty();
          "
          @update:slug="
            form.slug = $event;
            markDirty();
          "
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
          @copy-shortlink="copyShortlink"
          @update-comment-status="handleCommentStatus"
        />
      </div>
    </form>
  </div>
</template>
