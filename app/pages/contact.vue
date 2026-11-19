<script setup lang="ts">
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  Copy,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
  Star,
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
    <div class="min-h-screen bg-background pb-20">
      <section class="bg-primary pt-20 pb-28 text-center text-primary-foreground md:pt-28 md:pb-40">
        <div class="mx-auto flex max-w-4xl flex-col items-center px-4">
          <div class="mb-6 inline-flex items-center gap-2 rounded-full border border-primary-light/30 bg-primary-light/15 px-4 py-1.5 text-xs font-bold text-accent">
            <span>پذیرش وکالت تخصصی</span>
          </div>

          <h1 class="mb-5 text-3xl font-bold leading-snug md:text-5xl">
            گفتگو با <span class="text-accent">وکیل پایه یک</span> برای حل چالش‌های حقوقی
          </h1>

          <p class="mb-6 max-w-2xl text-sm leading-7 text-primary-foreground/85 md:text-lg">
            مسیر درست قانونی را از همان ابتدا انتخاب کنید. ما آماده‌ایم تا با بررسی دقیق پرونده، بهترین راهکار را ارائه دهیم.
          </p>

          <div class="flex flex-wrap items-center justify-center gap-4 text-xs text-primary-foreground/80">
            <span class="inline-flex items-center gap-1.5">
              <CheckCircle2 class="h-4 w-4 text-accent" />
              پاسخگویی سریع
            </span>
            <span class="inline-flex items-center gap-1.5">
              <ShieldCheck class="h-4 w-4 text-accent" />
              تضمین محرمانگی
            </span>
          </div>
        </div>
      </section>

      <div class="mx-auto -mt-20 max-w-6xl px-4 sm:px-6">
        <div class="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
          <div class="order-2 flex flex-col gap-5 lg:order-1 lg:col-span-5">
            <div class="rounded-3xl border border-border bg-surface p-6 shadow-elevated">
              <div class="mb-5 flex items-center gap-4">
                <div class="flex h-13 w-13 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Phone class="h-6 w-6" />
                </div>
                <div>
                  <h3 class="text-xs font-bold text-muted-foreground">شماره تماس مستقیم</h3>
                  <p dir="ltr" class="mt-0.5 text-2xl font-bold text-primary">{{ config.public.lawyerPhone }}</p>
                </div>
              </div>

              <a
                :href="`tel:${config.public.lawyerPhone}`"
                class="flex w-full items-center justify-between rounded-xl bg-primary p-4 text-sm font-bold text-primary-foreground transition-colors hover:bg-accent"
              >
                <span>تماس تلفنی فوری</span>
                <ChevronLeft class="h-5 w-5" />
              </a>
            </div>

            <a
              href="https://wa.me/989002450090"
              target="_blank"
              rel="noopener noreferrer"
              class="flex items-center gap-4 rounded-3xl bg-gradient-to-r from-cta-whatsapp-start to-cta-whatsapp-end p-5 text-accent-foreground shadow-elevated transition-transform hover:-translate-y-0.5"
            >
              <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-surface text-cta-whatsapp-end shadow-card">
                <MessageCircle class="h-7 w-7" />
              </div>
              <div class="flex flex-col">
                <span class="text-xs opacity-90">گفتگو در واتساپ</span>
                <span class="text-lg font-bold">ارسال پیام به وکیل</span>
                <span class="mt-1 text-[11px] opacity-90">پاسخگویی سریع و بررسی مدارک</span>
              </div>
              <ArrowLeft class="mr-auto h-5 w-5" />
            </a>

            <div class="overflow-hidden rounded-3xl border border-border bg-surface shadow-elevated">
              <div class="p-6">
                <div class="mb-3 flex items-center justify-between">
                  <div class="flex items-center gap-2">
                    <MapPin class="h-5 w-5 text-accent" />
                    <h3 class="text-base font-bold text-primary">آدرس دفتر</h3>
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

            <div class="flex items-center justify-between rounded-2xl border border-border bg-surface p-4 shadow-card">
              <div>
                <div class="mb-1 flex text-accent">
                  <Star v-for="i in 5" :key="i" class="h-3.5 w-3.5 fill-current" />
                </div>
                <span class="text-xs font-bold text-muted-foreground">رضایت موکلین</span>
              </div>
              <div class="text-left">
                <span class="block text-xl font-bold text-primary">۹۶٪</span>
                <span class="text-[11px] text-muted-foreground">نرخ موفقیت پرونده‌ها</span>
              </div>
            </div>
          </div>

          <div class="order-1 lg:order-2 lg:col-span-7">
            <div class="overflow-hidden rounded-3xl border border-border bg-surface p-6 shadow-elevated md:p-10">
              <div class="mb-8">
                <h2 class="mb-2 text-2xl font-bold text-primary md:text-3xl">
                  درخواست بررسی <span class="text-accent">تخصصی</span>
                </h2>
                <p class="text-sm leading-relaxed text-muted-foreground md:text-base">
                  لطفاً اطلاعات زیر را تکمیل کنید. کارشناسان حقوقی ما در کوتاه‌ترین زمان شرایط پرونده شما را بررسی و تماس خواهند گرفت.
                </p>
              </div>

              <div
                v-if="inquiry.isSuccess.value"
                class="flex flex-col items-center justify-center py-10 text-center"
              >
                <div class="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-success-surface text-success">
                  <CheckCircle2 class="h-10 w-10" />
                </div>
                <h3 class="mb-2 text-2xl font-bold text-primary">درخواست شما ثبت شد</h3>
                <p class="mb-8 max-w-sm text-sm leading-7 text-muted-foreground">
                  {{ inquiry.successMessage.value }}
                </p>
                <button
                  type="button"
                  class="rounded-xl bg-surface-subtle px-6 py-3 text-sm font-bold text-foreground hover:bg-muted"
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
                      class="h-12 w-full rounded-xl border border-input-border bg-surface-subtle/60 px-4 text-sm text-foreground outline-none focus:border-accent focus:bg-input-bg"
                    />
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
                      class="h-12 w-full rounded-xl border border-input-border bg-surface-subtle/60 px-4 text-left text-sm text-foreground outline-none focus:border-accent focus:bg-input-bg"
                    />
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
                    class="h-12 w-full rounded-xl border border-input-border bg-surface-subtle/60 px-4 text-sm text-foreground outline-none focus:border-accent focus:bg-input-bg"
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
                    placeholder="توضیح کوتاهی درباره مشکل حقوقی خود بنویسید..."
                    class="w-full rounded-xl border border-input-border bg-surface-subtle/60 p-4 text-sm text-foreground outline-none focus:border-accent focus:bg-input-bg"
                  />
                </div>

                <button
                  type="submit"
                  :disabled="inquiry.isSubmitting.value"
                  class="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-primary text-base font-bold text-primary-foreground shadow-card transition-colors hover:bg-primary-light disabled:opacity-60"
                >
                  <Loader2 v-if="inquiry.isSubmitting.value" class="h-5 w-5 animate-spin" />
                  <Send v-else class="h-5 w-5" />
                  <span>{{ inquiry.isSubmitting.value ? 'در حال ثبت درخواست...' : 'ثبت درخواست و دریافت مشاوره' }}</span>
                </button>

                <p class="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                  <ShieldCheck class="h-4 w-4" />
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
