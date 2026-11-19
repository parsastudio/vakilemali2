<script setup lang="ts">
import { Library, Loader2, Search, Trash2, UploadCloud, X } from 'lucide-vue-next';
import type { MediaFileDto, MediaListResponseDto, MediaUploadResponseDto } from '~/domain/media';

const props = defineProps<{
  isOpen: boolean;
}>();

const emit = defineEmits<{
  close: [];
  select: [url: string];
}>();

const toast = useAdminToast();
const activeTab = ref<'library' | 'upload'>('library');
const files = ref<MediaFileDto[]>([]);
const page = ref(1);
const totalPages = ref(0);
const searchQuery = ref('');
const isLoading = ref(false);
const errorMessage = ref<string | null>(null);

const selectedFile = ref<File | null>(null);
const previewUrl = ref<string | null>(null);
const isUploading = ref(false);
const isDragging = ref(false);
const deletingPath = ref<string | null>(null);

let searchTimer: ReturnType<typeof setTimeout> | null = null;

async function loadMedia(targetPage = page.value): Promise<void> {
  isLoading.value = true;
  errorMessage.value = null;
  try {
    const res = await $fetch<MediaListResponseDto>('/api/admin/media', {
      query: {
        page: targetPage,
        limit: 30,
        q: searchQuery.value.trim(),
      },
    });
    files.value = res.files;
    page.value = res.pagination.page;
    totalPages.value = res.pagination.totalPages;
  } catch {
    errorMessage.value = 'خطا در دریافت لیست رسانه‌ها.';
  } finally {
    isLoading.value = false;
  }
}

watch(searchQuery, () => {
  if (!props.isOpen) return;
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    loadMedia(1);
  }, 350);
});

function setFileCandidate(file: File | undefined): void {
  if (!file) return;
  selectedFile.value = file;
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value);
  }
  previewUrl.value = URL.createObjectURL(file);
}

function handleFileSelect(e: Event): void {
  const target = e.target as HTMLInputElement;
  setFileCandidate(target.files?.[0]);
}

function handleDrop(e: DragEvent): void {
  isDragging.value = false;
  setFileCandidate(e.dataTransfer?.files?.[0]);
}

function clearSelection(): void {
  selectedFile.value = null;
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value);
    previewUrl.value = null;
  }
}

async function handleUpload(): Promise<void> {
  if (!selectedFile.value || isUploading.value) return;

  isUploading.value = true;
  try {
    const formData = new FormData();
    formData.append('file', selectedFile.value);

    const res = await $fetch<MediaUploadResponseDto>('/api/admin/media/upload', {
      method: 'POST',
      body: formData,
    });

    toast.success('تصویر با موفقیت بهینه‌سازی (WebP) و ذخیره شد.');
    clearSelection();
    emit('select', res.url);
    emit('close');
  } catch (err: unknown) {
    const fetchErr = err as { data?: { message?: string } };
    toast.error(fetchErr?.data?.message || 'خطا در آپلود تصویر.');
  } finally {
    isUploading.value = false;
  }
}

async function handleDeleteFile(file: MediaFileDto, force = false): Promise<void> {
  if (deletingPath.value) return;
  if (!force && !confirm(`آیا از حذف تصویر «${file.name}» اطمینان دارید؟`)) return;

  deletingPath.value = file.relativePath;
  try {
    const res = await $fetch<{ message: string }>('/api/admin/media', {
      method: 'DELETE',
      body: { relativePath: file.relativePath, force },
    });
    toast.success(res.message);
    await loadMedia(page.value);
  } catch (err: unknown) {
    const fetchErr = err as { statusCode?: number; data?: { message?: string } };
    if (fetchErr?.statusCode === 409 && !force) {
      const msg = fetchErr?.data?.message || 'این تصویر در یک نوشته استفاده شده است.';
      if (confirm(`${msg}\nآیا با وجود این مایل به حذف قطعی فایل هستید؟`)) {
        deletingPath.value = null;
        await handleDeleteFile(file, true);
        return;
      }
    } else {
      toast.error(fetchErr?.data?.message || 'خطا در حذف تصویر.');
    }
  } finally {
    deletingPath.value = null;
  }
}

function formatKb(bytes: number): string {
  return `${toPersianDigits(Math.max(1, Math.round(bytes / 1024)))} KB`;
}

watch(
  () => props.isOpen,
  (open) => {
    if (open) {
      activeTab.value = 'library';
      searchQuery.value = '';
      loadMedia(1);
    } else {
      clearSelection();
    }
  },
);

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer);
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value);
  }
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isOpen"
      role="dialog"
      aria-modal="true"
      class="fixed inset-0 z-50 flex items-center justify-center bg-shell-dark/65 p-4 backdrop-blur-sm"
      @click="emit('close')"
    >
      <div
        class="flex h-[85vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-elevated"
        @click.stop
      >
        <header class="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 class="text-lg font-bold text-primary">کتابخانه رسانه</h2>
          <button
            type="button"
            aria-label="بستن"
            class="rounded-full p-2 text-muted-foreground hover:bg-surface-subtle hover:text-foreground"
            @click="emit('close')"
          >
            <X class="h-5 w-5" />
          </button>
        </header>

        <div class="flex flex-1 flex-col overflow-hidden md:flex-row">
          <aside class="flex gap-2 border-b border-border bg-surface-subtle p-3 md:w-48 md:flex-col md:border-b-0 md:border-l">
            <button
              type="button"
              class="flex flex-1 items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition-colors md:flex-initial"
              :class="
                activeTab === 'library'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-foreground hover:bg-muted'
              "
              @click="activeTab = 'library'"
            >
              <Library class="h-4 w-4" />
              <span>کتابخانه</span>
            </button>

            <button
              type="button"
              class="flex flex-1 items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition-colors md:flex-initial"
              :class="
                activeTab === 'upload'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-foreground hover:bg-muted'
              "
              @click="activeTab = 'upload'"
            >
              <UploadCloud class="h-4 w-4" />
              <span>آپلود جدید</span>
            </button>
          </aside>

          <div class="flex-1 overflow-y-auto p-5">
            <div v-if="activeTab === 'library'" class="space-y-4">
              <div class="relative max-w-sm">
                <Search class="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  v-model="searchQuery"
                  type="text"
                  placeholder="جستجو در نام فایل..."
                  class="h-10 w-full rounded-xl border border-input-border bg-surface-subtle pr-3 pl-9 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>

              <div v-if="isLoading" class="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-5">
                <div v-for="i in 10" :key="i" class="aspect-square animate-pulse rounded-xl bg-muted" />
              </div>

              <UiAppErrorState
                v-else-if="errorMessage"
                :message="errorMessage"
                @retry="loadMedia(page)"
              />

              <UiAppEmptyState
                v-else-if="files.length === 0"
                title="تصویری یافت نشد"
                description="عبارت جستجو را تغییر دهید یا تصویر جدیدی آپلود کنید."
              />

              <template v-else>
                <div class="grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-5">
                  <div
                    v-for="file in files"
                    :key="file.url"
                    class="group relative aspect-square overflow-hidden rounded-xl border border-border bg-surface-subtle transition-all hover:border-accent"
                  >
                    <button
                      type="button"
                      class="h-full w-full"
                      @click="
                        emit('select', file.url);
                        emit('close');
                      "
                    >
                      <img
                        :src="file.url"
                        :alt="file.name"
                        loading="lazy"
                        decoding="async"
                        class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </button>

                    <button
                      type="button"
                      title="حذف فایل"
                      :disabled="deletingPath === file.relativePath"
                      class="absolute top-2 left-2 rounded-lg bg-shell-dark/75 p-1.5 text-shell-dark-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:bg-destructive"
                      @click.stop="handleDeleteFile(file)"
                    >
                      <Loader2 v-if="deletingPath === file.relativePath" class="h-3.5 w-3.5 animate-spin" />
                      <Trash2 v-else class="h-3.5 w-3.5" />
                    </button>

                    <div class="pointer-events-none absolute inset-x-0 bottom-0 bg-shell-dark/70 px-2 py-1 text-[10px] text-shell-dark-foreground opacity-0 transition-opacity group-hover:opacity-100">
                      <p dir="ltr" class="truncate">{{ file.name }}</p>
                      <p>{{ formatKb(file.sizeBytes) }}</p>
                    </div>
                  </div>
                </div>

                <UiAppPagination
                  :current-page="page"
                  :total-pages="totalPages"
                  @change="loadMedia($event)"
                />
              </template>
            </div>

            <div v-else>
              <h3 class="mb-4 text-base font-bold text-primary">آپلود و بهینه‌سازی خودکار تصویر</h3>

              <div
                class="rounded-2xl border-2 border-dashed p-8 text-center transition-colors"
                :class="
                  isDragging
                    ? 'border-accent bg-accent/10'
                    : 'border-border bg-surface-subtle/40'
                "
                @dragover.prevent="isDragging = true"
                @dragleave.prevent="isDragging = false"
                @drop.prevent="handleDrop"
              >
                <input
                  id="media-upload-input"
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  class="hidden"
                  @change="handleFileSelect"
                />

                <label
                  v-if="!previewUrl"
                  for="media-upload-input"
                  class="flex cursor-pointer flex-col items-center justify-center gap-2"
                >
                  <UploadCloud class="h-12 w-12 text-muted-foreground" />
                  <span class="text-sm font-bold text-primary">تصویر را بکشید و رها کنید یا کلیک نمایید</span>
                  <span class="text-xs text-muted-foreground">
                    تبدیل خودکار به WebP بهینه (حداکثر ۱۰ مگابایت • JPG, PNG, GIF, WebP)
                  </span>
                </label>

                <div v-else class="flex flex-col items-center gap-4">
                  <img :src="previewUrl" alt="پیش‌نمایش" class="max-h-56 rounded-xl border border-border shadow-card" />
                  <div class="flex items-center gap-3">
                    <button
                      type="button"
                      :disabled="isUploading"
                      class="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-60"
                      @click="handleUpload"
                    >
                      <Loader2 v-if="isUploading" class="h-4 w-4 animate-spin" />
                      <span>{{ isUploading ? 'در حال پردازش و آپلود...' : 'آپلود و انتخاب' }}</span>
                    </button>
                    <button
                      type="button"
                      :disabled="isUploading"
                      class="rounded-xl bg-destructive px-4 py-2.5 text-sm font-bold text-primary-foreground"
                      @click="clearSelection"
                    >
                      لغو
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
