<script setup lang="ts">
import { ArrowLeft, FileSearch } from 'lucide-vue-next';
import { buildEitaaHref } from '~/core/ctaContent';
import type { CtaChannel, CtaPlacement } from '~/domain/analytics';
import type { ResolvedCtaCopy } from '~/domain/cta';

const props = defineProps<{
  ctaCopy: ResolvedCtaCopy;
  eitaaId: string;
}>();

const emit = defineEmits<{
  openTriage: [];
  trackCta: [channel: CtaChannel, placement: CtaPlacement];
}>();

const eitaaHref = computed(() => buildEitaaHref(props.eitaaId));
</script>

<template>
  <aside
    aria-label="ارزیابی اولیه مدارک و وضعیت پرونده"
    class="my-8 rounded-xl border border-border border-r-2 border-r-accent bg-surface-subtle/75 p-4 sm:p-5"
  >
    <p class="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-accent-text">
      <FileSearch class="h-3.5 w-3.5" />
      <span>ارزیابی اولیه مسیر قانونی</span>
    </p>

    <h3 class="text-[15px] font-bold leading-7 text-primary sm:text-base">
      {{ ctaCopy.inlineTitle }}
    </h3>

    <p class="mt-1 text-xs leading-6 text-muted-foreground sm:text-[13px]">
      {{ ctaCopy.inlineSub }}
    </p>

    <div class="mt-4 flex flex-wrap items-center gap-3">
      <button
        type="button"
        class="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-light"
        @click="emit('openTriage')"
      >
        <span>ارسال شرح موضوع و مدارک</span>
        <ArrowLeft class="h-3.5 w-3.5" />
      </button>

      <a
        :href="eitaaHref"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center gap-1.5 text-xs font-bold text-accent-text transition-colors hover:text-primary"
        @click="emit('trackCta', 'eitaa', 'article_inline')"
      >
        <UiEitaaIcon class="h-3.5 w-3.5" />
        <span>یا ارسال مدارک در ایتا</span>
      </a>
    </div>
  </aside>
</template>
