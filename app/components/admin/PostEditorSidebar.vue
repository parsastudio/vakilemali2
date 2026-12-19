<script setup lang="ts">
import {
  BarChart2,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Copy,
  Image as ImageIcon,
  LayoutList,
  MessageSquare,
  Settings,
  X,
} from 'lucide-vue-next';
import { COMMENT_STATUS_META, POST_STATUS_OPTIONS } from '~/core/adminMeta';
import { resolveArticleCtaCopy, resolveTermCtaSource } from '~/core/ctaContent';
import { stripHtmlToText } from '~/core/htmlProcessor';
import type { CommentStatus } from '~/domain/commentAdmin';
import type { CtaConfig, CtaMode } from '~/domain/cta';
import type { AdminPostInlineCommentDto, AdminPostStatus } from '~/domain/postAdmin';
import type { TermPublicDto } from '~/domain/term';

const props = withDefaults(
  defineProps<{
    postId: number;
    title: string;
    content: string;
    excerpt: string;
    status: AdminPostStatus;
    slug: string;
    thumbnail: string;
    categoryIds: readonly number[];
    ctaMode: CtaMode;
    ctaOverride: CtaConfig | null;
    isNewPost: boolean;
    isSubmitting: boolean;
    updatedAt: string;
    viewCount: number;
    shortlinkCopied?: boolean;
    allCategories: readonly TermPublicDto[];
    comments: readonly AdminPostInlineCommentDto[];
  }>(),
  {
    shortlinkCopied: false,
  },
);

const emit = defineEmits<{
  'update:status': [value: AdminPostStatus];
  'update:slug': [value: string];
  'update:thumbnail': [value: string];
  'update:ctaMode': [value: CtaMode];
  'update:ctaOverride': [value: CtaConfig | null];
  toggleCategory: [id: number];
  openMedia: [];
  copyShortlink: [];
  updateCommentStatus: [commentId: number, status: CommentStatus];
}>();

const showSeoChecklist = ref(false);
const showManualThumbInput = ref(false);
const showCommentsList = ref(false);

const selectedTerms = computed(() =>
  props.allCategories.filter((c) => props.categoryIds.includes(c.id)),
);

const pendingCommentsCount = computed(
  () => props.comments.filter((c) => c.status === 'pending').length,
);

const resolvedCtaPreview = computed(() => {
  const { ctaCategorySlug, categoryCtaConfig } = resolveTermCtaSource(
    selectedTerms.value,
    props.allCategories,
  );
  return resolveArticleCtaCopy({
    ctaMode: props.ctaMode,
    ctaOverride: props.ctaOverride,
    categorySlug: ctaCategorySlug,
    categoryCtaConfig,
  });
});

const seoChecklist = computed(() => {
  const plainText = stripHtmlToText(props.content, 50000);
  const wordCount = plainText ? plainText.split(/\s+/).filter(Boolean).length : 0;
  const excerptLen = props.excerpt.trim().length;

  const items = [
    {
      id: 'title',
      label: 'عنوان و نامک (Slug) استاندارد',
      done: props.title.trim().length >= 10 && props.slug.trim().length > 0,
    },
    {
      id: 'excerpt',
      label: `خلاصه سئو (${toPersianDigits(excerptLen)}/۱۶۰ کاراکتر)`,
      done: excerptLen >= 70 && excerptLen <= 160,
    },
    {
      id: 'thumb',
      label: 'تصویر شاخص انتخاب شده',
      done: Boolean(props.thumbnail.trim()),
    },
    {
      id: 'cats',
      label: 'حداقل یک دسته‌بندی متصل است',
      done: props.categoryIds.length > 0,
    },
    {
      id: 'headings',
      label: 'سرفصل H2 برای فهرست مطالب وجود دارد',
      done: /<h2\b/i.test(props.content),
    },
    {
      id: 'words',
      label: `حداقل ۲۵۰ کلمه برای باکس میانه (${toPersianDigits(wordCount)} کلمه)`,
      done: wordCount >= 250,
    },
  ];

  const completedCount = items.filter((i) => i.done).length;
  return { items, completedCount, totalCount: items.length };
});
</script>

<template>
  <aside class="col-span-12 space-y-5 lg:col-span-4">
    <div class="rounded-2xl border border-border bg-surface p-5 shadow-card">
      <h2 class="mb-4 flex items-center gap-2 text-base font-bold text-primary">
        <Settings class="h-4 w-4 text-accent" />
        <span>تنظیمات انتشار</span>
      </h2>

      <div class="space-y-4">
        <div>
          <label class="mb-1.5 block text-xs font-bold text-muted-foreground">وضعیت نمایش</label>
          <UiAppSelect
            :model-value="status"
            :options="POST_STATUS_OPTIONS"
            :disabled="isSubmitting"
            trigger-class="h-11 w-full rounded-xl border border-input-border bg-surface-subtle px-3 text-sm font-bold text-foreground"
            @update:model-value="emit('update:status', $event)"
          />
        </div>

        <div>
          <label class="mb-1.5 block text-xs font-bold text-muted-foreground">نامک (Slug)</label>
          <input
            :value="slug"
            type="text"
            dir="ltr"
            required
            :disabled="isSubmitting"
            class="w-full rounded-xl border border-input-border bg-input-bg px-3 py-2 text-left text-xs text-foreground outline-none focus:border-primary"
            @input="emit('update:slug', ($event.target as HTMLInputElement).value)"
          >
        </div>

        <div v-if="!isNewPost" class="space-y-2 rounded-xl border border-dashed border-border bg-surface-subtle p-3 text-xs text-muted-foreground">
          <div class="flex items-center justify-between">
            <span class="inline-flex items-center gap-1"><Clock class="h-3.5 w-3.5" /> آخرین ویرایش متن:</span>
            <span class="font-bold text-foreground">{{ formatJalaliDate(updatedAt, { format: 'numeric' }) }}</span>
          </div>
          <div class="flex items-center justify-between">
            <span class="inline-flex items-center gap-1"><BarChart2 class="h-3.5 w-3.5" /> تعداد بازدید:</span>
            <span class="font-bold tabular-nums text-primary">{{ formatPersianNumber(viewCount) }}</span>
          </div>
          <div class="flex items-center justify-between border-t border-border/70 pt-2">
            <span>لینک کوتاه: <code dir="ltr" class="font-bold text-primary">/p/{{ postId }}</code></span>
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-lg bg-surface px-2 py-1 text-[11px] font-bold text-primary shadow-card hover:bg-muted"
              @click="emit('copyShortlink')"
            >
              <Check v-if="shortlinkCopied" class="h-3 w-3 text-success" />
              <Copy v-else class="h-3 w-3" />
              <span>{{ shortlinkCopied ? 'کپی شد' : 'کپی' }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="rounded-2xl border border-border bg-surface p-5 shadow-card">
      <div class="mb-3 flex items-center justify-between">
        <h2 class="flex items-center gap-2 text-base font-bold text-primary">
          <LayoutList class="h-4 w-4 text-accent" />
          <span>دسته‌بندی‌ها</span>
        </h2>
        <span class="text-xs font-bold text-muted-foreground">
          {{ toPersianDigits(selectedTerms.length) }} انتخاب
        </span>
      </div>

      <AdminCategoryChecklist
        :categories="allCategories"
        :selected-ids="categoryIds"
        show-selected-chips
        @toggle="emit('toggleCategory', $event)"
      />
    </div>

    <div class="rounded-2xl border border-border bg-surface p-5 shadow-card">
      <div class="mb-3 flex items-center justify-between">
        <h2 class="flex items-center gap-2 text-base font-bold text-primary">
          <ImageIcon class="h-4 w-4 text-accent" />
          <span>تصویر شاخص</span>
        </h2>
        <button
          type="button"
          class="text-[11px] font-bold text-muted-foreground hover:text-primary"
          @click="showManualThumbInput = !showManualThumbInput"
        >
          {{ showManualThumbInput ? 'بستن آدرس دستی' : 'آدرس دستی' }}
        </button>
      </div>

      <div v-if="thumbnail" class="group relative aspect-video w-full overflow-hidden rounded-xl border border-border">
        <img :src="thumbnail" alt="تصویر شاخص" class="h-full w-full object-cover">
        <div class="absolute top-2 left-2 flex items-center gap-1.5">
          <button
            type="button"
            title="تغییر تصویر"
            class="rounded-lg bg-surface/90 p-1.5 text-primary shadow-card hover:bg-surface"
            @click="emit('openMedia')"
          >
            <ImageIcon class="h-4 w-4" />
          </button>
          <button
            type="button"
            title="حذف تصویر"
            class="rounded-lg bg-destructive/90 p-1.5 text-primary-foreground shadow-card hover:bg-destructive"
            @click="emit('update:thumbnail', '')"
          >
            <X class="h-4 w-4" />
          </button>
        </div>
      </div>

      <button
        v-else
        type="button"
        class="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary"
        @click="emit('openMedia')"
      >
        <ImageIcon class="h-7 w-7 opacity-60" />
        <span class="text-xs font-bold">انتخاب از کتابخانه رسانه</span>
      </button>

      <input
        v-if="showManualThumbInput"
        :value="thumbnail"
        type="text"
        dir="ltr"
        placeholder="لینک تصویر..."
        class="mt-3 w-full rounded-xl border border-input-border bg-surface-subtle px-3 py-2 text-left text-xs text-foreground outline-none focus:border-primary"
        @input="emit('update:thumbnail', ($event.target as HTMLInputElement).value)"
      >
    </div>

    <UiCollapsibleCard :is-open="showSeoChecklist" @toggle="showSeoChecklist = !showSeoChecklist">
      <template #title>
        <span>چک‌لیست سئو و قیف</span>
      </template>

      <template #meta>
        <span
          class="rounded-md border px-2 py-0.5 text-[11px] font-bold tabular-nums"
          :class="
            seoChecklist.completedCount === seoChecklist.totalCount
              ? 'border-success-border bg-success-surface text-success'
              : 'border-border bg-surface-subtle text-muted-foreground'
          "
        >
          {{ toPersianDigits(seoChecklist.completedCount) }} از {{ toPersianDigits(seoChecklist.totalCount) }}
        </span>
      </template>

      <ul class="space-y-2 text-xs">
        <li
          v-for="item in seoChecklist.items"
          :key="item.id"
          class="flex items-center gap-2"
          :class="item.done ? 'font-medium text-foreground' : 'text-muted-foreground'"
        >
          <CheckCircle2 v-if="item.done" class="h-3.5 w-3.5 shrink-0 text-success" />
          <Circle v-else class="h-3.5 w-3.5 shrink-0 opacity-50" />
          <span>{{ item.label }}</span>
        </li>
      </ul>
    </UiCollapsibleCard>

    <AdminCtaConfigBox
      :model-value="ctaOverride"
      :cta-mode="ctaMode"
      show-mode-selector
      :resolved-preview="resolvedCtaPreview"
      ai-target-type="post"
      :ai-target-title="title || 'مقاله جدید'"
      :ai-category-name="selectedTerms[0]?.name ?? null"
      :disabled="isSubmitting"
      @update:model-value="emit('update:ctaOverride', $event)"
      @update:cta-mode="emit('update:ctaMode', $event)"
    />

    <UiCollapsibleCard
      v-if="!isNewPost"
      :is-open="showCommentsList"
      @toggle="showCommentsList = !showCommentsList"
    >
      <template #title>
        <MessageSquare class="h-4 w-4 text-accent" />
        <span>دیدگاه‌های این نوشته</span>
      </template>

      <template #meta>
        <span
          v-if="pendingCommentsCount > 0"
          class="rounded-md border border-warning-border bg-warning-surface px-2 py-0.5 text-[10px] font-bold text-warning"
        >
          {{ toPersianDigits(pendingCommentsCount) }} منتظر
        </span>
        <span class="rounded-md bg-surface-subtle px-2 py-0.5 text-[11px] font-bold tabular-nums text-foreground">
          {{ toPersianDigits(comments.length) }}
        </span>
      </template>

      <div v-if="comments.length === 0" class="py-3 text-center text-xs text-muted-foreground">
        هنوز دیدگاهی ثبت نشده است.
      </div>

      <div v-else class="max-h-72 space-y-2.5 overflow-y-auto">
        <div
          v-for="c in comments"
          :key="c.id"
          class="rounded-xl border border-border bg-surface-subtle p-3 text-xs"
        >
          <div class="mb-1.5 flex items-center justify-between">
            <strong class="text-foreground">{{ c.authorName }}</strong>
            <span
              class="rounded-full border px-2 py-0.5 text-[10px] font-bold"
              :class="COMMENT_STATUS_META[c.status].classes"
            >
              {{ COMMENT_STATUS_META[c.status].label }}
            </span>
          </div>
          <p class="mb-2 line-clamp-2 text-muted-foreground">{{ c.content }}</p>
          <div class="flex justify-end gap-1.5">
            <AdminCommentModerationActions
              :current-status="c.status"
              icon-only-all
              @change="emit('updateCommentStatus', c.id, $event)"
            />
          </div>
        </div>
      </div>
    </UiCollapsibleCard>
  </aside>
</template>
