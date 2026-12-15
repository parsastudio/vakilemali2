<script setup lang="ts">
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  MessageSquare,
  Phone,
  ShieldAlert,
} from 'lucide-vue-next';
import {
  buildEitaaHref,
  buildWhatsappHref,
  LEGAL_SERVICES,
} from '~/core/ctaContent';
import type { CtaChannel, CtaPlacement } from '~/domain/analytics';

const props = defineProps<{
  phoneNumber: string;
  eitaaId: string;
}>();

const emit = defineEmits<{
  trackCta: [channel: CtaChannel, placement: CtaPlacement];
}>();

const selectedSlug = ref(LEGAL_SERVICES[0]!.slug);

const activeService = computed(
  () => LEGAL_SERVICES.find((item) => item.slug === selectedSlug.value) ?? LEGAL_SERVICES[0]!,
);

const eitaaHref = computed(() => buildEitaaHref(props.eitaaId));
const whatsappHref = computed(() => buildWhatsappHref(props.phoneNumber));
</script>

<template>
  <section class="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 md:py-24">
    <div class="mb-8 flex flex-col justify-between gap-4 border-b border-border pb-6 md:flex-row md:items-end">
      <div>
        <p class="mb-2 text-xs font-bold tracking-wide text-accent-text">
          راهنمای هوشمند شروع پرونده
        </p>
        <h2 class="text-2xl font-bold text-primary md:text-3xl">
          موضوع پرونده شما چیست؟
        </h2>
      </div>
      <p class="max-w-md text-sm leading-7 text-muted-foreground">
        حوزه حقوقی خود را انتخاب کنید تا اولین اقدام درست و مدارک مورد نیاز را ببینید.
      </p>
    </div>

    <div class="grid gap-6 lg:grid-cols-12 lg:items-start">
      <div
        role="tablist"
        aria-label="انتخاب موضوع پرونده"
        class="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:col-span-5 lg:grid-cols-1"
      >
        <button
          v-for="(service, idx) in LEGAL_SERVICES"
          :key="service.slug"
          type="button"
          role="tab"
          :aria-selected="selectedSlug === service.slug"
          class="flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-right transition-colors"
          :class="
            selectedSlug === service.slug
              ? 'border-primary bg-primary text-primary-foreground shadow-card'
              : 'border-border bg-surface text-foreground hover:border-primary/40 hover:bg-surface-subtle/60'
          "
          @click="selectedSlug = service.slug"
        >
          <span class="flex min-w-0 items-center gap-2.5">
            <span
              class="text-xs font-bold tabular-nums"
              :class="selectedSlug === service.slug ? 'text-accent' : 'text-accent-text'"
            >
              {{ toPersianDigits(String(idx + 1).padStart(2, '0')) }}
            </span>
            <span class="truncate text-xs font-bold sm:text-sm">{{ service.title }}</span>
          </span>
          <ArrowLeft
            class="hidden h-4 w-4 shrink-0 lg:block"
            :class="selectedSlug === service.slug ? 'text-accent opacity-100' : 'opacity-0'"
          />
        </button>
      </div>

      <div
        role="tabpanel"
        class="rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-8 lg:col-span-7"
      >
        <div class="border-b border-border pb-5">
          <p class="mb-1.5 text-xs font-bold text-accent-text">
            راهنمای اولیه پرونده
          </p>
          <h3 class="text-xl font-bold text-primary sm:text-2xl">
            {{ activeService.title }}
          </h3>
          <p class="mt-2 text-sm leading-7 text-muted-foreground">
            {{ activeService.desc }}
          </p>
        </div>

        <div class="mt-5 space-y-5">
          <div class="rounded-xl border border-accent/35 bg-accent/5 p-4">
            <p class="mb-1.5 flex items-center gap-2 text-xs font-bold text-primary">
              <ShieldAlert class="h-4 w-4 text-accent" />
              <span>اولین اقدام درست در این شرایط:</span>
            </p>
            <p class="text-sm leading-7 text-foreground">
              {{ activeService.immediateAction }}
            </p>
          </div>

          <div>
            <p class="mb-2.5 flex items-center gap-2 text-xs font-bold text-primary">
              <FileText class="h-4 w-4 text-accent" />
              <span>مدارکی که برای بررسی اولیه بهتر است آماده کنید:</span>
            </p>
            <ul class="space-y-2">
              <li
                v-for="doc in activeService.requiredDocs"
                :key="doc"
                class="flex items-start gap-2 text-sm text-muted-foreground"
              >
                <CheckCircle2 class="mt-1 h-4 w-4 shrink-0 text-secondary" />
                <span>{{ doc }}</span>
              </li>
            </ul>
          </div>

          <div class="flex flex-col gap-2.5 border-t border-border pt-5 sm:flex-row sm:flex-wrap">
            <NuxtLink
              :to="`/contact?subject=${activeService.contactSubject}`"
              class="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-light sm:text-sm"
            >
              <Phone class="h-4 w-4 text-accent" />
              <span>ثبت درخواست بررسی این موضوع</span>
            </NuxtLink>

            <a
              :href="eitaaHref"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface-subtle px-4 py-3 text-xs font-bold text-primary transition-colors hover:border-primary sm:text-sm"
              @click="emit('trackCta', 'eitaa', 'home_hero')"
            >
              <UiEitaaIcon class="h-4 w-4 text-accent" />
              <span>ارسال مدارک در ایتا</span>
            </a>

            <a
              :href="whatsappHref"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface-subtle px-4 py-3 text-xs font-bold text-primary transition-colors hover:border-primary sm:text-sm"
              @click="emit('trackCta', 'whatsapp', 'home_hero')"
            >
              <MessageSquare class="h-4 w-4 text-secondary" />
              <span>واتساپ</span>
            </a>
          </div>

          <div class="pt-1">
            <NuxtLink
              :to="`/articles?category=${activeService.slug}`"
              class="inline-flex items-center gap-1.5 text-xs font-bold text-accent-text hover:underline"
            >
              <span>مطالعه مقالات و رویه‌های قضایی «{{ activeService.title }}»</span>
              <ArrowLeft class="h-3.5 w-3.5" />
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>

    <div class="mt-8 border-t border-border pt-6">
      <div class="flex flex-wrap items-center gap-2 text-xs">
        <span class="font-bold text-muted-foreground">دسترسی سریع به مقالات حوزه‌ها:</span>
        <NuxtLink
          v-for="service in LEGAL_SERVICES"
          :key="service.slug"
          :to="`/articles?category=${service.slug}`"
          class="rounded-lg border border-border bg-surface px-3 py-1.5 font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        >
          {{ service.title }}
        </NuxtLink>
      </div>
    </div>
  </section>
</template>
