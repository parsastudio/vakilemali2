<script setup lang="ts">
const config = useRuntimeConfig();
</script>

<template>
  <section class="mx-auto flex min-h-[70vh] max-w-4xl flex-col items-center justify-center px-4 text-center">
    <span class="mb-4 inline-flex items-center rounded-full border border-border bg-surface px-4 py-1.5 text-xs font-bold text-accent shadow-card">
      زیرساخت فاز ۱ آماده بهره‌برداری
    </span>
    <h1 class="mb-3 text-3xl font-bold text-primary md:text-5xl">
      {{ config.public.siteName }}
    </h1>
    <p class="max-w-xl text-sm text-muted-foreground md:text-base">
      پلتفرم تخصصی حقوقی با معماری ماژولار Nuxt 4، TypeScript Strict و سیستم طراحی متمرکز.
    </p>
  </section>
</template>
