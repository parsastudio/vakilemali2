<script setup lang="ts">
import { Phone, X } from 'lucide-vue-next';
import type { CtaChannel, CtaPlacement } from '~/domain/analytics';

const props = defineProps<{
  isOpen: boolean;
  lawyerPhone: string;
}>();

const emit = defineEmits<{
  close: [];
  trackCta: [channel: CtaChannel, placement: CtaPlacement];
}>();

const navLinks = [
  { href: '/', label: 'صفحه اصلی' },
  { href: '/articles', label: 'مقالات و رویه‌ها' },
  { href: '/about-us', label: 'درباره دفتر' },
  { href: '/contact', label: 'درخواست مشاوره' },
];

function onKeyDown(e: KeyboardEvent): void {
  if (e.key === 'Escape' && props.isOpen) {
    emit('close');
  }
}

watch(
  () => props.isOpen,
  (open) => {
    if (import.meta.client) {
      document.body.style.overflow = open ? 'hidden' : '';
    }
  },
);

onMounted(() => {
  window.addEventListener('keydown', onKeyDown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown);
  if (import.meta.client) {
    document.body.style.overflow = '';
  }
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isOpen"
      role="dialog"
      aria-modal="true"
      aria-label="منوی موبایل"
      class="fixed inset-0 z-50 flex flex-col bg-surface/98 backdrop-blur-lg"
    >
      <div class="flex items-center justify-between border-b border-border px-5 py-4">
        <span class="text-sm font-bold text-primary">فهرست صفحات</span>
        <button
          type="button"
          aria-label="بستن منو"
          class="rounded-lg border border-border p-2 text-foreground hover:bg-surface-subtle"
          @click="emit('close')"
        >
          <X class="h-5 w-5" />
        </button>
      </div>

      <nav class="flex flex-1 flex-col justify-between px-6 py-10">
        <div class="divide-y divide-border border-y border-border">
          <NuxtLink
            v-for="link in navLinks"
            :key="link.href"
            :to="link.href"
            class="block py-4 text-lg font-bold text-foreground transition-colors hover:text-accent"
            @click="emit('close')"
          >
            {{ link.label }}
          </NuxtLink>
        </div>

        <a
          :href="`tel:${lawyerPhone}`"
          class="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground"
          @click="emit('trackCta', 'phone', 'mobile_drawer')"
        >
          <Phone class="h-4 w-4 text-accent" />
          <span dir="ltr" class="tabular-nums">{{ lawyerPhone }}</span>
        </a>
      </nav>
    </div>
  </Teleport>
</template>
