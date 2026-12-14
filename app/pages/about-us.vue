<script setup lang="ts">
import {
  Briefcase,
  CheckCircle2,
  ChevronLeft,
  FileText,
  Gavel,
  MapPin,
  Phone,
  PhoneCall,
  Users,
} from 'lucide-vue-next';
import { buildLegalServiceJsonLd } from '~/core/schemaOrg';

const config = useRuntimeConfig();
const analytics = useAnalytics();

useSeoMeta({
  title: 'درباره موسسه حقوقی وکیل مالی | به سرپرستی مرضیه توانگر',
  description:
    'موسسه حقوقی وکیل مالی با ۱۳ سال سابقه وکالت تخصصی مرضیه توانگر. با بیش از ۲۰۰۰ پرونده موفق در زمینه ملکی، چک، قراردادها و ارث.',
});

useHead(() => ({
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify(
        buildLegalServiceJsonLd({
          siteUrl: config.public.siteUrl,
          siteName: config.public.siteName,
          lawyerName: config.public.lawyerName,
          lawyerPhone: config.public.lawyerPhone,
        }),
      ),
    },
  ],
}));

const steps = [
  { num: '۰۱', title: 'بررسی مدارک', desc: 'تحلیل دقیق اسناد شما در جلسه اول مشاوره.' },
  { num: '۰۲', title: 'تدوین استراتژی', desc: 'انتخاب کوتاه‌ترین مسیر قانونی برای وصول حق.' },
  { num: '۰۳', title: 'اجرای عملیات', desc: 'ثبت دادخواست و دفاع قاطع در جلسات دادگاه.' },
];

const specialties = [
  { label: 'دعاوی چک و سفته', slug: 'chek-bargashi', icon: FileText },
  { label: 'دعاوی ملکی و ثبتی', slug: 'amlak', icon: Briefcase },
  { label: 'تنظیم قراردادهای تجاری', slug: 'gharardad', icon: Gavel },
  { label: 'انحصار وراثت و تقسیم ترکه', slug: 'ers', icon: Users },
];
</script>

<template>
  <div class="min-h-screen bg-background text-foreground">
    <section class="border-b border-border bg-surface py-14 lg:py-20">
      <div class="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
        <div class="order-2 lg:order-1 lg:col-span-7">
          <p class="mb-3 text-xs font-bold text-accent">
            عضو کانون وکلای دادگستری ایران از سال ۱۳۹۰
          </p>

          <h1 class="mb-5 text-3xl font-bold leading-snug text-primary md:text-5xl">
            درباره موسسه حقوقی {{ config.public.siteName }}
          </h1>

          <p class="mb-8 text-base leading-8 text-muted-foreground md:text-lg">
            ارائه راهکارهای حقوقی مستند و پیگیری تخصصی پرونده‌های مالی و ملکی تحت نظارت مستقیم
            <strong class="text-primary">{{ config.public.lawyerName }}</strong>
            (وکیل پایه یک دادگستری).
          </p>

          <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
            <a
              :href="`tel:${config.public.lawyerPhone}`"
              class="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-light"
              @click="analytics.trackCta('phone', 'about_hero')"
            >
              <PhoneCall class="h-4 w-4 text-accent" />
              <span>تماس مستقیم ({{ config.public.lawyerPhone }})</span>
            </a>

            <div class="inline-flex items-center gap-2 text-sm font-medium text-secondary">
              <CheckCircle2 class="h-4 w-4" />
              <span>+۹۵٪ موفقیت مستند در سامانه سنا</span>
            </div>
          </div>
        </div>

        <div class="order-1 mx-auto w-full max-w-sm lg:order-2 lg:col-span-5">
          <div class="overflow-hidden rounded-2xl border border-border bg-background p-3">
            <div class="aspect-[4/5] w-full overflow-hidden rounded-xl bg-surface-subtle">
              <UiAppImage
                src="/uploads/lawyer-full.jpg"
                :alt="`${config.public.lawyerName} - وکیل پایه یک دادگستری`"
                priority
                img-class="h-full w-full object-cover"
              />
            </div>
            <div class="mt-3 px-1 pb-1">
              <p class="text-base font-bold text-primary">{{ config.public.lawyerName }}</p>
              <p class="text-xs text-muted-foreground">وکیل پایه یک دادگستری • مدیر موسسه</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <div class="border-b border-border bg-surface-subtle/50">
      <div class="mx-auto grid max-w-6xl grid-cols-2 divide-x divide-x-reverse divide-border px-4 md:grid-cols-4">
        <div
          v-for="item in [
            { label: 'سابقه وکیل سرپرست', val: '۱۳ سال' },
            { label: 'تعداد پرونده', val: '+۲۰۰۰' },
            { label: 'نرخ موفقیت', val: '+۹۵٪' },
            { label: 'عضو کانون وکلا', val: 'از ۱۳۹۰' },
          ]"
          :key="item.label"
          class="py-6 text-center"
        >
          <div class="mb-1 text-2xl font-bold text-primary md:text-3xl">{{ item.val }}</div>
          <div class="text-xs text-muted-foreground md:text-sm">{{ item.label }}</div>
        </div>
      </div>
    </div>

    <div class="mx-auto max-w-6xl px-4 py-16 md:py-20">
      <div class="mb-20">
        <h2 class="mb-8 text-2xl font-bold text-primary md:text-3xl">
          روند پیگیری پرونده در دفتر وکیل مالی
        </h2>
        <div class="grid gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-3">
          <div
            v-for="step in steps"
            :key="step.num"
            class="bg-surface p-6 md:p-8"
          >
            <span class="mb-3 block text-sm font-bold tabular-nums text-accent">{{ step.num }}</span>
            <h3 class="mb-2 text-lg font-bold text-primary">{{ step.title }}</h3>
            <p class="text-sm leading-7 text-muted-foreground">{{ step.desc }}</p>
          </div>
        </div>
      </div>

      <div class="grid items-start gap-12 lg:grid-cols-2">
        <div>
          <h2 class="mb-4 text-2xl font-bold text-primary md:text-3xl">تمرکز ما بر تخصص است</h2>
          <p class="mb-8 text-justify text-sm leading-8 text-muted-foreground md:text-base">
            در موسسه وکیل مالی، تمرکز ما صرفاً بر پرونده‌هایی است که در آن‌ها تخصص و تجربه مستمر داریم (ملک، چک، قرارداد و ارث). این رویکرد سبب شده نرخ موفقیت پرونده‌ها به بیش از ۹۵ درصد برسد.
          </p>

          <div class="divide-y divide-border rounded-2xl border border-border bg-surface">
            <NuxtLink
              v-for="item in specialties"
              :key="item.slug"
              :to="`/articles?category=${item.slug}`"
              class="group flex items-center justify-between p-4 transition-colors hover:bg-surface-subtle/60"
            >
              <span class="flex items-center gap-3 text-sm font-bold text-primary">
                <component :is="item.icon" class="h-4 w-4 text-accent" />
                <span>{{ item.label }}</span>
              </span>
              <ChevronLeft class="h-4 w-4 text-muted-foreground transition-transform group-hover:-translate-x-1 group-hover:text-primary" />
            </NuxtLink>
          </div>
        </div>

        <div class="overflow-hidden rounded-2xl border border-border bg-surface">
          <div class="h-64 w-full bg-surface-subtle">
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d259.00305089569133!2d51.44937662468776!3d35.749075571971765!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3f8e040a5967f983%3A0x13f7ad187a22d3a5!2z2LPYp9iu2KrZhdin2YYg2b7Ysti02qnYp9mGINi02LHbjNi52KrbjA!5e1!3m2!1sfa!2sus!4v1765373414141!5m2!1sfa!2sus"
              class="h-full w-full border-0"
              loading="lazy"
              referrerpolicy="no-referrer-when-downgrade"
              title="موقعیت دفتر موسسه حقوقی وکیل مالی"
            />
          </div>

          <div class="space-y-4 p-6">
            <div class="flex items-start gap-3">
              <MapPin class="mt-1 h-4 w-4 shrink-0 text-accent" />
              <p class="text-sm leading-7 text-muted-foreground">
                تهران، خیابان شریعتی، خروجی همت، روبروی پارک کوروش، نبش پیروز، ساختمان شریعتی، طبقه همکف، واحد ۴
              </p>
            </div>

            <div class="flex items-center justify-between border-t border-border pt-4">
              <span class="text-xs text-muted-foreground">تلفن مستقیم دفتر</span>
              <a
                :href="`tel:${config.public.lawyerPhone}`"
                dir="ltr"
                class="inline-flex items-center gap-2 text-base font-bold text-primary hover:text-accent"
                @click="analytics.trackCta('phone', 'about_cta')"
              >
                <Phone class="h-4 w-4 text-accent" />
                <span class="tabular-nums">{{ config.public.lawyerPhone }}</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      <div class="mt-12">
        <CtaConsultationCta
          :phone-number="config.public.lawyerPhone"
          :eitaa-id="config.public.eitaaId"
          :lawyer-name="config.public.lawyerName"
          placement="about_cta"
          @track-cta="analytics.trackCta"
        />
      </div>
    </div>
  </div>
</template>
