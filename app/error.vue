<script setup lang="ts">
import { SearchX } from 'lucide-vue-next';
import { toPersianDigits } from '~/core/normalize';

const props = defineProps<{
  error: {
    statusCode?: number;
    statusMessage?: string;
    message?: string;
  };
}>();

const statusCode = computed(() => props.error?.statusCode ?? 404);
const isNotFound = computed(() => statusCode.value === 404);

function handleGoHome(): void {
  clearError({ redirect: '/' });
}
</script>

<template>
  <div class="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center text-foreground">
    <SearchX class="mb-6 h-20 w-20 text-accent" />
    <h1 class="mb-3 text-7xl font-bold text-primary">
      {{ toPersianDigits(statusCode) }}
    </h1>
    <p class="mb-4 text-2xl font-bold">
      {{ isNotFound ? 'صفحه مورد نظر پیدا نشد' : 'خطایی در نمایش صفحه رخ داد' }}
    </p>
    <p class="mb-8 max-w-md text-sm leading-7 text-muted-foreground md:text-base">
      {{
        isNotFound
          ? 'متأسفیم، به نظر می‌رسد آدرسی که وارد کرده‌اید یا پستی که به دنبال آن بودید در دسترس نیست.'
          : error?.message || 'لطفاً به صفحه اصلی بازگردید و دوباره تلاش کنید.'
      }}
    </p>
    <button
      type="button"
      class="rounded-xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground shadow-card transition-colors hover:bg-primary-light"
      @click="handleGoHome"
    >
      بازگشت به صفحه اصلی
    </button>
  </div>
</template>
