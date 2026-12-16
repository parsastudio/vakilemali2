<script setup lang="ts">
import { Edit2, Eraser, Link2, Loader2, Plus, Save, Tag } from 'lucide-vue-next';
import type { CtaConfig, ResolvedCtaCopy } from '~/domain/cta';
import type { AdminTermItemDto } from '~/domain/termAdmin';

const props = defineProps<{
  selectedTerm: AdminTermItemDto | null;
  name: string;
  slug: string;
  parentId: number | null;
  ctaConfig: CtaConfig | null;
  resolvedCtaPreview: ResolvedCtaCopy;
  parentOptions: ReadonlyArray<{ id: number; name: string; depth: number }>;
  isSubmitting: boolean;
}>();

const emit = defineEmits<{
  'update:name': [value: string];
  'update:slug': [value: string];
  'update:parentId': [value: number | null];
  'update:ctaConfig': [value: CtaConfig | null];
  reset: [];
  submit: [];
}>();

const activeTab = ref<'details' | 'posts'>('details');

watch(
  () => props.selectedTerm?.id ?? null,
  () => {
    activeTab.value = 'details';
  },
);

const parentSelectOptions = computed<ReadonlyArray<{ value: number | ''; label: string }>>(() => [
  { value: '', label: '-- ریشه (بدون والد) --' },
  ...props.parentOptions.map((opt) => ({
    value: opt.id,
    label: `${'› '.repeat(opt.depth)}${opt.name}`,
  })),
]);

function handleParentChange(val: number | ''): void {
  emit('update:parentId', val === '' ? null : val);
}
</script>

<template>
  <div class="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
    <div class="flex items-center justify-between bg-primary px-5 py-4 text-primary-foreground">
      <h2 class="flex items-center gap-2 text-base font-bold">
        <Edit2 v-if="selectedTerm" class="h-4 w-4 text-accent" />
        <Plus v-else class="h-4 w-4 text-accent" />
        <span>{{ selectedTerm ? `ویرایش: ${selectedTerm.name}` : 'دسته‌بندی جدید' }}</span>
      </h2>

      <button
        v-if="selectedTerm"
        type="button"
        class="inline-flex items-center gap-1 rounded-lg bg-primary-light/30 px-3 py-1 text-xs font-bold hover:bg-primary-light/50"
        @click="emit('reset')"
      >
        <Eraser class="h-3.5 w-3.5" />
        <span>انصراف</span>
      </button>
    </div>

    <div
      v-if="selectedTerm"
      class="grid grid-cols-2 gap-1 border-b border-border bg-surface-subtle p-1.5 text-xs font-bold"
    >
      <button
        type="button"
        class="rounded-xl py-2 transition-colors"
        :class="
          activeTab === 'details'
            ? 'bg-surface text-primary shadow-card'
            : 'text-muted-foreground hover:text-foreground'
        "
        @click="activeTab = 'details'"
      >
        مشخصات و CTA
      </button>
      <button
        type="button"
        class="inline-flex items-center justify-center gap-1.5 rounded-xl py-2 transition-colors"
        :class="
          activeTab === 'posts'
            ? 'bg-surface text-primary shadow-card'
            : 'text-muted-foreground hover:text-foreground'
        "
        @click="activeTab = 'posts'"
      >
        <span>نوشته‌های متصل</span>
        <span class="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] tabular-nums text-primary">
          {{ toPersianDigits(selectedTerm.postCount) }}
        </span>
      </button>
    </div>

    <div class="p-5">
      <form
        v-if="!selectedTerm || activeTab === 'details'"
        class="space-y-4"
        @submit.prevent="emit('submit')"
      >
        <div class="space-y-1.5">
          <label class="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <Tag class="h-3.5 w-3.5 text-accent" />
            <span>عنوان دسته‌بندی</span>
          </label>
          <input
            :value="name"
            type="text"
            required
            :disabled="isSubmitting"
            placeholder="مثال: دعاوی چک"
            class="w-full rounded-xl border border-input-border bg-input-bg px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-primary"
            @input="emit('update:name', ($event.target as HTMLInputElement).value)"
          >
        </div>

        <div class="space-y-1.5">
          <label class="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <Link2 class="h-3.5 w-3.5 text-accent" />
            <span>نامک (Slug)</span>
          </label>
          <input
            :value="slug"
            type="text"
            dir="ltr"
            required
            :disabled="isSubmitting"
            placeholder="category-slug"
            class="w-full rounded-xl border border-input-border bg-input-bg px-3.5 py-2.5 text-left text-sm text-foreground outline-none focus:border-primary"
            @input="emit('update:slug', ($event.target as HTMLInputElement).value)"
          >
        </div>

        <div class="space-y-1.5">
          <label class="text-xs font-bold text-foreground">والد (Parent)</label>
          <UiAppSelect
            :model-value="parentId ?? ''"
            :options="parentSelectOptions"
            :disabled="isSubmitting"
            trigger-class="h-11 w-full rounded-xl border border-input-border bg-input-bg px-3.5 text-sm text-foreground"
            @update:model-value="handleParentChange"
          />
        </div>

        <AdminCtaConfigBox
          :model-value="ctaConfig"
          :resolved-preview="resolvedCtaPreview"
          ai-target-type="term"
          :ai-target-title="name || 'دسته‌بندی جدید'"
          :disabled="isSubmitting"
          heading="متن پیش‌فرض قیف تبدیل این دسته"
          @update:model-value="emit('update:ctaConfig', $event)"
        />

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

      <slot v-else name="postsManager" />
    </div>
  </div>
</template>
