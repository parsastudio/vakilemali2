<script setup lang="ts">
import { FileSearch } from 'lucide-vue-next';

withDefaults(
  defineProps<{
    title?: string;
    description?: string;
    actionLabel?: string;
  }>(),
  {
    title: 'موردی یافت نشد',
    description: 'در حال حاضر اطلاعاتی برای نمایش در این بخش وجود ندارد.',
    actionLabel: undefined,
  },
);

const emit = defineEmits<{
  action: [];
}>();
</script>

<template>
  <div class="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-surface px-6 py-14 text-center">
    <div class="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-subtle text-muted-foreground">
      <FileSearch class="h-7 w-7" />
    </div>
    <h3 class="text-lg font-bold text-foreground">{{ title }}</h3>
    <p class="mt-1.5 max-w-md text-sm text-muted-foreground">{{ description }}</p>
    <div v-if="$slots.action || actionLabel" class="mt-5">
      <slot name="action">
        <button
          v-if="actionLabel"
          type="button"
          class="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
          @click="emit('action')"
        >
          {{ actionLabel }}
        </button>
      </slot>
    </div>
  </div>
</template>
