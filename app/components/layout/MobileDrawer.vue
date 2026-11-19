<script setup lang="ts">
import { Phone, X } from 'lucide-vue-next';

const props = defineProps<{
  isOpen: boolean;
  lawyerPhone: string;
}>();

const emit = defineEmits<{
  close: [];
}>();

const navLinks = [
  { href: '/', label: 'صفحه اصلی' },
  { href: '/articles', label: 'مقالات حقوقی' },
  { href: '/contact', label: 'تماس با ما' },
  { href: '/about-us', label: 'درباره ما' },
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
        <h3 class="text-lg font-bold text-primary">دسترسی سریع</h3>
        <button
          type="button"
          aria-label="بستن منو"
          class="rounded-full border border-border p-2 text-foreground hover:bg-surface-subtle"
          @click="emit('close')"
        >
          <X class="h-5 w-5" />
        </button>
      </div>

      <nav class="flex flex-1 flex-col items-center justify-center gap-6 px-6">
        <NuxtLink
          v-for="link in navLinks"
          :key="link.href"
          :to="link.href"
          class="text-xl font-bold text-foreground transition-colors hover:text-accent"
          @click="emit('close')"
        >
          {{ link.label }}
        </NuxtLink>

        <a
          :href="`tel:${lawyerPhone}`"
          class="mt-4 inline-flex items-center gap-2 rounded-xl bg-accent px-6 py-3 text-base font-bold text-accent-foreground shadow-card"
        >
          <Phone class="h-5 w-5" />
          <span dir="ltr">{{ lawyerPhone }}</span>
        </a>
      </nav>
    </div>
  </Teleport>
</template>
