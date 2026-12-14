<script setup lang="ts">
import {
  CheckCircle2,
  Copy,
  Loader2,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  ShieldCheck,
} from 'lucide-vue-next';
import { CONTACT_SUBJECT_LABELS, type ContactSubject } from '~/domain/contact';

const config = useRuntimeConfig();

useSeoMeta({
  title: 'تماس با ما و دریافت مشاوره حقوقی | وکیل مالی',
  description:
    'ارتباط مستقیم تلفنی، واتساپ، ایتا و ثبت درخواست مشاوره حقوقی تخصصی با مرضیه توانگر، وکیل پایه یک دادگستری در تهران.',
});

const OFFICE_ADDRESS =
  'تهران، خیابان شریعتی، خروجی همت، روبروی پارک کوروش، نبش پیروز، ساختمان شریعتی، طبقه همکف، واحد ۴';

const form = reactive<{
  name: string;
  phone: string;
  subject: ContactSubject;
  message: string;
}>({
  name: '',
  phone: '',
  subject: 'other',
  message: '',
});

const isCopied = ref(false);
const inquiry = useContactInquiry();
const analytics = useAnalytics();

const whatsappHref = computed(() => {
  const digits = config.public.lawyerPhone.replace(/\D/g, '');
  const e164 = digits.startsWith('0') ? `98${digits.slice(1)}` : digits;
  return `https://wa.me/${e164}`;
});

async function handleSubmit(): Promise<void> {
  const ok = await inquiry.submitInquiry({
    name: form.name,
    phone: form.phone,
    subject: form.subject,
    message: form.message,
  });
  if (ok) {
    form.name = '';
    form.phone = '';
    form.subject = 'other';
    form.message = '';
  }
}

async function copyAddress(): Promise<void> {
  if (!import.meta.client) return;
  await navigator.clipboard.writeText(OFFICE_ADDRESS);
  isCopied.value = true;
  setTimeout(() => {
    isCopied.value = false;
  }, 2000);
}
</script>

<template>
  <NuxtErrorBoundary>
    <div class="min-h-screen bg-background py-12 md:py-16">
      <div class="mx-auto max-w-6xl px-4 sm:px-6">
        <header class="mb-12 border-b border-border pb-8">
          <p class="mb-2 text-xs font-bold text-accent">ارتباط مستقیم با دفتر حقوقی</p>
          <h1 class="mb-3 text-3xl font-bold text-primary md:text-4xl">
            ثبت درخواست مشاوره و تماس با ما
          </h1>
          <p class="max-w-2xl text-sm leading-7 text-muted-foreground md:text-base">
            شرح پرونده خود را ارسال کنید تا پیش از هر اقدام قضایی، توسط {{ config.public.lawyerName }} بررسی شود.
          </p>
        </header>

        <div class="grid items-start gap-8 lg:grid-cols-12">
          <div class="order-2 space-y-6 lg:order-1 lg:col-span-5">
            <div class="rounded-2xl border border-border bg-surface p-6">
              <h2 class="mb-4 text-sm font-bold text-muted-foreground">راه‌های ارتباطی مستقیم</h2>

              <div class="space-y-3">
                <a
                  :href="`tel:${config.public.lawyerPhone}`"
                  class="flex items-center justify-between rounded-xl border border-border bg-surface-subtle px-4 py-3.5 transition-colors hover:border-primary"
                  @click="analytics.trackCta('phone', 'contact_page')"
                >
                  <span class="flex items-center gap-2.5 text-sm font-bold text-primary">
                    <Phone class="h-4 w-4 text-accent" />
                    <span>تلفن مستقیم دفتر</span>
                  </span>
                  <span dir="ltr" class="font-bold tabular-nums text-primary">{{ config.public.lawyerPhone }}</span>
                </a>

                <div class="grid grid-cols-2 gap-3">
                  <a
                    :href="whatsappHref"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-3 text-sm font-bold text-primary transition-colors hover:border-primary"
                    @click="analytics.trackCta('whatsapp', 'contact_page')"
                  >
                    <MessageSquare class="h-4 w-4 text-secondary" />
                    <span>واتساپ</span>
                  </a>

                  <a
                    :href="`https://eitaa.com/${config.public.eitaaId}`"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-3 text-sm font-bold text-primary transition-colors hover:border-primary"
                    @click="analytics.trackCta('eitaa', 'contact_page')"
                  >
                    <UiEitaaIcon class="h-4 w-4 text-accent" />
                    <span>پیام‌رسان ایتا</span>
                  </a>
                </div>
              </div>
            </div>

            <div class="overflow-hidden rounded-2xl border border-border bg-surface">
              <div class="p-6">
                <div class="mb-3 flex items-center justify-between">
                  <div class="flex items-center gap-2">
                    <MapPin class="h-4 w-4 text-accent" />
                    <h3 class="text-sm font-bold text-primary">نشانی دفتر تهران</h3>
                  </div>
                  <button
                    type="button"
                    class="inline-flex items-center gap-1.5 rounded-lg bg-surface-subtle px-3 py-1.5 text-xs font-bold text-muted-foreground transition-colors hover:text-primary"
                    @click="copyAddress"
                  >
                    <CheckCircle2 v-if="isCopied" class="h-3.5 w-3.5 text-success" />
                    <Copy v-else class="h-3.5 w-3.5" />
                    <span>{{ isCopied ? 'کپی شد' : 'کپی آدرس' }}</span>
                  </button>
                </div>
                <p class="text-sm leading-7 text-muted-foreground">{{ OFFICE_ADDRESS }}</p>
              </div>

              <div class="h-52 w-full bg-surface-subtle">
                <iframe
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d259.00305089569133!2d51.44937662468776!3d35.749075571971765!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3f8e040a5967f983%3A0x13f7ad187a22d3a5!2z2LPYp9iu2KrZhdin2YYg2b7Ysti02qnYp9mGINi02LHbjNi52KrbjA!5e1!3m2!1sfa!2sus!4v1765373414141!5m2!1sfa!2sus"
                  class="h-full w-full border-0"
                  loading="lazy"
                  referrerpolicy="no-referrer-when-downgrade"
                  title="نقشه دفتر وکیل مالی"
                />
              </div>
            </div>
          </div>

          <div class="order-1 lg:order-2 lg:col-span-7">
            <div class="rounded-2xl border border-border bg-surface p-6 md:p-10">
              <div class="mb-8 border-b border-border pb-5">
                <h2 class="mb-2 text-xl font-bold text-primary md:text-2xl">
                  فرم ثبت درخواست بررسی پرونده
                </h2>
                <p class="text-sm text-muted-foreground">
                  اطلاعات تماس و شرح کوتاه موضوع را ثبت نمایید؛ در اسرع وقت با شما تماس گرفته می‌شود.
                </p>
              </div>

              <div
                v-if="inquiry.isSuccess.value"
                class="flex flex-col items-center justify-center py-10 text-center"
              >
                <div class="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success-surface text-success">
                  <CheckCircle2 class="h-8 w-8" />
                </div>
                <h3 class="mb-2 text-xl font-bold text-primary">درخواست شما ثبت شد</h3>
                <p class="mb-6 max-w-sm text-sm leading-7 text-muted-foreground">
                  {{ inquiry.successMessage.value }}
                </p>
                <button
                  type="button"
                  class="rounded-lg border border-border bg-surface-subtle px-5 py-2.5 text-sm font-bold text-primary hover:border-primary"
                  @click="inquiry.reset"
                >
                  ارسال درخواست جدید
                </button>
              </div>

              <form v-else class="space-y-5" @submit.prevent="handleSubmit">
                <div
                  v-if="inquiry.errorMessage.value"
                  role="alert"
                  class="rounded-xl border border-destructive-border bg-destructive-surface p-4 text-sm font-bold text-destructive"
                >
                  {{ inquiry.errorMessage.value }}
                </div>

                <div class="grid gap-5 md:grid-cols-2">
                  <div class="space-y-2">
                    <label for="contact-name" class="block text-xs font-bold text-primary">
                      نام و نام خانوادگی *
                    </label>
                    <input
                      id="contact-name"
                      v-model="form.name"
                      type="text"
                      required
                      :disabled="inquiry.isSubmitting.value"
                      placeholder="مثال: رضا علوی"
                      class="h-12 w-full rounded-lg border border-input-border bg-input-bg px-4 text-sm text-foreground outline-none focus:border-primary"
                    >
                  </div>

                  <div class="space-y-2">
                    <label for="contact-phone" class="block text-xs font-bold text-primary">
                      شماره تماس *
                    </label>
                    <input
                      id="contact-phone"
                      v-model="form.phone"
                      type="tel"
                      dir="ltr"
                      required
                      :disabled="inquiry.isSubmitting.value"
                      placeholder="09123456789"
                      class="h-12 w-full rounded-lg border border-input-border bg-input-bg px-4 text-left text-sm text-foreground outline-none focus:border-primary"
                    >
                  </div>
                </div>

                <div class="space-y-2">
                  <label for="contact-subject" class="block text-xs font-bold text-primary">
                    موضوع پرونده
                  </label>
                  <select
                    id="contact-subject"
                    v-model="form.subject"
                    :disabled="inquiry.isSubmitting.value"
                    class="h-12 w-full rounded-lg border border-input-border bg-input-bg px-4 text-sm text-foreground outline-none focus:border-primary"
                  >
                    <option
                      v-for="(label, key) in CONTACT_SUBJECT_LABELS"
                      :key="key"
                      :value="key"
                    >
                      {{ label }}
                    </option>
                  </select>
                </div>

                <div class="space-y-2">
                  <label for="contact-message" class="block text-xs font-bold text-primary">
                    شرح مختصر موضوع *
                  </label>
                  <textarea
                    id="contact-message"
                    v-model="form.message"
                    rows="4"
                    required
                    :disabled="inquiry.isSubmitting.value"
                    placeholder="توضیح کوتاهی درباره موضوع حقوقی خود بنویسید..."
                    class="w-full rounded-lg border border-input-border bg-input-bg p-4 text-sm text-foreground outline-none focus:border-primary"
                  />
                </div>

                <button
                  type="submit"
                  :disabled="inquiry.isSubmitting.value"
                  class="flex h-13 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-light disabled:opacity-60"
                >
                  <Loader2 v-if="inquiry.isSubmitting.value" class="h-4 w-4 animate-spin" />
                  <Send v-else class="h-4 w-4" />
                  <span>{{ inquiry.isSubmitting.value ? 'در حال ثبت...' : 'ثبت درخواست مشاوره' }}</span>
                </button>

                <p class="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                  <ShieldCheck class="h-4 w-4 text-accent" />
                  <span>تمامی اطلاعات ارسالی تحت اصل محرمانگی وکیل و موکل محفوظ است.</span>
                </p>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>

    <template #error="{ clearError }">
      <div class="mx-auto max-w-3xl px-4 py-12">
        <UiAppErrorState @retry="clearError" />
      </div>
    </template>
  </NuxtErrorBoundary>
</template>
