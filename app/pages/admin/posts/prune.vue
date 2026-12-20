<script setup lang="ts">
import { ArrowRight, Check, Copy, Loader2, Search, Sparkles } from 'lucide-vue-next';
import { POST_STATUS_META } from '~/core/adminMeta';
import { buildPruneAiPromptPayload, parsePruneInputLines } from '~/core/pruneAudit';
import type { PruneAuditResponseDto, PruneTargetResultDto } from '~/domain/postPrune';

definePageMeta({
  layout: 'admin',
  middleware: 'admin',
});

useSeoMeta({
  title: 'بررسی حذف و لینک‌ها | پنل مدیریت وکیل مالی',
  robots: 'noindex, nofollow',
});

const { adminRequest } = useAdminApi();
const clipboard = useKeyedClipboard();

const rawList = ref('');
const isRunning = ref(false);
const errorMessage = ref<string | null>(null);
const report = ref<PruneAuditResponseDto | null>(null);

const parsedLines = computed(() => parsePruneInputLines(rawList.value));
const isOverLimit = computed(() => parsedLines.value.length > 100);
const canSubmit = computed(
  () => parsedLines.value.length > 0 && !isOverLimit.value && !isRunning.value,
);

function liveLinkCount(target: PruneTargetResultDto): number {
  return target.incomingLinks.filter((link) => !link.sourceInTargetList).length;
}

async function runAudit(): Promise<void> {
  if (!canSubmit.value) return;
  isRunning.value = true;
  errorMessage.value = null;

  try {
    report.value = await adminRequest<PruneAuditResponseDto>('/api/admin/posts/prune-audit', {
      method: 'POST',
      body: { inputs: parsedLines.value },
    });
  } catch (err: unknown) {
    errorMessage.value = extractApiErrorMessage(err, 'خطا در بررسی مقالات.');
  } finally {
    isRunning.value = false;
  }
}

function copyAiPrompt(): void {
  if (!report.value) return;
  clipboard.copyValue(buildPruneAiPromptPayload(report.value), 'ai');
}

function copyRawJson(): void {
  if (!report.value) return;
  clipboard.copyValue(JSON.stringify(report.value, null, 2), 'json');
}
</script>

<template>
  <div class="mx-auto max-w-5xl space-y-5">
    <header class="flex items-center justify-between gap-3">
      <h1 class="text-xl font-bold text-primary md:text-2xl">بررسی حذف و لینک‌ها</h1>
      <NuxtLink
        to="/admin/posts"
        class="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
      >
        <ArrowRight class="h-4 w-4" />
        <span>نوشته‌ها</span>
      </NuxtLink>
    </header>

    <form class="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-card" @submit.prevent="runAudit">
      <div class="flex items-center justify-between text-xs">
        <label for="prune-inputs" class="font-bold text-foreground">
          اسلاگ، URL، <code>/p/ID</code> یا شناسه (هر خط یک مورد)
        </label>
        <span
          class="font-bold tabular-nums"
          :class="isOverLimit ? 'text-destructive' : 'text-muted-foreground'"
        >
          {{ toPersianDigits(parsedLines.length) }} / ۱۰۰
        </span>
      </div>

      <textarea
        id="prune-inputs"
        v-model="rawList"
        rows="5"
        dir="auto"
        :disabled="isRunning"
        placeholder="ظهرنویسی-چک&#10;/p/42"
        class="w-full rounded-xl border border-input-border bg-input-bg p-3 text-sm leading-7 text-foreground outline-none focus:border-primary"
      />

      <div class="flex items-center justify-between gap-3">
        <span v-if="isOverLimit" class="text-xs font-bold text-destructive">
          حداکثر ۱۰۰ مورد در هر اجرا مجاز است.
        </span>
        <span v-else />

        <button
          type="submit"
          :disabled="!canSubmit"
          class="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2 text-xs font-bold text-primary-foreground shadow-card transition-colors hover:bg-primary-light disabled:opacity-60 sm:text-sm"
        >
          <Loader2 v-if="isRunning" class="h-4 w-4 animate-spin" />
          <Search v-else class="h-4 w-4" />
          <span>{{ isRunning ? 'در حال بررسی...' : 'بررسی' }}</span>
        </button>
      </div>
    </form>

    <UiAppErrorState v-if="errorMessage" :message="errorMessage" @retry="runAudit" />

    <div v-else-if="isRunning" class="h-32 animate-pulse rounded-2xl bg-muted" />

    <div v-else-if="report" class="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-subtle/60 px-4 py-3">
        <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold tabular-nums text-muted-foreground">
          <span>پیداشده: <strong class="text-primary">{{ toPersianDigits(report.summary.matchedCount) }}</strong></span>
          <span v-if="report.summary.notFoundCount > 0">
            پیدانشده: <strong class="text-warning">{{ toPersianDigits(report.summary.notFoundCount) }}</strong>
          </span>
          <span>لینک زنده: <strong class="text-accent-text">{{ toPersianDigits(report.summary.liveIncomingLinksCount) }}</strong></span>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-bold text-accent-foreground transition-colors hover:bg-accent-hover"
            @click="copyAiPrompt"
          >
            <Check v-if="clipboard.isCopied('ai')" class="h-3.5 w-3.5" />
            <Sparkles v-else class="h-3.5 w-3.5" />
            <span>{{ clipboard.isCopied('ai') ? 'کپی شد' : 'کپی پرامپت AI' }}</span>
          </button>

          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-bold text-foreground transition-colors hover:border-primary"
            @click="copyRawJson"
          >
            <Check v-if="clipboard.isCopied('json')" class="h-3.5 w-3.5 text-success" />
            <Copy v-else class="h-3.5 w-3.5" />
            <span>{{ clipboard.isCopied('json') ? 'کپی شد' : 'کپی JSON' }}</span>
          </button>
        </div>
      </div>

      <div
        v-if="report.notFoundInputs.length > 0"
        class="border-b border-warning-border bg-warning-surface px-4 py-2 text-xs text-warning"
      >
        <strong>پیدانشده:</strong>
        <span dir="auto" class="mr-1.5 font-mono text-[11px]">{{ report.notFoundInputs.join(' ، ') }}</span>
      </div>

      <UiAppEmptyState
        v-if="report.targets.length === 0"
        title="مقاله‌ای یافت نشد"
        description="اسلاگ‌ها یا شناسه‌های واردشده را بررسی کنید."
      />

      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[560px] border-collapse text-right text-xs">
          <thead class="border-b border-border bg-surface-subtle/40 font-bold text-muted-foreground">
            <tr>
              <th class="px-4 py-2.5">مقاله</th>
              <th class="w-28 px-4 py-2.5 text-center">۳۰ روز / کل</th>
              <th class="w-24 px-4 py-2.5 text-center">تبدیل / فرم</th>
              <th class="w-24 px-4 py-2.5 text-center">لینک زنده</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr
              v-for="target in report.targets"
              :key="target.id"
              class="transition-colors hover:bg-surface-subtle/50"
            >
              <td class="px-4 py-2.5">
                <div class="flex flex-wrap items-center gap-1.5">
                  <NuxtLink
                    :to="`/admin/posts/${target.id}`"
                    target="_blank"
                    class="font-bold text-foreground hover:text-primary"
                  >
                    {{ target.title }}
                  </NuxtLink>
                  <span
                    v-if="target.status !== 'published'"
                    class="rounded border px-1.5 py-0.5 text-[10px] font-bold"
                    :class="POST_STATUS_META[target.status].classes"
                  >
                    {{ POST_STATUS_META[target.status].label }}
                  </span>
                  <span
                    v-if="target.redirectUrl"
                    class="rounded border border-primary/25 bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary"
                  >
                    ۳۰۱
                  </span>
                </div>
              </td>
              <td class="px-4 py-2.5 text-center tabular-nums text-muted-foreground">
                <strong class="text-foreground">{{ formatPersianNumber(target.metrics.viewsLast30Days) }}</strong>
                <span class="mx-1">/</span>
                <span>{{ formatPersianNumber(target.metrics.totalViews) }}</span>
              </td>
              <td class="px-4 py-2.5 text-center tabular-nums">
                <span
                  v-if="target.metrics.ctaConversions365Days > 0 || target.metrics.inquiries365Days > 0"
                  class="rounded bg-success-surface px-1.5 py-0.5 font-bold text-success"
                >
                  {{ toPersianDigits(target.metrics.ctaConversions365Days) }} / {{ toPersianDigits(target.metrics.inquiries365Days) }}
                </span>
                <span v-else class="text-muted-foreground">—</span>
              </td>
              <td class="px-4 py-2.5 text-center tabular-nums">
                <span
                  :class="
                    liveLinkCount(target) > 0
                      ? 'rounded bg-accent/15 px-2 py-0.5 font-bold text-accent-text'
                      : 'text-muted-foreground'
                  "
                >
                  {{ toPersianDigits(liveLinkCount(target)) }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
