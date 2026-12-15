<script setup lang="ts">
defineProps<{
  lawyerName: string;
  subtitle: string;
  showAboutLink?: boolean;
}>();
</script>

<template>
  <div class="mx-auto w-full max-w-sm overflow-hidden rounded-2xl border border-border bg-background p-3">
    <div class="aspect-[4/5] w-full overflow-hidden rounded-xl bg-surface-subtle">
      <UiAppImage
        src="/uploads/lawyer-full.jpg"
        :alt="`${lawyerName} - وکیل پایه یک دادگستری`"
        priority
        img-class="h-full w-full object-cover"
      />
    </div>

    <div class="mt-4 flex items-center justify-between px-1 pb-1">
      <div>
        <p class="text-base font-bold text-primary">{{ lawyerName }}</p>
        <p class="text-xs text-muted-foreground">{{ subtitle }}</p>
      </div>
      <NuxtLink
        v-if="showAboutLink"
        to="/about-us"
        class="text-xs font-bold text-accent-text hover:underline"
      >
        معرفی وکیل و دفتر
      </NuxtLink>
    </div>
  </div>
</template>
