<script setup lang="ts">
import { ArrowLeft, Phone } from 'lucide-vue-next';
import {
  buildEitaaHref,
  buildPhoneHref,
  buildWhatsappHref,
  formatPhoneDisplay,
} from '~/core/ctaContent';
import { BAR_ADMISSION_JALALI_YEAR, getPracticeYears } from '~/core/date';
import { buildCanonicalUrl } from '~/core/routeUtils';
import { buildLegalServiceJsonLd } from '~/core/schemaOrg';
import type { HomePostsDto } from '~/domain/post';

const config = useRuntimeConfig();
const analytics = useAnalytics();
const siteUrl = config.public.siteUrl.replace(/\/+$/, '');
const homeCanonical = buildCanonicalUrl(siteUrl, '/');
const homeTitle = 'وکیل مالی | مشاوره حقوقی تخصصی و وکالت پایه یک دادگستری';
const homeDescription =
  'موسسه حقوقی وکیل مالی به سرپرستی مرضیه توانگر؛ وکالت تخصصی در دعاوی ملکی، چک و سفته، قراردادهای تجاری، انحصار وراثت و خانواده.';
const homeOgImage = `${siteUrl}/lawyer-full.jpg`;

useSeoMeta({
  title: homeTitle,
  description: homeDescription,
  ogTitle: homeTitle,
  ogDescription: homeDescription,
  ogUrl: homeCanonical,
  ogSiteName: config.public.siteName,
  ogLocale: 'fa_IR',
  ogType: 'website',
  ogImage: homeOgImage,
  twitterCard: 'summary_large_image',
  twitterTitle: homeTitle,
  twitterDescription: homeDescription,
  twitterImage: homeOgImage,
});

useHead(() => ({
  link: [{ rel: 'canonical', href: homeCanonical }],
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

const showHeroPhone = ref(false);
const showBottomPhone = ref(false);

function revealHeroPhone(): void {
  if (!showHeroPhone.value) {
    showHeroPhone.value = true;
    analytics.trackCtaIntent('phone_reveal', 'home_hero');
  }
}

function revealBottomPhone(): void {
  if (!showBottomPhone.value) {
    showBottomPhone.value = true;
    analytics.trackCtaIntent('phone_reveal', 'home_bottom');
  }
}

const { data, status, error, refresh } = await useFetch<HomePostsDto>('/api/posts/home', {
  key: 'home-posts',
});

const isLoading = computed(() => status.value === 'pending');
const errorMessage = computed(() => (error.value ? 'خطا در دریافت مقالات صفحه اصلی.' : null));
const whatsappHref = computed(() => buildWhatsappHref(config.public.lawyerPhone));
const practiceYears = getPracticeYears();
</script>

<template>
  <div class="flex flex-col bg-background">
    <section class="border-b border-border bg-surface pt-12 pb-14 md:pt-20 md:pb-20">
      <div class="mx-auto max-w-6xl px-4 sm:px-6">
        <div class="grid items-center gap-12 lg:grid-cols-12">
          <div class="lg:col-span-7">
            <p class="mb-4 text-xs font-bold tracking-wide text-accent-text">
              موسسه حقوقی و وکالت تخصصی
            </p>

            <h1 class="mb-6 text-3xl font-bold leading-[1.35] text-primary sm:text-4xl lg:text-5xl">
              دفاع دقیق و تخصصی از
              <span class="border-b-2 border-accent pb-1">حقوق مالی و ملکی</span>
              شما
            </h1>

            <p class="mb-8 max-w-xl text-base leading-8 text-muted-foreground md:text-lg">
              در موسسه حقوقی <strong class="text-primary">{{ config.public.siteName }}</strong> با مدیریت مستقیم
              <strong class="text-primary">{{ config.public.lawyerName }}</strong>، هر پرونده پیش از هر اقدام قضایی، بند به بند بررسی و استراتژی حقوقی آن تدوین می‌شود.
            </p>

            <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
              <a
                :href="buildEitaaHref(config.public.eitaaId)"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-light"
                @click="analytics.trackCta('eitaa', 'home_hero')"
              >
                <UiEitaaIcon class="h-4 w-4 text-accent" />
                <span>ارسال مدارک یا ویس در ایتا</span>
                <ArrowLeft class="h-4 w-4" />
              </a>

              <NuxtLink
                to="/contact"
                class="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface-subtle px-6 py-3.5 text-sm font-bold text-primary transition-colors hover:border-primary"
              >
                <span>ثبت رسمی شرح پرونده</span>
              </NuxtLink>
            </div>

            <div class="mt-4">
              <button
                v-if="!showHeroPhone"
                type="button"
                class="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground transition-colors hover:text-primary"
                @click="revealHeroPhone"
              >
                <Phone class="h-3.5 w-3.5 text-accent" />
                <span>تماس جهت رزرو وقت مشاوره (ساعات اداری)</span>
              </button>

              <a
                v-else
                :href="buildPhoneHref(config.public.lawyerPhone)"
                dir="ltr"
                class="inline-flex items-center gap-2 text-sm font-bold tabular-nums text-primary hover:text-accent-text"
                @click="analytics.trackCta('phone', 'home_hero')"
              >
                <Phone class="h-4 w-4 text-accent" />
                <span>{{ formatPhoneDisplay(config.public.lawyerPhone) }}</span>
              </a>
            </div>

            <div class="mt-10 grid grid-cols-1 gap-6 border-t border-border pt-7 sm:grid-cols-3">
              <div>
                <p class="text-xl font-bold text-primary md:text-2xl">
                  {{ toPersianDigits(practiceYears) }} سال
                </p>
                <p class="mt-1 text-xs leading-5 text-muted-foreground">
                  سابقه وکالت مستمر (از {{ toPersianDigits(BAR_ADMISSION_JALALI_YEAR) }})
                </p>
              </div>
              <div>
                <p class="text-xl font-bold text-primary md:text-2xl">پایه یک</p>
                <p class="mt-1 text-xs leading-5 text-muted-foreground">
                  عضو رسمی کانون وکلای دادگستری
                </p>
              </div>
              <div>
                <p class="text-xl font-bold text-primary md:text-2xl">تخصصی</p>
                <p class="mt-1 text-xs leading-5 text-muted-foreground">
                  پرونده‌های مالی، ملکی و قراردادها
                </p>
              </div>
            </div>
          </div>

          <div class="lg:col-span-5">
            <UiLawyerPortraitCard
              :lawyer-name="config.public.lawyerName"
              subtitle="وکیل پایه یک دادگستری"
              show-about-link
            />
          </div>
        </div>
      </div>
    </section>

    <HomeLegalTriageSection
      :phone-number="config.public.lawyerPhone"
      :eitaa-id="config.public.eitaaId"
      @track-cta="analytics.trackCta"
    />

    <UiPageErrorBoundary>
      <section class="border-t border-border bg-surface py-16 md:py-20">
        <div class="mx-auto max-w-6xl space-y-16 px-4 sm:px-6">
          <div>
            <div class="mb-8 flex items-end justify-between border-b border-border pb-4">
              <h2 class="text-xl font-bold text-primary md:text-2xl">آخرین مقالات حقوقی</h2>
              <NuxtLink to="/articles" class="text-xs font-bold text-muted-foreground hover:text-primary">
                آرشیو کامل ←
              </NuxtLink>
            </div>
            <BlogPostsGrid
              :posts="(data?.latest ?? []).slice(0, 6)"
              variant="featured-split"
              :is-loading="isLoading"
              :error="errorMessage"
              :skeleton-count="6"
              @retry="refresh"
            />
          </div>

          <div>
            <div class="mb-8 flex items-end justify-between border-b border-border pb-4">
              <h2 class="text-xl font-bold text-primary md:text-2xl">مطالب منتخب مراجعان</h2>
              <NuxtLink to="/articles?sort=popular" class="text-xs font-bold text-muted-foreground hover:text-primary">
                مشاهده بیشتر ←
              </NuxtLink>
            </div>
            <BlogPostsGrid
              :posts="(data?.popular ?? []).slice(0, 6)"
              variant="ranked"
              :is-loading="isLoading"
              :error="errorMessage"
              :skeleton-count="6"
              @retry="refresh"
            />
          </div>
        </div>
      </section>
    </UiPageErrorBoundary>

    <HomeTrustFaqSection />

    <section class="border-t border-border bg-surface py-16 md:py-20">
      <div class="mx-auto max-w-6xl px-4 sm:px-6">
        <div class="grid items-center gap-8 rounded-2xl border border-border bg-primary p-8 text-primary-foreground md:grid-cols-12 md:p-12">
          <div class="space-y-2 md:col-span-7">
            <h2 class="text-2xl font-bold leading-snug md:text-3xl">
              پیش از امضای قرارداد یا ثبت دادخواست مشورت کنید
            </h2>
            <p class="text-sm leading-7 text-primary-foreground/80">
              برای بررسی مدارک و هماهنگی جلسه حضوری یا تلفنی در ارتباط باشید.
            </p>
          </div>

          <div class="flex flex-col gap-3 md:col-span-5">
            <a
              :href="buildEitaaHref(config.public.eitaaId)"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-5 py-3.5 text-sm font-bold text-accent-foreground transition-colors hover:bg-accent-hover"
              @click="analytics.trackCta('eitaa', 'home_bottom')"
            >
              <UiEitaaIcon class="h-4 w-4" />
              <span>ارسال مدارک یا ویس در ایتا</span>
            </a>

            <div class="grid grid-cols-2 gap-3">
              <a
                :href="whatsappHref"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center justify-center gap-2 rounded-lg border border-primary-light/40 bg-primary-light/20 px-4 py-3 text-xs font-bold transition-colors hover:bg-primary-light/35"
                @click="analytics.trackCta('whatsapp', 'home_bottom')"
              >
                <UiWhatsappIcon class="h-4 w-4 text-accent" />
                <span>واتساپ</span>
              </a>

              <NuxtLink
                to="/contact"
                class="inline-flex items-center justify-center gap-2 rounded-lg border border-primary-light/40 bg-primary-light/20 px-4 py-3 text-xs font-bold transition-colors hover:bg-primary-light/35"
              >
                <span>ثبت فرم پرونده</span>
              </NuxtLink>
            </div>

            <div class="text-center">
              <button
                v-if="!showBottomPhone"
                type="button"
                class="inline-flex items-center gap-1.5 text-xs font-bold text-primary-foreground/80 hover:text-primary-foreground"
                @click="revealBottomPhone"
              >
                <Phone class="h-3.5 w-3.5 text-accent" />
                <span>هماهنگی تلفنی وقت مشاوره (نمایش شماره)</span>
              </button>

              <a
                v-else
                :href="buildPhoneHref(config.public.lawyerPhone)"
                dir="ltr"
                class="inline-flex items-center gap-1.5 text-sm font-bold tabular-nums text-accent"
                @click="analytics.trackCta('phone', 'home_bottom')"
              >
                <Phone class="h-3.5 w-3.5" />
                <span>{{ formatPhoneDisplay(config.public.lawyerPhone) }}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
