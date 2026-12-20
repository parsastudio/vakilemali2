<script setup lang="ts">
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  Link2,
  Loader2,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-vue-next';
import { buildPostPreviewPath, POST_STATUS_META } from '~/core/adminMeta';
import {
  buildPruneAiPromptPayload,
  parsePruneInputLines,
} from '~/core/pruneAudit';
import type { PruneAuditResponseDto } from '~/domain/postPrune';

definePageMeta({
  layout: 'admin',
  middleware: 'admin',
});

useSeoMeta({
  title: 'ممیزی حذف و لینک‌های ورودی | پنل مدیریت وکیل مالی',
  robots: 'noindex, nofollow',
});

const { adminRequest } = useAdminApi();
const clipboard = useKeyedClipboard();
const toast = useAdminToast();

const rawList = ref('');
const isRunning = ref(false);
const errorMessage = ref<string | null>(null);
const report = ref<PruneAuditResponseDto | null>(null);
const expandedTargetIds = ref<number[]>([]);
const showHtmlLinkKeys = ref<string[]>([]);
const showRawJson = ref(false);

const parsedLines = computed(() => parsePruneInputLines(rawList.value));
const isOverLimit = computed(() => parsedLines.value.length > 100);
const canSubmit = computed(
  () => parsedLines.value.length > 0 && !isOverLimit.value && !isRunning.value,
);

const rawJsonString = computed(() =>
  report.value ? JSON.stringify(report.value, null, 2) : '',
);

function isTargetExpanded(id: number): boolean {
  return expandedTargetIds.value.includes(id);
}

function toggleTarget(id: number): void {
  if (isTargetExpanded(id)) {
    expandedTargetIds.value = expandedTargetIds.value.filter((item) => item !== id);
  } else {
    expandedTargetIds.value = [...expandedTargetIds.value, id];
  }
}

function makeLinkKey(targetId: number, sourcePostId: number, idx: number): string {
  return `${targetId}-${sourcePostId}-${idx}`;
}

function isLinkHtmlOpen(key: string): boolean {
  return showHtmlLinkKeys.value.includes(key);
}

function toggleLinkHtml(key: string): void {
  if (isLinkHtmlOpen(key)) {
    showHtmlLinkKeys.value = showHtmlLinkKeys.value.filter((item) => item !== key);
  } else {
    showHtmlLinkKeys.value = [...showHtmlLinkKeys.value, key];
  }
}

async function runAudit(): Promise<void> {
  if (!canSubmit.value) return;

  isRunning.value = true;
  errorMessage.value = null;
  showHtmlLinkKeys.value = [];

  try {
    const res = await adminRequest<PruneAuditResponseDto>('/api/admin/posts/prune-audit', {
      method: 'POST',
      body: { inputs: parsedLines.value },
    });
    report.value = res;
    expandedTargetIds.value = res.targets
      .filter((t) => t.incomingLinksCount > 0)
      .slice(0, 10)
      .map((t) => t.id);
    toast.success('گزارش ممیزی و لینک‌های داخلی ورودی آماده شد.');
  } catch (err: unknown) {
    errorMessage.value = extractApiErrorMessage(err, 'خطا در اجرای ممیزی مقالات.');
  } finally {
    isRunning.value = false;
  }
}

function clearAll(): void {
  rawList.value = '';
  report.value = null;
  errorMessage.value = null;
  expandedTargetIds.value = [];
  showHtmlLinkKeys.value = [];
  showRawJson.value = false;
}

function copyAiPrompt(): void {
  if (!report.value) return;
  clipboard.copyValue(buildPruneAiPromptPayload(report.value), 'ai');
}

function copyRawJson(): void {
  if (!report.value) return;
  clipboard.copyValue(rawJsonString.value, 'json');
}

function downloadJson(): void {
  if (!import.meta.client || !report.value) return;
  const blob = new Blob([rawJsonString.value], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `prune-audit-${report.value.generatedAt}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-6">
    <header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h1 class="flex items-center gap-2.5 text-2xl font-bold text-primary md:text-3xl">
          <Link2 class="h-7 w-7 text-accent" />
          <span>ممیزی حذف و لینک‌های داخلی ورودی</span>
        </h1>
        <p class="mt-1 text-xs font-medium text-muted-foreground">
          بررسی فقط-خواندنی آمار و لینک‌های ورودی مقالات پیش از بایگانی، حذف یا ریدارکت ۳۰۱ (بدون تغییر در دیتابیس)
        </p>
      </div>

      <NuxtLink
        to="/admin/posts"
        class="inline-flex w-fit items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-bold text-foreground shadow-card transition-colors hover:border-primary hover:text-primary"
      >
        <ArrowRight class="h-4 w-4" />
        <span>بازگشت به نوشته‌ها</span>
      </NuxtLink>
    </header>

    <form class="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-card" @submit.prevent="runAudit">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <label for="prune-inputs" class="text-sm font-bold text-primary">
          لیست مقالات مورد نظر (هر خط یک مورد)
        </label>
        <span
          class="rounded-md border px-2 py-0.5 text-[11px] font-bold tabular-nums"
          :class="
            isOverLimit
              ? 'border-destructive-border bg-destructive-surface text-destructive'
              : 'border-border bg-surface-subtle text-muted-foreground'
          "
        >
          {{ toPersianDigits(parsedLines.length) }} / ۱۰۰ مورد یکتا
        </span>
      </div>

      <textarea
        id="prune-inputs"
        v-model="rawList"
        rows="6"
        dir="auto"
        :disabled="isRunning"
        placeholder="ظهرنویسی-چک&#10;https://vakilemali.com/مراحل-و-مدارک-لازم-برای-انحصار-وراثت&#10;/p/42"
        class="w-full rounded-xl border border-input-border bg-input-bg p-3.5 text-sm leading-7 text-foreground outline-none focus:border-primary"
      />

      <p class="text-[11px] leading-6 text-muted-foreground">
        فرمت‌های مجاز: اسلاگ فارسی خام، URL کامل (یا کدشده با <code>%D8</code>)، لینک کوتاه <code>/p/ID</code> یا شناسه عددی مقاله.
      </p>

      <div
        v-if="isOverLimit"
        role="alert"
        class="rounded-xl border border-destructive-border bg-destructive-surface px-3.5 py-2.5 text-xs font-bold text-destructive"
      >
        در هر بار بررسی حداکثر ۱۰۰ مورد مجاز است. لطفاً بخشی از لیست را در نوبت بعد بررسی کنید.
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <button
          type="submit"
          :disabled="!canSubmit"
          class="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-card transition-colors hover:bg-primary-light disabled:opacity-60"
        >
          <Loader2 v-if="isRunning" class="h-4 w-4 animate-spin" />
          <Search v-else class="h-4 w-4" />
          <span>{{ isRunning ? 'در حال اسکن مقالات و لینک‌ها...' : 'اجرای ممیزی و تولید JSON' }}</span>
        </button>

        <button
          v-if="rawList || report"
          type="button"
          :disabled="isRunning"
          class="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-subtle px-4 py-2.5 text-xs font-bold text-muted-foreground transition-colors hover:text-destructive"
          @click="clearAll"
        >
          <Trash2 class="h-4 w-4" />
          <span>پاکسازی</span>
        </button>
      </div>
    </form>

    <UiAppErrorState
      v-if="errorMessage"
      :message="errorMessage"
      @retry="runAudit"
    />

    <div v-else-if="isRunning" class="space-y-3">
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div v-for="i in 4" :key="i" class="h-24 animate-pulse rounded-2xl bg-muted" />
      </div>
      <div class="h-48 animate-pulse rounded-2xl bg-muted" />
    </div>

    <div v-else-if="report" class="space-y-5">
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div class="rounded-2xl border border-border bg-surface p-4 text-center shadow-card">
          <p class="text-[11px] font-bold text-muted-foreground">مقالات پیداشده</p>
          <p class="mt-1.5 text-2xl font-bold tabular-nums text-primary">
            {{ toPersianDigits(report.summary.matchedCount) }}
          </p>
          <p class="mt-1 text-[10px] text-muted-foreground">
            از {{ toPersianDigits(report.summary.requestedCount) }} مورد ارسالی
          </p>
        </div>

        <div class="rounded-2xl border border-border bg-surface p-4 text-center shadow-card">
          <p class="text-[11px] font-bold text-muted-foreground">پیدانشده / نامعتبر</p>
          <p
            class="mt-1.5 text-2xl font-bold tabular-nums"
            :class="report.summary.notFoundCount > 0 ? 'text-warning' : 'text-foreground'"
          >
            {{ toPersianDigits(report.summary.notFoundCount) }}
          </p>
        </div>

        <div class="rounded-2xl border border-border bg-surface p-4 text-center shadow-card">
          <p class="text-[11px] font-bold text-muted-foreground">کل لینک‌های داخلی ورودی</p>
          <p class="mt-1.5 text-2xl font-bold tabular-nums text-primary">
            {{ toPersianDigits(report.summary.totalIncomingLinks) }}
          </p>
        </div>

        <div class="rounded-2xl border border-accent/35 bg-accent/10 p-4 text-center shadow-card">
          <p class="text-[11px] font-bold text-accent-text">لینک زنده نیازمند بررسی</p>
          <p class="mt-1.5 text-2xl font-bold tabular-nums text-primary">
            {{ toPersianDigits(report.summary.liveIncomingLinksCount) }}
          </p>
          <p class="mt-1 text-[10px] text-muted-foreground">
            خارج از لیست حذف فعلی
          </p>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4 shadow-card">
        <div class="text-xs font-medium text-muted-foreground">
          خروجی JSON آماده بررسی با هوش مصنوعی (شامل فقط پاراگراف حاوی لینک و آمار تصمیم‌گیری):
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-bold text-accent-foreground shadow-card transition-colors hover:bg-accent-hover"
            @click="copyAiPrompt"
          >
            <Check v-if="clipboard.isCopied('ai')" class="h-4 w-4" />
            <Sparkles v-else class="h-4 w-4" />
            <span>{{ clipboard.isCopied('ai') ? 'پرامپت و JSON کپی شد' : 'کپی پرامپت + JSON برای AI' }}</span>
          </button>

          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-subtle px-3.5 py-2 text-xs font-bold text-foreground transition-colors hover:border-primary"
            @click="copyRawJson"
          >
            <Check v-if="clipboard.isCopied('json')" class="h-4 w-4 text-success" />
            <Copy v-else class="h-4 w-4" />
            <span>{{ clipboard.isCopied('json') ? 'JSON کپی شد' : 'کپی JSON خام' }}</span>
          </button>

          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-subtle px-3.5 py-2 text-xs font-bold text-foreground transition-colors hover:border-primary"
            @click="downloadJson"
          >
            <Download class="h-4 w-4" />
            <span>دانلود JSON</span>
          </button>
        </div>
      </div>

      <div
        v-if="report.notFoundInputs.length > 0"
        class="rounded-2xl border border-warning-border bg-warning-surface p-4 text-xs"
      >
        <p class="mb-2 flex items-center gap-1.5 font-bold text-warning">
          <AlertTriangle class="h-4 w-4" />
          <span>موارد پیدانشده یا نامعتبر ({{ toPersianDigits(report.notFoundInputs.length) }}):</span>
        </p>
        <div class="flex flex-wrap gap-1.5">
          <code
            v-for="item in report.notFoundInputs"
            :key="item"
            dir="auto"
            class="rounded-md border border-warning-border bg-surface px-2 py-1 text-[11px] text-foreground"
          >
            {{ item }}
          </code>
        </div>
      </div>

      <UiAppEmptyState
        v-if="report.targets.length === 0"
        title="هیچ مقاله‌ای مطابق لیست واردشده پیدا نشد"
        description="اسلاگ‌ها، شناسه‌ها یا URLهای واردشده را بررسی کنید."
      />

      <div v-else class="space-y-3">
        <article
          v-for="target in report.targets"
          :key="target.id"
          class="overflow-hidden rounded-2xl border border-border bg-surface shadow-card"
        >
          <div class="flex flex-col gap-3 p-4 sm:p-5">
            <div class="flex flex-col justify-between gap-3 md:flex-row md:items-start">
              <div class="min-w-0 flex-1 space-y-1.5">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="rounded bg-surface-subtle px-2 py-0.5 text-[11px] font-bold tabular-nums text-muted-foreground">
                    #{{ toPersianDigits(target.id) }}
                  </span>
                  <h2 class="text-base font-bold text-primary">{{ target.title }}</h2>
                  <span
                    class="rounded-md border px-2 py-0.5 text-[10px] font-bold"
                    :class="POST_STATUS_META[target.status].classes"
                  >
                    {{ POST_STATUS_META[target.status].label }}
                  </span>
                  <span
                    v-if="target.redirectUrl"
                    class="rounded-md border border-primary/25 bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary"
                  >
                    ریدارکت فعال
                  </span>
                </div>
                <p dir="ltr" class="truncate text-right text-xs text-muted-foreground">
                  /{{ target.slug }}
                </p>
              </div>

              <div class="flex shrink-0 flex-wrap items-center gap-2">
                <NuxtLink
                  :to="buildPostPreviewPath(target.slug, target.status)"
                  target="_blank"
                  class="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 text-xs font-bold text-foreground hover:border-primary"
                >
                  <ExternalLink class="h-3.5 w-3.5" />
                  <span>نمایش</span>
                </NuxtLink>

                <NuxtLink
                  :to="`/admin/posts/${target.id}`"
                  target="_blank"
                  class="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 text-xs font-bold text-primary hover:border-primary"
                >
                  <span>ویرایش</span>
                </NuxtLink>

                <button
                  type="button"
                  class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors"
                  :class="
                    target.incomingLinksCount > 0
                      ? 'border-accent/40 bg-accent/10 text-accent-text hover:bg-accent/20'
                      : 'border-border bg-surface text-muted-foreground'
                  "
                  @click="toggleTarget(target.id)"
                >
                  <Link2 class="h-3.5 w-3.5" />
                  <span>{{ toPersianDigits(target.incomingLinksCount) }} لینک ورودی</span>
                  <ChevronDown
                    class="h-3.5 w-3.5 transition-transform"
                    :class="isTargetExpanded(target.id) ? 'rotate-180' : ''"
                  />
                </button>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2 rounded-xl bg-surface-subtle/60 p-3 text-center text-xs tabular-nums sm:grid-cols-3 lg:grid-cols-6">
              <div>
                <p class="text-[10px] font-bold text-muted-foreground">۳۰ روز اخیر</p>
                <p class="mt-0.5 font-bold text-primary">{{ formatPersianNumber(target.metrics.viewsLast30Days) }}</p>
              </div>
              <div>
                <p class="text-[10px] font-bold text-muted-foreground">۳۶۵ روز اخیر</p>
                <p class="mt-0.5 font-bold text-primary">{{ formatPersianNumber(target.metrics.viewsLast365Days) }}</p>
              </div>
              <div>
                <p class="text-[10px] font-bold text-muted-foreground">بازدید کل</p>
                <p class="mt-0.5 font-bold text-foreground">{{ formatPersianNumber(target.metrics.totalViews) }}</p>
              </div>
              <div>
                <p class="text-[10px] font-bold text-muted-foreground">مطالعه واقعی (۳۰ روز)</p>
                <p class="mt-0.5 font-bold text-secondary">{{ formatPersianNumber(target.metrics.engagedReads30Days) }}</p>
              </div>
              <div>
                <p class="text-[10px] font-bold text-muted-foreground">تبدیل CTA (سال)</p>
                <p
                  class="mt-0.5 font-bold"
                  :class="target.metrics.ctaConversions365Days > 0 ? 'text-accent-text' : 'text-muted-foreground'"
                >
                  {{ formatPersianNumber(target.metrics.ctaConversions365Days) }}
                </p>
              </div>
              <div>
                <p class="text-[10px] font-bold text-muted-foreground">فرم مشاوره (سال)</p>
                <p
                  class="mt-0.5 font-bold"
                  :class="target.metrics.inquiries365Days > 0 ? 'text-success' : 'text-muted-foreground'"
                >
                  {{ formatPersianNumber(target.metrics.inquiries365Days) }}
                </p>
              </div>
            </div>
          </div>

          <div
            v-if="isTargetExpanded(target.id)"
            class="border-t border-border bg-surface-subtle/35 p-4 sm:p-5"
          >
            <p v-if="target.incomingLinks.length === 0" class="text-center text-xs text-muted-foreground">
              هیچ مقاله منتشرشده‌ای به این صفحه لینک داخلی نداده است.
            </p>

            <div v-else class="space-y-3">
              <div
                v-for="(link, idx) in target.incomingLinks"
                :key="makeLinkKey(target.id, link.sourcePostId, idx)"
                class="space-y-2 rounded-xl border p-3.5 text-xs"
                :class="
                  link.sourceInTargetList
                    ? 'border-border bg-surface-subtle/70 opacity-75'
                    : 'border-border bg-surface'
                "
              >
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                    <span class="font-bold text-primary">{{ link.sourceTitle }}</span>
                    <span class="rounded bg-surface-subtle px-2 py-0.5 text-[10px] font-bold tabular-nums text-muted-foreground">
                      {{ formatPersianNumber(link.sourceViewsLast30Days) }} بازدید ماه
                    </span>
                    <span
                      v-if="link.sourceInTargetList"
                      class="rounded border border-warning-border bg-warning-surface px-2 py-0.5 text-[10px] font-bold text-warning"
                    >
                      مبدأ هم در لیست بررسی است
                    </span>
                  </div>

                  <div class="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      class="rounded-lg border border-border bg-surface-subtle px-2.5 py-1 text-[11px] font-bold text-muted-foreground hover:text-primary"
                      @click="toggleLinkHtml(makeLinkKey(target.id, link.sourcePostId, idx))"
                    >
                      {{ isLinkHtmlOpen(makeLinkKey(target.id, link.sourcePostId, idx)) ? 'مخفی کردن HTML' : 'نمایش HTML' }}
                    </button>

                    <NuxtLink
                      :to="`/admin/posts/${link.sourcePostId}`"
                      target="_blank"
                      class="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1 text-[11px] font-bold text-primary-foreground hover:bg-primary-light"
                    >
                      <span>ویرایش مبدأ</span>
                      <ExternalLink class="h-3 w-3" />
                    </NuxtLink>
                  </div>
                </div>

                <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                  <span>انکر تکست: <strong class="text-foreground">«{{ link.anchorText || 'بدون متن' }}»</strong></span>
                  <span dir="ltr" class="max-w-full truncate"><code>{{ link.rawHref }}</code></span>
                </div>

                <p class="rounded-lg border border-border/70 bg-surface-subtle/60 px-3 py-2 leading-6 text-foreground/90">
                  {{ link.contextText }}
                </p>

                <pre
                  v-if="isLinkHtmlOpen(makeLinkKey(target.id, link.sourcePostId, idx))"
                  dir="ltr"
                  class="overflow-x-auto rounded-lg border border-border bg-shell-dark p-3 text-left font-mono text-[11px] leading-relaxed text-shell-dark-foreground"
                >{{ link.contextHtml }}</pre>
              </div>
            </div>
          </div>
        </article>
      </div>

      <UiCollapsibleCard
        :is-open="showRawJson"
        header-class="px-5 py-3.5"
        body-class="p-4"
        @toggle="showRawJson = !showRawJson"
      >
        <template #title>
          <FileJson class="h-4 w-4 text-accent" />
          <span>پیش‌نمایش خروجی JSON خام</span>
        </template>

        <pre
          dir="ltr"
          class="max-h-96 overflow-auto rounded-xl border border-border bg-shell-dark p-4 text-left font-mono text-[11px] leading-relaxed text-shell-dark-foreground"
        >{{ rawJsonString }}</pre>
      </UiCollapsibleCard>
    </div>
  </div>
</template>
