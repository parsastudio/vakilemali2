<script setup lang="ts">
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  FileText,
  Info,
  Scale,
} from 'lucide-vue-next';
import {
  formatBigIntGroupedFa,
  formatSerializedFractionFa,
} from '~/core/tools/inheritanceFraction';
import type { InheritanceHeirGroup, InheritanceResult } from '~/domain/tools/inheritance';

const props = defineProps<{
  result: InheritanceResult;
  copied: boolean;
}>();

const emit = defineEmits<{
  copy: [];
  openTriage: [];
}>();

const expandedKeys = ref<string[]>([]);

function toggleReason(key: string): void {
  if (expandedKeys.value.includes(key)) {
    expandedKeys.value = expandedKeys.value.filter((k) => k !== key);
  } else {
    expandedKeys.value = [...expandedKeys.value, key];
  }
}

const GROUP_BAR_CLASSES: Record<InheritanceHeirGroup, string> = {
  spouse: 'bg-accent',
  parent: 'bg-primary-light',
  descendant: 'bg-primary',
  sibling: 'bg-secondary',
  grandparent: 'bg-primary-light',
  paternal_uncle: 'bg-primary',
  maternal_uncle: 'bg-secondary',
  state: 'bg-muted-foreground',
};

const isTotalOne = computed(
  () => props.result.totalCheck.n === '1' && props.result.totalCheck.d === '1',
);
</script>

<template>
  <div
    id="inheritance-result"
    class="space-y-4 rounded-2xl border border-border bg-surface-subtle/55 p-4 sm:p-5"
  >
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
      <div class="flex items-center gap-2">
        <Scale aria-hidden="true" class="h-4.5 w-4.5 text-accent" />
        <h2 class="text-base font-bold text-primary">نتیجه زنده تقسیم ارث</h2>
      </div>

      <span
        v-if="result.status === 'ok'"
        class="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold tabular-nums"
        :class="
          isTotalOne
            ? 'border-success-border bg-success-surface text-success'
            : 'border-border bg-surface text-muted-foreground'
        "
      >
        <CheckCircle2 v-if="isTotalOne" aria-hidden="true" class="h-3 w-3" />
        <span>جمع:</span>
        <span dir="ltr">{{ formatSerializedFractionFa(result.totalCheck) }}</span>
      </span>
    </div>

    <div
      v-if="result.status === 'empty'"
      class="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface px-4 py-10 text-center"
    >
      <Scale aria-hidden="true" class="mb-3 h-8 w-8 text-muted-foreground/50" />
      <p class="text-sm font-bold text-foreground">در انتظار انتخاب وراث</p>
      <p class="mt-1 max-w-xs text-xs leading-6 text-muted-foreground">
        {{ result.message }}
      </p>
    </div>

    <template v-else>
      <div
        v-if="result.estateSummary"
        class="grid grid-cols-2 gap-2.5 rounded-xl border border-border bg-surface p-3.5 text-xs tabular-nums"
      >
        <div>
          <p class="text-[11px] text-muted-foreground">ترکه خالص قابل تقسیم</p>
          <p class="mt-0.5 text-sm font-bold text-primary">
            {{ formatBigIntGroupedFa(result.estateSummary.netToman) }} تومان
          </p>
        </div>
        <div>
          <p class="text-[11px] text-muted-foreground">مجموع کسورات (دیون و وصیت)</p>
          <p class="mt-0.5 text-sm font-bold text-foreground">
            {{
              formatBigIntGroupedFa(
                BigInt(result.estateSummary.debtsToman) +
                  BigInt(result.estateSummary.effectiveWillToman),
              )
            }}
            تومان
          </p>
        </div>
      </div>

      <div aria-hidden="true" class="flex h-3 w-full overflow-hidden rounded-full bg-muted">
        <div
          v-for="row in result.rows"
          :key="`bar-${row.key}`"
          class="h-full transition-all duration-300"
          :class="GROUP_BAR_CLASSES[row.group]"
          :style="{ width: `${row.percent}%` }"
          :title="`${row.label}: ${toPersianDigits(row.percent)}٪`"
        />
      </div>

      <div class="space-y-2.5">
        <article
          v-for="row in result.rows"
          :key="row.key"
          class="overflow-hidden rounded-xl border border-border bg-surface shadow-card"
        >
          <div class="p-3.5">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0 flex-1 space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span
                    aria-hidden="true"
                    class="h-2.5 w-2.5 shrink-0 rounded-full"
                    :class="GROUP_BAR_CLASSES[row.group]"
                  />
                  <h3 class="text-sm font-bold text-primary">{{ row.label }}</h3>
                </div>
                <p class="text-[11px] text-muted-foreground">
                  {{ row.assetNote }}
                </p>
              </div>

              <div class="shrink-0 text-left tabular-nums">
                <span
                  dir="ltr"
                  class="inline-block rounded-lg bg-primary/8 px-2.5 py-1 text-sm font-extrabold text-primary"
                >
                  {{ formatSerializedFractionFa(row.totalShare) }}
                </span>
                <p class="mt-0.5 text-[11px] font-bold text-accent-text">
                  {{ toPersianDigits(row.percent) }}٪
                </p>
              </div>
            </div>

            <div
              v-if="row.count > 1 || row.totalAmountToman"
              class="mt-3 space-y-1.5 border-t border-border/70 pt-2.5 text-xs tabular-nums"
            >
              <div v-if="row.count > 1" class="flex items-center justify-between text-muted-foreground">
                <span>سهم هر نفر ({{ toPersianDigits(row.count) }} نفر):</span>
                <strong class="text-foreground">
                  <span dir="ltr">{{ formatSerializedFractionFa(row.perPersonShare) }}</span>
                  <span class="mr-1 text-[11px] text-muted-foreground">
                    ({{ toPersianDigits(row.perPersonPercent) }}٪)
                  </span>
                </strong>
              </div>

              <div v-if="row.totalAmountToman" class="flex items-center justify-between">
                <span class="text-muted-foreground">مبلغ کل:</span>
                <strong class="text-primary">
                  {{ formatBigIntGroupedFa(row.totalAmountToman) }} تومان
                </strong>
              </div>

              <div
                v-if="row.count > 1 && row.perPersonAmountToman"
                class="flex items-center justify-between text-muted-foreground"
              >
                <span>مبلغ هر نفر:</span>
                <strong class="text-foreground">
                  {{ formatBigIntGroupedFa(row.perPersonAmountToman) }} تومان
                </strong>
              </div>

              <div
                v-if="row.movableAmountToman && row.immovableAmountToman"
                class="mt-1.5 grid grid-cols-2 gap-2 rounded-lg bg-accent/6 p-2 text-[11px]"
              >
                <div>
                  <span class="block text-muted-foreground">از عین منقول</span>
                  <strong class="text-primary">{{ formatBigIntGroupedFa(row.movableAmountToman) }} تومان</strong>
                </div>
                <div>
                  <span class="block text-muted-foreground">از قیمت غیرمنقول (عرصه/اعیان)</span>
                  <strong class="text-accent-text">{{ formatBigIntGroupedFa(row.immovableAmountToman) }} تومان</strong>
                </div>
              </div>
            </div>

            <button
              type="button"
              :aria-expanded="expandedKeys.includes(row.key)"
              class="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground transition-colors hover:text-primary"
              @click="toggleReason(row.key)"
            >
              <span>دلیل قانونی این سهم</span>
              <ChevronDown
                aria-hidden="true"
                class="h-3.5 w-3.5 transition-transform"
                :class="expandedKeys.includes(row.key) ? 'rotate-180' : ''"
              />
            </button>

            <p
              v-show="expandedKeys.includes(row.key)"
              class="mt-1.5 rounded-lg bg-surface-subtle px-3 py-2 text-[11px] leading-6 text-foreground/85"
            >
              {{ row.reason }}
            </p>
          </div>
        </article>
      </div>

      <div v-if="result.warnings.length > 0" class="space-y-2">
        <div
          v-for="warn in result.warnings"
          :key="warn.id"
          class="flex items-start gap-2 rounded-xl border px-3 py-2.5 text-[11px] leading-6"
          :class="
            warn.tone === 'warning'
              ? 'border-warning-border bg-warning-surface text-warning'
              : 'border-border bg-surface text-muted-foreground'
          "
        >
          <AlertTriangle v-if="warn.tone === 'warning'" aria-hidden="true" class="mt-1 h-3.5 w-3.5 shrink-0" />
          <Info v-else aria-hidden="true" class="mt-1 h-3.5 w-3.5 shrink-0 text-accent" />
          <span>{{ warn.message }}</span>
        </div>
      </div>

      <button
        type="button"
        class="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface text-xs font-bold text-primary shadow-card transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        @click="emit('copy')"
      >
        <Check v-if="copied" aria-hidden="true" class="h-4 w-4 text-success" />
        <Copy v-else aria-hidden="true" class="h-4 w-4 text-accent" />
        <span>{{ copied ? 'خلاصه محاسبه کپی شد' : 'کپی خلاصه محاسبه جهت ارسال یا اشتراک' }}</span>
      </button>

      <ToolsResultCallout
        :title="result.calloutTitle"
        :description="result.calloutDescription"
        :tone="result.hasHighIntentFlag ? 'action' : 'info'"
      >
        <template #actions>
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            @click="emit('openTriage')"
          >
            <FileText aria-hidden="true" class="h-3.5 w-3.5 text-accent" />
            <span>بررسی این پرونده توسط وکیل</span>
          </button>
        </template>
      </ToolsResultCallout>
    </template>
  </div>
</template>
