<script setup lang="ts">
import { ArrowLeft, FileSearch, FileText } from 'lucide-vue-next';
import { buildEitaaHref, buildWhatsappHref } from '~/core/ctaContent';
import type { CtaChannel, CtaPlacement } from '~/domain/analytics';
import type { ResolvedCtaCopy } from '~/domain/cta';

const props = defineProps<{
  ctaCopy: ResolvedCtaCopy;
  phoneNumber: string;
  eitaaId: string;
}>();

const emit = defineEmits<{
  openTriage: [];
  trackCta: [channel: CtaChannel, placement: CtaPlacement];
}>();

const eitaaHref = computed(() => buildEitaaHref(props.eitaaId));
const whatsappHref = computed(() =>
  buildWhatsappHref(props.phoneNumber, props.ctaCopy.whatsappText),
);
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

    <div class="mt-4 flex flex-wrap items-center gap-2.5">
      <a
        :href="eitaaHref"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-light"
        @click="emit('trackCta', 'eitaa', 'article_inline')"
      >
        <UiEitaaIcon class="h-4 w-4 text-accent" />
        <span>ارسال مدرک یا ویس در ایتا</span>
        <ArrowLeft class="h-3.5 w-3.5" />
      </a>

      <a
        :href="whatsappHref"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-primary/30 bg-surface px-4 text-xs font-bold text-primary transition-colors hover:border-primary"
        @click="emit('trackCta', 'whatsapp', 'article_inline')"
      >
        <UiWhatsappIcon class="h-4 w-4 text-secondary" />
        <span>ارسال در واتساپ</span>
      </a>

      <button
        type="button"
        class="inline-flex items-center gap-1.5 px-1.5 py-1 text-xs font-bold text-muted-foreground transition-colors hover:text-primary"
        @click="emit('openTriage')"
      >
        <FileText class="h-3.5 w-3.5 text-accent" />
        <span>یا ثبت رسمی فرم پرونده</span>
      </button>
    </div>
  </aside>
</template>
