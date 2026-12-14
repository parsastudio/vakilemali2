<template>
  <NuxtErrorBoundary>
    <slot />
    <template #error="{ clearError }">
      <div class="mx-auto max-w-3xl px-4 py-12">
        <UiAppErrorState @retry="clearError" />
      </div>
    </template>
  </NuxtErrorBoundary>
</template>
