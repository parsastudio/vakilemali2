<script setup lang="ts">
import {
  ArrowLeft,
  Briefcase,
  ChevronLeft,
  FileText,
  Gavel,
  MapPin,
  Phone,
  Users,
} from 'lucide-vue-next';
import {
  buildEitaaHref,
  buildPhoneHref,
  formatPhoneDisplay,
  OFFICE_ADDRESS,
} from '~/core/ctaContent';
import { BAR_ADMISSION_JALALI_YEAR, getPracticeYears } from '~/core/date';
import { buildCanonicalUrl } from '~/core/routeUtils';
import { buildLegalServiceJsonLd } from '~/core/schemaOrg';

const config = useRuntimeConfig();
const analytics = useAnalytics();
const practiceYears = getPracticeYears();
const showHeroPhone = ref(false);

function revealHeroPhone(): void {
  if (!showHeroPhone.value) {
    showHeroPhone.value = true;
    analytics.trackCtaIntent('phone_reveal', 'about_hero');
  }
}

const siteUrl = config.public.siteUrl.replace(/\/+$/, '');
const aboutCanonical = buildCanonicalUrl(siteUrl, '/about-us');
const aboutTitle = 'درباره موسسه حقوقی وکیل مالی | به سرپرستی مرضیه توانگر';
const aboutDescription = `موسسه حقوقی وکیل مالی با ${toPersianDigits(practiceYears)} سال سابقه وکالت تخصصی مرضیه توانگر در دعاوی ملکی، چک و سفته، قراردادها و انحصار وراثت.`;
const aboutOgImage = `${siteUrl}/lawyer-full.jpg`;

useSeoMeta({
  title: aboutTitle,
  description: aboutDescription,
  ogTitle: aboutTitle,
  ogDescription: aboutDescription,
  ogUrl: aboutCanonical,
  ogSiteName: config.public.siteName,
  ogLocale: 'fa_IR',
  ogType: 'website',
  ogImage: aboutOgImage,
  twitterCard: 'summary_large_image',
  twitterTitle: aboutTitle,
  twitterDescription: aboutDescription,
  twitterImage: aboutOgImage,
});

useHead(() => ({
  link: [{ rel: 'canonical', href: aboutCanonical }],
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

          <div class="space-y-3">
            <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
              <a
                :href="buildEitaaHref(config.public.eitaaId)"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-light"
                @click="analytics.trackCta('eitaa', 'about_hero')"
              >
                <UiEitaaIcon class="h-4 w-4 text-accent" />
                <span>ارسال مدارک در ایتا</span>
                <ArrowLeft class="h-4 w-4" />
              </a>

              <NuxtLink
                to="/contact"
                class="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface-subtle px-6 py-3.5 text-sm font-bold text-primary transition-colors hover:border-primary"
              >
                <span>ثبت درخواست بررسی پرونده</span>
              </NuxtLink>
            </div>

            <div>
              <button
                v-if="!showHeroPhone"
                type="button"
                class="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground transition-colors hover:text-primary"
                @click="revealHeroPhone"
              >
                <Phone class="h-3.5 w-3.5 text-accent" />
                <span>هماهنگی تلفنی وقت مشاوره (ساعات اداری)</span>
              </button>

              <a
                v-else
                :href="buildPhoneHref(config.public.lawyerPhone)"
                dir="ltr"
                class="inline-flex items-center gap-2 text-sm font-bold tabular-nums text-primary hover:text-accent-text"
                @click="analytics.trackCta('phone', 'about_hero')"
              >
                <Phone class="h-4 w-4 text-accent" />
                <span>{{ formatPhoneDisplay(config.public.lawyerPhone) }}</span>
              </a>
            </div>
          </div>
        </div>

        <div class="order-1 lg:order-2 lg:col-span-5">
          <UiLawyerPortraitCard
            :lawyer-name="config.public.lawyerName"
            subtitle="وکیل پایه یک دادگستری • مدیر موسسه"
          />
        </div>
      </div>
    </section>

    <div class="border-b border-border bg-surface-subtle/50">
      <div class="mx-auto grid max-w-6xl grid-cols-1 divide-y divide-border px-4 sm:grid-cols-3 sm:divide-x sm:divide-x-reverse sm:divide-y-0">
        <div class="py-5 text-center sm:py-6">
          <div class="mb-1 text-xl font-bold text-primary md:text-2xl">
            {{ toPersianDigits(practiceYears) }} سال
          </div>
          <div class="text-xs text-muted-foreground md:text-sm">سابقه وکالت مستمر</div>
        </div>
        <div class="py-5 text-center sm:py-6">
          <div class="mb-1 text-xl font-bold text-primary md:text-2xl">
            از سال {{ toPersianDigits(BAR_ADMISSION_JALALI_YEAR) }}
          </div>
          <div class="text-xs text-muted-foreground md:text-sm">عضو کانون وکلای دادگستری</div>
        </div>
        <div class="py-5 text-center sm:py-6">
          <div class="mb-1 text-xl font-bold text-primary md:text-2xl">پایه یک</div>
          <div class="text-xs text-muted-foreground md:text-sm">وکالت تخصصی مالی، ملکی و قراردادها</div>
        </div>
      </div>
    </div>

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
