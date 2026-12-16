<script setup lang="ts">
import { FileText } from 'lucide-vue-next';
import { getCategoryCtaCopy } from '~/core/ctaContent';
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

const copy = computed(() => props.ctaCopy ?? getCategoryCtaCopy(props.categorySlug));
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
        <CtaMessengerActions
          :phone-number="phoneNumber"
          :eitaa-id="eitaaId"
          placement="article_sidebar"
          layout="grid-compact"
          eitaa-label="ایتا"
          whatsapp-label="واتساپ"
          @track-cta="(channel, placement) => emit('trackCta', channel, placement)"
        />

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
        <CtaPhoneRevealButton
          :phone-number="phoneNumber"
          placement="article_sidebar"
          label="شماره رزرو وقت دفتر (ساعات اداری)"
          note="صرفاً جهت هماهنگی وقت مشاوره"
          compact
          @track-cta="(channel, placement) => emit('trackCta', channel, placement)"
          @track-intent="(action, placement) => emit('trackIntent', action, placement)"
        />
      </div>
    </div>
  </aside>
</template>
