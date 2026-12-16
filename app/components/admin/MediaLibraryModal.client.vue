<script setup lang="ts">
import { Library, Loader2, Search, Trash2, UploadCloud, X } from 'lucide-vue-next';
import type { MediaFileDto } from '~/domain/media';

const props = withDefaults(
  defineProps<{
    isOpen: boolean;
    files: readonly MediaFileDto[];
    page: number;
    totalPages: number;
    searchQuery: string;
    unusedOnly?: boolean;
    isLoading: boolean;
    errorMessage: string | null;
    isUploading: boolean;
    deletingPath: string | null;
  }>(),
  {
    unusedOnly: false,
  },
);

const emit = defineEmits<{
  close: [];
  select: [url: string];
  'update:searchQuery': [value: string];
  'update:unusedOnly': [value: boolean];
  pageChange: [page: number];
  retry: [];
  upload: [file: File];
  deleteFile: [file: MediaFileDto];
}>();

const activeTab = ref<'library' | 'upload'>('library');
const selectedFile = ref<File | null>(null);
const previewUrl = ref<string | null>(null);
const isDragging = ref(false);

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

function handleUpload(): void {
  if (!selectedFile.value || props.isUploading) return;
  emit('upload', selectedFile.value);
}

function formatKb(bytes: number): string {
  return `${toPersianDigits(Math.max(1, Math.round(bytes / 1024)))} KB`;
}

watch(
  () => props.isOpen,
  (open) => {
    if (open) {
      activeTab.value = 'library';
    } else {
      clearSelection();
    }
  },
);

onBeforeUnmount(() => {
  clearSelection();
});
</script>

<template>
  <UiAppModal
    :is-open="isOpen"
    title="کتابخانه رسانه"
    max-width="max-w-5xl"
    panel-class="flex h-[85vh] flex-col"
    @close="emit('close')"
  >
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
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="relative w-full max-w-sm">
              <Search class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                :value="searchQuery"
                type="text"
                placeholder="جستجو در نام فایل..."
                class="h-10 w-full rounded-xl border border-input-border bg-surface-subtle pr-3 pl-16 text-xs text-foreground outline-none focus:border-primary"
                @input="emit('update:searchQuery', ($event.target as HTMLInputElement).value)"
              >
              <button
                v-if="searchQuery"
                type="button"
                aria-label="پاک کردن جستجو"
                class="absolute top-1/2 left-8 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:text-destructive"
                @click="emit('update:searchQuery', '')"
              >
                <X class="h-3.5 w-3.5" />
              </button>
            </div>

            <div class="flex rounded-xl bg-surface-subtle p-1 text-xs font-bold">
              <button
                type="button"
                class="rounded-lg px-3 py-1.5 transition-colors"
                :class="!unusedOnly ? 'bg-surface text-primary shadow-card' : 'text-muted-foreground'"
                @click="emit('update:unusedOnly', false)"
              >
                همه تصاویر
              </button>
              <button
                type="button"
                class="rounded-lg px-3 py-1.5 transition-colors"
                :class="unusedOnly ? 'bg-surface text-primary shadow-card' : 'text-muted-foreground'"
                @click="emit('update:unusedOnly', true)"
              >
                بلااستفاده
              </button>
            </div>
          </div>

          <div v-if="isLoading" class="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-5">
            <div v-for="i in 10" :key="i" class="aspect-square animate-pulse rounded-xl bg-muted" />
          </div>

          <UiAppErrorState
            v-else-if="errorMessage"
            :message="errorMessage"
            @retry="emit('retry')"
          />

          <UiAppEmptyState
            v-else-if="files.length === 0"
            title="تصویری یافت نشد"
            description="عبارت جستجو را تغییر دهید یا تصویر جدیدی آپلود کنید."
          >
            <template v-if="searchQuery || unusedOnly" #action>
              <button
                type="button"
                class="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
                @click="
                  emit('update:searchQuery', '');
                  emit('update:unusedOnly', false);
                "
              >
                نمایش همه تصاویر
              </button>
            </template>
          </UiAppEmptyState>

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
                  <UiAppImage
                    :src="file.url"
                    :alt="file.name"
                    img-class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </button>

                <span
                  v-if="file.isUsed === false"
                  class="pointer-events-none absolute top-2 right-2 rounded-md border border-warning-border bg-warning-surface/95 px-1.5 py-0.5 text-[10px] font-bold text-warning shadow-card"
                >
                  بلااستفاده
                </span>

                <button
                  type="button"
                  title="حذف فایل"
                  :disabled="deletingPath === file.relativePath"
                  class="absolute top-2 left-2 rounded-lg bg-surface/90 p-1.5 text-destructive shadow-card transition-colors hover:bg-destructive hover:text-primary-foreground"
                  @click.stop="emit('deleteFile', file)"
                >
                  <Loader2 v-if="deletingPath === file.relativePath" class="h-3.5 w-3.5 animate-spin" />
                  <Trash2 v-else class="h-3.5 w-3.5" />
                </button>

                <div class="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-shell-dark/80 px-2 py-1 text-[10px] text-shell-dark-foreground">
                  <span dir="ltr" class="min-w-0 truncate">{{ file.name }}</span>
                  <span class="shrink-0 tabular-nums opacity-85">{{ formatKb(file.sizeBytes) }}</span>
                </div>
              </div>
            </div>

            <UiAppPagination
              :current-page="page"
              :total-pages="totalPages"
              @change="emit('pageChange', $event)"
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
            >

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
              <img :src="previewUrl" alt="پیش‌نمایش" class="max-h-56 rounded-xl border border-border shadow-card">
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
  </UiAppModal>
</template>
