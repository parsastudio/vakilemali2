<script setup lang="ts">
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Copy,
  FileText,
  Info,
  Pencil,
  Printer,
  RotateCcw,
} from 'lucide-vue-next';
import type { InheritanceChartSlice } from '~/components/tools/inheritance/InheritanceShareChart.client.vue';
import { formatPhoneDisplay } from '~/core/ctaContent';
import {
  formatBigIntGroupedFa,
  formatSerializedFractionFa,
} from '~/core/tools/inheritanceFraction';
import type { InheritanceHeirGroup, InheritanceResult, InheritanceResultRow } from '~/domain/tools/inheritance';

const props = withDefaults(
  defineProps<{
    result: InheritanceResult;
    summaryLine: string;
    copied: boolean;
    siteName?: string;
    lawyerName?: string;
    lawyerPhone?: string;
    siteUrl?: string;
  }>(),
  {
    siteName: 'وکیل مالی',
    lawyerName: 'مرضیه توانگر',
    lawyerPhone: '09002450090',
    siteUrl: 'https://vakilemali.com',
  },
);

const emit = defineEmits<{
  copy: [];
  openTriage: [];
  editStep: [target: 'deceased' | 'heirs' | 'estate'];
  restart: [];
}>();

const expandedKeys = ref<string[]>([]);
const printDateLabel = ref('');

onMounted(() => {
  printDateLabel.value = formatJalaliDate(new Date(), { format: 'long' });
});

function toggleReason(key: string): void {
  if (expandedKeys.value.includes(key)) {
    expandedKeys.value = expandedKeys.value.filter((k) => k !== key);
  } else {
    expandedKeys.value = [...expandedKeys.value, key];
  }
}

function handlePrint(): void {
  if (!import.meta.client) return;
  printDateLabel.value = formatJalaliDate(new Date(), { format: 'long' });
  void nextTick(() => {
    window.print();
  });
}

interface ReadableToman {
  display: string;
  exact: string;
  isRounded: boolean;
}

function formatScaledTomanUnit(
  amount: bigint,
  unitDivisor: bigint,
  decimals: number,
  unitLabel: string,
): ReadableToman {
  const scale = 10n ** BigInt(decimals);
  const scaledRounded = (amount * scale + unitDivisor / 2n) / unitDivisor;
  const reconstructed = (scaledRounded * unitDivisor) / scale;
  const isRounded = reconstructed !== amount;

  const wholePart = scaledRounded / scale;
  const fracPart = scaledRounded % scale;
  const wholeFormatted = formatBigIntGroupedFa(wholePart);
  const fracTrimmed =
    fracPart > 0n ? fracPart.toString().padStart(decimals, '0').replace(/0+$/, '') : '';
  const numberText = fracTrimmed
    ? `${wholeFormatted}٫${toPersianDigits(fracTrimmed)}`
    : wholeFormatted;

  return {
    display: `${numberText} ${unitLabel}`,
    exact: `${formatBigIntGroupedFa(amount)} تومان`,
    isRounded,
  };
}

function formatReadableTomanFa(raw: bigint | string): ReadableToman {
  const digits = (typeof raw === 'bigint' ? raw.toString() : raw).replace(/[^\d]/g, '');
  const amount = digits ? BigInt(digits) : 0n;
  if (amount >= 999_950_000n) {
    return formatScaledTomanUnit(amount, 1_000_000_000n, 2, 'میلیارد تومان');
  }
  if (amount >= 1_000_000n) {
    return formatScaledTomanUnit(amount, 1_000_000n, 1, 'میلیون تومان');
  }
  const exact = `${formatBigIntGroupedFa(amount)} تومان`;
  return { display: exact, exact, isRounded: false };
}

function formatPercentFa(value: number): string {
  return `${toPersianDigits(String(value).replace('.', '٫'))}٪`;
}

function getRowHint(row: InheritanceResultRow): string | null {
  if (row.key === 'state') {
    return 'بدون وارث نسبی (بلاوارث)';
  }
  if (row.key === 'wife' && props.result.estateSummary?.hasImmovableForWife) {
    return 'از اصل پول و وسایل + قیمت ملک و زمین';
  }
  return null;
}

function getPrimaryAmount(row: InheritanceResultRow): ReadableToman {
  if (row.count > 1 && row.perPersonAmountToman) {
    return formatReadableTomanFa(row.perPersonAmountToman);
  }
  return formatReadableTomanFa(row.totalAmountToman ?? '0');
}

function getSecondaryMetaLine(row: InheritanceResultRow): string {
  if (row.totalAmountToman) {
    if (row.count > 1) {
      return `سهم هر نفر (${formatSerializedFractionFa(row.perPersonShare)}) · جمع کل: ${formatReadableTomanFa(row.totalAmountToman).display}`;
    }
    return `سهم قانونی: ${formatSerializedFractionFa(row.totalShare)} (${formatPercentFa(row.percent)})`;
  }

  if (row.count > 1) {
    return `${formatPercentFa(row.perPersonPercent)} هر نفر · جمع ${toPersianDigits(row.count)} نفر: ${formatSerializedFractionFa(row.totalShare)}`;
  }
  return `${formatPercentFa(row.percent)} از کل اموال`;
}

const GROUP_COLOR_VAR: Record<InheritanceHeirGroup, string> = {
  spouse: 'var(--accent)',
  parent: 'var(--primary-light)',
  descendant: 'var(--primary)',
  sibling: 'var(--secondary)',
  grandparent: 'var(--primary-light)',
  paternal_uncle: 'var(--primary)',
  maternal_uncle: 'var(--secondary)',
  state: 'var(--muted-foreground)',
};

const SHADE_STEPS = [1, 0.78, 0.6, 0.45, 0.34] as const;

const decoratedRows = computed(() => {
  const seenPerGroup = new Map<InheritanceHeirGroup, number>();
  return props.result.rows.map((row) => {
    const idx = seenPerGroup.get(row.group) ?? 0;
    seenPerGroup.set(row.group, idx + 1);
    const opacity = SHADE_STEPS[idx % SHADE_STEPS.length] ?? 1;
    return {
      row,
      colorVar: GROUP_COLOR_VAR[row.group],
      opacity,
    };
  });
});

const chartSlices = computed<InheritanceChartSlice[]>(() =>
  decoratedRows.value.map(({ row, opacity }) => ({
    key: row.key,
    label: row.label,
    value: row.percent,
    shareLabel: formatSerializedFractionFa(row.totalShare),
    amountLabel: row.totalAmountToman ? formatReadableTomanFa(row.totalAmountToman).display : null,
    group: row.group,
    opacity,
  })),
);

const totalHeirsCount = computed(() =>
  props.result.rows
    .filter((r) => r.group !== 'state')
    .reduce((sum, r) => sum + r.count, 0),
);

const chartCenterTitle = computed(() =>
  props.result.estateSummary ? 'قابل تقسیم' : 'تعداد وراث',
);

const chartCenterValue = computed(() => {
  if (props.result.estateSummary) {
    return formatReadableTomanFa(props.result.estateSummary.netToman).display.replace(' تومان', ' ت');
  }
  return `${toPersianDigits(totalHeirsCount.value)} نفر`;
});

const netEstateReadable = computed(() =>
  props.result.estateSummary
    ? formatReadableTomanFa(props.result.estateSummary.netToman)
    : null,
);

const hasDeductions = computed(() => {
  const s = props.result.estateSummary;
  if (!s) return false;
  return BigInt(s.debtsToman) > 0n || BigInt(s.effectiveWillToman) > 0n;
});

const cleanSiteHost = computed(() => props.siteUrl.replace(/^https?:\/\//i, '').replace(/\/+$/, ''));
</script>

<template>
  <div id="inheritance-result" class="space-y-7 print:space-y-5">
    <div class="hidden border-b-2 border-primary pb-4 print:flex print:items-center print:justify-between print:gap-4">
      <div class="flex items-center gap-3">
        <img src="/logo.svg" :alt="`لوگو ${siteName}`" class="h-12 w-12 shrink-0 object-contain">
        <div>
          <p class="text-lg font-extrabold text-primary">موسسه حقوقی {{ siteName }}</p>
          <p class="text-xs text-muted-foreground">
            {{ lawyerName }} • وکیل پایه یک دادگستری
          </p>
        </div>
      </div>

      <div class="text-left text-[11px] leading-6 text-muted-foreground">
        <p class="font-bold text-primary">گزارش محاسبه سهم‌الارث</p>
        <p v-if="printDateLabel">تاریخ تنظیم: {{ printDateLabel }}</p>
        <p dir="ltr" class="tabular-nums">{{ formatPhoneDisplay(lawyerPhone) }}</p>
      </div>
    </div>

    <div class="flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-end print:pb-3">
      <div class="space-y-1">
        <h2 class="text-xl font-bold text-primary sm:text-2xl print:text-lg">
          سهم هر یک از وراث
        </h2>
        <p class="text-xs leading-6 text-muted-foreground sm:text-[13px]">
          {{ summaryLine }}
        </p>
      </div>

      <button
        type="button"
        class="inline-flex w-fit items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary print:hidden"
        @click="emit('editStep', 'heirs')"
      >
        <Pencil aria-hidden="true" class="h-3.5 w-3.5 text-accent" />
        <span>ویرایش</span>
      </button>
    </div>

    <div class="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground print:hidden">
      <span class="font-medium">تغییر سریع:</span>
      <button
        type="button"
        class="font-bold text-primary underline-offset-4 hover:text-accent-text hover:underline"
        @click="emit('editStep', 'deceased')"
      >
        متوفی و همسر
      </button>
      <span class="text-border">•</span>
      <button
        type="button"
        class="font-bold text-primary underline-offset-4 hover:text-accent-text hover:underline"
        @click="emit('editStep', 'heirs')"
      >
        وراث
      </button>
      <span class="text-border">•</span>
      <button
        type="button"
        class="font-bold text-primary underline-offset-4 hover:text-accent-text hover:underline"
        @click="emit('editStep', 'estate')"
      >
        مبلغ اموال
      </button>
    </div>

    <div
      v-if="result.estateSummary && netEstateReadable"
      class="print-avoid-break rounded-xl bg-surface-subtle/60 px-4 py-3.5 text-xs tabular-nums sm:px-5"
    >
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <span class="font-medium text-muted-foreground">مبلغ قابل تقسیم بین وراث</span>
        <div class="text-left">
          <strong class="block text-base font-extrabold text-primary sm:text-lg">
            {{ netEstateReadable.display }}
          </strong>
          <span
            v-if="netEstateReadable.isRounded"
            class="block text-[10px] font-medium text-muted-foreground"
          >
            دقیق: {{ netEstateReadable.exact }}
          </span>
        </div>
      </div>

      <p v-if="hasDeductions" class="mt-1.5 text-[11px] leading-5 text-muted-foreground">
        از {{ formatReadableTomanFa(result.estateSummary.grossToman).display }} کل اموال
        <template v-if="BigInt(result.estateSummary.debtsToman) > 0n">
          ، پس از کسر {{ formatReadableTomanFa(result.estateSummary.debtsToman).display }} بدهی و مهریه
        </template>
        <template v-if="BigInt(result.estateSummary.effectiveWillToman) > 0n">
          و {{ formatReadableTomanFa(result.estateSummary.effectiveWillToman).display }} وصیت
        </template>
      </p>
    </div>

    <div class="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 print:grid-cols-12 print:gap-6">
      <div class="print-avoid-break flex flex-col items-center lg:col-span-5 print:col-span-4">
        <ClientOnly>
          <ToolsInheritanceShareChart
            :slices="chartSlices"
            :center-title="chartCenterTitle"
            :center-value="chartCenterValue"
          />
          <template #fallback>
            <div class="flex h-56 w-56 items-center justify-center sm:h-60 sm:w-60">
              <div class="h-44 w-44 animate-pulse rounded-full border-[18px] border-muted bg-transparent" />
            </div>
          </template>
        </ClientOnly>
      </div>

      <div class="lg:col-span-7 print:col-span-8">
        <ul class="divide-y divide-border border-y border-border">
          <li
            v-for="{ row, colorVar, opacity } in decoratedRows"
            :key="row.key"
            class="print-avoid-break py-4"
          >
            <div class="flex items-start justify-between gap-4">
              <div class="flex min-w-0 flex-1 items-start gap-3">
                <span
                  aria-hidden="true"
                  class="mt-1.5 h-3 w-3 shrink-0 rounded-full"
                  :style="{ backgroundColor: colorVar, opacity }"
                />

                <div class="min-w-0 space-y-0.5">
                  <p class="text-sm font-bold text-primary sm:text-[15px]">
                    {{ row.label }}
                  </p>
                  <p v-if="getRowHint(row)" class="text-xs text-muted-foreground">
                    {{ getRowHint(row) }}
                  </p>
                  <p class="text-xs text-muted-foreground tabular-nums">
                    {{ getSecondaryMetaLine(row) }}
                  </p>
                </div>
              </div>

              <div class="shrink-0 text-left tabular-nums">
                <template v-if="row.totalAmountToman">
                  <p class="text-base font-extrabold leading-tight text-primary sm:text-lg">
                    {{ getPrimaryAmount(row).display }}
                  </p>
                  <p
                    v-if="getPrimaryAmount(row).isRounded"
                    class="mt-0.5 text-[10px] font-medium text-muted-foreground"
                  >
                    دقیق: {{ getPrimaryAmount(row).exact }}
                  </p>
                  <p v-if="row.count > 1" class="mt-0.5 text-[11px] font-medium text-muted-foreground">
                    سهم هر نفر
                  </p>
                </template>
                <template v-else>
                  <p
                    dir="ltr"
                    class="text-lg font-extrabold leading-none text-primary sm:text-xl"
                  >
                    {{ formatSerializedFractionFa(row.count > 1 ? row.perPersonShare : row.totalShare) }}
                  </p>
                  <p v-if="row.count > 1" class="mt-1 text-[11px] font-medium text-muted-foreground">
                    سهم هر نفر
                  </p>
                </template>
              </div>
            </div>

            <div
              v-if="row.movableAmountToman && row.immovableAmountToman"
              class="mt-2.5 mr-6 border-r-2 border-r-accent bg-accent/5 px-3 py-2 text-[11px] leading-6 text-foreground/90 tabular-nums"
            >
              <strong>{{ formatReadableTomanFa(row.movableAmountToman).display }}</strong> از اصل پول و وسایل (منقول)
              +
              <strong>{{ formatReadableTomanFa(row.immovableAmountToman).display }}</strong> از قیمت ملک و زمین (غیرمنقول)
            </div>

            <div class="mr-6 mt-2">
              <button
                type="button"
                :aria-expanded="expandedKeys.includes(row.key)"
                class="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-primary print:hidden"
                @click="toggleReason(row.key)"
              >
                <span>چرا این سهم؟ (مستند قانونی)</span>
                <ChevronDown
                  aria-hidden="true"
                  class="h-3.5 w-3.5 transition-transform"
                  :class="expandedKeys.includes(row.key) ? 'rotate-180' : ''"
                />
              </button>

              <div
                class="grid transition-[grid-template-rows,opacity] duration-200 ease-out print:!grid-rows-[1fr] print:!opacity-100"
                :class="expandedKeys.includes(row.key) ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'"
              >
                <div class="overflow-hidden">
                  <p class="mt-1.5 border-r-2 border-r-border pr-3 text-xs leading-6 text-muted-foreground print:mt-1 print:text-[11px]">
                    {{ row.reason }}
                  </p>
                </div>
              </div>
            </div>
          </li>
        </ul>
      </div>
    </div>

    <div v-if="result.warnings.length > 0" class="print-avoid-break space-y-2 border-t border-border pt-5">
      <div
        v-for="warn in result.warnings"
        :key="warn.id"
        class="flex items-start gap-2.5 text-xs leading-6"
        :class="warn.tone === 'warning' ? 'font-medium text-warning' : 'text-muted-foreground'"
      >
        <AlertTriangle v-if="warn.tone === 'warning'" aria-hidden="true" class="mt-1 h-4 w-4 shrink-0" />
        <Info v-else aria-hidden="true" class="mt-1 h-4 w-4 shrink-0 text-accent" />
        <span>{{ warn.message }}</span>
      </div>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6 print:hidden">
      <div class="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          class="inline-flex h-10 items-center gap-2 rounded-lg border border-primary/25 bg-surface px-4 text-xs font-bold text-primary transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          @click="handlePrint"
        >
          <Printer aria-hidden="true" class="h-4 w-4" />
          <span>چاپ / ذخیره PDF</span>
        </button>

        <button
          type="button"
          class="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-surface px-4 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          @click="emit('copy')"
        >
          <Check v-if="copied" aria-hidden="true" class="h-4 w-4 text-success" />
          <Copy v-else aria-hidden="true" class="h-4 w-4 text-accent" />
          <span>{{ copied ? 'کپی شد' : 'کپی خلاصه' }}</span>
        </button>
      </div>

      <button
        type="button"
        class="inline-flex h-10 items-center gap-1.5 px-2 text-xs font-bold text-muted-foreground transition-colors hover:text-primary"
        @click="emit('restart')"
      >
        <RotateCcw aria-hidden="true" class="h-3.5 w-3.5" />
        <span>محاسبه جدید</span>
      </button>
    </div>

    <ToolsResultCallout
      class="print:hidden"
      :title="result.calloutTitle"
      :description="result.calloutDescription"
      :tone="result.hasHighIntentFlag ? 'action' : 'info'"
    >
      <template #actions>
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          @click="emit('openTriage')"
        >
          <FileText aria-hidden="true" class="h-3.5 w-3.5 text-accent" />
          <span>ارسال برای بررسی وکیل</span>
        </button>
      </template>
    </ToolsResultCallout>

    <div class="hidden border-t border-border pt-3 text-[10px] leading-5 text-muted-foreground print:flex print:items-center print:justify-between print:gap-4">
      <span>
        این برآورد جنبه راهنمایی اولیه دارد و جایگزین گواهی انحصار وراثت یا نظر کارشناسی رسمی نیست.
      </span>
      <span dir="ltr" class="shrink-0 font-bold text-primary">
        {{ cleanSiteHost }} • {{ formatPhoneDisplay(lawyerPhone) }}
      </span>
    </div>
  </div>
</template>
