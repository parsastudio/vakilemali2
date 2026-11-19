<script setup lang="ts">
import { Library, Loader2, UploadCloud, X } from 'lucide-vue-next';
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
const isLoading = ref(false);
const errorMessage = ref<string | null>(null);

const selectedFile = ref<File | null>(null);
const previewUrl = ref<string | null>(null);
const isUploading = ref(false);

async function loadMedia(): Promise<void> {
  isLoading.value = true;
  errorMessage.value = null;
  try {
    const res = await $fetch<MediaListResponseDto>('/api/admin/media');
    files.value = res.files;
  } catch {
    errorMessage.value = 'خطا در دریافت لیست رسانه‌ها.';
  } finally {
    isLoading.value = false;
  }
}

function handleFileSelect(e: Event): void {
  const target = e.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;

  selectedFile.value = file;
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value);
  }
  previewUrl.value = URL.createObjectURL(file);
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

    toast.success('تصویر با موفقیت بهینه‌سازی و آپلود شد.');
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

watch(
  () => props.isOpen,
  (open) => {
    if (open) {
      activeTab.value = 'library';
      loadMedia();
    } else {
      clearSelection();
    }
  },
);

onBeforeUnmount(() => {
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
        class="flex h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-elevated"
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
            <div v-if="activeTab === 'library'">
              <div v-if="isLoading" class="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-5">
                <div v-for="i in 10" :key="i" class="aspect-square animate-pulse rounded-xl bg-muted" />
              </div>

              <UiAppErrorState
                v-else-if="errorMessage"
                :message="errorMessage"
                @retry="loadMedia"
              />

              <UiAppEmptyState
                v-else-if="files.length === 0"
                title="تصویری یافت نشد"
                description="هنوز فایلی در کتابخانه رسانه آپلود نشده است."
              />

              <div v-else class="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-5">
                <button
                  v-for="file in files"
                  :key="file.url"
                  type="button"
                  class="group relative aspect-square overflow-hidden rounded-xl border border-border bg-surface-subtle transition-all hover:border-accent"
                  @click="
                    emit('select', file.url);
                    emit('close');
                  "
                >
                  <img
                    :src="file.url"
                    :alt="file.name"
                    loading="lazy"
                    class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </button>
              </div>
            </div>

            <div v-else>
              <h3 class="mb-4 text-base font-bold text-primary">آپلود و بهینه‌سازی تصویر جدید</h3>

              <div class="rounded-2xl border-2 border-dashed border-border bg-surface-subtle/40 p-8 text-center">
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
                  <span class="text-sm font-bold text-primary">برای انتخاب تصویر کلیک کنید</span>
                  <span class="text-xs text-muted-foreground">
                    فرمت‌های مجاز: JPG, PNG, GIF, WebP (حداکثر ۱۰ مگابایت)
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
