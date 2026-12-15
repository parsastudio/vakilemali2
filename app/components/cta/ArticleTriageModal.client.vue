<script setup lang="ts">
import {
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Loader2,
  Phone,
  Send,
  X,
} from 'lucide-vue-next';
import {
  buildEitaaHref,
  buildPhoneHref,
  buildWhatsappHref,
  formatPhoneDisplay,
} from '~/core/ctaContent';
import type { CtaChannel, CtaPlacement } from '~/domain/analytics';
import { CONTACT_SUBJECT_LABELS, type ContactSubject } from '~/domain/contact';
import type { ResolvedCtaCopy } from '~/domain/cta';

const props = defineProps<{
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
}>();

const name = ref('');
const phone = ref('');
const message = ref('');
const customSubject = ref<ContactSubject | null>(null);
const showPhoneNumber = ref(false);
const isCopiedTemplate = ref(false);

const activeSubject = computed(() => customSubject.value ?? props.defaultSubject);
const subjectOptions = (
  Object.entries(CONTACT_SUBJECT_LABELS) as Array<[ContactSubject, string]>
).map(([value, label]) => ({ value, label }));

const phoneHref = computed(() => buildPhoneHref(props.phoneNumber));
const eitaaHref = computed(() => buildEitaaHref(props.eitaaId));
const whatsappHref = computed(() =>
  buildWhatsappHref(props.phoneNumber, props.ctaCopy.whatsappText),
);

function handleClose(): void {
  showPhoneNumber.value = false;
  emit('close');
}

function handleSubmit(): void {
  if (props.isSubmitting) return;
  emit('submit', {
    name: name.value,
    phone: phone.value,
    subject: activeSubject.value,
    message: message.value,
  });
}

function handleResetNew(): void {
  name.value = '';
  phone.value = '';
  message.value = '';
  customSubject.value = null;
  emit('resetForm');
}

async function copyEitaaTemplate(): Promise<void> {
  if (!import.meta.client) return;
  await navigator.clipboard.writeText(props.ctaCopy.whatsappText);
  isCopiedTemplate.value = true;
  setTimeout(() => {
    isCopiedTemplate.value = false;
  }, 2000);
}

watch(
  () => props.isSuccess,
  (succeeded) => {
    if (succeeded) {
      name.value = '';
      phone.value = '';
      message.value = '';
      customSubject.value = null;
    }
  },
);
</script>

<template>
  <UiAppModal
    :is-open="isOpen"
    max-width="max-w-lg"
    panel-class="flex max-h-[90vh] flex-col"
    aria-label="ثبت رسمی خلاصه پرونده"
    @close="handleClose"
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
          @click="handleClose"
        >
          <X class="h-5 w-5" />
        </button>
      </div>
    </template>

    <div class="flex-1 space-y-5 overflow-y-auto p-5">
      <p class="rounded-xl border border-border bg-surface-subtle/70 px-3.5 py-2.5 text-xs leading-6 text-muted-foreground">
        {{ ctaCopy.scopeNote }}
      </p>

      <div
        v-if="isSuccess"
        class="flex flex-col items-center justify-center rounded-2xl border border-success-border bg-success-surface px-4 py-7 text-center"
      >
        <CheckCircle2 class="mb-3 h-11 w-11 text-success" />
        <h4 class="text-base font-bold text-primary">درخواست ارزیابی ثبت شد</h4>
        <p class="mt-1.5 text-xs leading-6 text-muted-foreground">
          {{ successMessage }}
        </p>
        <div class="mt-5 flex items-center gap-2.5">
          <button
            type="button"
            class="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
            @click="handleClose"
          >
            بستن و بازگشت به مقاله
          </button>
          <button
            type="button"
            class="rounded-xl border border-border bg-surface px-4 py-2 text-xs font-bold text-foreground"
            @click="handleResetNew"
          >
            ثبت مورد دیگر
          </button>
        </div>
      </div>

      <form v-else class="space-y-3.5" @submit.prevent="handleSubmit">
        <div
          v-if="errorMessage"
          role="alert"
          class="rounded-xl border border-destructive-border bg-destructive-surface p-3 text-xs font-bold text-destructive"
        >
          {{ errorMessage }}
        </div>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div class="space-y-1">
            <label for="triage-name" class="block text-xs font-bold text-primary">
              نام و نام خانوادگی *
            </label>
            <input
              id="triage-name"
              v-model="name"
              type="text"
              required
              :disabled="isSubmitting"
              placeholder="مثال: علی رضایی"
              class="h-11 w-full rounded-xl border border-input-border bg-input-bg px-3.5 text-sm text-foreground outline-none focus:border-primary"
            >
          </div>

          <div class="space-y-1">
            <label for="triage-phone" class="block text-xs font-bold text-primary">
              شماره تماس *
            </label>
            <input
              id="triage-phone"
              v-model="phone"
              type="tel"
              dir="ltr"
              required
              :disabled="isSubmitting"
              placeholder="09123456789"
              class="h-11 w-full rounded-xl border border-input-border bg-input-bg px-3.5 text-left text-sm text-foreground outline-none focus:border-primary"
            >
          </div>
        </div>

        <div class="space-y-1">
          <label for="triage-subject" class="block text-xs font-bold text-primary">
            حوزه پرونده
          </label>
          <UiAppSelect
            id="triage-subject"
            :model-value="activeSubject"
            :options="subjectOptions"
            :disabled="isSubmitting"
            trigger-class="h-11 w-full rounded-xl border border-input-border bg-input-bg px-3.5 text-sm text-foreground"
            @update:model-value="customSubject = $event"
          />
        </div>

        <div class="space-y-1">
          <label for="triage-message" class="block text-xs font-bold text-primary">
            شرح کوتاه موضوع و مدارک موجود *
          </label>
          <textarea
            id="triage-message"
            v-model="message"
            rows="3"
            required
            :disabled="isSubmitting"
            placeholder="در ۲ تا ۳ خط بنویسید چه مدرکی دارید (چک، قولنامه، ابلاغیه ثنا...) و موضوع پرونده چیست."
            class="w-full rounded-xl border border-input-border bg-input-bg p-3 text-sm leading-6 text-foreground outline-none focus:border-primary"
          />
        </div>

        <button
          type="submit"
          :disabled="isSubmitting"
          class="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-bold text-primary-foreground shadow-card transition-colors hover:bg-primary-light disabled:opacity-60"
        >
          <Loader2 v-if="isSubmitting" class="h-4 w-4 animate-spin" />
          <Send v-else class="h-4 w-4" />
          <span>{{ isSubmitting ? 'در حال ثبت...' : 'ثبت رسمی درخواست بررسی' }}</span>
        </button>
      </form>

      <div class="space-y-3 border-t border-border pt-4">
        <div class="flex items-center justify-between gap-2">
          <span class="flex items-center gap-1.5 text-xs font-bold text-primary">
            <FileText class="h-3.5 w-3.5 text-accent" />
            <span>ترجیح می‌دهید تصویر مدارک یا ویس بفرستید؟</span>
          </span>

          <button
            type="button"
            class="inline-flex items-center gap-1 rounded-lg bg-surface-subtle px-2.5 py-1 text-[11px] font-bold text-muted-foreground transition-colors hover:text-primary"
            @click="copyEitaaTemplate"
          >
            <Check v-if="isCopiedTemplate" class="h-3 w-3 text-success" />
            <Copy v-else class="h-3 w-3" />
            <span>{{ isCopiedTemplate ? 'قالب پیام کپی شد' : 'کپی قالب پیام' }}</span>
          </button>
        </div>

        <div class="grid grid-cols-2 gap-2.5">
          <a
            :href="eitaaHref"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-xs font-bold text-primary transition-colors hover:border-primary"
            @click="emit('trackCta', 'eitaa', placement)"
          >
            <UiEitaaIcon class="h-4 w-4 text-accent" />
            <span>ارسال مدرک در ایتا</span>
          </a>

          <a
            :href="whatsappHref"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-xs font-bold text-primary transition-colors hover:border-primary"
            @click="emit('trackCta', 'whatsapp', placement)"
          >
            <UiWhatsappIcon class="h-4 w-4 text-secondary" />
            <span>پیام در واتساپ</span>
          </a>
        </div>
      </div>

      <div class="border-t border-border pt-3 text-center">
        <button
          v-if="!showPhoneNumber"
          type="button"
          class="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground transition-colors hover:text-primary"
          @click="showPhoneNumber = true"
        >
          <Phone class="h-3.5 w-3.5 text-accent" />
          <span>هماهنگی تلفنی وقت مشاوره (ساعات اداری)</span>
        </button>

        <div v-else class="space-y-1 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5">
          <a
            :href="phoneHref"
            dir="ltr"
            class="inline-flex items-center gap-1.5 text-sm font-bold tabular-nums text-primary hover:text-accent-text"
            @click="emit('trackCta', 'phone', placement)"
          >
            <Phone class="h-3.5 w-3.5 text-accent" />
            <span>{{ formatPhoneDisplay(phoneNumber) }}</span>
          </a>
          <p class="text-[11px] text-muted-foreground">
            شنبه تا چهارشنبه ۹:۳۰ تا ۱۷:۳۰ — صرفاً جهت رزرو وقت مشاوره تخصصی (بدون مشاوره رایگان تلفنی)
          </p>
        </div>
      </div>
    </div>
  </UiAppModal>
</template>
