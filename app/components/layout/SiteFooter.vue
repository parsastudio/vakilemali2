<script setup lang="ts">
import { MapPin, Phone, Scale } from 'lucide-vue-next';
import { buildPhoneHref, OFFICE_ADDRESS } from '~/core/ctaContent';
import type { CtaChannel, CtaPlacement } from '~/domain/analytics';

defineProps<{
  siteName: string;
  lawyerName: string;
  lawyerPhone: string;
}>();

const emit = defineEmits<{
  trackCta: [channel: CtaChannel, placement: CtaPlacement];
}>();

const currentJalaliYear = formatJalaliDate(new Date(), { format: 'numeric' }).split('/')[0];
</script>

<template>
  <footer class="border-t border-border bg-surface text-foreground">
    <div class="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-14 sm:px-6 md:grid-cols-12">
      <div class="space-y-3 md:col-span-5">
        <div class="flex items-center gap-2">
          <Scale class="h-5 w-5 text-accent" />
          <span class="text-base font-bold text-primary">موسسه حقوقی {{ siteName }}</span>
        </div>
        <p class="max-w-sm text-sm leading-7 text-muted-foreground">
          وکالت تخصصی در دعاوی مالی، چک و سفته، املاک، قراردادها و ارث با مدیریت {{ lawyerName }}.
        </p>
      </div>

      <div class="md:col-span-3">
        <h4 class="mb-4 text-xs font-bold tracking-wider text-muted-foreground">بخش‌های سایت</h4>
        <ul class="space-y-2.5 text-sm font-medium">
          <li><NuxtLink to="/" class="text-foreground transition-colors hover:text-accent">صفحه اصلی</NuxtLink></li>
          <li><NuxtLink to="/articles" class="text-foreground transition-colors hover:text-accent">آرشیو مقالات</NuxtLink></li>
          <li><NuxtLink to="/about-us" class="text-foreground transition-colors hover:text-accent">درباره دفتر حقوقی</NuxtLink></li>
          <li><NuxtLink to="/contact" class="text-foreground transition-colors hover:text-accent">درخواست مشاوره</NuxtLink></li>
        </ul>
      </div>

      <div class="space-y-3 text-sm md:col-span-4">
        <h4 class="mb-4 text-xs font-bold tracking-wider text-muted-foreground">نشانی و تماس دفتر</h4>
        <p class="flex items-start gap-2 leading-7 text-muted-foreground">
          <MapPin class="mt-1 h-4 w-4 shrink-0 text-accent" />
          <span>{{ OFFICE_ADDRESS }}</span>
        </p>
        <a
          :href="buildPhoneHref(lawyerPhone)"
          class="inline-flex items-center gap-2 font-bold text-primary transition-colors hover:text-accent"
          @click="emit('trackCta', 'phone', 'footer')"
        >
          <Phone class="h-4 w-4 text-accent" />
          <span dir="ltr" class="tabular-nums">{{ lawyerPhone }}</span>
        </a>
      </div>
    </div>

    <div class="border-t border-border bg-surface-subtle/60 py-4 text-center text-xs text-muted-foreground">
      © {{ currentJalaliYear }} موسسه حقوقی {{ siteName }}
    </div>
  </footer>
</template>
