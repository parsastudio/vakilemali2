<script setup lang="ts">
import { useClipboard } from '@vueuse/core';
import {
  CheckCircle2,
  Copy,
  MapPin,
  Phone,
} from 'lucide-vue-next';
import {
  buildEitaaHref,
  buildPhoneHref,
  buildWhatsappHref,
  formatPhoneDisplay,
  OFFICE_ADDRESS,
} from '~/core/ctaContent';
import {
  ContactSubjectSchema,
  type ContactSubject,
} from '~/domain/contact';

const config = useRuntimeConfig();
const route = useRoute();

usePageSeo({
  title: 'تماس با ما و دریافت مشاوره حقوقی | وکیل مالی',
  description:
    'ارتباط مستقیم تلفنی، واتساپ، ایتا و ثبت درخواست مشاوره حقوقی تخصصی با مرضیه توانگر، وکیل پایه یک دادگستری در تهران.',
  pathname: '/contact',
});

function resolveInitialSubject(raw: unknown): ContactSubject {
  const parsed = ContactSubjectSchema.safeParse(raw);
  return parsed.success ? parsed.data : 'other';
}

const initialSubject = computed(() => resolveInitialSubject(route.query.subject));

const { copy: copyOfficeAddress, copied: isCopied } = useClipboard({ copiedDuring: 2000 });
const inquiry = useContactInquiry();
const analytics = useAnalytics();
const whatsappHref = computed(() => buildWhatsappHref(config.public.lawyerPhone));

async function handleSubmit(payload: {
  name: string;
  phone: string;
  subject: ContactSubject;
  message: string;
}): Promise<void> {
  await inquiry.submitInquiry(payload);
}

function copyAddress(): void {
  void copyOfficeAddress(OFFICE_ADDRESS);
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

                <CtaMessengerActions
                  :phone-number="config.public.lawyerPhone"
                  :eitaa-id="config.public.eitaaId"
                  placement="contact_page"
                  layout="grid-compact"
                  tone="secondary-pair"
                  eitaa-label="پیام‌رسان ایتا"
                  whatsapp-label="واتساپ"
                  @track-cta="analytics.trackCta"
                />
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

              <CtaInquiryForm
                id-prefix="contact"
                variant="page"
                :default-subject="initialSubject"
                :is-submitting="inquiry.isSubmitting.value"
                :is-success="inquiry.isSuccess.value"
                :success-message="inquiry.successMessage.value"
                :error-message="inquiry.errorMessage.value"
                @submit="handleSubmit"
                @reset-form="inquiry.reset"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
</template>
