<script setup lang="ts">
import { ArrowLeft, MapPin, MessageSquare, Phone } from 'lucide-vue-next';
import { LEGAL_SERVICES } from '~/core/ctaContent';
import type { HomePostsDto } from '~/domain/post';

const config = useRuntimeConfig();
const analytics = useAnalytics();

useSeoMeta({
  title: 'وکیل مالی | مشاوره حقوقی تخصصی و وکالت پایه یک دادگستری',
  description:
    'موسسه حقوقی وکیل مالی به سرپرستی مرضیه توانگر؛ وکالت تخصصی در دعاوی ملکی، چک و سفته، قراردادهای تجاری، انحصار وراثت و خانواده.',
});

const { data, status, error, refresh } = await useFetch<HomePostsDto>('/api/posts/home', {
  key: 'home-posts',
});

const isLoading = computed(() => status.value === 'pending');
const errorMessage = computed(() => (error.value ? 'خطا در دریافت مقالات صفحه اصلی.' : null));

const whatsappHref = computed(() => {
  const digits = config.public.lawyerPhone.replace(/\D/g, '');
  const e164 = digits.startsWith('0') ? `98${digits.slice(1)}` : digits;
  return `https://wa.me/${e164}`;
});

const stats = [
  { value: '+۱۳ سال', label: 'تجربه وکالت مستمر در کانون وکلا' },
  { value: '۹۶٪', label: 'نرخ موفقیت مستند در سامانه ثنا' },
  { value: '+۲۰۰۰', label: 'پرونده مختومه در مراجع قضایی' },
];
</script>

<template>
  <div class="flex flex-col bg-background">
    <section class="border-b border-border bg-surface pt-12 pb-14 md:pt-20 md:pb-20">
      <div class="mx-auto max-w-6xl px-4 sm:px-6">
        <div class="grid items-center gap-12 lg:grid-cols-12">
          <div class="lg:col-span-7">
            <p class="mb-4 text-xs font-bold tracking-wide text-accent">
              عضو کانون وکلای دادگستری مرکز از سال ۱۳۹۰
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
                :href="`tel:${config.public.lawyerPhone}`"
                class="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-light"
                @click="analytics.trackCta('phone', 'home_hero')"
              >
                <Phone class="h-4 w-4 text-accent" />
                <span>تماس مستقیم با دفتر:</span>
                <span dir="ltr" class="tabular-nums">{{ config.public.lawyerPhone }}</span>
              </a>

              <NuxtLink
                to="/contact"
                class="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface-subtle px-6 py-3.5 text-sm font-bold text-primary transition-colors hover:border-primary"
              >
                <span>ارسال شرح پرونده و مدارک</span>
                <ArrowLeft class="h-4 w-4" />
              </NuxtLink>
            </div>

            <div class="mt-12 grid grid-cols-1 gap-6 border-t border-border pt-8 sm:grid-cols-3">
              <div v-for="stat in stats" :key="stat.label">
                <p class="text-2xl font-bold text-primary md:text-3xl">{{ stat.value }}</p>
                <p class="mt-1 text-xs leading-5 text-muted-foreground">{{ stat.label }}</p>
              </div>
            </div>
          </div>

          <div class="lg:col-span-5">
            <div class="mx-auto max-w-sm overflow-hidden rounded-2xl border border-border bg-background p-3">
              <div class="aspect-[4/5] w-full overflow-hidden rounded-xl bg-surface-subtle">
                <UiAppImage
                  src="/uploads/lawyer-full.jpg"
                  :alt="`${config.public.lawyerName} - وکیل پایه یک دادگستری`"
                  priority
                  img-class="h-full w-full object-cover"
                />
              </div>

              <div class="mt-4 flex items-center justify-between px-1 pb-1">
                <div>
                  <p class="text-base font-bold text-primary">{{ config.public.lawyerName }}</p>
                  <p class="text-xs text-muted-foreground">وکیل پایه یک دادگستری</p>
                </div>
                <NuxtLink
                  to="/about-us"
                  class="text-xs font-bold text-accent hover:underline"
                >
                  سوابق و پروانه
                </NuxtLink>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 md:py-24">
      <div class="mb-10 flex flex-col justify-between gap-4 border-b border-border pb-6 md:flex-row md:items-end">
        <div>
          <p class="mb-2 text-xs font-bold text-accent">حوزه‌های تخصصی دفتر</p>
          <h2 class="text-2xl font-bold text-primary md:text-3xl">زمینه پرونده‌ها و خدمات وکالت</h2>
        </div>
        <NuxtLink
          to="/articles"
          class="inline-flex items-center gap-1.5 text-sm font-bold text-primary transition-colors hover:text-accent"
        >
          <span>مشاهده تمامی نوشتارهای حقوقی</span>
          <ArrowLeft class="h-4 w-4" />
        </NuxtLink>
      </div>

      <div class="grid grid-cols-1 border-t border-r border-border md:grid-cols-2 lg:grid-cols-3">
        <NuxtLink
          v-for="(service, idx) in LEGAL_SERVICES"
          :key="service.slug"
          :to="`/articles?category=${service.slug}`"
          class="group flex flex-col justify-between border-b border-l border-border bg-surface p-6 transition-colors hover:bg-surface-subtle/60"
        >
          <div>
            <span class="mb-4 block text-xs font-bold tabular-nums text-accent">
              {{ toPersianDigits(String(idx + 1).padStart(2, '0')) }}
            </span>
            <h3 class="mb-2 text-lg font-bold text-primary transition-colors group-hover:text-accent">
              {{ service.title }}
            </h3>
            <p class="text-sm leading-7 text-muted-foreground">
              {{ service.desc }}
            </p>
          </div>

          <div class="mt-6 flex items-center gap-1.5 text-xs font-bold text-primary/70 transition-colors group-hover:text-primary">
            <span>مطالعه مقالات مرتبط</span>
            <ArrowLeft class="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
          </div>
        </NuxtLink>
      </div>
    </section>

    <NuxtErrorBoundary>
      <section class="border-t border-border bg-surface py-16 md:py-20">
        <div class="mx-auto max-w-6xl space-y-16 px-4 sm:px-6">
          <div>
            <div class="mb-8 flex items-end justify-between border-b border-border pb-4">
              <div>
                <p class="mb-1 text-xs font-bold text-accent">تازه‌ها</p>
                <h2 class="text-xl font-bold text-primary md:text-2xl">آخرین مقالات حقوقی</h2>
              </div>
              <NuxtLink to="/articles" class="text-xs font-bold text-muted-foreground hover:text-primary">
                آرشیو کامل ←
              </NuxtLink>
            </div>
            <BlogPostsGrid
              :posts="data?.latest ?? []"
              :is-loading="isLoading"
              :error="errorMessage"
              :skeleton-count="6"
              @retry="refresh"
            />
          </div>

          <div>
            <div class="mb-8 flex items-end justify-between border-b border-border pb-4">
              <div>
                <p class="mb-1 text-xs font-bold text-accent">پرخواننده‌ترین‌ها</p>
                <h2 class="text-xl font-bold text-primary md:text-2xl">مطالب منتخب مراجعان</h2>
              </div>
              <NuxtLink to="/articles?sort=popular" class="text-xs font-bold text-muted-foreground hover:text-primary">
                مشاهده بیشتر ←
              </NuxtLink>
            </div>
            <BlogPostsGrid
              :posts="data?.popular ?? []"
              :is-loading="isLoading"
              :error="errorMessage"
              :skeleton-count="6"
              @retry="refresh"
            />
          </div>
        </div>
      </section>

      <template #error="{ clearError }">
        <div class="mx-auto max-w-3xl px-4 py-12">
          <UiAppErrorState @retry="clearError" />
        </div>
      </template>
    </NuxtErrorBoundary>

    <section class="border-t border-border bg-background py-16 md:py-20">
      <div class="mx-auto max-w-6xl px-4 sm:px-6">
        <div class="grid items-center gap-8 rounded-2xl border border-border bg-primary p-8 text-primary-foreground md:grid-cols-12 md:p-12">
          <div class="space-y-3 md:col-span-7">
            <p class="text-xs font-bold text-accent">هماهنگی جلسه حضوری یا تلفنی</p>
            <h2 class="text-2xl font-bold leading-snug md:text-3xl">
              پیش از امضای قرارداد یا ثبت دادخواست مشورت کنید
            </h2>
            <p class="flex items-start gap-2 text-sm leading-7 text-primary-foreground/80">
              <MapPin class="mt-1 h-4 w-4 shrink-0 text-accent" />
              <span>تهران، خیابان شریعتی، روبروی پارک کوروش، نبش پیروز، ساختمان شریعتی، واحد ۴</span>
            </p>
          </div>

          <div class="flex flex-col gap-3 md:col-span-5">
            <a
              :href="`tel:${config.public.lawyerPhone}`"
              class="inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-5 py-3.5 text-sm font-bold text-accent-foreground transition-colors hover:bg-accent-hover"
              @click="analytics.trackCta('phone', 'home_bottom')"
            >
              <Phone class="h-4 w-4" />
              <span>تماس مستقیم</span>
              <span dir="ltr" class="tabular-nums">{{ config.public.lawyerPhone }}</span>
            </a>

            <div class="grid grid-cols-2 gap-3">
              <a
                :href="whatsappHref"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center justify-center gap-2 rounded-lg border border-primary-light/40 bg-primary-light/20 px-4 py-3 text-xs font-bold transition-colors hover:bg-primary-light/35"
                @click="analytics.trackCta('whatsapp', 'home_bottom')"
              >
                <MessageSquare class="h-4 w-4 text-accent" />
                <span>واتساپ</span>
              </a>

              <a
                :href="`https://eitaa.com/${config.public.eitaaId}`"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center justify-center gap-2 rounded-lg border border-primary-light/40 bg-primary-light/20 px-4 py-3 text-xs font-bold transition-colors hover:bg-primary-light/35"
                @click="analytics.trackCta('eitaa', 'home_bottom')"
              >
                <UiEitaaIcon class="h-4 w-4 text-accent" />
                <span>پیام‌رسان ایتا</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
