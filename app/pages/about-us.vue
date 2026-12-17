<script setup lang="ts">
import {
  Briefcase,
  ChevronLeft,
  FileText,
  Gavel,
  MapPin,
  Phone,
  Users,
} from 'lucide-vue-next';
import {
  buildPhoneHref,
  formatPhoneDisplay,
  OFFICE_ADDRESS,
} from '~/core/ctaContent';
import { getPracticeYears } from '~/core/date';

const config = useRuntimeConfig();
const analytics = useAnalytics();
const practiceYears = getPracticeYears();

usePageSeo({
  title: 'درباره موسسه حقوقی وکیل مالی | به سرپرستی مرضیه توانگر',
  description: `موسسه حقوقی وکیل مالی با ${toPersianDigits(practiceYears)} سال سابقه وکالت تخصصی مرضیه توانگر در دعاوی ملکی، چک و سفته، قراردادها و انحصار وراثت.`,
  pathname: '/about-us',
  includeLegalServiceSchema: true,
});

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
          <p class="mb-3 text-xs font-bold text-accent-text">
            موسسه حقوقی تخصصی دعاوی مالی و ملکی
          </p>

          <h1 class="mb-5 text-3xl font-bold leading-snug text-primary md:text-5xl">
            درباره موسسه حقوقی {{ config.public.siteName }}
          </h1>

          <p class="mb-8 text-base leading-8 text-muted-foreground md:text-lg">
            ارائه راهکارهای حقوقی مستند و پیگیری تخصصی پرونده‌های مالی و ملکی تحت نظارت مستقیم
            <strong class="text-primary">{{ config.public.lawyerName }}</strong>،
            وکیل پایه یک دادگستری.
          </p>

          <CtaHeroActions
            :phone-number="config.public.lawyerPhone"
            :eitaa-id="config.public.eitaaId"
            placement="about_hero"
            eitaa-label="ارسال مدارک در ایتا"
            contact-label="ثبت درخواست بررسی پرونده"
            phone-label="هماهنگی تلفنی وقت مشاوره (ساعات اداری)"
            @track-cta="analytics.trackCta"
            @track-intent="analytics.trackCtaIntent"
          />
        </div>

        <div class="order-1 lg:order-2 lg:col-span-5">
          <UiLawyerPortraitCard
            :lawyer-name="config.public.lawyerName"
            subtitle="وکیل پایه یک دادگستری • مدیر موسسه"
          />
        </div>
      </div>
    </section>

    <HomePracticeStats variant="band" />

    <div class="mx-auto max-w-6xl px-4 py-16 md:py-20">
      <div class="grid items-start gap-12 lg:grid-cols-2">
        <div>
          <h2 class="mb-4 text-2xl font-bold text-primary md:text-3xl">تمرکز ما بر تخصص است</h2>
          <p class="mb-8 text-justify text-sm leading-8 text-muted-foreground md:text-base">
            در موسسه وکیل مالی، تمرکز ما صرفاً بر پرونده‌هایی است که در آن‌ها تخصص و تجربه مستمر داریم (ملک، چک، قرارداد و ارث).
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
          <UiOfficeMap height-class="h-64" />

          <div class="space-y-4 p-6">
            <div class="flex items-start gap-3">
              <MapPin class="mt-1 h-4 w-4 shrink-0 text-accent" />
              <p class="text-sm leading-7 text-muted-foreground">
                {{ OFFICE_ADDRESS }}
              </p>
            </div>

            <div class="flex items-center justify-between border-t border-border pt-4">
              <span class="text-xs text-muted-foreground">شماره هماهنگی دفتر</span>
              <a
                :href="buildPhoneHref(config.public.lawyerPhone)"
                dir="ltr"
                class="inline-flex items-center gap-2 text-base font-bold text-primary hover:text-accent-text"
                @click="analytics.trackCta('phone', 'about_cta')"
              >
                <Phone class="h-4 w-4 text-accent" />
                <span class="tabular-nums">{{ formatPhoneDisplay(config.public.lawyerPhone) }}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
