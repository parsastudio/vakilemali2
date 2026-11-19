<script setup lang="ts">
import { CheckCircle2, ChevronLeft, ChevronUp, Clock, Phone, ShieldAlert, X } from 'lucide-vue-next';
import { getCategoryCtaCopy } from '~/core/ctaContent';

const props = withDefaults(
  defineProps<{
    phoneNumber: string;
    eitaaId: string;
    categorySlug?: string | null;
    currentPath: string;
  }>(),
  {
    categorySlug: 'default',
  },
);

const SCROLL_TRIGGER = 150;
const HIDDEN_PREFIXES = ['/contact', '/login', '/admin'];
const STORAGE_KEY = 'cta_closed_at';

const isScrolled = ref(false);
const isClosed = ref(false);

const copy = computed(() => getCategoryCtaCopy(props.categorySlug));
const isHiddenRoute = computed(() => HIDDEN_PREFIXES.some((prefix) => props.currentPath.startsWith(prefix)));
const showMainBar = computed(() => !isHiddenRoute.value && !isClosed.value && isScrolled.value);
const showReopenButton = computed(() => !isHiddenRoute.value && isClosed.value);

const phoneHref = computed(() => `tel:${props.phoneNumber.replace(/\D/g, '')}`);
const eitaaHref = computed(() => `https://eitaa.com/${props.eitaaId}`);

function handleScroll(): void {
  isScrolled.value = window.scrollY > SCROLL_TRIGGER;
}

function handleClose(): void {
  isClosed.value = true;
  localStorage.setItem(STORAGE_KEY, String(Date.now()));
}

function handleReopen(): void {
  isClosed.value = false;
  localStorage.removeItem(STORAGE_KEY);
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
  <div v-if="!isHiddenRoute">
    <button
      v-if="showReopenButton"
      type="button"
      class="fixed bottom-5 left-5 z-40 flex items-center gap-2 rounded-full bg-gradient-to-r from-cta-whatsapp-start to-cta-whatsapp-end px-4 py-3 text-sm font-bold text-accent-foreground shadow-elevated transition-transform hover:scale-105"
      @click="handleReopen"
    >
      <span>سوال فوری دارم</span>
      <ChevronUp class="h-4 w-4" />
    </button>

    <div
      class="fixed right-0 bottom-0 left-0 z-40 transition-transform duration-300"
      :class="showMainBar ? 'translate-y-0' : 'translate-y-full pointer-events-none'"
    >
      <div v-if="showMainBar" class="relative mx-auto h-0 max-w-6xl">
        <button
          type="button"
          aria-label="بستن نوار مشاوره"
          class="absolute -top-9 left-3 rounded-full border border-shell-dark-elevated bg-shell-dark p-1.5 text-shell-dark-muted hover:text-destructive"
          @click="handleClose"
        >
          <X class="h-4 w-4" />
        </button>
      </div>

      <div class="border-t border-shell-dark-elevated bg-shell-dark text-shell-dark-foreground shadow-elevated">
        <div class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-3 md:flex-row md:gap-6 md:py-4">
          <div class="w-full flex-1 text-right">
            <div class="flex items-center gap-2">
              <ShieldAlert class="hidden h-4 w-4 text-accent md:block" />
              <h3 class="text-sm font-bold md:text-base">{{ copy.floatingHook }}</h3>
            </div>
            <p class="mt-0.5 hidden text-xs text-shell-dark-muted md:block">{{ copy.floatingSub }}</p>
            <div class="mt-1 flex items-center gap-1.5 text-[11px] text-shell-dark-muted">
              <CheckCircle2 class="h-3.5 w-3.5 text-accent" />
              <span>بررسی مستقیم توسط وکیل (نه اپراتور)</span>
              <span class="hidden items-center gap-1 text-cta-eitaa-start sm:inline-flex">
                <Clock class="h-3 w-3" />
                اقدام سریع می‌تواند جلوی ضرر را بگیرد
              </span>
            </div>
          </div>

          <div class="flex h-12 w-full items-stretch gap-2 md:h-13 md:w-auto">
            <a
              :href="phoneHref"
              class="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-shell-dark-elevated bg-shell-dark-elevated/50 px-3 text-xs font-bold transition-colors hover:bg-shell-dark-elevated md:w-32"
            >
              <Phone class="h-4 w-4 text-accent" />
              <span>تماس تلفنی</span>
            </a>

            <a
              :href="eitaaHref"
              target="_blank"
              rel="noopener noreferrer"
              class="flex flex-[2.2] items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-cta-eitaa-start to-cta-eitaa-end px-4 text-accent-foreground shadow-card transition-all hover:brightness-110 md:w-68"
            >
              <div class="flex flex-col items-start text-right leading-tight">
                <span class="text-sm font-bold">ارسال پیام در ایتا</span>
                <span class="text-[10px] opacity-90">پاسخگویی آنی و بررسی مدارک</span>
              </div>
              <ChevronLeft class="mr-auto hidden h-4 w-4 md:block" />
            </a>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
