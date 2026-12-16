<script setup lang="ts">
import { Phone } from 'lucide-vue-next';
import { buildPhoneHref, formatPhoneDisplay } from '~/core/ctaContent';
import type { CtaChannel, CtaIntentAction, CtaPlacement } from '~/domain/analytics';

const props = withDefaults(
  defineProps<{
    phoneNumber: string;
    placement: CtaPlacement;
    label?: string;
    note?: string;
    variant?: 'inline' | 'box' | 'pill' | 'dark';
    compact?: boolean;
  }>(),
  {
    label: 'تماس جهت رزرو وقت مشاوره (ساعات اداری)',
    note: '',
    variant: 'inline',
    compact: false,
  },
);

const emit = defineEmits<{
  trackCta: [channel: CtaChannel, placement: CtaPlacement];
  trackIntent: [action: CtaIntentAction, placement: CtaPlacement];
}>();

const isRevealed = ref(false);
const phoneHref = computed(() => buildPhoneHref(props.phoneNumber));
const formattedPhone = computed(() => formatPhoneDisplay(props.phoneNumber));

function reveal(): void {
  if (!isRevealed.value) {
    isRevealed.value = true;
    emit('trackIntent', 'phone_reveal', props.placement);
  }
}
</script>

<template>
  <button
    v-if="!isRevealed"
    type="button"
    :class="[
      'inline-flex items-center gap-1.5 font-bold transition-colors',
      variant === 'pill'
        ? 'rounded-lg border border-border bg-surface px-3.5 py-2 text-xs text-muted-foreground hover:border-primary hover:text-primary'
        : variant === 'dark'
          ? 'text-xs text-primary-foreground/80 hover:text-primary-foreground'
          : [
              compact ? 'text-[11px]' : 'text-xs',
              'text-muted-foreground hover:text-primary',
            ],
    ]"
    @click="reveal"
  >
    <Phone :class="[compact ? 'h-3 w-3' : 'h-3.5 w-3.5', 'text-accent']" />
    <span>{{ label }}</span>
  </button>

  <div
    v-else-if="variant === 'box' || variant === 'pill'"
    :class="
      variant === 'pill'
        ? 'flex w-full basis-full flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-xs'
        : 'space-y-1 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-center'
    "
  >
    <a
      :href="phoneHref"
      dir="ltr"
      :class="[
        'inline-flex items-center gap-1.5 font-bold tabular-nums text-primary hover:text-accent-text',
        variant === 'pill' ? 'text-xs' : 'text-sm',
      ]"
      @click="emit('trackCta', 'phone', placement)"
    >
      <Phone class="h-3.5 w-3.5 text-accent" />
      <span>{{ formattedPhone }}</span>
    </a>
    <p v-if="note" class="text-[11px] text-muted-foreground">
      {{ note }}
    </p>
  </div>

  <div v-else :class="note ? 'space-y-0.5' : 'inline-flex'">
    <a
      :href="phoneHref"
      dir="ltr"
      :class="[
        'inline-flex items-center font-bold tabular-nums transition-colors',
        compact ? 'gap-1.5 text-xs' : 'gap-2 text-sm',
        variant === 'dark' ? 'text-accent' : 'text-primary hover:text-accent-text',
      ]"
      @click="emit('trackCta', 'phone', placement)"
    >
      <Phone :class="[compact ? 'h-3 w-3' : 'h-3.5 w-3.5', 'text-accent']" />
      <span>{{ formattedPhone }}</span>
    </a>
    <p v-if="note" class="text-[10px] text-muted-foreground">
      {{ note }}
    </p>
  </div>
</template>
