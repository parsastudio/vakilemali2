<script setup lang="ts">
import { ExternalLink, Navigation } from 'lucide-vue-next';
import { OFFICE_MAP_EMBED_URL, OFFICE_MAP_LINKS } from '~/core/ctaContent';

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

const isLoaded = ref(false);
</script>

<template>
  <div class="w-full">
    <div class="relative w-full overflow-hidden bg-surface-subtle" :class="heightClass">
      <div
        v-if="!isLoaded"
        class="absolute inset-0 animate-pulse bg-muted/60"
      />
      <iframe
        :src="OFFICE_MAP_EMBED_URL"
        class="relative z-10 h-full w-full border-0"
        loading="lazy"
        referrerpolicy="no-referrer-when-downgrade"
        :title="title"
        @load="isLoaded = true"
      />
    </div>

    <div class="flex flex-wrap items-center gap-2 border-t border-border bg-surface-subtle/60 px-4 py-3">
      <span class="flex items-center gap-1 text-[11px] font-bold text-muted-foreground">
        <Navigation class="h-3.5 w-3.5 text-accent" />
        <span>مسیریابی:</span>
      </span>

      <a
        v-for="item in OFFICE_MAP_LINKS"
        :key="item.id"
        :href="item.href"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-bold text-primary transition-colors hover:border-primary"
      >
        <span>{{ item.label }}</span>
        <ExternalLink class="h-3 w-3 text-muted-foreground" />
      </a>
    </div>
  </div>
</template>
