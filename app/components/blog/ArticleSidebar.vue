<script setup lang="ts">
import { FileText, Phone } from 'lucide-vue-next';
import {
  buildEitaaHref,
  buildPhoneHref,
  buildWhatsappHref,
  formatPhoneDisplay,
  getCategoryCtaCopy,
} from '~/core/ctaContent';
import type { TocItem } from '~/core/htmlProcessor';
import type { CtaChannel, CtaIntentAction, CtaPlacement } from '~/domain/analytics';
import type { ResolvedCtaCopy } from '~/domain/cta';

const props = withDefaults(
  defineProps<{
    tocItems: readonly TocItem[];
    phoneNumber: string;
    eitaaId: string;
    lawyerName: string;
    ctaCopy?: ResolvedCtaCopy;
    categorySlug?: string | null;
  }>(),
  {
    ctaCopy: undefined,
    categorySlug: 'default',
  },
);

const emit = defineEmits<{
  openTriage: [];
  trackCta: [channel: CtaChannel, placement: CtaPlacement];
  trackIntent: [action: CtaIntentAction, placement: CtaPlacement];
}>();

const showPhoneNumber = ref(false);

function revealPhone(): void {
  if (!showPhoneNumber.value) {
    showPhoneNumber.value = true;
    emit('trackIntent', 'phone_reveal', 'article_sidebar');
  }
}
const copy = computed(() => props.ctaCopy ?? getCategoryCtaCopy(props.categorySlug));
const phoneHref = computed(() => buildPhoneHref(props.phoneNumber));
const eitaaHref = computed(() => buildEitaaHref(props.eitaaId));
const whatsappHref = computed(() =>
  buildWhatsappHref(props.phoneNumber, copy.value.whatsappText),
);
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
        <p class="text-sm font-bold leading-6 text-primary">{{ copy.hook }}</p>
        <p class="text-xs leading-5 text-muted-foreground">
          ارسال عکس مدرک، ویس یا شرح کوتاه برای تشخیص مسیر پرونده.
        </p>
      </div>

      <div class="space-y-2">
        <div class="grid grid-cols-2 gap-2">
          <a
            :href="eitaaHref"
            target="_blank"
            rel="noopener noreferrer"
            class="flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2.5 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-light"
            @click="emit('trackCta', 'eitaa', 'article_sidebar')"
          >
            <UiEitaaIcon class="h-3.5 w-3.5 text-accent" />
            <span>ایتا</span>
          </a>

          <a
            :href="whatsappHref"
            target="_blank"
            rel="noopener noreferrer"
            class="flex items-center justify-center gap-1.5 rounded-lg border border-primary/35 bg-surface-subtle px-3 py-2.5 text-xs font-bold text-primary transition-colors hover:border-primary"
            @click="emit('trackCta', 'whatsapp', 'article_sidebar')"
          >
            <UiWhatsappIcon class="h-3.5 w-3.5 text-secondary" />
            <span>واتساپ</span>
          </a>
        </div>

        <button
          type="button"
          class="flex w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
          @click="emit('openTriage')"
        >
          <FileText class="h-3.5 w-3.5 text-accent" />
          <span>ثبت رسمی شرح پرونده (فرم)</span>
        </button>
      </div>

      <div class="border-t border-border pt-2.5 text-center">
        <button
          v-if="!showPhoneNumber"
          type="button"
          class="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground transition-colors hover:text-primary"
          @click="revealPhone"
        >
          <Phone class="h-3 w-3 text-accent" />
          <span>شماره رزرو وقت دفتر (ساعات اداری)</span>
        </button>

        <div v-else class="space-y-0.5">
          <a
            :href="phoneHref"
            dir="ltr"
            class="inline-flex items-center gap-1.5 text-xs font-bold tabular-nums text-primary hover:text-accent-text"
            @click="emit('trackCta', 'phone', 'article_sidebar')"
          >
            <Phone class="h-3 w-3 text-accent" />
            <span>{{ formatPhoneDisplay(phoneNumber) }}</span>
          </a>
          <p class="text-[10px] text-muted-foreground">صرفاً جهت هماهنگی وقت مشاوره</p>
        </div>
      </div>
    </div>
  </aside>
</template>
