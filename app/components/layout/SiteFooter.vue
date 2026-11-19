<script setup lang="ts">
import { MapPin, Phone, Scale } from 'lucide-vue-next';

defineProps<{
  siteName: string;
  lawyerName: string;
  lawyerPhone: string;
}>();
</script>

<template>
  <footer class="border-t border-border bg-primary text-primary-foreground">
    <div class="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 md:grid-cols-3 md:px-6">
      <div>
        <div class="mb-3 flex items-center gap-2">
          <Scale class="h-6 w-6 text-accent" />
          <h3 class="text-lg font-bold">موسسه حقوقی {{ siteName }}</h3>
        </div>
        <p class="text-sm leading-7 text-primary-foreground/80">
          ارائه خدمات تخصصی وکالت و مشاوره حقوقی در دعاوی مالی، چک و سفته، املاک، قراردادها و امور خانواده تحت مدیریت {{ lawyerName }}.
        </p>
      </div>

      <div>
        <h4 class="mb-3 text-base font-bold text-accent">دسترسی سریع</h4>
        <ul class="space-y-2 text-sm text-primary-foreground/85">
          <li><NuxtLink to="/" class="hover:text-accent">صفحه اصلی</NuxtLink></li>
          <li><NuxtLink to="/articles" class="hover:text-accent">آرشیو مقالات حقوقی</NuxtLink></li>
          <li><NuxtLink to="/about-us" class="hover:text-accent">درباره موسسه وکیل مالی</NuxtLink></li>
          <li><NuxtLink to="/contact" class="hover:text-accent">تماس و دریافت مشاوره</NuxtLink></li>
        </ul>
      </div>

      <div class="space-y-3 text-sm text-primary-foreground/85">
        <h4 class="mb-3 text-base font-bold text-accent">ارتباط مستقیم</h4>
        <p class="flex items-start gap-2 leading-6">
          <MapPin class="mt-1 h-4 w-4 shrink-0 text-accent" />
          <span>تهران، خیابان شریعتی، خروجی همت، روبروی پارک کوروش، نبش پیروز، ساختمان شریعتی، طبقه همکف، واحد ۴</span>
        </p>
        <a :href="`tel:${lawyerPhone}`" class="inline-flex items-center gap-2 font-bold text-accent hover:underline">
          <Phone class="h-4 w-4" />
          <span dir="ltr">{{ lawyerPhone }}</span>
        </a>
      </div>
    </div>

    <div class="border-t border-primary-light/20 py-4 text-center text-xs text-primary-foreground/70">
      © {{ new Date().getFullYear() }} موسسه حقوقی {{ siteName }}. تمامی حقوق محفوظ است.
    </div>
  </footer>
</template>
