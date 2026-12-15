<script setup lang="ts">
import {
  CheckCircle2,
  Copy,
  Loader2,
  MapPin,
  Phone,
  Send,
} from 'lucide-vue-next';
import {
  buildEitaaHref,
  buildPhoneHref,
  buildWhatsappHref,
  formatPhoneDisplay,
  OFFICE_ADDRESS,
} from '~/core/ctaContent';
import { buildCanonicalUrl } from '~/core/routeUtils';
import {
  CONTACT_SUBJECT_LABELS,
  ContactSubjectSchema,
  type ContactSubject,
} from '~/domain/contact';

const config = useRuntimeConfig();
const route = useRoute();
const siteUrl = config.public.siteUrl.replace(/\/+$/, '');
const contactCanonical = buildCanonicalUrl(siteUrl, '/contact');
const contactTitle = 'تماس با ما و دریافت مشاوره حقوقی | وکیل مالی';
const contactDescription =
  'ارتباط مستقیم تلفنی، واتساپ، ایتا و ثبت درخواست مشاوره حقوقی تخصصی با مرضیه توانگر، وکیل پایه یک دادگستری در تهران.';
const contactOgImage = `${siteUrl}/lawyer-full.jpg`;

useSeoMeta({
  title: contactTitle,
  description: contactDescription,
  ogTitle: contactTitle,
  ogDescription: contactDescription,
  ogUrl: contactCanonical,
  ogSiteName: config.public.siteName,
  ogLocale: 'fa_IR',
  ogType: 'website',
  ogImage: contactOgImage,
  twitterCard: 'summary_large_image',
  twitterTitle: contactTitle,
  twitterDescription: contactDescription,
  twitterImage: contactOgImage,
});

useHead({
  link: [{ rel: 'canonical', href: contactCanonical }],
});

function resolveInitialSubject(raw: unknown): ContactSubject {
  const parsed = ContactSubjectSchema.safeParse(raw);
  return parsed.success ? parsed.data : 'other';
}

const form = reactive<{
  name: string;
  phone: string;
  subject: ContactSubject;
  message: string;
}>({
  name: '',
  phone: '',
  subject: resolveInitialSubject(route.query.subject),
  message: '',
});

watch(
  () => route.query.subject,
  (next) => {
    const parsed = ContactSubjectSchema.safeParse(next);
    if (parsed.success) {
      form.subject = parsed.data;
    }
  },
);

const isCopied = ref(false);
const inquiry = useContactInquiry();
const analytics = useAnalytics();
const whatsappHref = computed(() => buildWhatsappHref(config.public.lawyerPhone));
const subjectOptions = (Object.entries(CONTACT_SUBJECT_LABELS) as Array<[ContactSubject, string]>).map(
  ([value, label]) => ({ value, label }),
);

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
  <div class="min-h-screen bg-background py-12 md:py-16">
      <div class="mx-auto max-w-6xl px-4 sm:px-6">
        <header class="mb-8 border-b border-border pb-6 md:mb-10">
          <h1 class="text-3xl font-bold text-primary md:text-4xl">
            تماس با ما و درخواست مشاوره
          </h1>
          <p class="mt-2 text-sm leading-7 text-muted-foreground">
            برای طرح موضوع و بررسی مدارک، می‌توانید از راه‌های ارتباطی فوری یا فرم زیر استفاده کنید.
          </p>
        </header>

        <div class="mb-6 rounded-2xl border border-border bg-surface p-4 lg:hidden">
          <p class="mb-3 text-xs font-bold text-muted-foreground">ارتباط فوری بدون نیاز به تکمیل فرم:</p>
          <div class="grid grid-cols-3 gap-2">
            <a
              :href="buildPhoneHref(config.public.lawyerPhone)"
              class="flex items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2.5 text-xs font-bold text-primary-foreground"
              @click="analytics.trackCta('phone', 'contact_page')"
            >
              <Phone class="h-3.5 w-3.5 text-accent" />
              <span>تماس</span>
            </a>

            <a
              :href="whatsappHref"
              target="_blank"
              rel="noopener noreferrer"
              class="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-subtle px-3 py-2.5 text-xs font-bold text-primary"
              @click="analytics.trackCta('whatsapp', 'contact_page')"
            >
              <UiWhatsappIcon class="h-3.5 w-3.5 text-secondary" />
              <span>واتساپ</span>
            </a>

            <a
              :href="buildEitaaHref(config.public.eitaaId)"
              target="_blank"
              rel="noopener noreferrer"
              class="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-subtle px-3 py-2.5 text-xs font-bold text-primary"
              @click="analytics.trackCta('eitaa', 'contact_page')"
            >
              <UiEitaaIcon class="h-3.5 w-3.5 text-accent" />
              <span>ایتا</span>
            </a>
          </div>
        </div>

        <div class="grid items-start gap-8 lg:grid-cols-12">
          <div class="order-2 space-y-6 lg:order-1 lg:col-span-5">
            <div class="rounded-2xl border border-border bg-surface p-6">
              <h2 class="mb-4 text-sm font-bold text-muted-foreground">راه‌های ارتباطی مستقیم</h2>

              <div class="space-y-3">
                <a
                  :href="buildPhoneHref(config.public.lawyerPhone)"
                  class="flex items-center justify-between rounded-xl border border-border bg-surface-subtle px-4 py-3.5 transition-colors hover:border-primary"
                  @click="analytics.trackCta('phone', 'contact_page')"
                >
                  <span class="flex items-center gap-2.5 text-sm font-bold text-primary">
                    <Phone class="h-4 w-4 text-accent" />
                    <span>شماره هماهنگی دفتر</span>
                  </span>
                  <span dir="ltr" class="font-bold tabular-nums text-primary">{{ formatPhoneDisplay(config.public.lawyerPhone) }}</span>
                </a>

                <div class="grid grid-cols-2 gap-3">
                  <a
                    :href="whatsappHref"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-3 text-sm font-bold text-primary transition-colors hover:border-primary"
                    @click="analytics.trackCta('whatsapp', 'contact_page')"
                  >
                    <UiWhatsappIcon class="h-4 w-4 text-secondary" />
                    <span>واتساپ</span>
                  </a>

                  <a
                    :href="buildEitaaHref(config.public.eitaaId)"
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

              <UiOfficeMap height-class="h-52" title="نقشه دفتر وکیل مالی" />
            </div>
          </div>

          <div class="order-1 lg:order-2 lg:col-span-7">
            <div id="contact-form" class="rounded-2xl border border-border bg-surface p-6 md:p-10">
              <div class="mb-6 border-b border-border pb-4">
                <h2 class="text-xl font-bold text-primary md:text-2xl">
                  ثبت درخواست مشاوره
                </h2>
                <p class="mt-1.5 text-xs leading-6 text-muted-foreground">
                  اطلاعات شما کاملاً محرمانه می‌ماند و پس از ثبت درخواست، در ساعات کاری جهت هماهنگی با شما تماس گرفته می‌شود.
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
                  <UiAppSelect
                    id="contact-subject"
                    v-model="form.subject"
                    :options="subjectOptions"
                    :disabled="inquiry.isSubmitting.value"
                  />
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

                <p class="text-center text-[11px] text-muted-foreground">
                  ثبت درخواست در سایت به معنای تعهد مالی نیست؛ هماهنگی اولیه پیش از هر اقدام انجام می‌شود.
                </p>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
</template>
