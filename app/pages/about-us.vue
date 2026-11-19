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
    <section class="relative overflow-hidden bg-primary py-16 text-primary-foreground lg:py-24">
      <div class="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16">
        <div class="order-2 text-center lg:order-1 lg:text-right">
          <div class="mb-6 inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/15 px-4 py-1.5 text-xs font-bold text-accent">
            <span class="h-2 w-2 rounded-full bg-accent" />
            <span>عضو کانون وکلا از سال ۱۳۹۰</span>
          </div>

          <h1 class="mb-6 text-3xl font-bold leading-tight md:text-5xl">
            موسسه حقوقی <span class="text-accent">{{ config.public.siteName }}</span>
          </h1>

          <p class="mb-8 text-base leading-relaxed text-primary-foreground/90 md:text-xl">
            ارائه راهکارهای حقوقی سریع و تضمینی در دعاوی مالی و ملکی تحت مدیریت مستقیم
            <strong class="border-b-2 border-accent pb-0.5">{{ config.public.lawyerName }}</strong>
            (وکیل پایه یک دادگستری، عضو کانون وکلای ایران).
          </p>

          <div class="flex flex-col justify-center gap-4 sm:flex-row lg:justify-start">
            <a
              :href="`tel:${config.public.lawyerPhone}`"
              class="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3.5 font-bold text-accent-foreground shadow-card transition-all hover:bg-accent-hover"
            >
              <PhoneCall class="h-5 w-5" />
              <span>تماس با مدیریت ({{ config.public.lawyerPhone }})</span>
            </a>

            <div class="inline-flex items-center justify-center gap-2 rounded-xl border border-primary-light/30 bg-primary-light/15 px-5 py-3.5 text-sm">
              <CheckCircle2 class="h-5 w-5 text-accent" />
              <span>+۹۵٪ موفقیت (آمار سامانه سنا)</span>
            </div>
          </div>
        </div>

        <div class="order-1 mx-auto w-full max-w-md lg:order-2">
          <div class="relative overflow-hidden rounded-3xl border-4 border-surface shadow-elevated">
            <img
              src="/uploads/lawyer-full.jpg"
              :alt="`${config.public.lawyerName} - وکیل پایه یک دادگستری`"
              class="h-auto w-full object-cover"
            />
            <div class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-shell-dark via-shell-dark/70 to-transparent p-6 pt-20 text-center text-shell-dark-foreground lg:text-right">
              <p class="text-xs font-bold text-accent">وکیل پایه یک دادگستری</p>
              <p class="mt-1 text-2xl font-bold">{{ config.public.lawyerName }}</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <div class="border-y border-border bg-surface">
      <div class="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-x-reverse divide-border px-4 md:grid-cols-4">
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
          <div class="text-xs font-medium text-muted-foreground md:text-sm">{{ item.label }}</div>
        </div>
      </div>
    </div>

    <div class="mx-auto max-w-6xl px-4 py-16 md:py-20">
      <div class="mb-20">
        <h2 class="mb-10 text-center text-2xl font-bold text-primary md:text-3xl">
          مسیر پرونده شما در وکیل مالی
        </h2>
        <div class="grid gap-6 md:grid-cols-3">
          <div
            v-for="step in steps"
            :key="step.num"
            class="relative overflow-hidden rounded-2xl border border-border bg-surface p-6 shadow-card transition-colors hover:border-accent"
          >
            <span class="pointer-events-none absolute top-2 left-4 text-5xl font-bold text-muted">
              {{ step.num }}
            </span>
            <h3 class="relative z-10 mb-3 text-lg font-bold text-foreground">{{ step.title }}</h3>
            <p class="relative z-10 text-sm leading-7 text-muted-foreground">{{ step.desc }}</p>
          </div>
        </div>
      </div>

      <div class="grid items-start gap-12 lg:grid-cols-2">
        <div>
          <h2 class="mb-4 text-2xl font-bold text-primary md:text-3xl">تمرکز ما بر تخصص است</h2>
          <p class="mb-8 text-justify text-sm leading-8 text-muted-foreground md:text-base">
            در موسسه وکیل مالی، تمرکز ما صرفاً بر پرونده‌هایی است که در آن‌ها تخصص مطلق داریم (ملک، چک، قرارداد و ارث). این استراتژی باعث شده تا نرخ موفقیت ما در این دعاوی به بیش از ۹۵ درصد برسد.
          </p>

          <div class="flex flex-col gap-3">
            <NuxtLink
              v-for="item in specialties"
              :key="item.slug"
              :to="`/articles?category=${item.slug}`"
              class="group flex items-center justify-between rounded-xl border border-border bg-surface p-4 shadow-card transition-all hover:border-accent"
            >
              <span class="flex items-center gap-3 text-sm font-bold text-foreground group-hover:text-accent">
                <component :is="item.icon" class="h-5 w-5 text-accent" />
                <span>{{ item.label }}</span>
              </span>
              <ChevronLeft class="h-5 w-5 text-muted-foreground transition-transform group-hover:-translate-x-1 group-hover:text-accent" />
            </NuxtLink>
          </div>
        </div>

        <div class="flex flex-col overflow-hidden rounded-3xl bg-primary p-2 text-primary-foreground shadow-elevated">
          <div class="h-64 w-full overflow-hidden rounded-2xl bg-surface-subtle">
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d259.00305089569133!2d51.44937662468776!3d35.749075571971765!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3f8e040a5967f983%3A0x13f7ad187a22d3a5!2z2LPYp9iu2KrZhdin2YYg2b7Ysti02qnYp9mGINi02LHbjNi52KrbjA!5e1!3m2!1sfa!2sus!4v1765373414141!5m2!1sfa!2sus"
              class="h-full w-full border-0"
              loading="lazy"
              referrerpolicy="no-referrer-when-downgrade"
              title="موقعیت دفتر موسسه حقوقی وکیل مالی"
            />
          </div>

          <div class="p-6">
            <div class="mb-5 flex items-start gap-3">
              <MapPin class="mt-1 h-5 w-5 shrink-0 text-accent" />
              <p class="text-sm leading-7 text-primary-foreground/90">
                تهران، خیابان شریعتی، خروجی همت، روبروی پارک کوروش، نبش پیروز، ساختمان شریعتی، طبقه همکف، واحد ۴
              </p>
            </div>

            <div class="flex items-center gap-3 border-t border-primary-light/25 pt-5">
              <div class="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <Phone class="h-5 w-5" />
              </div>
              <div>
                <p class="text-xs text-primary-foreground/70">شماره تماس مستقیم</p>
                <a
                  :href="`tel:${config.public.lawyerPhone}`"
                  dir="ltr"
                  class="text-lg font-bold text-primary-foreground hover:text-accent"
                >
                  {{ config.public.lawyerPhone }}
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="mt-14">
        <CtaConsultationCta
          :phone-number="config.public.lawyerPhone"
          :eitaa-id="config.public.eitaaId"
          :lawyer-name="config.public.lawyerName"
        />
      </div>
    </div>
  </div>
</template>
