<script setup lang="ts">
import {
  AlertTriangle,
  Check,
  CheckCircle2,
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
import type { InheritanceHeirGroup, InheritanceResult } from '~/domain/tools/inheritance';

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
    amountLabel: row.totalAmountToman ? `${formatBigIntGroupedFa(row.totalAmountToman)} تومان` : null,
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
  props.result.estateSummary ? 'ترکه خالص' : 'تعداد وراث',
);

const chartCenterValue = computed(() => {
  if (props.result.estateSummary) {
    return `${formatBigIntGroupedFa(props.result.estateSummary.netToman)} ت`;
  }
  return `${toPersianDigits(totalHeirsCount.value)} نفر`;
});

const isTotalOne = computed(
  () => props.result.totalCheck.n === '1' && props.result.totalCheck.d === '1',
);

const cleanSiteHost = computed(() => props.siteUrl.replace(/^https?:\/\//i, '').replace(/\/+$/, ''));
</script>

<template>
  <div id="inheritance-result" class="space-y-8 print:space-y-5">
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

    <div class="flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-end print:border-b print:pb-3">
      <div class="space-y-1.5">
        <p class="text-xs font-bold text-accent-text print:hidden">گزارش محاسبه آماده شد</p>
        <h2 class="text-xl font-bold text-primary sm:text-2xl print:text-lg">
          جدول رسمی تقسیم سهم‌الارث
        </h2>
        <p class="text-xs leading-6 text-muted-foreground sm:text-[13px]">
          {{ summaryLine }}
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2 print:hidden">
        <span
          v-if="result.status === 'ok' && isTotalOne"
          class="inline-flex items-center gap-1.5 text-xs font-bold text-success"
        >
          <CheckCircle2 aria-hidden="true" class="h-4 w-4" />
          <span>مجموع دقیق: ۱/۱</span>
        </span>

        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
          @click="emit('editStep', 'heirs')"
        >
          <Pencil aria-hidden="true" class="h-3.5 w-3.5 text-accent" />
          <span>ویرایش وراث</span>
        </button>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground print:hidden">
      <span class="font-medium">ویرایش سریع:</span>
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
        وراث و تعداد
      </button>
      <span class="text-border">•</span>
      <button
        type="button"
        class="font-bold text-primary underline-offset-4 hover:text-accent-text hover:underline"
        @click="emit('editStep', 'estate')"
      >
        مبلغ ترکه و شرایط خاص
      </button>
    </div>

    <div
      v-if="result.estateSummary"
      class="print-avoid-break grid grid-cols-2 gap-x-6 gap-y-3 border-y border-border bg-surface-subtle/45 px-4 py-4 text-xs tabular-nums sm:grid-cols-4 sm:px-5"
    >
      <div>
        <p class="text-[11px] text-muted-foreground">جمع کل اموال</p>
        <p class="mt-0.5 text-sm font-bold text-foreground">
          {{ formatBigIntGroupedFa(result.estateSummary.grossToman) }} تومان
        </p>
      </div>
      <div>
        <p class="text-[11px] text-muted-foreground">دیون، مهریه و کفن‌ودفن</p>
        <p class="mt-0.5 text-sm font-bold text-foreground">
          {{ formatBigIntGroupedFa(result.estateSummary.debtsToman) }} تومان
        </p>
      </div>
      <div>
        <p class="text-[11px] text-muted-foreground">وصیت اعمال‌شده</p>
        <p class="mt-0.5 text-sm font-bold text-foreground">
          {{ formatBigIntGroupedFa(result.estateSummary.effectiveWillToman) }} تومان
        </p>
      </div>
      <div>
        <p class="text-[11px] text-muted-foreground">ترکه خالص قابل تقسیم</p>
        <p class="mt-0.5 text-sm font-extrabold text-primary">
          {{ formatBigIntGroupedFa(result.estateSummary.netToman) }} تومان
        </p>
      </div>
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

        <p class="mt-3 text-center text-[11px] leading-5 text-muted-foreground">
          نسبت سهام بر اساس قوانین جاری مدنی ایران محاسبه شده و جمع کل دقیقاً برابر ۱/۱ است.
        </p>
      </div>

      <div class="lg:col-span-7 print:col-span-8">
        <div class="flex items-center justify-between border-b border-primary/20 pb-2 text-[11px] font-bold text-muted-foreground">
          <span>وارث / گروه</span>
          <span>سهم قانونی</span>
        </div>

        <ul class="divide-y divide-border">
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
                  <p class="text-xs text-muted-foreground">
                    {{ row.assetNote }}
                  </p>
                </div>
              </div>

              <div class="shrink-0 text-left tabular-nums">
                <p dir="ltr" class="text-lg font-extrabold leading-none text-primary sm:text-xl">
                  {{ formatSerializedFractionFa(row.totalShare) }}
                </p>
                <p class="mt-1 text-xs font-bold text-accent-text">
                  {{ toPersianDigits(row.percent) }}٪
                </p>
              </div>
            </div>

            <div
              v-if="row.count > 1 || row.totalAmountToman"
              class="mt-3 mr-6 space-y-1 text-xs tabular-nums"
            >
              <div v-if="row.count > 1" class="flex items-center justify-between text-muted-foreground">
                <span>سهم هر نفر ({{ toPersianDigits(row.count) }} نفر)</span>
                <span class="font-bold text-foreground">
                  <span dir="ltr">{{ formatSerializedFractionFa(row.perPersonShare) }}</span>
                  <span class="mr-1 font-normal text-muted-foreground">({{ toPersianDigits(row.perPersonPercent) }}٪)</span>
                </span>
              </div>

              <div v-if="row.totalAmountToman" class="flex items-center justify-between">
                <span class="text-muted-foreground">مبلغ کل</span>
                <span class="font-bold text-primary">
                  {{ formatBigIntGroupedFa(row.totalAmountToman) }} تومان
                </span>
              </div>

              <div
                v-if="row.count > 1 && row.perPersonAmountToman"
                class="flex items-center justify-between text-muted-foreground"
              >
                <span>مبلغ هر نفر</span>
                <span class="font-bold text-foreground">
                  {{ formatBigIntGroupedFa(row.perPersonAmountToman) }} تومان
                </span>
              </div>

              <div
                v-if="row.movableAmountToman && row.immovableAmountToman"
                class="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 border-r-2 border-r-accent bg-accent/5 px-3 py-2 text-[11px]"
              >
                <span>
                  <span class="text-muted-foreground">عین منقول:</span>
                  <strong class="mr-1 text-primary">{{ formatBigIntGroupedFa(row.movableAmountToman) }} تومان</strong>
                </span>
                <span>
                  <span class="text-muted-foreground">قیمت غیرمنقول (عرصه/اعیان):</span>
                  <strong class="mr-1 text-accent-text">{{ formatBigIntGroupedFa(row.immovableAmountToman) }} تومان</strong>
                </span>
              </div>
            </div>

            <div class="mr-6 mt-2">
              <button
                type="button"
                :aria-expanded="expandedKeys.includes(row.key)"
                class="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-primary print:hidden"
                @click="toggleReason(row.key)"
              >
                <span>مستند قانونی این سهم</span>
                <ChevronDown
                  aria-hidden="true"
                  class="h-3.5 w-3.5 transition-transform"
                  :class="expandedKeys.includes(row.key) ? 'rotate-180' : ''"
                />
              </button>

              <p
                v-show="expandedKeys.includes(row.key)"
                class="mt-1.5 border-r-2 border-r-border pr-3 text-xs leading-6 text-muted-foreground print:!block print:mt-1 print:text-[11px]"
              >
                {{ row.reason }}
              </p>
            </div>
          </li>
        </ul>

        <div class="flex items-center justify-between border-t-2 border-primary/15 pt-3 text-xs font-bold tabular-nums">
          <span class="text-muted-foreground">جمع کل سهام محاسبه‌شده</span>
          <span class="text-primary">
            <span dir="ltr">{{ formatSerializedFractionFa(result.totalCheck) }}</span>
            <span class="mr-1.5 text-accent-text">(۱۰۰٪)</span>
          </span>
        </div>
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
          <span>{{ copied ? 'خلاصه کپی شد' : 'کپی خلاصه محاسبه' }}</span>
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
          <span>ارسال این گزارش برای بررسی وکیل</span>
        </button>
      </template>
    </ToolsResultCallout>

    <div class="hidden border-t border-border pt-3 text-[10px] leading-5 text-muted-foreground print:flex print:items-center print:justify-between print:gap-4">
      <span>
        این گزارش جنبه برآورد اولیه دارد و جایگزین گواهی انحصار وراثت یا نظر کارشناسی رسمی نیست.
      </span>
      <span dir="ltr" class="shrink-0 font-bold text-primary">
        {{ cleanSiteHost }} • {{ formatPhoneDisplay(lawyerPhone) }}
      </span>
    </div>
  </div>
</template>
