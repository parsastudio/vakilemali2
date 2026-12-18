<script setup lang="ts">
import { ArrowLeft } from 'lucide-vue-next';
import { buildEitaaHref } from '~/core/ctaContent';
import type { CtaChannel, CtaIntentAction, CtaPlacement } from '~/domain/analytics';

withDefaults(
  defineProps<{
    phoneNumber: string;
    eitaaId: string;
    placement: CtaPlacement;
    eitaaLabel?: string;
    contactLabel?: string;
    phoneLabel?: string;
  }>(),
  {
    eitaaLabel: 'ارسال مدارک یا ویس در ایتا',
    contactLabel: 'ثبت رسمی شرح پرونده',
    phoneLabel: undefined,
  },
);

const emit = defineEmits<{
  trackCta: [channel: CtaChannel, placement: CtaPlacement];
  trackIntent: [action: CtaIntentAction, placement: CtaPlacement];
}>();
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
      <a
        :href="buildEitaaHref(eitaaId)"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-light"
        @click="emit('trackCta', 'eitaa', placement)"
      >
        <UiEitaaIcon class="h-4 w-4 text-accent" />
        <span>{{ eitaaLabel }}</span>
        <ArrowLeft class="h-4 w-4" />
      </a>

      <NuxtLink
        to="/contact"
        class="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface-subtle px-6 py-3.5 text-sm font-bold text-primary transition-colors hover:border-primary"
        @click="emit('trackIntent', 'contact_link_click', placement)"
      >
        <span>{{ contactLabel }}</span>
      </NuxtLink>
    </div>

    <div>
      <CtaPhoneRevealButton
        :phone-number="phoneNumber"
        :placement="placement"
        :label="phoneLabel"
        @track-cta="(channel, p) => emit('trackCta', channel, p)"
        @track-intent="(action, p) => emit('trackIntent', action, p)"
      />
    </div>
  </div>
</template>
