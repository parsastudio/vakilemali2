<script setup lang="ts">
import { ImageOff } from 'lucide-vue-next';

const props = withDefaults(
  defineProps<{
    src: string | null | undefined;
    alt: string;
    priority?: boolean;
    imgClass?: string;
  }>(),
  {
    priority: false,
    imgClass: 'h-full w-full object-cover',
  },
);

const hasError = ref(false);

watch(
  () => props.src,
  () => {
    hasError.value = false;
  },
);
</script>

<template>
  <img
    v-if="src && !hasError"
    :src="src"
    :alt="alt"
    :loading="priority ? 'eager' : 'lazy'"
    :decoding="priority ? 'sync' : 'async'"
    :fetchpriority="priority ? 'high' : 'auto'"
    :class="imgClass"
    @error="hasError = true"
  />
  <div
    v-else
    class="flex h-full w-full items-center justify-center bg-surface-subtle text-muted-foreground"
  >
    <ImageOff class="h-8 w-8 opacity-40" />
  </div>
</template>
