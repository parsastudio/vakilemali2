<script setup lang="ts">
import { FileText, X } from 'lucide-vue-next';
import type { CtaChannel, CtaIntentAction, CtaPlacement } from '~/domain/analytics';
import type { ContactSubject } from '~/domain/contact';
import type { ResolvedCtaCopy } from '~/domain/cta';

defineProps<{
  isOpen: boolean;
  ctaCopy: ResolvedCtaCopy;
  defaultSubject: ContactSubject;
  articleTitle: string;
  phoneNumber: string;
  eitaaId: string;
  lawyerName: string;
  placement: CtaPlacement;
  isSubmitting: boolean;
  isSuccess: boolean;
  successMessage: string;
  errorMessage: string | null;
}>();

const emit = defineEmits<{
  close: [];
  submit: [payload: { name: string; phone: string; subject: ContactSubject; message: string }];
  resetForm: [];
  trackCta: [channel: CtaChannel, placement: CtaPlacement];
  trackIntent: [action: CtaIntentAction, placement: CtaPlacement];
}>();
</script>

<template>
  <UiAppModal
    :is-open="isOpen"
    max-width="max-w-lg"
    panel-class="flex max-h-[90vh] flex-col"
    aria-label="ثبت رسمی خلاصه پرونده"
    @close="emit('close')"
  >
    <template #header>
      <div class="flex items-start justify-between gap-3 border-b border-border bg-surface-subtle px-5 py-4">
        <div class="min-w-0 space-y-1">
          <p class="text-[11px] font-bold text-accent-text">ثبت رسمی درخواست • دفتر {{ lawyerName }}</p>
          <h3 class="truncate text-base font-bold text-primary sm:text-lg">
            ثبت خلاصه پرونده و هماهنگی تماس
          </h3>
          <p class="line-clamp-1 text-[11px] text-muted-foreground">
            موضوع: {{ ctaCopy.hook }} • {{ articleTitle }}
          </p>
        </div>

        <button
          type="button"
          aria-label="بستن"
          class="shrink-0 rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          @click="emit('close')"
        >
          <X class="h-5 w-5" />
        </button>
      </div>
    </template>

    <div class="flex-1 space-y-5 overflow-y-auto p-5">
      <p class="rounded-xl border border-border bg-surface-subtle/70 px-3.5 py-2.5 text-xs leading-6 text-muted-foreground">
        {{ ctaCopy.scopeNote }}
      </p>

      <CtaInquiryForm
        id-prefix="triage"
        variant="modal"
        :default-subject="defaultSubject"
        :is-submitting="isSubmitting"
        :is-success="isSuccess"
        :success-message="successMessage"
        :error-message="errorMessage"
        @submit="emit('submit', $event)"
        @reset-form="emit('resetForm')"
        @close="emit('close')"
      />

      <div class="space-y-3 border-t border-border pt-4">
        <p class="flex items-center gap-1.5 text-xs font-bold text-primary">
          <FileText class="h-3.5 w-3.5 text-accent" />
          <span>ترجیح می‌دهید تصویر مدارک یا ویس بفرستید؟</span>
        </p>

        <CtaMessengerActions
          :phone-number="phoneNumber"
          :eitaa-id="eitaaId"
          :placement="placement"
          layout="grid-compact"
          tone="secondary-pair"
          eitaa-label="ارسال مدرک در ایتا"
          whatsapp-label="پیام در واتساپ"
          @track-cta="(channel, p) => emit('trackCta', channel, p)"
        />
      </div>

      <div class="border-t border-border pt-3 text-center">
        <CtaPhoneRevealButton
          :phone-number="phoneNumber"
          :placement="placement"
          variant="box"
          label="هماهنگی تلفنی وقت مشاوره (ساعات اداری)"
          note="شنبه تا چهارشنبه ۹:۳۰ تا ۱۷:۳۰ — صرفاً جهت رزرو وقت مشاوره تخصصی (بدون مشاوره رایگان تلفنی)"
          @track-cta="(channel, p) => emit('trackCta', channel, p)"
          @track-intent="(action, p) => emit('trackIntent', action, p)"
        />
      </div>
    </div>
  </UiAppModal>
</template>
