<script setup lang="ts">
import { ChevronDown, Loader2, MessageSquare, Pencil } from 'lucide-vue-next';
import type {
  AdminCommentItemDto,
  EditCommentInput,
  ReplyCommentInput,
} from '~/domain/commentAdmin';

export interface CommentReplyModalSubmitPayload {
  edit?: { id: number; payload: EditCommentInput };
  reply?: ReplyCommentInput;
}

const props = defineProps<{
  parentComment: AdminCommentItemDto | null;
  isSubmitting: boolean;
}>();

const emit = defineEmits<{
  close: [];
  submit: [payload: CommentReplyModalSubmitPayload];
}>();

const config = useRuntimeConfig();
const originalAuthorName = ref('');
const originalAuthorEmail = ref('');
const originalContent = ref('');
const showOriginalMeta = ref(false);

const replyAuthorName = ref(config.public.lawyerName || 'ادمین');
const replyAuthorEmail = ref('');
const replyContent = ref('');
const showReplyAuthorOptions = ref(false);

watch(
  () => props.parentComment,
  (next) => {
    if (next) {
      originalAuthorName.value = next.authorName;
      originalAuthorEmail.value = next.authorEmail ?? '';
      originalContent.value = next.content;
      showOriginalMeta.value = false;

      replyContent.value = '';
      showReplyAuthorOptions.value = false;
    }
  },
  { immediate: true },
);

const hasOriginalChanges = computed(() => {
  if (!props.parentComment) return false;
  return (
    originalAuthorName.value.trim() !== props.parentComment.authorName.trim() ||
    (originalAuthorEmail.value.trim() || null) !== (props.parentComment.authorEmail ?? null) ||
    originalContent.value.trim() !== props.parentComment.content.trim()
  );
});

const hasReplyContent = computed(() => replyContent.value.trim().length > 0);
const canSubmit = computed(() => hasOriginalChanges.value || hasReplyContent.value);

const submitLabel = computed(() => {
  if (hasOriginalChanges.value && hasReplyContent.value) {
    return 'ذخیره ویرایش و ارسال پاسخ';
  }
  if (hasOriginalChanges.value) {
    return 'ذخیره ویرایش دیدگاه';
  }
  return 'ارسال و تایید پاسخ';
});

function handleSubmit(): void {
  if (!props.parentComment || props.isSubmitting || !canSubmit.value) return;

  const payload: CommentReplyModalSubmitPayload = {};

  if (hasOriginalChanges.value) {
    payload.edit = {
      id: props.parentComment.id,
      payload: {
        authorName: originalAuthorName.value,
        authorEmail: originalAuthorEmail.value || null,
        content: originalContent.value,
      },
    };
  }

  if (hasReplyContent.value) {
    payload.reply = {
      parentId: props.parentComment.id,
      postId: props.parentComment.postId,
      authorName: replyAuthorName.value,
      authorEmail: replyAuthorEmail.value || null,
      content: replyContent.value,
    };
  }

  emit('submit', payload);
}
</script>

<template>
  <UiAppModal
    :is-open="Boolean(parentComment)"
    title="پاسخ و ویرایش دیدگاه"
    @close="emit('close')"
  >
    <form v-if="parentComment" class="space-y-4 p-6" @submit.prevent="handleSubmit">
      <div class="space-y-2.5 rounded-xl border border-border bg-surface-subtle p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="flex items-center gap-1.5 text-xs font-bold text-primary">
            <MessageSquare class="h-3.5 w-3.5 text-accent" />
            <span>دیدگاه {{ originalAuthorName || parentComment.authorName }}</span>
            <span
              v-if="hasOriginalChanges"
              class="rounded bg-warning-surface px-1.5 py-0.5 text-[10px] font-bold text-warning"
            >
              ویرایش شده
            </span>
          </p>

          <button
            type="button"
            class="inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground hover:text-primary"
            @click="showOriginalMeta = !showOriginalMeta"
          >
            <Pencil class="h-3 w-3" />
            <span>ویرایش نام/ایمیل کاربر</span>
          </button>
        </div>

        <div v-if="showOriginalMeta" class="grid gap-3 border-b border-border pb-3 md:grid-cols-2">
          <div class="space-y-1">
            <label class="text-[11px] font-bold text-foreground">نام نویسنده</label>
            <input
              v-model="originalAuthorName"
              type="text"
              required
              :disabled="isSubmitting"
              class="w-full rounded-xl border border-input-border bg-input-bg px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary"
            >
          </div>
          <div class="space-y-1">
            <label class="text-[11px] font-bold text-foreground">ایمیل</label>
            <input
              v-model="originalAuthorEmail"
              type="email"
              dir="ltr"
              :disabled="isSubmitting"
              class="w-full rounded-xl border border-input-border bg-input-bg px-3 py-1.5 text-left text-xs text-foreground outline-none focus:border-primary"
            >
          </div>
        </div>

        <textarea
          v-model="originalContent"
          rows="3"
          required
          :disabled="isSubmitting"
          aria-label="متن دیدگاه کاربر"
          class="w-full rounded-xl border border-input-border bg-input-bg p-3 text-sm leading-6 text-foreground outline-none focus:border-primary"
        />
      </div>

      <div class="space-y-1.5">
        <label class="text-xs font-bold text-foreground">پاسخ شما (اختیاری در صورت ویرایش دیدگاه)</label>
        <textarea
          v-model="replyContent"
          rows="4"
          :disabled="isSubmitting"
          placeholder="پاسخ حقوقی خود را بنویسید..."
          class="w-full rounded-xl border border-input-border bg-input-bg p-3.5 text-sm leading-relaxed text-foreground outline-none focus:border-primary"
        />
      </div>

      <div class="rounded-xl border border-border bg-surface-subtle/40 px-3.5 py-2.5">
        <button
          type="button"
          class="flex w-full items-center justify-between text-xs font-bold text-muted-foreground hover:text-primary"
          @click="showReplyAuthorOptions = !showReplyAuthorOptions"
        >
          <span>پاسخ به نام: <strong class="text-primary">{{ replyAuthorName }}</strong></span>
          <span class="inline-flex items-center gap-1">
            <span>ویرایش مشخصات</span>
            <ChevronDown class="h-3.5 w-3.5 transition-transform" :class="showReplyAuthorOptions ? 'rotate-180' : ''" />
          </span>
        </button>

        <div v-if="showReplyAuthorOptions" class="mt-3 grid gap-3 border-t border-border pt-3 md:grid-cols-2">
          <div class="space-y-1">
            <label class="text-[11px] font-bold text-foreground">نام پاسخ‌دهنده</label>
            <input
              v-model="replyAuthorName"
              type="text"
              required
              :disabled="isSubmitting"
              class="w-full rounded-xl border border-input-border bg-input-bg px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
            >
          </div>

          <div class="space-y-1">
            <label class="text-[11px] font-bold text-foreground">ایمیل (اختیاری)</label>
            <input
              v-model="replyAuthorEmail"
              type="email"
              dir="ltr"
              :disabled="isSubmitting"
              class="w-full rounded-xl border border-input-border bg-input-bg px-3 py-2 text-left text-xs text-foreground outline-none focus:border-primary"
            >
          </div>
        </div>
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
          :disabled="isSubmitting || !canSubmit"
          class="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary-light disabled:opacity-60"
        >
          <Loader2 v-if="isSubmitting" class="h-4 w-4 animate-spin" />
          <span>{{ submitLabel }}</span>
        </button>
      </div>
    </form>
  </UiAppModal>
</template>
