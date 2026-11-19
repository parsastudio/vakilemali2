<script setup lang="ts">
import { Edit2, Eraser, Link2, Loader2, Plus, Save, Tag } from 'lucide-vue-next';
import type { AdminTermItemDto } from '~/domain/termAdmin';

defineProps<{
  selectedTerm: AdminTermItemDto | null;
  name: string;
  slug: string;
  parentId: number | null;
  parentOptions: ReadonlyArray<{ id: number; name: string; depth: number }>;
  isSubmitting: boolean;
}>();

const emit = defineEmits<{
  'update:name': [value: string];
  'update:slug': [value: string];
  'update:parentId': [value: number | null];
  reset: [];
  submit: [];
}>();

function handleParentChange(e: Event): void {
  const raw = (e.target as HTMLSelectElement).value;
  emit('update:parentId', raw ? Number(raw) : null);
}
</script>

<template>
  <div class="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
    <div class="flex items-center justify-between bg-primary px-5 py-4 text-primary-foreground">
      <h2 class="flex items-center gap-2 text-base font-bold">
        <Edit2 v-if="selectedTerm" class="h-4 w-4 text-accent" />
        <Plus v-else class="h-4 w-4 text-accent" />
        <span>{{ selectedTerm ? 'ویرایش دسته‌بندی' : 'دسته‌بندی جدید' }}</span>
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

    <div class="space-y-5 p-5">
      <form class="space-y-4" @submit.prevent="emit('submit')">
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
          />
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
            class="w-full rounded-xl border border-input-border bg-input-bg px-3.5 py-2.5 text-left font-mono text-sm text-foreground outline-none focus:border-primary"
            @input="emit('update:slug', ($event.target as HTMLInputElement).value)"
          />
        </div>

        <div class="space-y-1.5">
          <label class="text-xs font-bold text-foreground">والد (Parent)</label>
          <select
            :value="parentId ?? ''"
            :disabled="isSubmitting"
            class="w-full rounded-xl border border-input-border bg-input-bg px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-primary"
            @change="handleParentChange"
          >
            <option value="">-- ریشه (بدون والد) --</option>
            <option v-for="opt in parentOptions" :key="opt.id" :value="opt.id">
              {{ '› '.repeat(opt.depth) }}{{ opt.name }}
            </option>
          </select>
        </div>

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

      <AdminTermPostManager v-if="selectedTerm" :term-id="selectedTerm.id" />
    </div>
  </div>
</template>
