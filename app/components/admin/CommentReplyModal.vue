<script setup lang="ts">
import { Loader2, MessageSquare } from 'lucide-vue-next';
import type { AdminCommentItemDto, ReplyCommentInput } from '~/domain/commentAdmin';

const props = defineProps<{
  parentComment: AdminCommentItemDto | null;
  isSubmitting: boolean;
}>();

const emit = defineEmits<{
  close: [];
  submit: [payload: ReplyCommentInput];
}>();

const config = useRuntimeConfig();
const authorName = ref(config.public.lawyerName || 'ادمین');
const authorEmail = ref('');
const content = ref('');

watch(
  () => props.parentComment,
  (next) => {
    if (next) {
      content.value = '';
    }
  },
);

function handleSubmit(): void {
  if (!props.parentComment || props.isSubmitting) return;
  emit('submit', {
    parentId: props.parentComment.id,
    postId: props.parentComment.postId,
    authorName: authorName.value,
    authorEmail: authorEmail.value || null,
    content: content.value,
  });
}
</script>

<template>
  <UiAppModal
    :is-open="Boolean(parentComment)"
    title="ارسال پاسخ به دیدگاه"
    @close="emit('close')"
  >
    <form v-if="parentComment" class="space-y-5 p-6" @submit.prevent="handleSubmit">
          <div class="rounded-xl border border-border bg-surface-subtle p-4">
            <p class="mb-1 flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
              <MessageSquare class="h-3.5 w-3.5" />
              <span>در پاسخ به {{ parentComment.authorName }}:</span>
            </p>
            <p class="line-clamp-2 text-sm text-foreground/80">«{{ parentComment.content }}»</p>
          </div>

          <div class="grid gap-4 md:grid-cols-2">
            <div class="space-y-1.5">
              <label class="text-xs font-bold text-foreground">نام پاسخ‌دهنده</label>
              <input
                v-model="authorName"
                type="text"
                required
                :disabled="isSubmitting"
                class="w-full rounded-xl border border-input-border bg-input-bg px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-primary"
              >
            </div>

            <div class="space-y-1.5">
              <label class="text-xs font-bold text-foreground">ایمیل (اختیاری)</label>
              <input
                v-model="authorEmail"
                type="email"
                dir="ltr"
                :disabled="isSubmitting"
                class="w-full rounded-xl border border-input-border bg-input-bg px-3.5 py-2.5 text-left text-sm text-foreground outline-none focus:border-primary"
              >
            </div>
          </div>

          <div class="space-y-1.5">
            <label class="text-xs font-bold text-foreground">متن پاسخ</label>
            <textarea
              v-model="content"
              rows="5"
              required
              :disabled="isSubmitting"
              placeholder="پاسخ حقوقی خود را بنویسید..."
              class="w-full rounded-xl border border-input-border bg-input-bg p-3.5 text-sm leading-relaxed text-foreground outline-none focus:border-primary"
            />
          </div>

          <div class="flex justify-end gap-3 border-t border-border pt-4">
            <button
              type="button"
              :disabled="isSubmitting"
              class="rounded-xl border border-border px-5 py-2.5 text-sm font-bold text-foreground hover:bg-surface-subtle"
              @click="emit('close')"
            >
              انصراف
            </button>
            <button
              type="submit"
              :disabled="isSubmitting"
              class="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary-light disabled:opacity-60"
            >
              <Loader2 v-if="isSubmitting" class="h-4 w-4 animate-spin" />
              <span>ارسال و تایید پاسخ</span>
            </button>
          </div>
    </form>
  </UiAppModal>
</template>
