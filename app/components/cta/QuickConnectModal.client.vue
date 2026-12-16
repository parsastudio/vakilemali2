<script setup lang="ts">
import { ArrowLeft, FileText, Phone, X } from 'lucide-vue-next';
import {
  buildEitaaHref,
  buildPhoneHref,
  buildWhatsappHref,
  formatPhoneDisplay,
} from '~/core/ctaContent';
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

const showPhoneNumber = ref(false);

function revealPhone(): void {
  if (!showPhoneNumber.value) {
    showPhoneNumber.value = true;
    emit('trackIntent', 'phone_reveal', 'header');
  }
}

const eitaaHref = computed(() => buildEitaaHref(props.eitaaId));
const whatsappHref = computed(() =>
  buildWhatsappHref(props.phoneNumber, props.ctaCopy.whatsappText),
);
const phoneHref = computed(() => buildPhoneHref(props.phoneNumber));

function handleClose(): void {
  showPhoneNumber.value = false;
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

      <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <a
          :href="eitaaHref"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-light"
          @click="emit('trackCta', 'eitaa', 'header')"
        >
          <UiEitaaIcon class="h-4 w-4 text-accent" />
          <span>ارسال مدرک یا ویس در ایتا</span>
        </a>

        <a
          :href="whatsappHref"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center justify-center gap-2 rounded-xl border border-primary/35 bg-surface-subtle px-4 py-3 text-sm font-bold text-primary transition-colors hover:border-primary"
          @click="emit('trackCta', 'whatsapp', 'header')"
        >
          <UiWhatsappIcon class="h-4 w-4 text-secondary" />
          <span>ارسال در واتساپ</span>
        </a>
      </div>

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
        <button
          v-if="!showPhoneNumber"
          type="button"
          class="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground transition-colors hover:text-primary"
          @click="revealPhone"
        >
          <Phone class="h-3.5 w-3.5 text-accent" />
          <span>شماره هماهنگی دفتر و رزرو وقت (ساعات اداری)</span>
        </button>

        <div v-else class="space-y-1 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5">
          <a
            :href="phoneHref"
            dir="ltr"
            class="inline-flex items-center gap-1.5 text-sm font-bold tabular-nums text-primary hover:text-accent-text"
            @click="emit('trackCta', 'phone', 'header')"
          >
            <Phone class="h-3.5 w-3.5 text-accent" />
            <span>{{ formatPhoneDisplay(phoneNumber) }}</span>
          </a>
          <p class="text-[11px] text-muted-foreground">
            شنبه تا چهارشنبه ۹:۳۰ تا ۱۷:۳۰ — صرفاً جهت رزرو وقت مشاوره (بدون مشاوره رایگان تلفنی)
          </p>
        </div>
      </div>
    </div>
  </UiAppModal>
</template>
