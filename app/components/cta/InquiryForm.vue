<script setup lang="ts">
import { CheckCircle2, Loader2, Send } from 'lucide-vue-next';
import { CONTACT_SUBJECT_LABELS, type ContactSubject } from '~/domain/contact';

const props = withDefaults(
  defineProps<{
    idPrefix?: string;
    defaultSubject?: ContactSubject;
    initialMessage?: string;
    isSubmitting: boolean;
    isSuccess: boolean;
    successMessage: string;
    errorMessage: string | null;
    variant?: 'page' | 'modal';
  }>(),
  {
    idPrefix: 'inquiry',
    defaultSubject: 'other',
    initialMessage: '',
    variant: 'page',
  },
);

const emit = defineEmits<{
  submit: [payload: { name: string; phone: string; subject: ContactSubject; message: string }];
  formStart: [];
  resetForm: [];
  close: [];
}>();

const name = ref('');
const phone = ref('');
const message = ref(props.initialMessage);
const customSubject = ref<ContactSubject | null>(null);
const hasEmittedFormStart = ref(false);

function handleFormInteract(): void {
  if (!hasEmittedFormStart.value) {
    hasEmittedFormStart.value = true;
    emit('formStart');
  }
}

const activeSubject = computed(() => customSubject.value ?? props.defaultSubject);
const subjectOptions = (
  Object.entries(CONTACT_SUBJECT_LABELS) as Array<[ContactSubject, string]>
).map(([value, label]) => ({ value, label }));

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
  hasEmittedFormStart.value = false;
  emit('resetForm');
}
</script>

<template>
  <div
    v-if="isSuccess"
    :class="
      variant === 'modal'
        ? 'flex flex-col items-center justify-center rounded-2xl border border-success-border bg-success-surface px-4 py-7 text-center'
        : 'flex flex-col items-center justify-center py-10 text-center'
    "
  >
    <div
      v-if="variant === 'page'"
      class="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success-surface text-success"
    >
      <CheckCircle2 class="h-8 w-8" />
    </div>
    <CheckCircle2 v-else class="mb-3 h-11 w-11 text-success" />

    <h3
      :class="
        variant === 'modal'
          ? 'text-base font-bold text-primary'
          : 'mb-2 text-xl font-bold text-primary'
      "
    >
      {{ variant === 'modal' ? 'درخواست ارزیابی ثبت شد' : 'درخواست شما ثبت شد' }}
    </h3>

    <p
      :class="
        variant === 'modal'
          ? 'mt-1.5 text-xs leading-6 text-muted-foreground'
          : 'mb-6 max-w-sm text-sm leading-7 text-muted-foreground'
      "
    >
      {{ successMessage }}
    </p>

    <div v-if="variant === 'modal'" class="mt-5 flex items-center gap-2.5">
      <button
        type="button"
        class="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
        @click="emit('close')"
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

    <button
      v-else
      type="button"
      class="rounded-lg border border-border bg-surface-subtle px-5 py-2.5 text-sm font-bold text-primary hover:border-primary"
      @click="handleResetNew"
    >
      ارسال درخواست جدید
    </button>
  </div>

  <form
    v-else
    :class="variant === 'modal' ? 'space-y-3.5' : 'space-y-5'"
    @focusin="handleFormInteract"
    @input="handleFormInteract"
    @submit.prevent="handleSubmit"
  >
    <div
      v-if="errorMessage"
      role="alert"
      :class="
        variant === 'modal'
          ? 'rounded-xl border border-destructive-border bg-destructive-surface p-3 text-xs font-bold text-destructive'
          : 'rounded-xl border border-destructive-border bg-destructive-surface p-4 text-sm font-bold text-destructive'
      "
    >
      {{ errorMessage }}
    </div>

    <div :class="variant === 'modal' ? 'grid grid-cols-1 gap-3 sm:grid-cols-2' : 'grid gap-5 md:grid-cols-2'">
      <div :class="variant === 'modal' ? 'space-y-1' : 'space-y-2'">
        <label :for="`${idPrefix}-name`" class="block text-xs font-bold text-primary">
          نام و نام خانوادگی *
        </label>
        <input
          :id="`${idPrefix}-name`"
          v-model="name"
          type="text"
          required
          :disabled="isSubmitting"
          placeholder="مثال: رضا علوی"
          :class="[
            'w-full border border-input-border bg-input-bg text-sm text-foreground outline-none focus:border-primary',
            variant === 'modal' ? 'h-11 rounded-xl px-3.5' : 'h-12 rounded-lg px-4',
          ]"
        >
      </div>

      <div :class="variant === 'modal' ? 'space-y-1' : 'space-y-2'">
        <label :for="`${idPrefix}-phone`" class="block text-xs font-bold text-primary">
          شماره تماس *
        </label>
        <input
          :id="`${idPrefix}-phone`"
          v-model="phone"
          type="tel"
          dir="ltr"
          required
          :disabled="isSubmitting"
          placeholder="09123456789"
          :class="[
            'w-full border border-input-border bg-input-bg text-left text-sm text-foreground outline-none focus:border-primary',
            variant === 'modal' ? 'h-11 rounded-xl px-3.5' : 'h-12 rounded-lg px-4',
          ]"
        >
      </div>
    </div>

    <div :class="variant === 'modal' ? 'space-y-1' : 'space-y-2'">
      <label :for="`${idPrefix}-subject`" class="block text-xs font-bold text-primary">
        {{ variant === 'modal' ? 'حوزه پرونده' : 'موضوع پرونده' }}
      </label>
      <UiAppSelect
        :id="`${idPrefix}-subject`"
        :model-value="activeSubject"
        :options="subjectOptions"
        :disabled="isSubmitting"
        :trigger-class="
          variant === 'modal'
            ? 'h-11 w-full rounded-xl border border-input-border bg-input-bg px-3.5 text-sm text-foreground'
            : 'h-12 w-full rounded-lg border border-input-border bg-input-bg px-4 text-sm text-foreground'
        "
        @update:model-value="customSubject = $event"
      />
    </div>

    <div :class="variant === 'modal' ? 'space-y-1' : 'space-y-2'">
      <label :for="`${idPrefix}-message`" class="block text-xs font-bold text-primary">
        {{ variant === 'modal' ? 'شرح کوتاه موضوع و مدارک موجود *' : 'شرح مختصر موضوع *' }}
      </label>
      <textarea
        :id="`${idPrefix}-message`"
        v-model="message"
        :rows="variant === 'modal' ? 3 : 4"
        required
        :disabled="isSubmitting"
        :placeholder="
          variant === 'modal'
            ? 'در ۲ تا ۳ خط بنویسید چه مدرکی دارید (چک، قولنامه، ابلاغیه ثنا...) و موضوع پرونده چیست.'
            : 'توضیح کوتاهی درباره موضوع حقوقی خود بنویسید...'
        "
        :class="
          variant === 'modal'
            ? 'w-full rounded-xl border border-input-border bg-input-bg p-3 text-sm leading-6 text-foreground outline-none focus:border-primary'
            : 'w-full rounded-lg border border-input-border bg-input-bg p-4 text-sm text-foreground outline-none focus:border-primary'
        "
      />
    </div>

    <button
      type="submit"
      :disabled="isSubmitting"
      :class="[
        'flex w-full items-center justify-center gap-2 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-light disabled:opacity-60',
        variant === 'modal'
          ? 'h-11 rounded-xl bg-primary shadow-card'
          : 'h-13 rounded-lg bg-primary',
      ]"
    >
      <Loader2 v-if="isSubmitting" class="h-4 w-4 animate-spin" />
      <Send v-else class="h-4 w-4" />
      <span>
        {{
          isSubmitting
            ? 'در حال ثبت...'
            : variant === 'modal'
              ? 'ثبت رسمی درخواست بررسی'
              : 'ثبت درخواست مشاوره'
        }}
      </span>
    </button>

    <p v-if="variant === 'page'" class="text-center text-[11px] text-muted-foreground">
      ثبت درخواست در سایت به معنای تعهد مالی نیست؛ هماهنگی اولیه پیش از هر اقدام انجام می‌شود.
    </p>
  </form>
</template>
