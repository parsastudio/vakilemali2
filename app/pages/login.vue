<script setup lang="ts">
import { Check, Eye, EyeOff, KeyRound, Loader2, LogIn, ShieldAlert } from 'lucide-vue-next';

definePageMeta({
  middleware: 'guest',
});

useSeoMeta({
  title: 'ورود به پنل مدیریت | وکیل مالی',
  robots: 'noindex, nofollow',
});

const { login, isSubmitting, authError, clearError } = useAuth();

const password = ref('');
const rememberMe = ref(false);
const showPassword = ref(false);

async function handleSubmit(): Promise<void> {
  await login({
    password: password.value,
    rememberMe: rememberMe.value,
  });
}
</script>

<template>
  <NuxtErrorBoundary>
    <section class="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-background px-4 py-12">
      <div class="w-full max-w-md rounded-2xl border border-border bg-surface p-8 shadow-elevated">
        <div class="mb-8 text-center">
          <div class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <KeyRound class="h-7 w-7" />
          </div>
          <h1 class="text-2xl font-bold text-primary">ورود به پنل مدیریت</h1>
          <p class="mt-2 text-sm text-muted-foreground">
            برای دسترسی به داشبورد تحلیلی و مدیریت محتوا، رمز عبور را وارد کنید.
          </p>
        </div>

        <form class="space-y-6" @submit.prevent="handleSubmit">
          <div
            v-if="authError"
            role="alert"
            class="flex items-start gap-3 rounded-xl border border-destructive-border bg-destructive-surface p-4 text-sm text-destructive"
          >
            <ShieldAlert class="mt-0.5 h-5 w-5 shrink-0" />
            <p class="font-medium leading-relaxed">{{ authError }}</p>
          </div>

          <div class="space-y-2">
            <label for="admin-password" class="block text-sm font-bold text-foreground">
              رمز عبور مدیریتی
            </label>
            <div class="relative">
              <input
                id="admin-password"
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="current-password"
                required
                :disabled="isSubmitting"
                placeholder="رمز عبور را وارد کنید..."
                class="w-full rounded-xl border border-input-border bg-input-bg py-3 pr-4 pl-12 text-base text-foreground placeholder:text-input-placeholder focus:border-input-focus focus:ring-2 focus:ring-primary/15 focus:outline-none disabled:opacity-60"
                @input="clearError"
              />
              <button
                type="button"
                class="absolute top-1/2 left-3 -translate-y-1/2 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-foreground"
                :aria-label="showPassword ? 'مخفی کردن رمز عبور' : 'نمایش رمز عبور'"
                @click="showPassword = !showPassword"
              >
                <EyeOff v-if="showPassword" class="h-5 w-5" />
                <Eye v-else class="h-5 w-5" />
              </button>
            </div>
          </div>

          <div class="flex items-center justify-between">
            <label class="flex cursor-pointer items-center gap-3 select-none">
              <input
                v-model="rememberMe"
                type="checkbox"
                class="sr-only"
                :disabled="isSubmitting"
              />
              <span
                class="relative inline-flex h-7 w-13 items-center rounded-full transition-colors"
                :class="rememberMe ? 'bg-primary' : 'bg-muted'"
              >
                <span
                  class="flex h-5 w-5 items-center justify-center rounded-full bg-surface shadow-card transition-transform"
                  :class="rememberMe ? '-translate-x-7 text-primary' : '-translate-x-1 text-transparent'"
                >
                  <Check class="h-3.5 w-3.5" />
                </span>
              </span>
              <span class="text-sm font-medium text-foreground">مرا به خاطر بسپار (۳۰ روز)</span>
            </label>
          </div>

          <button
            type="submit"
            :disabled="isSubmitting"
            class="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-base font-bold text-primary-foreground shadow-card transition-all hover:bg-primary-light disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Loader2 v-if="isSubmitting" class="h-5 w-5 animate-spin" />
            <LogIn v-else class="h-5 w-5" />
            <span>{{ isSubmitting ? 'در حال بررسی اعتبار...' : 'ورود به سیستم' }}</span>
          </button>
        </form>
      </div>
    </section>

    <template #error="{ error, clearError: resetBoundary }">
      <div class="mx-auto my-12 max-w-md rounded-2xl border border-destructive-border bg-destructive-surface p-6 text-center">
        <p class="font-bold text-destructive">خطا در بارگذاری فرم ورود</p>
        <p class="mt-2 text-xs text-muted-foreground">{{ error.message }}</p>
        <button
          type="button"
          class="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground"
          @click="resetBoundary"
        >
          تلاش مجدد
        </button>
      </div>
    </template>
  </NuxtErrorBoundary>
</template>
