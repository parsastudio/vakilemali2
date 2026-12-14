<script setup lang="ts">
import { OFFICE_MAP_EMBED_URL } from '~/core/ctaContent';

withDefaults(
  defineProps<{
    heightClass?: string;
    title?: string;
  }>(),
  {
    heightClass: 'h-64',
    title: 'موقعیت دفتر موسسه حقوقی وکیل مالی',
  },
);
</script>

<template>
  <div class="w-full bg-surface-subtle" :class="heightClass">
    <iframe
      :src="OFFICE_MAP_EMBED_URL"
      class="h-full w-full border-0"
      loading="lazy"
      referrerpolicy="no-referrer-when-downgrade"
      :title="title"
    />
  </div>
</template>
