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

const scriptHostRef = ref<HTMLElement | null>(null);
const isEmbedLoaded = ref(false);
const hasTimedOut = ref(false);
const mountedScriptSrc = ref<string | null>(null);

let loadTimeoutTimer: ReturnType<typeof setTimeout> | null = null;

function clearLoadTimeout(): void {
  if (loadTimeoutTimer) {
    clearTimeout(loadTimeoutTimer);
    loadTimeoutTimer = null;
  }
}

function handleEmbedLoaded(): void {
  isEmbedLoaded.value = true;
  hasTimedOut.value = false;
  clearLoadTimeout();
}

function startLoadTimeout(): void {
  if (!import.meta.client) return;
  clearLoadTimeout();
  loadTimeoutTimer = setTimeout(() => {
    if (!isEmbedLoaded.value) {
      hasTimedOut.value = true;
    }
  }, 8000);
}

function mountAparatScript(containerId: string, src: string): void {
  if (!scriptHostRef.value || mountedScriptSrc.value === src) {
    return;
  }
  mountedScriptSrc.value = src;
  const host = scriptHostRef.value;
  host.innerHTML = '';

  const targetDiv = document.createElement('div');
  targetDiv.id = containerId;

  const script = document.createElement('script');
  script.type = 'text/javascript';
  script.src = src;
  script.async = true;
  script.onload = () => handleEmbedLoaded();
  script.onerror = () => {
    hasTimedOut.value = true;
    clearLoadTimeout();
  };

  targetDiv.appendChild(script);
  host.appendChild(targetDiv);
}

watch(
  descriptor,
  (next) => {
    isEmbedLoaded.value = false;
    hasTimedOut.value = false;
    mountedScriptSrc.value = null;
    clearLoadTimeout();
    if (next) {
      startLoadTimeout();
    }
  },
  { immediate: true },
);

watch(
  [descriptor, scriptHostRef],
  ([desc, host]) => {
    if (desc?.kind === 'script' && host) {
      mountAparatScript(desc.containerId, desc.src);
    }
  },
  { immediate: true, flush: 'post' },
);

onBeforeUnmount(() => {
  clearLoadTimeout();
});
</script>

<template>
  <div v-if="descriptor" class="my-8 overflow-hidden rounded-2xl border border-border bg-surface-subtle">
    <div v-if="descriptor.kind === 'iframe'" class="relative aspect-video w-full">
      <iframe
        :src="descriptor.src"
        title="ویدیوی آموزشی مقاله"
        allow="autoplay; fullscreen; picture-in-picture"
        allowfullscreen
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
