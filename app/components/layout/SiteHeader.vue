<script setup lang="ts">
import { Menu, Phone, Search } from 'lucide-vue-next';
import type { CtaChannel, CtaPlacement } from '~/domain/analytics';

const props = defineProps<{
  siteName: string;
  lawyerName: string;
  lawyerPhone: string;
  currentPath: string;
}>();

const emit = defineEmits<{
  openSearch: [];
  openMenu: [];
  trackCta: [channel: CtaChannel, placement: CtaPlacement];
}>();

const navLinks = [
  { href: '/', label: 'صفحه اصلی' },
  { href: '/articles', label: 'مقالات و رویه‌ها' },
  { href: '/about-us', label: 'درباره دفتر' },
  { href: '/contact', label: 'درخواست مشاوره' },
];

const formattedPhone = computed(() => {
  const digits = props.lawyerPhone.replace(/\D/g, '');
  if (digits.length === 11) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  return props.lawyerPhone;
});
</script>

<template>
  <header class="sticky top-0 z-40 w-full border-b border-border bg-surface/95 backdrop-blur-md">
    <div class="mx-auto flex h-18 max-w-6xl items-center justify-between px-4 sm:h-20 sm:px-6">
      <NuxtLink to="/" aria-label="صفحه اصلی" class="flex items-center gap-3">
        <div class="h-10 w-10 overflow-hidden rounded-lg border border-border bg-surface-subtle p-1 sm:h-11 sm:w-11">
          <UiAppImage
            src="/uploads/logo.webp"
            :alt="`لوگو ${siteName}`"
            priority
            img-class="h-full w-full object-contain"
          />
        </div>
        <div class="flex flex-col">
          <span class="text-sm font-bold tracking-tight text-primary sm:text-base">
            موسسه حقوقی {{ siteName }}
          </span>
          <span class="text-[11px] text-muted-foreground">
            {{ lawyerName }} • وکیل پایه یک
          </span>
        </div>
      </NuxtLink>

      <nav class="hidden items-center gap-8 lg:flex">
        <NuxtLink
          v-for="link in navLinks"
          :key="link.href"
          :to="link.href"
          class="relative py-1 text-sm font-bold transition-colors"
          :class="
            currentPath === link.href
              ? 'text-primary after:absolute after:right-0 after:bottom-0 after:h-0.5 after:w-full after:bg-accent'
              : 'text-muted-foreground hover:text-primary'
          "
        >
          {{ link.label }}
        </NuxtLink>
      </nav>

      <div class="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          aria-label="جستجو در مقالات"
          class="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-foreground transition-colors hover:border-primary hover:text-primary"
          @click="emit('openSearch')"
        >
          <Search class="h-4 w-4" />
        </button>

        <a
          :href="`tel:${lawyerPhone}`"
          class="hidden items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-light sm:inline-flex"
          @click="emit('trackCta', 'phone', 'header')"
        >
          <Phone class="h-3.5 w-3.5 text-accent" />
          <span dir="ltr" class="tabular-nums">{{ formattedPhone }}</span>
        </a>

        <button
          type="button"
          aria-label="منوی اصلی"
          class="flex h-10 w-10 items-center justify-center rounded-lg border border-border text-primary transition-colors hover:bg-surface-subtle lg:hidden"
          @click="emit('openMenu')"
        >
          <Menu class="h-5 w-5" />
        </button>
      </div>
    </div>
  </header>
</template>
