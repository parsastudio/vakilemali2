<script setup lang="ts">
import { X } from 'lucide-vue-next';
import { buildEitaaHref, buildWhatsappHref, getCategoryCtaCopy } from '~/core/ctaContent';
import type { CtaChannel, CtaPlacement } from '~/domain/analytics';
import type { ResolvedCtaCopy } from '~/domain/cta';

const props = withDefaults(
  defineProps<{
    phoneNumber: string;
    eitaaId: string;
    lawyerName: string;
    ctaCopy?: ResolvedCtaCopy;
    categorySlug?: string | null;
    currentPath: string;
    suppressed?: boolean;
  }>(),
  {
    ctaCopy: undefined,
    categorySlug: 'default',
    suppressed: false,
  },
);

const emit = defineEmits<{
  trackCta: [channel: CtaChannel, placement: CtaPlacement];
}>();

const SCROLL_INTRO_PX = 320;
const MIN_ENGAGED_SCROLL_PX = 100;
const ACTIVE_DWELL_SECONDS = 7;
const HIDDEN_PREFIXES = ['/contact', '/login', '/admin'];

const currentScrollY = ref(0);
const activeSeconds = ref(0);
const isClosed = ref(false);
let dwellInterval: ReturnType<typeof setInterval> | null = null;

const copy = computed(() => props.ctaCopy ?? getCategoryCtaCopy(props.categorySlug));
const eitaaHref = computed(() => buildEitaaHref(props.eitaaId));
const whatsappHref = computed(() =>
  buildWhatsappHref(props.phoneNumber, copy.value.whatsappText),
);
const isHiddenRoute = computed(() =>
  HIDDEN_PREFIXES.some((prefix) => props.currentPath.startsWith(prefix)),
);
const hasEngagementTrigger = computed(
  () =>
    currentScrollY.value > SCROLL_INTRO_PX ||
    (currentScrollY.value > MIN_ENGAGED_SCROLL_PX && activeSeconds.value >= ACTIVE_DWELL_SECONDS),
);
const showBar = computed(
  () =>
    !isHiddenRoute.value &&
    !isClosed.value &&
    !props.suppressed &&
    hasEngagementTrigger.value,
);

function handleScroll(): void {
  currentScrollY.value = window.scrollY;
}

function handleClose(): void {
  isClosed.value = true;
}

onMounted(() => {
  handleScroll();
  window.addEventListener('scroll', handleScroll, { passive: true });
  dwellInterval = setInterval(() => {
    if (document.visibilityState === 'visible') {
      activeSeconds.value += 1;
      if (activeSeconds.value >= ACTIVE_DWELL_SECONDS && dwellInterval) {
        clearInterval(dwellInterval);
        dwellInterval = null;
      }
    }
  }, 1000);
});

onBeforeUnmount(() => {
  window.removeEventListener('scroll', handleScroll);
  if (dwellInterval) {
    clearInterval(dwellInterval);
  }
});
</script>

<template>
  <div
    v-if="!isHiddenRoute"
    role="region"
    aria-label="ارتباط سریع"
    class="fixed right-0 bottom-0 left-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-all duration-300 sm:pb-4 lg:hidden"
    :class="showBar ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-full opacity-0'"
  >
    <div class="mx-auto flex max-w-xl items-center justify-between gap-2 rounded-xl border border-border bg-surface/95 px-3 py-2.5 shadow-elevated backdrop-blur-md">
      <div class="min-w-0 flex-1">
        <p class="truncate text-xs font-bold text-primary">{{ copy.hook }}</p>
        <p class="truncate text-[10px] text-muted-foreground">
          ارسال مدرک یا ویس • {{ lawyerName }}
        </p>
      </div>

      <div class="flex shrink-0 items-center gap-1.5">
        <a
          :href="eitaaHref"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-light"
          @click="emit('trackCta', 'eitaa', 'floating_cta')"
        >
          <UiEitaaIcon class="h-3.5 w-3.5 text-accent" />
          <span>ایتا</span>
        </a>

        <a
          :href="whatsappHref"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-1 rounded-lg border border-primary/30 bg-surface-subtle px-2.5 py-2 text-xs font-bold text-primary transition-colors hover:border-primary"
          @click="emit('trackCta', 'whatsapp', 'floating_cta')"
        >
          <UiWhatsappIcon class="h-3.5 w-3.5 text-secondary" />
          <span>واتساپ</span>
        </a>

        <button
          type="button"
          aria-label="بستن"
          class="rounded-lg p-1 text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-foreground"
          @click="handleClose"
        >
          <X class="h-4 w-4" />
        </button>
      </div>
    </div>
  </div>
</template>
