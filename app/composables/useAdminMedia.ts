import type {
  MediaFileDto,
  MediaListResponseDto,
  MediaUploadResponseDto,
} from '~/domain/media';

export function useAdminMedia() {
  const toast = useAdminToast();
  const confirmDialog = useAdminConfirm();
  const { adminRequest } = useAdminApi();

  const files = ref<MediaFileDto[]>([]);
  const page = ref(1);
  const totalPages = ref(0);
  const searchQuery = ref('');
  const unusedOnly = ref(false);
  const isLoading = ref(false);
  const errorMessage = ref<string | null>(null);
  const isUploading = ref(false);
  const deletingPath = ref<string | null>(null);

  let searchTimer: ReturnType<typeof setTimeout> | null = null;

  async function loadMedia(targetPage = page.value): Promise<void> {
    isLoading.value = true;
    errorMessage.value = null;
    try {
      const res = await adminRequest<MediaListResponseDto>('/api/admin/media', {
        query: {
          page: targetPage,
          limit: 30,
          q: searchQuery.value.trim(),
          unusedOnly: unusedOnly.value,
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

  function setSearchQuery(next: string): void {
    searchQuery.value = next;
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      void loadMedia(1);
    }, 350);
  }

  function setUnusedOnly(next: boolean): void {
    unusedOnly.value = next;
    void loadMedia(1);
  }

  async function open(): Promise<void> {
    searchQuery.value = '';
    unusedOnly.value = false;
    await loadMedia(1);
  }

  async function uploadFile(file: File): Promise<string | null> {
    if (isUploading.value) return null;
    isUploading.value = true;
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await adminRequest<MediaUploadResponseDto>('/api/admin/media/upload', {
        method: 'POST',
        body: formData,
      });
      toast.success('تصویر با موفقیت بهینه‌سازی (WebP) و ذخیره شد.');
      return res.url;
    } catch (err: unknown) {
      toast.error(extractApiErrorMessage(err, 'خطا در آپلود تصویر.'));
      return null;
    } finally {
      isUploading.value = false;
    }
  }

  async function deleteFile(file: MediaFileDto, force = false): Promise<void> {
    if (deletingPath.value) return;
    if (!force) {
      const confirmed = await confirmDialog.ask({
        title: 'حذف تصویر',
        message: `آیا از حذف تصویر «${file.name}» اطمینان دارید؟`,
        confirmLabel: 'حذف تصویر',
        tone: 'danger',
      });
      if (!confirmed) return;
    }

    deletingPath.value = file.relativePath;
    try {
      const res = await adminRequest<{ message: string }>('/api/admin/media', {
        method: 'DELETE',
        body: { relativePath: file.relativePath, force },
      });
      toast.success(res.message);
      await loadMedia(page.value);
    } catch (err: unknown) {
      const fetchErr = err as { statusCode?: number; data?: { message?: string } };
      if (fetchErr?.statusCode === 409 && !force) {
        const msg = fetchErr?.data?.message || 'این تصویر در یک نوشته استفاده شده است.';
        const forceConfirmed = await confirmDialog.ask({
          title: 'تصویر در حال استفاده است',
          message: `${msg} آیا با وجود این مایل به حذف قطعی فایل هستید؟`,
          confirmLabel: 'حذف قطعی',
          tone: 'danger',
        });
        if (forceConfirmed) {
          deletingPath.value = null;
          await deleteFile(file, true);
          return;
        }
      } else {
        toast.error(extractApiErrorMessage(err, 'خطا در حذف تصویر.'));
      }
    } finally {
      deletingPath.value = null;
    }
  }

  onBeforeUnmount(() => {
    if (searchTimer) clearTimeout(searchTimer);
  });

  return {
    files: readonly(files),
    page: readonly(page),
    totalPages: readonly(totalPages),
    searchQuery: readonly(searchQuery),
    unusedOnly: readonly(unusedOnly),
    isLoading: readonly(isLoading),
    errorMessage: readonly(errorMessage),
    isUploading: readonly(isUploading),
    deletingPath: readonly(deletingPath),
    open,
    loadMedia,
    setSearchQuery,
    setUnusedOnly,
    uploadFile,
    deleteFile,
  };
}
