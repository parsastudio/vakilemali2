<script setup lang="ts">
import { Menu, Phone, Search, Sparkles } from 'lucide-vue-next';

const props = defineProps<{
  lawyerPhone: string;
  currentPath: string;
}>();

const emit = defineEmits<{
  openSearch: [];
  openMenu: [];
}>();

const navLinks = [
  { href: '/', label: 'صفحه اصلی' },
  { href: '/articles', label: 'مقالات حقوقی' },
  { href: '/contact', label: 'تماس با ما' },
  { href: '/about-us', label: 'درباره ما' },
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
  <header class="relative z-40 w-full border-b border-border bg-surface shadow-card">
    <div class="mx-auto flex h-18 max-w-7xl items-center justify-between px-3 sm:h-20 sm:px-6">
      <div class="flex items-center gap-3 sm:gap-8">
        <NuxtLink to="/" aria-label="صفحه اصلی وکیل مالی" class="group flex items-center">
          <div class="relative h-12 w-12 overflow-hidden sm:h-16 sm:w-16">
            <img
              src="/uploads/logo.webp"
              alt="لوگو موسسه حقوقی وکیل مالی"
              class="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
            />
          </div>
        </NuxtLink>

        <a
          :href="`tel:${lawyerPhone}`"
          class="flex items-center gap-1.5 rounded-xl px-2 py-1 text-primary lg:hidden"
        >
          <Phone class="h-4 w-4 text-accent" />
          <span dir="ltr" class="font-sans text-base font-bold">{{ formattedPhone }}</span>
        </a>

        <nav class="hidden items-center gap-7 lg:flex">
          <NuxtLink
            v-for="link in navLinks"
            :key="link.href"
            :to="link.href"
            class="relative py-1 text-base font-bold transition-colors hover:text-accent"
            :class="currentPath === link.href ? 'text-accent' : 'text-foreground'"
          >
            {{ link.label }}
          </NuxtLink>
        </nav>
      </div>

      <div class="flex items-center gap-2 sm:gap-4">
        <div class="hidden flex-col items-start lg:flex">
          <a
            :href="`tel:${lawyerPhone}`"
            class="flex items-center gap-2 rounded-xl border border-primary/15 bg-primary/5 px-4 py-2 text-primary transition-colors hover:border-accent hover:bg-accent/10"
          >
            <Phone class="h-4 w-4 text-accent" />
            <span dir="ltr" class="font-sans text-base font-bold leading-none">{{ formattedPhone }}</span>
          </a>
          <p class="mt-1 flex items-center gap-1 text-[11px] font-bold text-secondary">
            <Sparkles class="h-3 w-3 text-accent" />
            <span>مشاوره فوری در ایتا و واتساپ</span>
          </p>
        </div>

        <button
          type="button"
          aria-label="جستجو در مقالات"
          class="rounded-full p-2.5 text-primary transition-colors hover:bg-primary/5 hover:text-accent"
          @click="emit('openSearch')"
        >
          <Search class="h-5 w-5 sm:h-6 sm:w-6" />
        </button>

        <button
          type="button"
          aria-label="منوی اصلی"
          class="rounded-full border border-primary/20 p-2 text-primary transition-colors hover:bg-primary hover:text-primary-foreground lg:hidden"
          @click="emit('openMenu')"
        >
          <Menu class="h-5 w-5" />
        </button>
      </div>
    </div>
  </header>
</template>
