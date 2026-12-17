<script setup lang="ts">
import { BAR_ADMISSION_JALALI_YEAR, getPracticeYears } from '~/core/date';

withDefaults(
  defineProps<{
    variant?: 'hero' | 'band';
  }>(),
  {
    variant: 'hero',
  },
);

const practiceYears = getPracticeYears();
</script>

<template>
  <div
    v-if="variant === 'band'"
    class="border-b border-border bg-surface-subtle/50"
  >
    <div class="mx-auto grid max-w-6xl grid-cols-1 divide-y divide-border px-4 sm:grid-cols-3 sm:divide-x sm:divide-x-reverse sm:divide-y-0">
      <div class="py-5 text-center sm:py-6">
        <div class="mb-1 text-xl font-bold text-primary md:text-2xl">
          {{ toPersianDigits(practiceYears) }} سال
        </div>
        <div class="text-xs text-muted-foreground md:text-sm">سابقه وکالت مستمر</div>
      </div>
      <div class="py-5 text-center sm:py-6">
        <div class="mb-1 text-xl font-bold text-primary md:text-2xl">
          از سال {{ toPersianDigits(BAR_ADMISSION_JALALI_YEAR) }}
        </div>
        <div class="text-xs text-muted-foreground md:text-sm">عضو کانون وکلای دادگستری</div>
      </div>
      <div class="py-5 text-center sm:py-6">
        <div class="mb-1 text-xl font-bold text-primary md:text-2xl">پایه یک</div>
        <div class="text-xs text-muted-foreground md:text-sm">وکالت تخصصی مالی، ملکی و قراردادها</div>
      </div>
    </div>
  </div>

  <div
    v-else
    class="mt-10 grid grid-cols-1 gap-6 border-t border-border pt-7 sm:grid-cols-3"
  >
    <div>
      <p class="text-xl font-bold text-primary md:text-2xl">
        {{ toPersianDigits(practiceYears) }} سال
      </p>
      <p class="mt-1 text-xs leading-5 text-muted-foreground">
        سابقه وکالت مستمر (از {{ toPersianDigits(BAR_ADMISSION_JALALI_YEAR) }})
      </p>
    </div>
    <div>
      <p class="text-xl font-bold text-primary md:text-2xl">پایه یک</p>
      <p class="mt-1 text-xs leading-5 text-muted-foreground">
        عضو رسمی کانون وکلای دادگستری
      </p>
    </div>
    <div>
      <p class="text-xl font-bold text-primary md:text-2xl">تخصصی</p>
      <p class="mt-1 text-xs leading-5 text-muted-foreground">
        پرونده‌های مالی، ملکی و قراردادها
      </p>
    </div>
  </div>
</template>
