<script setup lang="ts">
import { ExternalLink, Loader2 } from 'lucide-vue-next';
import { extractAparatWatchUrl, parseVideoEmbedDescriptor } from '~/core/videoEmbed';

const props = defineProps<{
  embedHtml: string | null | undefined;
}>();

const descriptor = computed(() => parseVideoEmbedDescriptor(props.embedHtml));
const fallbackWatchUrl = computed(() =>
  descriptor.value ? extractAparatWatchUrl(descriptor.value.src) : null,
);

const wrapperRef = ref<HTMLElement | null>(null);
const scriptHostRef = ref<HTMLElement | null>(null);
const shouldMountEmbed = ref(false);
const isEmbedLoaded = ref(false);
const hasTimedOut = ref(false);
const scriptMounted = ref(false);

let observer: IntersectionObserver | null = null;
let idleFallbackTimer: ReturnType<typeof setTimeout> | null = null;
let loadTimeoutTimer: ReturnType<typeof setTimeout> | null = null;

function clearTimersAndObserver(): void {
  observer?.disconnect();
  observer = null;
  if (idleFallbackTimer) {
    clearTimeout(idleFallbackTimer);
    idleFallbackTimer = null;
  }
  if (loadTimeoutTimer) {
    clearTimeout(loadTimeoutTimer);
    loadTimeoutTimer = null;
  }
}

function handleEmbedLoaded(): void {
  isEmbedLoaded.value = true;
  hasTimedOut.value = false;
  if (loadTimeoutTimer) {
    clearTimeout(loadTimeoutTimer);
    loadTimeoutTimer = null;
  }
}

function mountAparatScript(): void {
  if (scriptMounted.value || !scriptHostRef.value || descriptor.value?.kind !== 'script') {
    return;
  }
  scriptMounted.value = true;
  const host = scriptHostRef.value;
  host.innerHTML = '';

  const targetDiv = document.createElement('div');
  targetDiv.id = descriptor.value.containerId;

  const script = document.createElement('script');
  script.type = 'text/javascript';
  script.src = descriptor.value.src;
  script.async = true;
  script.onload = () => handleEmbedLoaded();
  script.onerror = () => {
    hasTimedOut.value = true;
  };

  targetDiv.appendChild(script);
  host.appendChild(targetDiv);
}

async function activateEmbed(): Promise<void> {
  if (shouldMountEmbed.value || !descriptor.value) return;
  shouldMountEmbed.value = true;

  observer?.disconnect();
  observer = null;
  if (idleFallbackTimer) {
    clearTimeout(idleFallbackTimer);
    idleFallbackTimer = null;
  }

  loadTimeoutTimer = setTimeout(() => {
    if (!isEmbedLoaded.value) {
      hasTimedOut.value = true;
    }
  }, 10000);

  if (descriptor.value.kind === 'script') {
    await nextTick();
    mountAparatScript();
  }
}

function isNearViewport(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect();
  return rect.top <= window.innerHeight + 400 && rect.bottom >= -400;
}

function setupEmbedLoading(): void {
  clearTimersAndObserver();
  if (!wrapperRef.value || !descriptor.value) return;

  if (typeof IntersectionObserver === 'undefined' || isNearViewport(wrapperRef.value)) {
    void activateEmbed();
    return;
  }

  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        void activateEmbed();
      }
    },
    { rootMargin: '400px 0px', threshold: 0 },
  );
  observer.observe(wrapperRef.value);

  idleFallbackTimer = setTimeout(() => {
    void activateEmbed();
  }, 1500);
}

watch(
  descriptor,
  async () => {
    shouldMountEmbed.value = false;
    isEmbedLoaded.value = false;
    hasTimedOut.value = false;
    scriptMounted.value = false;
    await nextTick();
    setupEmbedLoading();
  },
  { flush: 'post' },
);

onMounted(() => {
  setupEmbedLoading();
});

onBeforeUnmount(() => {
  clearTimersAndObserver();
});
</script>

<template>
  <div v-if="descriptor" ref="wrapperRef" class="my-8 overflow-hidden rounded-2xl border border-border bg-surface-subtle">
    <div v-if="descriptor.kind === 'iframe'" class="relative aspect-video w-full">
      <iframe
        v-if="shouldMountEmbed"
        :src="descriptor.src"
        title="ویدیوی آموزشی مقاله"
        allow="autoplay; fullscreen; picture-in-picture"
        allowfullscreen
        referrerpolicy="no-referrer-when-downgrade"
        class="absolute inset-0 h-full w-full border-0"
        @load="handleEmbedLoaded"
      />

      <div
        v-if="!isEmbedLoaded && !hasTimedOut"
        class="pointer-events-none relative z-10 flex h-full w-full items-center justify-center gap-2 bg-muted text-sm font-medium text-muted-foreground"
      >
        <Loader2 class="h-4 w-4 animate-spin text-accent" />
        <span>در حال بارگذاری ویدیو...</span>
      </div>
    </div>

    <div v-else class="relative w-full">
      <div
        v-if="!isEmbedLoaded && !hasTimedOut"
        class="flex aspect-video w-full items-center justify-center gap-2 bg-muted text-sm font-medium text-muted-foreground"
      >
        <Loader2 class="h-4 w-4 animate-spin text-accent" />
        <span>در حال بارگذاری ویدیو...</span>
      </div>
      <div ref="scriptHostRef" class="w-full" />
    </div>

    <div
      v-if="hasTimedOut && !isEmbedLoaded && fallbackWatchUrl"
      class="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface px-4 py-2.5 text-xs text-muted-foreground"
    >
      <span>در صورت کندی بارگذاری پلیر، می‌توانید ویدیو را مستقیماً در آپارات ببینید.</span>
      <a
        :href="fallbackWatchUrl"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center gap-1 font-bold text-accent-text hover:text-primary"
      >
        <span>مشاهده در آپارات</span>
        <ExternalLink class="h-3.5 w-3.5" />
      </a>
    </div>
  </div>
</template>
