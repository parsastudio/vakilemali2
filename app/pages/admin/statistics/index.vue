<script setup lang="ts">
import { LogOut, ShieldCheck } from 'lucide-vue-next';

definePageMeta({
  middleware: 'admin',
});

useSeoMeta({
  title: 'داشبورد مدیریت | وکیل مالی',
  robots: 'noindex, nofollow',
});

const { logout, isSubmitting } = useAuth();
</script>

<template>
  <section class="mx-auto max-w-5xl px-4 py-12">
    <div class="flex flex-col items-start justify-between gap-4 rounded-2xl border border-border bg-surface p-6 shadow-card sm:flex-row sm:items-center">
      <div class="flex items-center gap-3">
        <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-success-surface text-success">
          <ShieldCheck class="h-6 w-6" />
        </div>
        <div>
          <h1 class="text-xl font-bold text-primary">پنل مدیریت محافظت‌شده</h1>
          <p class="text-sm text-muted-foreground">
            احراز هویت JWT با موفقیت تایید شد. داشبورد تحلیلی کامل در فاز ۶ تکمیل می‌شود.
          </p>
        </div>
      </div>

      <button
        type="button"
        :disabled="isSubmitting"
        class="inline-flex items-center gap-2 rounded-xl border border-destructive-border bg-destructive-surface px-4 py-2.5 text-sm font-bold text-destructive transition-colors hover:bg-destructive hover:text-primary-foreground disabled:opacity-60"
        @click="logout"
      >
        <LogOut class="h-4 w-4" />
        <span>خروج از حساب</span>
      </button>
    </div>
  </section>
</template>
