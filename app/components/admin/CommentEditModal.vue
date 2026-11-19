<script setup lang="ts">
import { Loader2, Mail, MessageSquare, User, X } from 'lucide-vue-next';
import type { AdminCommentItemDto, EditCommentInput } from '~/domain/commentAdmin';

const props = defineProps<{
  comment: AdminCommentItemDto | null;
  isSubmitting: boolean;
}>();

const emit = defineEmits<{
  close: [];
  save: [id: number, payload: EditCommentInput];
}>();

const authorName = ref('');
const authorEmail = ref('');
const content = ref('');

watch(
  () => props.comment,
  (next) => {
    if (next) {
      authorName.value = next.authorName;
      authorEmail.value = next.authorEmail ?? '';
      content.value = next.content;
    }
  },
  { immediate: true },
);

function handleSubmit(): void {
  if (!props.comment || props.isSubmitting) return;
  emit('save', props.comment.id, {
    authorName: authorName.value,
    authorEmail: authorEmail.value || null,
    content: content.value,
  });
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="comment"
      role="dialog"
      aria-modal="true"
      class="fixed inset-0 z-50 flex items-center justify-center bg-shell-dark/60 p-4 backdrop-blur-sm"
      @click="emit('close')"
    >
      <div
        class="w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-surface shadow-elevated"
        @click.stop
      >
        <div class="flex items-center justify-between border-b border-border bg-surface-subtle px-6 py-4">
          <h3 class="text-lg font-bold text-primary">ویرایش دیدگاه</h3>
          <button type="button" class="rounded-full p-1.5 text-muted-foreground hover:text-foreground" @click="emit('close')">
            <X class="h-5 w-5" />
          </button>
        </div>

        <form class="space-y-5 p-6" @submit.prevent="handleSubmit">
          <div class="grid gap-4 md:grid-cols-2">
            <div class="space-y-1.5">
              <label class="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <User class="h-4 w-4 text-muted-foreground" />
                <span>نام نویسنده</span>
              </label>
              <input
                v-model="authorName"
                type="text"
                required
                :disabled="isSubmitting"
                class="w-full rounded-xl border border-input-border bg-input-bg px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-primary"
              />
            </div>

            <div class="space-y-1.5">
              <label class="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Mail class="h-4 w-4 text-muted-foreground" />
                <span>ایمیل</span>
              </label>
              <input
                v-model="authorEmail"
                type="email"
                dir="ltr"
                :disabled="isSubmitting"
                class="w-full rounded-xl border border-input-border bg-input-bg px-3.5 py-2.5 text-left text-sm text-foreground outline-none focus:border-primary"
              />
            </div>
          </div>

          <div class="space-y-1.5">
            <label class="flex items-center gap-1.5 text-xs font-bold text-foreground">
              <MessageSquare class="h-4 w-4 text-muted-foreground" />
              <span>متن دیدگاه</span>
            </label>
            <textarea
              v-model="content"
              rows="5"
              required
              :disabled="isSubmitting"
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
              <span>ذخیره تغییرات</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>
