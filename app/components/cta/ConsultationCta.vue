<script setup lang="ts">
import { ArrowLeft, Clock, Phone, ShieldCheck, Star } from 'lucide-vue-next';
import { getCategoryCtaCopy } from '~/core/ctaContent';

const props = withDefaults(
  defineProps<{
    phoneNumber: string;
    eitaaId: string;
    lawyerName: string;
    lawyerTitle?: string;
    categorySlug?: string | null;
  }>(),
  {
    lawyerTitle: 'وکیل پایه یک دادگستری',
    categorySlug: 'default',
  },
);

const copy = computed(() => getCategoryCtaCopy(props.categorySlug));
const phoneHref = computed(() => `tel:${props.phoneNumber.replace(/\D/g, '')}`);
const eitaaHref = computed(() => `https://eitaa.com/${props.eitaaId}`);
</script>

<template>
  <div class="mx-auto w-full max-w-5xl py-10 md:py-16">
    <div class="relative mt-16 overflow-visible rounded-2xl border border-shell-dark-elevated bg-shell-dark text-shell-dark-foreground shadow-elevated md:mt-8 md:rounded-3xl">
      <div class="flex flex-col items-center md:flex-row md:items-stretch">
        <div class="relative z-10 -mt-16 mb-6 flex w-full flex-col items-center md:-mt-12 md:mb-0 md:w-1/3 md:items-start md:pr-10">
          <div class="relative mb-4">
            <div class="relative h-36 w-36 overflow-hidden rounded-full border-4 border-shell-dark bg-shell-dark-elevated shadow-elevated md:h-44 md:w-44">
              <img
                src="/uploads/lawyer-avatar.webp"
                :alt="lawyerName"
                class="h-full w-full object-cover"
              />
            </div>

            <div class="absolute right-0 bottom-2 flex items-center gap-1.5 rounded-full border border-shell-dark-elevated bg-shell-dark px-3 py-1 text-[11px] font-bold shadow-card md:right-4">
              <span class="relative flex h-2.5 w-2.5">
                <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
                <span class="relative inline-flex h-2.5 w-2.5 rounded-full bg-success" />
              </span>
              <span>پاسخگویی آنلاین</span>
            </div>
          </div>

          <div class="text-center md:mr-2 md:text-right">
            <h3 class="text-xl font-bold">{{ lawyerName }}</h3>
            <p class="mt-1 text-xs text-shell-dark-muted">{{ lawyerTitle }}</p>
            <div class="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-shell-dark-elevated bg-shell-dark-elevated/60 px-3 py-1">
              <div class="flex text-accent">
                <Star v-for="i in 5" :key="i" class="h-3 w-3 fill-current" />
              </div>
              <span class="text-xs font-bold">۴.۹/۵</span>
              <span class="text-[11px] text-shell-dark-muted">(۳۱۲ نظر)</span>
            </div>
          </div>
        </div>

        <div class="flex w-full flex-col justify-center px-5 pt-2 pb-8 text-center md:w-2/3 md:py-10 md:pl-10 md:text-right">
          <div class="mb-6 space-y-3">
            <div class="flex justify-center md:justify-start">
              <span class="inline-flex items-center gap-1.5 rounded-full border border-cta-eitaa-start/40 bg-cta-eitaa-start/15 px-3 py-1 text-xs font-bold text-cta-eitaa-start">
                <Clock class="h-3.5 w-3.5" />
                <span>پاسخگویی در سریع‌ترین زمان ممکن</span>
              </span>
            </div>

            <h2 class="text-2xl font-bold leading-tight md:text-3xl">{{ copy.title }}</h2>
            <p class="max-w-2xl text-sm leading-7 text-shell-dark-muted md:text-base">{{ copy.sub }}</p>
          </div>

          <div class="mb-6 grid grid-cols-3 gap-3 border-t border-shell-dark-elevated pt-5">
            <div>
              <p class="text-lg font-bold md:text-2xl">+۱۳ سال</p>
              <p class="text-[11px] text-shell-dark-muted">سابقه وکالت</p>
            </div>
            <div>
              <p class="text-lg font-bold md:text-2xl">+۲۰۰۰</p>
              <p class="text-[11px] text-shell-dark-muted">پرونده موفق</p>
            </div>
            <div>
              <p class="inline-flex items-center gap-1 text-xs font-bold text-success">
                <ShieldCheck class="h-4 w-4" />
                <span>تضمین بررسی</span>
              </p>
              <p class="text-[11px] text-shell-dark-muted">توسط شخص وکیل</p>
            </div>
          </div>

          <div class="flex flex-col gap-3 md:flex-row">
            <a
              :href="eitaaHref"
              target="_blank"
              rel="noopener noreferrer"
              class="flex flex-[1.6] items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-cta-eitaa-start to-cta-eitaa-end px-5 py-3.5 text-accent-foreground shadow-card transition-all hover:brightness-110"
            >
              <div class="flex flex-col items-start text-right leading-tight">
                <span class="text-sm font-bold md:text-base">مشاوره و بررسی فوری در ایتا</span>
                <span class="mt-1 text-[11px] opacity-90">ارسال مدارک • پاسخگویی آنلاین توسط وکیل</span>
              </div>
              <ArrowLeft class="mr-auto h-5 w-5 shrink-0" />
            </a>

            <a
              :href="phoneHref"
              class="flex flex-1 items-center justify-center gap-2 rounded-xl border border-shell-dark-elevated bg-shell-dark-elevated/40 px-4 py-3.5 text-sm font-bold transition-colors hover:bg-shell-dark-elevated"
            >
              <Phone class="h-4 w-4 text-accent" />
              <span>تماس تلفنی</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
