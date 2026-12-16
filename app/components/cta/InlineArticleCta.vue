<script setup lang="ts">
import { FileSearch, FileText } from 'lucide-vue-next';
import type { CtaChannel, CtaPlacement } from '~/domain/analytics';
import type { ResolvedCtaCopy } from '~/domain/cta';

defineProps<{
  ctaCopy: ResolvedCtaCopy;
  phoneNumber: string;
  eitaaId: string;
}>();

const emit = defineEmits<{
  openTriage: [];
  trackCta: [channel: CtaChannel, placement: CtaPlacement];
}>();
</script>

<template>
  <aside
    aria-label="ارزیابی اولیه مدارک و وضعیت پرونده"
    class="my-8 rounded-xl border border-border border-r-2 border-r-accent bg-surface-subtle/75 p-4 sm:p-5"
  >
    <p class="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-accent-text">
      <FileSearch class="h-3.5 w-3.5" />
      <span>ارزیابی اولیه مدارک و مسیر قانونی</span>
    </p>

    <h3 class="text-[15px] font-bold leading-7 text-primary sm:text-base">
      {{ ctaCopy.inlineTitle }}
    </h3>

    <p class="mt-1 text-xs leading-6 text-muted-foreground sm:text-[13px]">
      {{ ctaCopy.inlineSub }}
    </p>

    <CtaMessengerActions
      :phone-number="phoneNumber"
      :eitaa-id="eitaaId"
      placement="article_inline"
      layout="inline"
      show-arrow-on-eitaa
      class="mt-4"
      @track-cta="(channel, placement) => emit('trackCta', channel, placement)"
    >
      <button
        type="button"
        class="inline-flex items-center gap-1.5 px-1.5 py-1 text-xs font-bold text-muted-foreground transition-colors hover:text-primary"
        @click="emit('openTriage')"
      >
        <FileText class="h-3.5 w-3.5 text-accent" />
        <span>یا ثبت رسمی فرم پرونده</span>
      </button>
    </CtaMessengerActions>
  </aside>
</template>
