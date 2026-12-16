<script setup lang="ts">
import {
  BarChart2,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Image as ImageIcon,
  LayoutList,
  Link as LinkIcon,
  MessageSquare,
  Search,
  Settings,
  X,
} from 'lucide-vue-next';
import { COMMENT_STATUS_META, POST_STATUS_OPTIONS } from '~/core/adminMeta';
import { resolveArticleCtaCopy, resolveTermCtaSource } from '~/core/ctaContent';
import { stripHtmlToText } from '~/core/htmlProcessor';
import type { CommentStatus } from '~/domain/commentAdmin';
import type { SimplePostItemDto } from '~/domain/common';
import type { CtaConfig, CtaMode } from '~/domain/cta';
import type { AdminPostInlineCommentDto, AdminPostStatus } from '~/domain/postAdmin';
import type { TermPublicDto } from '~/domain/term';

const props = defineProps<{
  title: string;
  content: string;
  excerpt: string;
  status: AdminPostStatus;
  slug: string;
  redirectUrl: string;
  thumbnail: string;
  categoryIds: readonly number[];
  ctaMode: CtaMode;
  ctaOverride: CtaConfig | null;
  isNewPost: boolean;
  isSubmitting: boolean;
  updatedAt: string;
  viewCount: number;
  allCategories: readonly TermPublicDto[];
  comments: readonly AdminPostInlineCommentDto[];
  redirectResults: readonly SimplePostItemDto[];
  isSearchingRedirect: boolean;
  showRedirectDropdown: boolean;
}>();

const emit = defineEmits<{
  'update:status': [value: AdminPostStatus];
  'update:slug': [value: string];
  'update:redirectUrl': [value: string];
  'update:thumbnail': [value: string];
  'update:ctaMode': [value: CtaMode];
  'update:ctaOverride': [value: CtaConfig | null];
  toggleCategory: [id: number];
  openMedia: [];
  selectRedirect: [slug: string];
  updateCommentStatus: [commentId: number, status: CommentStatus];
}>();

const categorySearch = ref('');
const filteredCategories = computed(() => {
  const q = categorySearch.value.trim().toLowerCase();
  if (!q) return props.allCategories;
  return props.allCategories.filter((c) => c.name.toLowerCase().includes(q));
});

const selectedTerms = computed(() =>
  props.allCategories.filter((c) => props.categoryIds.includes(c.id)),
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
    articleTitle: props.title,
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
  <aside class="col-span-12 space-y-6 lg:col-span-4">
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
            class="w-full rounded-xl border border-input-border bg-input-bg px-3 py-2.5 text-left text-sm text-foreground outline-none focus:border-primary"
            @input="emit('update:slug', ($event.target as HTMLInputElement).value)"
          >
        </div>

        <div v-if="!isNewPost" class="space-y-2 rounded-xl border border-dashed border-border bg-surface-subtle p-3 text-xs text-muted-foreground">
          <div class="flex items-center justify-between">
            <span class="inline-flex items-center gap-1"><Clock class="h-3.5 w-3.5" /> آخرین ویرایش:</span>
            <span class="font-bold text-foreground">{{ formatJalaliDate(updatedAt, { format: 'numeric' }) }}</span>
          </div>
          <div class="flex items-center justify-between">
            <span class="inline-flex items-center gap-1"><BarChart2 class="h-3.5 w-3.5" /> تعداد بازدید:</span>
            <span class="font-bold text-primary">{{ formatPersianNumber(viewCount) }}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="rounded-2xl border border-border bg-surface p-5 shadow-card">
      <div class="mb-3 flex items-center justify-between gap-2">
        <h2 class="text-sm font-bold text-primary">چک‌لیست سئو و قیف</h2>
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
      </div>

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
    </div>

    <div class="rounded-2xl border border-border bg-surface p-5 shadow-card">
      <h2 class="mb-4 flex items-center gap-2 text-base font-bold text-primary">
        <LayoutList class="h-4 w-4 text-accent" />
        <span>دسته‌بندی‌ها</span>
      </h2>

      <div class="relative mb-3">
        <Search class="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          v-model="categorySearch"
          type="text"
          placeholder="جستجو در دسته‌بندی‌ها..."
          class="w-full rounded-xl border border-input-border bg-surface-subtle py-2 pr-3 pl-9 text-xs text-foreground outline-none focus:border-primary"
        >
      </div>

      <div class="max-h-60 space-y-1 overflow-y-auto">
        <label
          v-for="cat in filteredCategories"
          :key="cat.id"
          class="flex cursor-pointer items-center gap-2.5 rounded-lg p-2 text-sm transition-colors hover:bg-surface-subtle"
        >
          <input
            type="checkbox"
            :checked="categoryIds.includes(cat.id)"
            class="h-4 w-4 accent-primary"
            @change="emit('toggleCategory', cat.id)"
          >
          <span :class="categoryIds.includes(cat.id) ? 'font-bold text-primary' : 'text-foreground'">
            {{ cat.name }}
          </span>
        </label>
      </div>
    </div>

    <div class="relative rounded-2xl border border-border bg-surface p-5 shadow-card">
      <h2 class="mb-3 flex items-center gap-2 text-base font-bold text-primary">
        <LinkIcon class="h-4 w-4 text-accent" />
        <span>تنظیمات ریدارکت (۳۰۱)</span>
      </h2>

      <input
        :value="redirectUrl"
        type="text"
        autocomplete="off"
        placeholder="جستجوی عنوان مقاله مقصد یا درج مسیر..."
        class="w-full rounded-xl border border-input-border bg-input-bg px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
        @input="emit('update:redirectUrl', ($event.target as HTMLInputElement).value)"
      >

      <div
        v-if="showRedirectDropdown"
        class="mt-2 max-h-52 overflow-y-auto rounded-xl border border-border bg-surface shadow-elevated"
      >
        <div v-if="isSearchingRedirect" class="p-4 text-center text-xs text-muted-foreground">
          در حال جستجو...
        </div>
        <button
          v-for="target in redirectResults"
          v-else-if="redirectResults.length > 0"
          :key="target.id"
          type="button"
          class="flex w-full flex-col border-b border-border px-3 py-2.5 text-right last:border-b-0 hover:bg-surface-subtle"
          @click="emit('selectRedirect', target.slug)"
        >
          <span class="truncate text-xs font-bold text-foreground">{{ target.title }}</span>
          <span dir="ltr" class="truncate text-left text-[11px] text-muted-foreground">/{{ target.slug }}</span>
        </button>
        <div v-else class="p-4 text-center text-xs text-muted-foreground">
          نتیجه‌ای یافت نشد.
        </div>
      </div>
    </div>

    <div class="rounded-2xl border border-border bg-surface p-5 shadow-card">
      <h2 class="mb-4 flex items-center gap-2 text-base font-bold text-primary">
        <ImageIcon class="h-4 w-4 text-accent" />
        <span>تصویر شاخص</span>
      </h2>

      <div v-if="thumbnail" class="group relative mb-3 aspect-video w-full overflow-hidden rounded-xl border border-border">
        <img :src="thumbnail" alt="تصویر شاخص" class="h-full w-full object-cover">
        <div class="absolute inset-0 flex items-center justify-center gap-2 bg-shell-dark/55 opacity-0 transition-opacity group-hover:opacity-100">
          <button type="button" class="rounded-full bg-surface p-2 text-primary" @click="emit('openMedia')">
            <ImageIcon class="h-4 w-4" />
          </button>
          <button
            type="button"
            class="rounded-full bg-destructive p-2 text-primary-foreground"
            @click="emit('update:thumbnail', '')"
          >
            <X class="h-4 w-4" />
          </button>
        </div>
      </div>

      <button
        v-else
        type="button"
        class="mb-3 flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary"
        @click="emit('openMedia')"
      >
        <ImageIcon class="h-8 w-8 opacity-60" />
        <span class="text-xs font-bold">انتخاب از کتابخانه رسانه</span>
      </button>

      <input
        :value="thumbnail"
        type="text"
        dir="ltr"
        placeholder="لینک تصویر..."
        class="w-full rounded-xl border border-input-border bg-surface-subtle px-3 py-2 text-left text-xs text-foreground outline-none focus:border-primary"
        @input="emit('update:thumbnail', ($event.target as HTMLInputElement).value)"
      >
    </div>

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

    <div v-if="!isNewPost" class="rounded-2xl border border-border bg-surface p-5 shadow-card">
      <h2 class="mb-4 flex items-center gap-2 text-base font-bold text-primary">
        <MessageSquare class="h-4 w-4 text-accent" />
        <span>دیدگاه‌های این نوشته ({{ toPersianDigits(comments.length) }})</span>
      </h2>

      <div v-if="comments.length === 0" class="py-4 text-center text-xs text-muted-foreground">
        هنوز دیدگاهی ثبت نشده است.
      </div>

      <div v-else class="max-h-72 space-y-3 overflow-y-auto">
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
            <button
              v-if="c.status !== 'approved'"
              type="button"
              class="rounded-md bg-success-surface p-1 text-success"
              title="تایید"
              @click="emit('updateCommentStatus', c.id, 'approved')"
            >
              <Check class="h-3.5 w-3.5" />
            </button>
            <button
              v-if="c.status !== 'spam'"
              type="button"
              class="rounded-md bg-destructive-surface p-1 text-destructive"
              title="اسپم"
              @click="emit('updateCommentStatus', c.id, 'spam')"
            >
              <X class="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </aside>
</template>
