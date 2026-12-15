<script setup lang="ts">
import { MessageSquare, Phone, X } from 'lucide-vue-next';
import {
  buildEitaaHref,
  buildPhoneHref,
  buildWhatsappHref,
  getCategoryCtaCopy,
} from '~/core/ctaContent';
import type { CtaChannel, CtaPlacement } from '~/domain/analytics';

const props = withDefaults(
  defineProps<{
    phoneNumber: string;
    eitaaId: string;
    lawyerName: string;
    categorySlug?: string | null;
    currentPath: string;
  }>(),
  {
    categorySlug: 'default',
  },
);

const emit = defineEmits<{
  trackCta: [channel: CtaChannel, placement: CtaPlacement];
}>();

const SCROLL_TRIGGER = 260;
const HIDDEN_PREFIXES = ['/contact', '/login', '/admin'];
const STORAGE_KEY = 'cta_closed_at';

const isScrolled = ref(false);
const isClosed = ref(false);

const copy = computed(() => getCategoryCtaCopy(props.categorySlug));
const isHiddenRoute = computed(() => HIDDEN_PREFIXES.some((prefix) => props.currentPath.startsWith(prefix)));
const showBar = computed(() => !isHiddenRoute.value && !isClosed.value && isScrolled.value);

const phoneHref = computed(() => buildPhoneHref(props.phoneNumber));
const eitaaHref = computed(() => buildEitaaHref(props.eitaaId));
const whatsappHref = computed(() => buildWhatsappHref(props.phoneNumber));

function handleScroll(): void {
  isScrolled.value = window.scrollY > SCROLL_TRIGGER;
}

function handleClose(): void {
  isClosed.value = true;
  localStorage.setItem(STORAGE_KEY, String(Date.now()));
}

onMounted(() => {
  const closedAtRaw = localStorage.getItem(STORAGE_KEY);
  if (closedAtRaw) {
    const elapsedMs = Date.now() - Number(closedAtRaw);
    if (Number.isFinite(elapsedMs) && elapsedMs < 60 * 60 * 1000) {
      isClosed.value = true;
    }
  }
  handleScroll();
  window.addEventListener('scroll', handleScroll, { passive: true });
});

onBeforeUnmount(() => {
  window.removeEventListener('scroll', handleScroll);
});
</script>

<template>
  <div
    v-if="!isHiddenRoute"
    class="fixed right-0 bottom-0 left-0 z-40 px-3 pb-3 transition-all duration-300 sm:pb-5 lg:hidden"
    :class="showBar ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-full opacity-0'"
  >
    <div class="mx-auto flex max-w-2xl flex-col gap-2.5 rounded-xl border border-border bg-surface/95 px-3.5 py-3 shadow-elevated backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-4">
      <div class="flex items-center justify-between gap-2 sm:min-w-0 sm:flex-1">
        <div class="min-w-0">
          <p class="truncate text-xs font-bold text-primary sm:text-sm">{{ copy.floatingHook }}</p>
          <p class="hidden truncate text-[11px] text-muted-foreground sm:block">
            مشاوره مستقیم با {{ lawyerName }}، وکیل پایه یک دادگستری
          </p>
        </div>

        <button
          type="button"
          aria-label="بستن"
          class="rounded-lg p-1 text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-foreground sm:hidden"
          @click="handleClose"
        >
          <X class="h-4 w-4" />
        </button>
      </div>

      <div class="grid grid-cols-3 gap-2 sm:flex sm:shrink-0 sm:items-center">
        <a
          :href="phoneHref"
          class="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-2.5 py-2 text-xs font-bold text-primary transition-colors hover:border-primary sm:px-3"
          @click="emit('trackCta', 'phone', 'floating_cta')"
        >
          <Phone class="h-3.5 w-3.5 text-accent" />
          <span>تماس</span>
        </a>

        <a
          :href="whatsappHref"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-2.5 py-2 text-xs font-bold text-primary transition-colors hover:border-primary sm:px-3"
          @click="emit('trackCta', 'whatsapp', 'floating_cta')"
        >
          <MessageSquare class="h-3.5 w-3.5 text-secondary" />
          <span>واتساپ</span>
        </a>

        <a
          :href="eitaaHref"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-2.5 py-2 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-light sm:px-3.5"
          @click="emit('trackCta', 'eitaa', 'floating_cta')"
        >
          <UiEitaaIcon class="h-3.5 w-3.5 text-accent" />
          <span>ایتا</span>
        </a>

        <button
          type="button"
          aria-label="بستن"
          class="hidden rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-foreground sm:inline-flex"
          @click="handleClose"
        >
          <X class="h-4 w-4" />
        </button>
      </div>
    </div>
  </div>
</template>
