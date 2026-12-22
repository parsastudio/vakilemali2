<template>
  <div class="min-h-screen bg-background text-foreground font-sans antialiased print:min-h-0 print:bg-white">
    <NuxtRouteAnnouncer />
    <NuxtLoadingIndicator color="var(--accent)" :height="3" />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </div>
</template>
