<script setup lang="ts">
import { Check, CheckCircle, Clock, ShieldAlert, X } from 'lucide-vue-next';
import type { CommentStatus } from '~/domain/commentAdmin';

withDefaults(
  defineProps<{
    currentStatus: CommentStatus;
    disabled?: boolean;
    showPending?: boolean;
    compact?: boolean;
    iconOnlySecondary?: boolean;
    iconOnlyAll?: boolean;
  }>(),
  {
    disabled: false,
    showPending: false,
    compact: false,
    iconOnlySecondary: false,
    iconOnlyAll: false,
  },
);

const emit = defineEmits<{
  change: [status: CommentStatus];
}>();
</script>

<template>
  <template v-if="iconOnlyAll">
    <button
      v-if="currentStatus !== 'approved'"
      type="button"
      :disabled="disabled"
      title="تایید"
      class="rounded-md bg-success-surface p-1 text-success disabled:opacity-50"
      @click="emit('change', 'approved')"
    >
      <Check class="h-3.5 w-3.5" />
    </button>
    <button
      v-if="currentStatus !== 'spam'"
      type="button"
      :disabled="disabled"
      title="اسپم"
      class="rounded-md bg-destructive-surface p-1 text-destructive disabled:opacity-50"
      @click="emit('change', 'spam')"
    >
      <X class="h-3.5 w-3.5" />
    </button>
  </template>

  <template v-else>
    <button
      v-if="currentStatus !== 'approved'"
      type="button"
      :disabled="disabled"
      title="تایید دیدگاه"
      class="inline-flex items-center gap-1 rounded-lg border border-success-border bg-success-surface font-bold text-success transition-colors hover:bg-success hover:text-primary-foreground disabled:opacity-50"
      :class="compact ? 'px-2.5 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'"
      @click="emit('change', 'approved')"
    >
      <CheckCircle class="h-3.5 w-3.5" />
      <span>تایید</span>
    </button>

    <button
      v-if="showPending && currentStatus !== 'pending'"
      type="button"
      :disabled="disabled"
      title="انتقال به در انتظار"
      class="inline-flex items-center gap-1 rounded-lg border border-warning-border bg-warning-surface font-bold text-warning transition-colors hover:bg-warning hover:text-primary-foreground disabled:opacity-50"
      :class="iconOnlySecondary ? 'p-1.5' : 'px-2.5 py-1 text-xs'"
      @click="emit('change', 'pending')"
    >
      <Clock class="h-3.5 w-3.5" />
      <span v-if="!iconOnlySecondary">در انتظار</span>
    </button>

    <button
      v-if="currentStatus !== 'spam'"
      type="button"
      :disabled="disabled"
      title="علامت‌گذاری به عنوان اسپم"
      class="inline-flex items-center gap-1 rounded-lg border border-destructive-border bg-destructive-surface font-bold text-destructive transition-colors hover:bg-destructive hover:text-primary-foreground disabled:opacity-50"
      :class="
        iconOnlySecondary
          ? 'p-1.5'
          : compact
            ? 'px-2 py-1 text-[11px]'
            : 'px-2.5 py-1 text-xs'
      "
      @click="emit('change', 'spam')"
    >
      <ShieldAlert class="h-3.5 w-3.5" />
      <span v-if="!iconOnlySecondary">اسپم</span>
    </button>
  </template>
</template>
