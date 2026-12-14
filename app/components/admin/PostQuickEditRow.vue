<script setup lang="ts">
import { Check, Layers, Loader2, X, Zap } from 'lucide-vue-next';
import { POST_STATUS_OPTIONS } from '~/core/adminMeta';
import type { AdminPostListItemDto, AdminPostStatus, QuickEditPostInput } from '~/domain/postAdmin';
import type { TermPublicDto } from '~/domain/term';

const props = defineProps<{
  post: AdminPostListItemDto;
  categories: readonly TermPublicDto[];
  isSubmitting: boolean;
}>();

const emit = defineEmits<{
  cancel: [];
  save: [postId: number, payload: QuickEditPostInput];
}>();

const title = ref(props.post.title);
const slug = ref(props.post.slug);
const status = ref<AdminPostStatus>(props.post.status);
const selectedCategoryIds = ref<number[]>([...props.post.categoryIds]);

function toggleCategory(id: number): void {
  if (selectedCategoryIds.value.includes(id)) {
    selectedCategoryIds.value = selectedCategoryIds.value.filter((item) => item !== id);
  } else {
    selectedCategoryIds.value = [...selectedCategoryIds.value, id];
  }
}

function handleSave(): void {
  if (props.isSubmitting) return;
  emit('save', props.post.id, {
    title: title.value,
    slug: slug.value,
    status: status.value,
    categoryIds: selectedCategoryIds.value,
  });
}
</script>

<template>
  <form
    class="w-full border-y-2 border-primary bg-primary/5 p-5"
    @submit.prevent="handleSave"
  >
    <div class="mb-4 flex items-center justify-between">
      <h4 class="flex items-center gap-2 text-sm font-bold text-primary">
        <Zap class="h-4 w-4 text-accent" />
        <span>ویرایش سریع: {{ post.title }}</span>
      </h4>
      <button
        type="button"
        class="rounded-lg p-1 text-muted-foreground hover:text-destructive"
        @click="emit('cancel')"
      >
        <X class="h-5 w-5" />
      </button>
    </div>

    <div class="mb-4 grid grid-cols-1 gap-3 md:grid-cols-12">
      <div class="md:col-span-5">
        <label class="mb-1 block text-xs font-bold text-foreground">عنوان</label>
        <input
          v-model="title"
          type="text"
          required
          :disabled="isSubmitting"
          class="w-full rounded-xl border border-input-border bg-input-bg px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
        >
      </div>

      <div class="md:col-span-4">
        <label class="mb-1 block text-xs font-bold text-foreground">نامک (Slug)</label>
        <input
          v-model="slug"
          type="text"
          dir="ltr"
          required
          :disabled="isSubmitting"
          class="w-full rounded-xl border border-input-border bg-input-bg px-3 py-2 text-left text-sm text-foreground outline-none focus:border-primary"
        >
      </div>

      <div class="md:col-span-3">
        <label class="mb-1 block text-xs font-bold text-foreground">وضعیت</label>
        <select
          v-model="status"
          :disabled="isSubmitting"
          class="w-full rounded-xl border border-input-border bg-input-bg px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
        >
          <option v-for="opt in POST_STATUS_OPTIONS" :key="opt.value" :value="opt.value">
            {{ opt.label }}
          </option>
        </select>
      </div>
    </div>

    <div class="mb-4">
      <label class="mb-2 flex items-center gap-1.5 text-xs font-bold text-foreground">
        <Layers class="h-3.5 w-3.5 text-accent" />
        <span>دسته‌بندی‌ها</span>
      </label>
      <div class="flex max-h-36 flex-wrap gap-2 overflow-y-auto rounded-xl border border-border bg-surface p-3">
        <label
          v-for="cat in categories"
          :key="cat.id"
          class="inline-flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors"
          :class="
            selectedCategoryIds.includes(cat.id)
              ? 'border-primary bg-primary/10 text-primary font-bold'
              : 'border-border bg-surface-subtle text-foreground'
          "
        >
          <input
            type="checkbox"
            :checked="selectedCategoryIds.includes(cat.id)"
            class="h-4 w-4 accent-primary"
            @change="toggleCategory(cat.id)"
          >
          <span>{{ cat.name }}</span>
        </label>
      </div>
    </div>

    <div class="flex items-center justify-end gap-2 border-t border-border pt-3">
      <button
        type="button"
        :disabled="isSubmitting"
        class="rounded-xl border border-border bg-surface px-4 py-2 text-xs font-bold text-foreground hover:bg-surface-subtle"
        @click="emit('cancel')"
      >
        لغو
      </button>
      <button
        type="submit"
        :disabled="isSubmitting"
        class="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:bg-primary-light disabled:opacity-60"
      >
        <Loader2 v-if="isSubmitting" class="h-3.5 w-3.5 animate-spin" />
        <Check v-else class="h-3.5 w-3.5" />
        <span>ذخیره تغییرات</span>
      </button>
    </div>
  </form>
</template>
