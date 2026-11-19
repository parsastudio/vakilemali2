<script setup lang="ts">
import { parseVideoEmbedDescriptor } from '~/core/videoEmbed';

const props = defineProps<{
  embedHtml: string | null | undefined;
}>();

const descriptor = computed(() => parseVideoEmbedDescriptor(props.embedHtml));
const wrapperRef = ref<HTMLElement | null>(null);
const scriptHostRef = ref<HTMLElement | null>(null);
const isIntersecting = ref(false);
const scriptMounted = ref(false);

let observer: IntersectionObserver | null = null;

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

  targetDiv.appendChild(script);
  host.appendChild(targetDiv);
}

watch([isIntersecting, descriptor], async ([visible, desc]) => {
  if (visible && desc?.kind === 'script') {
    await nextTick();
    mountAparatScript();
  }
});

onMounted(() => {
  if (!wrapperRef.value || !descriptor.value) return;
  observer = new IntersectionObserver(
    (entries) => {
      if (entries[0]?.isIntersecting) {
        isIntersecting.value = true;
        observer?.disconnect();
      }
    },
    { rootMargin: '200px 0px', threshold: 0 },
  );
  observer.observe(wrapperRef.value);
});

onBeforeUnmount(() => {
  observer?.disconnect();
});
</script>

<template>
  <div v-if="descriptor" ref="wrapperRef" class="my-8 overflow-hidden rounded-2xl border border-border bg-surface-subtle">
    <div
      v-if="!isIntersecting"
      class="flex aspect-video w-full animate-pulse items-center justify-center bg-muted text-sm font-medium text-muted-foreground"
    >
      در حال بارگذاری ویدیو...
    </div>

    <iframe
      v-else-if="descriptor.kind === 'iframe'"
      :src="descriptor.src"
      allowfullscreen
      loading="lazy"
      class="aspect-video w-full border-0"
    />

    <div v-else ref="scriptHostRef" class="w-full" />
  </div>
</template>
