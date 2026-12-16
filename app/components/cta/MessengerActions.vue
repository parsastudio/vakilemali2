<script setup lang="ts">
import { ArrowLeft } from 'lucide-vue-next';
import { buildEitaaHref, buildWhatsappHref } from '~/core/ctaContent';
import type { CtaChannel, CtaPlacement } from '~/domain/analytics';

const props = withDefaults(
  defineProps<{
    phoneNumber: string;
    eitaaId: string;
    placement: CtaPlacement;
    eitaaLabel?: string;
    whatsappLabel?: string;
    layout?: 'grid' | 'grid-compact' | 'inline' | 'inline-compact';
    tone?: 'primary-pair' | 'secondary-pair';
    showArrowOnEitaa?: boolean;
  }>(),
  {
    eitaaLabel: 'ارسال مدرک یا ویس در ایتا',
    whatsappLabel: 'ارسال در واتساپ',
    layout: 'grid',
    tone: 'primary-pair',
    showArrowOnEitaa: false,
  },
);

const emit = defineEmits<{
  trackCta: [channel: CtaChannel, placement: CtaPlacement];
}>();

const eitaaHref = computed(() => buildEitaaHref(props.eitaaId));
const whatsappHref = computed(() => buildWhatsappHref(props.phoneNumber));

const containerClass = computed(() => {
  if (props.layout === 'grid-compact') return 'grid grid-cols-2 gap-2';
  if (props.layout === 'inline') return 'flex flex-wrap items-center gap-2.5';
  if (props.layout === 'inline-compact') return 'flex shrink-0 items-center gap-1.5';
  return 'grid grid-cols-1 gap-2.5 sm:grid-cols-2';
});

const eitaaClass = computed(() => {
  const toneClass =
    props.tone === 'secondary-pair'
      ? 'border border-border bg-surface-subtle text-primary hover:border-primary'
      : 'bg-primary text-primary-foreground hover:bg-primary-light';

  if (props.layout === 'grid-compact') {
    return `inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-xs font-bold transition-colors ${toneClass}`;
  }
  if (props.layout === 'inline') {
    return `inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-xs font-bold transition-colors ${toneClass}`;
  }
  if (props.layout === 'inline-compact') {
    return `inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${toneClass}`;
  }
  return `inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition-colors ${toneClass}`;
});

const whatsappClass = computed(() => {
  const toneClass =
    props.tone === 'secondary-pair'
      ? 'border border-border bg-surface-subtle text-primary hover:border-primary'
      : 'border border-primary/35 bg-surface-subtle text-primary hover:border-primary';

  if (props.layout === 'grid-compact') {
    return `inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-xs font-bold transition-colors ${toneClass}`;
  }
  if (props.layout === 'inline') {
    return `inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-xs font-bold transition-colors ${toneClass}`;
  }
  if (props.layout === 'inline-compact') {
    return `inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-bold transition-colors ${toneClass}`;
  }
  return `inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition-colors ${toneClass}`;
});

const iconSizeClass = computed(() =>
  props.layout === 'grid-compact' || props.layout === 'inline-compact' ? 'h-3.5 w-3.5' : 'h-4 w-4',
);
</script>

<template>
  <div :class="containerClass">
    <a
      :href="eitaaHref"
      target="_blank"
      rel="noopener noreferrer"
      :class="eitaaClass"
      @click="emit('trackCta', 'eitaa', placement)"
    >
      <UiEitaaIcon :class="[iconSizeClass, 'text-accent']" />
      <span>{{ eitaaLabel }}</span>
      <ArrowLeft v-if="showArrowOnEitaa" class="h-3.5 w-3.5" />
    </a>

    <a
      :href="whatsappHref"
      target="_blank"
      rel="noopener noreferrer"
      :class="whatsappClass"
      @click="emit('trackCta', 'whatsapp', placement)"
    >
      <UiWhatsappIcon :class="[iconSizeClass, 'text-secondary']" />
      <span>{{ whatsappLabel }}</span>
    </a>

    <slot />
  </div>
</template>
