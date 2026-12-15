<script setup lang="ts">
import { Loader2, Send } from 'lucide-vue-next';
import type { CommentSubmitPayload } from '~/composables/usePostComments';

const props = withDefaults(
  defineProps<{
    parentId?: number | null;
    isSubmitting: boolean;
    feedback: { success: boolean; text: string } | null;
  }>(),
  {
    parentId: null,
  },
);

const emit = defineEmits<{
  submit: [payload: CommentSubmitPayload];
  cancelReply: [];
  clearFeedback: [];
}>();

const authorName = ref('');
const authorEmail = ref('');
const content = ref('');

function handleFormSubmit(): void {
  if (props.isSubmitting) return;
  emit('submit', {
    parentId: props.parentId,
    authorName: authorName.value,
    authorEmail: authorEmail.value,
    content: content.value,
  });
}

watch(
  () => props.feedback,
  (next) => {
    if (next?.success) {
      authorName.value = '';
      authorEmail.value = '';
      content.value = '';
    }
  },
);
</script>

<template>
  <form
    class="space-y-4 rounded-2xl border p-5 shadow-card"
    :class="parentId ? 'border-accent/40 bg-surface-subtle/50' : 'border-border bg-surface'"
    @submit.prevent="handleFormSubmit"
  >
    <h4 class="border-b border-border pb-2 text-lg font-bold text-primary">
      {{ parentId ? 'ارسال پاسخ به دیدگاه' : 'ثبت دیدگاه یا تجربه شما' }}
    </h4>

    <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div class="space-y-1.5">
        <label :for="`author-name-${parentId ?? 'root'}`" class="block text-xs font-bold text-foreground">
          نام و نام خانوادگی *
        </label>
        <input
          :id="`author-name-${parentId ?? 'root'}`"
          v-model="authorName"
          type="text"
          required
          :disabled="isSubmitting"
          placeholder="مثال: علی رضایی"
          class="w-full rounded-xl border border-input-border bg-input-bg px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-input-focus focus:ring-2 focus:ring-primary/15"
          @input="emit('clearFeedback')"
        >
      </div>

      <div class="space-y-1.5">
        <label :for="`author-email-${parentId ?? 'root'}`" class="block text-xs font-bold text-foreground">
          ایمیل (اختیاری)
        </label>
        <input
          :id="`author-email-${parentId ?? 'root'}`"
          v-model="authorEmail"
          type="email"
          dir="ltr"
          :disabled="isSubmitting"
          placeholder="name@example.com"
          class="w-full rounded-xl border border-input-border bg-input-bg px-3.5 py-2.5 text-left text-sm text-foreground outline-none focus:border-input-focus focus:ring-2 focus:ring-primary/15"
          @input="emit('clearFeedback')"
        >
      </div>
    </div>

    <div class="space-y-1.5">
      <label :for="`comment-content-${parentId ?? 'root'}`" class="block text-xs font-bold text-foreground">
        متن نظر یا پرسش *
      </label>
      <textarea
        :id="`comment-content-${parentId ?? 'root'}`"
        v-model="content"
        rows="4"
        required
        :disabled="isSubmitting"
        placeholder="دیدگاه یا سوال عمومی خود را درباره این مطلب بنویسید..."
        class="w-full rounded-xl border border-input-border bg-input-bg px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-input-focus focus:ring-2 focus:ring-primary/15"
        @input="emit('clearFeedback')"
      />
    </div>

    <div
      v-if="feedback"
      role="status"
      class="rounded-xl border p-3 text-sm font-bold"
      :class="
        feedback.success
          ? 'border-success-border bg-success-surface text-success'
          : 'border-destructive-border bg-destructive-surface text-destructive'
      "
    >
      {{ feedback.text }}
    </div>

    <div class="flex items-center gap-4 pt-1">
      <button
        type="submit"
        :disabled="isSubmitting"
        class="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-card transition-colors hover:bg-primary-light disabled:opacity-60"
      >
        <Loader2 v-if="isSubmitting" class="h-4 w-4 animate-spin" />
        <Send v-else class="h-4 w-4" />
        <span>{{ isSubmitting ? 'در حال ثبت...' : 'ارسال دیدگاه' }}</span>
      </button>

      <button
        v-if="parentId"
        type="button"
        class="text-sm font-bold text-muted-foreground hover:text-destructive"
        @click="emit('cancelReply')"
      >
        لغو پاسخ
      </button>
    </div>
  </form>
</template>
