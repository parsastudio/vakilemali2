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
    bottomCtaVisible?: boolean;
  }>(),
  {
    ctaCopy: undefined,
    categorySlug: 'default',
    bottomCtaVisible: false,
  },
);

const emit = defineEmits<{
  trackCta: [channel: CtaChannel, placement: CtaPlacement];
}>();

const SCROLL_PERCENT_TRIGGER = 40;
const TIME_TRIGGER_MS = 20_000;
const HIDDEN_PREFIXES = ['/contact', '/login', '/admin'];
const STORAGE_KEY = 'cta_closed_at';

const hasPassedTop = ref(false);
const hasScrolledEnough = ref(false);
const hasTimeElapsed = ref(false);
const isClosed = ref(false);
let dwellTimer: ReturnType<typeof setTimeout> | null = null;

const copy = computed(() => props.ctaCopy ?? getCategoryCtaCopy(props.categorySlug));
const eitaaHref = computed(() => buildEitaaHref(props.eitaaId));
const whatsappHref = computed(() =>
  buildWhatsappHref(props.phoneNumber, copy.value.whatsappText),
);
const isHiddenRoute = computed(() =>
  HIDDEN_PREFIXES.some((prefix) => props.currentPath.startsWith(prefix)),
);
const showBar = computed(
  () =>
    !isHiddenRoute.value &&
    !isClosed.value &&
    !props.bottomCtaVisible &&
    hasPassedTop.value &&
    (hasScrolledEnough.value || hasTimeElapsed.value),
);

function handleScroll(): void {
  const scrollY = window.scrollY;
  hasPassedTop.value = scrollY > 180;
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const percent = scrollable > 0 ? (scrollY / scrollable) * 100 : 0;
  if (percent >= SCROLL_PERCENT_TRIGGER) {
    hasScrolledEnough.value = true;
  }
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
  dwellTimer = setTimeout(() => {
    hasTimeElapsed.value = true;
  }, TIME_TRIGGER_MS);
});

onBeforeUnmount(() => {
  window.removeEventListener('scroll', handleScroll);
  if (dwellTimer) {
    clearTimeout(dwellTimer);
  }
});
</script>

<template>
  <div
    v-if="!isHiddenRoute"
    class="fixed right-0 bottom-0 left-0 z-40 px-3 pb-3 transition-all duration-300 sm:pb-4 lg:hidden"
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
