<script setup lang="ts">
import { FileText, Phone, X } from 'lucide-vue-next';
import { buildPhoneHref, formatPhoneDisplay, PUBLIC_NAV_LINKS } from '~/core/ctaContent';
import type { CtaChannel, CtaIntentAction, CtaPlacement } from '~/domain/analytics';

const props = defineProps<{
  isOpen: boolean;
  lawyerPhone: string;
}>();

const emit = defineEmits<{
  close: [];
  trackCta: [channel: CtaChannel, placement: CtaPlacement];
  trackIntent: [action: CtaIntentAction, placement: CtaPlacement];
}>();

const showPhoneNumber = ref(false);

function revealPhone(): void {
  if (!showPhoneNumber.value) {
    showPhoneNumber.value = true;
    emit('trackIntent', 'phone_reveal', 'mobile_drawer');
  }
}

function handleClose(): void {
  showPhoneNumber.value = false;
  emit('close');
}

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
          @click="handleClose"
        >
          <X class="h-5 w-5" />
        </button>
      </div>

      <nav class="flex flex-1 flex-col justify-between px-6 py-10">
        <div class="divide-y divide-border border-y border-border">
          <NuxtLink
            v-for="link in PUBLIC_NAV_LINKS"
            :key="link.href"
            :to="link.href"
            class="block py-4 text-lg font-bold text-foreground transition-colors hover:text-accent"
            @click="handleClose"
          >
            {{ link.label }}
          </NuxtLink>
        </div>

        <div class="space-y-3">
          <NuxtLink
            to="/contact"
            class="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground"
            @click="handleClose"
          >
            <FileText class="h-4 w-4 text-accent" />
            <span>ارسال مدارک و درخواست بررسی</span>
          </NuxtLink>

          <div class="text-center">
            <button
              v-if="!showPhoneNumber"
              type="button"
              class="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-primary"
              @click="revealPhone"
            >
              <Phone class="h-3.5 w-3.5 text-accent" />
              <span>شماره رزرو وقت دفتر (ساعات اداری)</span>
            </button>

            <a
              v-else
              :href="buildPhoneHref(lawyerPhone)"
              dir="ltr"
              class="inline-flex items-center gap-1.5 text-sm font-bold tabular-nums text-primary"
              @click="emit('trackCta', 'phone', 'mobile_drawer')"
            >
              <Phone class="h-3.5 w-3.5 text-accent" />
              <span>{{ formatPhoneDisplay(lawyerPhone) }}</span>
            </a>
          </div>
        </div>
      </nav>
    </div>
  </Teleport>
</template>
