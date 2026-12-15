<script setup lang="ts">
import { Phone } from 'lucide-vue-next';
import {
  buildEitaaHref,
  buildPhoneHref,
  buildWhatsappHref,
  formatPhoneDisplay,
  getCategoryCtaCopy,
} from '~/core/ctaContent';
import type { TocItem } from '~/core/htmlProcessor';
import type { CtaChannel, CtaPlacement } from '~/domain/analytics';

const props = withDefaults(
  defineProps<{
    tocItems: readonly TocItem[];
    phoneNumber: string;
    eitaaId: string;
    lawyerName: string;
    categorySlug?: string | null;
  }>(),
  {
    categorySlug: 'default',
  },
);

const emit = defineEmits<{
  trackCta: [channel: CtaChannel, placement: CtaPlacement];
}>();

const copy = computed(() => getCategoryCtaCopy(props.categorySlug));
const phoneHref = computed(() => buildPhoneHref(props.phoneNumber));
const eitaaHref = computed(() => buildEitaaHref(props.eitaaId));
const whatsappHref = computed(() => buildWhatsappHref(props.phoneNumber));
</script>

<template>
  <aside class="flex max-h-[calc(100vh-7rem)] flex-col gap-4">
    <BlogTableOfContents
      v-if="tocItems.length > 0"
      :items="tocItems"
      variant="sidebar"
      class="min-h-0 flex-1"
    />

    <div class="shrink-0 space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-card">
      <div class="flex items-center gap-3 border-b border-border pb-3">
        <div class="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-border bg-surface-subtle">
          <UiAppImage
            src="/lawyer-avatar.webp"
            :alt="lawyerName"
            img-class="h-full w-full object-cover"
          />
        </div>
        <div class="min-w-0">
          <p class="truncate text-sm font-bold text-primary">{{ lawyerName }}</p>
          <p class="text-[11px] text-muted-foreground">وکیل پایه یک دادگستری</p>
        </div>
      </div>

      <div class="space-y-1">
        <p class="text-sm font-bold leading-6 text-primary">{{ copy.floatingHook }}</p>
        <p class="text-xs leading-5 text-muted-foreground">
          برای بررسی مدارک و مشاوره مستقیم در ارتباط باشید.
        </p>
      </div>

      <div class="space-y-2">
        <a
          :href="phoneHref"
          class="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-light"
          @click="emit('trackCta', 'phone', 'article_cta')"
        >
          <Phone class="h-3.5 w-3.5 text-accent" />
          <span dir="ltr" class="tabular-nums">{{ formatPhoneDisplay(phoneNumber) }}</span>
        </a>

        <div class="grid grid-cols-2 gap-2">
          <a
            :href="eitaaHref"
            target="_blank"
            rel="noopener noreferrer"
            class="flex items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs font-bold text-primary transition-colors hover:border-primary"
            @click="emit('trackCta', 'eitaa', 'article_cta')"
          >
            <UiEitaaIcon class="h-3.5 w-3.5 text-accent" />
            <span>ایتا</span>
          </a>

          <a
            :href="whatsappHref"
            target="_blank"
            rel="noopener noreferrer"
            class="flex items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs font-bold text-primary transition-colors hover:border-primary"
            @click="emit('trackCta', 'whatsapp', 'article_cta')"
          >
            <UiWhatsappIcon class="h-3.5 w-3.5 text-secondary" />
            <span>واتساپ</span>
          </a>
        </div>
      </div>
    </div>
  </aside>
</template>
