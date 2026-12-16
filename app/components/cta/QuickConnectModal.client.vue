<script setup lang="ts">
import { ArrowLeft, FileText, X } from 'lucide-vue-next';
import type { CtaChannel, CtaIntentAction, CtaPlacement } from '~/domain/analytics';
import type { ResolvedCtaCopy } from '~/domain/cta';

const props = withDefaults(
  defineProps<{
    isOpen: boolean;
    ctaCopy: ResolvedCtaCopy;
    articleTitle?: string | null;
    phoneNumber: string;
    eitaaId: string;
    lawyerName: string;
  }>(),
  {
    articleTitle: null,
  },
);

const emit = defineEmits<{
  close: [];
  trackCta: [channel: CtaChannel, placement: CtaPlacement];
  trackIntent: [action: CtaIntentAction, placement: CtaPlacement];
}>();

function handleClose(): void {
  emit('close');
}
</script>

<template>
  <UiAppModal
    :is-open="isOpen"
    max-width="max-w-md"
    aria-label="ارسال مدارک و ارتباط با دفتر"
    @close="handleClose"
  >
    <template #header>
      <div class="flex items-start justify-between gap-3 border-b border-border bg-surface-subtle px-5 py-4">
        <div class="flex min-w-0 items-center gap-3">
          <div class="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-border bg-surface">
            <UiAppImage
              src="/lawyer-avatar.webp"
              :alt="lawyerName"
              img-class="h-full w-full object-cover"
            />
          </div>
          <div class="min-w-0">
            <p class="truncate text-sm font-bold text-primary">{{ ctaCopy.hook }}</p>
            <p v-if="articleTitle" class="truncate text-[11px] text-muted-foreground">
              مطلب: {{ articleTitle }}
            </p>
            <p v-else class="truncate text-[11px] text-muted-foreground">
              {{ lawyerName }} • وکیل پایه یک دادگستری
            </p>
          </div>
        </div>

        <button
          type="button"
          aria-label="بستن"
          class="shrink-0 rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          @click="handleClose"
        >
          <X class="h-5 w-5" />
        </button>
      </div>
    </template>

    <div class="space-y-4 p-5">
      <p class="rounded-xl border border-border bg-surface-subtle/75 px-3.5 py-2.5 text-xs leading-6 text-muted-foreground">
        {{ ctaCopy.scopeNote }}
      </p>

      <CtaMessengerActions
        :phone-number="phoneNumber"
        :eitaa-id="eitaaId"
        placement="header"
        @track-cta="(channel, placement) => emit('trackCta', channel, placement)"
      />

      <NuxtLink
        to="/contact"
        class="flex w-full items-center justify-between rounded-xl border border-border bg-surface px-4 py-3 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
        @click="handleClose"
      >
        <span class="flex items-center gap-2">
          <FileText class="h-4 w-4 text-accent" />
          <span>ثبت رسمی شرح پرونده، نشانی و نقشه دفتر</span>
        </span>
        <ArrowLeft class="h-4 w-4 text-muted-foreground" />
      </NuxtLink>

      <div class="border-t border-border pt-3 text-center">
        <CtaPhoneRevealButton
          :phone-number="phoneNumber"
          placement="header"
          variant="box"
          label="شماره هماهنگی دفتر و رزرو وقت (ساعات اداری)"
          note="شنبه تا چهارشنبه ۹:۳۰ تا ۱۷:۳۰ — صرفاً جهت رزرو وقت مشاوره (بدون مشاوره رایگان تلفنی)"
          @track-cta="(channel, placement) => emit('trackCta', channel, placement)"
          @track-intent="(action, placement) => emit('trackIntent', action, placement)"
        />
      </div>
    </div>
  </UiAppModal>
</template>
