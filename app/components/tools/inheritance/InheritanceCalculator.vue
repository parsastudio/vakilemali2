<script setup lang="ts">
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  SlidersHorizontal,
} from 'lucide-vue-next';
import { toEnglishDigits, toPersianDigits } from '~/core/normalize';
import { calculateInheritance } from '~/core/tools/inheritance';
import type {
  Class3ChildBranch,
  GrandchildBranch,
  InheritanceInput,
  SiblingChildBranch,
} from '~/domain/tools/inheritance';

type WizardStep = 'deceased' | 'heirs' | 'other_relatives' | 'estate' | 'report';

withDefaults(
  defineProps<{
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
  openTriage: [summaryText: string];
}>();

let branchSeq = 1;
const nextBranchId = (prefix: string): string => `${prefix}-${branchSeq++}`;

function createDefaultState(): InheritanceInput {
  return {
    deceasedGender: 'male',
    spouseCount: 0,
    activeClass: 'class1',
    class1: {
      fatherAlive: false,
      motherAlive: false,
      motherBlocked: false,
      sons: 0,
      daughters: 0,
      useGrandchildren: false,
      grandchildBranches: [],
    },
    class2: {
      hasGrandparents: false,
      paternalGrandfathers: 0,
      paternalGrandmothers: 0,
      maternalGrandfathers: 0,
      maternalGrandmothers: 0,
      hasSiblings: false,
      fullBrothers: 0,
      fullSisters: 0,
      paternalBrothers: 0,
      paternalSisters: 0,
      maternalBrothers: 0,
      maternalSisters: 0,
      useSiblingChildren: false,
      siblingChildBranches: [],
    },
    class3: {
      hasPaternalUncles: false,
      paternalFullMales: 0,
      paternalFullFemales: 0,
      paternalAbiMales: 0,
      paternalAbiFemales: 0,
      paternalAmiMales: 0,
      paternalAmiFemales: 0,
      hasMaternalUncles: false,
      maternalFullMales: 0,
      maternalFullFemales: 0,
      maternalAbiMales: 0,
      maternalAbiFemales: 0,
      maternalAmiMales: 0,
      maternalAmiFemales: 0,
      article936FullMaleCousin: false,
      useChildren: false,
      childBranches: [],
    },
    estate: {
      enabled: false,
      movableToman: '',
      immovableToman: '',
      debtsToman: '',
      willToman: '',
      willApprovedByHeirs: false,
    },
    flags: {
      hasDispute: false,
      hasPregnancy: false,
      hasAbsentHeir: false,
    },
  };
}

const form = reactive<InheritanceInput>(createDefaultState());
const rawMoney = reactive({
  total: '',
  movable: '',
  immovable: '',
  debts: '',
  will: '',
});
const splitMovableImmovable = ref(false);
const step = ref<WizardStep>('deceased');
const rootRef = ref<HTMLElement | null>(null);
const showSpecialFlags = ref(false);

function scrollToWizardTop(): void {
  if (!import.meta.client || !rootRef.value) return;
  const rect = rootRef.value.getBoundingClientRect();
  if (rect.top < 16) {
    rootRef.value.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function goToStep(next: WizardStep): void {
  step.value = next;
  void nextTick(scrollToWizardTop);
}

function resetAll(): void {
  Object.assign(form, createDefaultState());
  rawMoney.total = '';
  rawMoney.movable = '';
  rawMoney.immovable = '';
  rawMoney.debts = '';
  rawMoney.will = '';
  splitMovableImmovable.value = false;
  showSpecialFlags.value = false;
  goToStep('deceased');
}

function applyPreset(preset: 'male_family' | 'female_parents' | 'male_no_kids'): void {
  Object.assign(form, createDefaultState());
  showSpecialFlags.value = false;
  if (preset === 'male_family') {
    form.deceasedGender = 'male';
    form.spouseCount = 1;
    form.activeClass = 'class1';
    form.class1.sons = 1;
    form.class1.daughters = 1;
  } else if (preset === 'female_parents') {
    form.deceasedGender = 'female';
    form.spouseCount = 1;
    form.activeClass = 'class1';
    form.class1.fatherAlive = true;
    form.class1.motherAlive = true;
  } else {
    form.deceasedGender = 'male';
    form.spouseCount = 1;
    form.activeClass = 'class1';
    form.class1.fatherAlive = true;
    form.class1.motherAlive = true;
  }
  goToStep('report');
}

function setDeceasedGender(gender: 'male' | 'female'): void {
  form.deceasedGender = gender;
  if (gender === 'female' && form.spouseCount > 1) {
    form.spouseCount = 1;
  }
}

function setSpouseAlive(alive: boolean): void {
  if (!alive) {
    form.spouseCount = 0;
  } else if (form.spouseCount === 0) {
    form.spouseCount = 1;
  }
}

function enterOtherRelatives(): void {
  form.class1.fatherAlive = false;
  form.class1.motherAlive = false;
  form.class1.motherBlocked = false;
  form.class1.sons = 0;
  form.class1.daughters = 0;
  form.class1.useGrandchildren = false;
  form.class1.grandchildBranches = [];
  if (form.activeClass === 'class1') {
    form.activeClass = 'class2';
  }
  goToStep('other_relatives');
}

function returnToClass1(): void {
  form.activeClass = 'class1';
  goToStep('heirs');
}

const currentStepNumber = computed(() => {
  if (step.value === 'deceased') return 1;
  if (step.value === 'heirs' || step.value === 'other_relatives') return 2;
  if (step.value === 'estate') return 3;
  return 4;
});

const wizardSteps = [
  { key: 'deceased' as const, num: 1, label: 'متوفی و همسر' },
  { key: 'heirs' as const, num: 2, label: 'وراث زنده' },
  { key: 'estate' as const, num: 3, label: 'ارزش اموال' },
];

const currentWizardStepLabel = computed(
  () => wizardSteps.find((item) => item.num === currentStepNumber.value)?.label ?? '',
);

function handleStepClick(targetKey: 'deceased' | 'heirs' | 'estate', num: number): void {
  if (num >= currentStepNumber.value) return;
  handleEditStep(targetKey);
}

const hasDirectChildrenC1 = computed(
  () => form.class1.sons > 0 || form.class1.daughters > 0,
);

const hasActiveGrandchildren = computed(
  () =>
    !hasDirectChildrenC1.value &&
    form.class1.useGrandchildren &&
    form.class1.grandchildBranches.some((b) => b.sons + b.daughters > 0),
);

const hasAnyClass1Heir = computed(
  () =>
    form.class1.fatherAlive ||
    form.class1.motherAlive ||
    hasDirectChildrenC1.value ||
    hasActiveGrandchildren.value,
);

const showMotherBlockedToggle = computed(
  () =>
    form.activeClass === 'class1' &&
    form.class1.fatherAlive &&
    form.class1.motherAlive &&
    form.class1.sons === 0 &&
    !(
      form.class1.daughters === 0 &&
      form.class1.useGrandchildren &&
      form.class1.grandchildBranches.some((b) => b.parentGender === 'son' && b.sons + b.daughters > 0)
    ),
);

const hasDirectSibsC2 = computed(
  () =>
    form.class2.hasSiblings &&
    form.class2.fullBrothers +
      form.class2.fullSisters +
      form.class2.paternalBrothers +
      form.class2.paternalSisters +
      form.class2.maternalBrothers +
      form.class2.maternalSisters >
      0,
);

const hasFullSibsC2 = computed(
  () => form.class2.fullBrothers + form.class2.fullSisters > 0,
);

const hasPatFullClass3 = computed(
  () => form.class3.paternalFullMales + form.class3.paternalFullFemales > 0,
);

const hasMatFullClass3 = computed(
  () => form.class3.maternalFullMales + form.class3.maternalFullFemales > 0,
);

const directClass3Count = computed(() => {
  const c3 = form.class3;
  const pat = c3.hasPaternalUncles
    ? c3.paternalFullMales +
      c3.paternalFullFemales +
      c3.paternalAbiMales +
      c3.paternalAbiFemales +
      c3.paternalAmiMales +
      c3.paternalAmiFemales
    : 0;
  const mat = c3.hasMaternalUncles
    ? c3.maternalFullMales +
      c3.maternalFullFemales +
      c3.maternalAbiMales +
      c3.maternalAbiFemales +
      c3.maternalAmiMales +
      c3.maternalAmiFemales
    : 0;
  return pat + mat;
});

const showArticle936Toggle = computed(
  () =>
    form.activeClass === 'class3' &&
    form.class3.hasPaternalUncles &&
    directClass3Count.value === 1 &&
    form.class3.paternalAbiMales === 1,
);

watch(showMotherBlockedToggle, (visible) => {
  if (!visible && form.class1.motherBlocked) {
    form.class1.motherBlocked = false;
  }
});

watch(showArticle936Toggle, (visible) => {
  if (!visible && form.class3.article936FullMaleCousin) {
    form.class3.article936FullMaleCousin = false;
  }
});

type RawMoneyField = keyof typeof rawMoney;
const FULL_TOMAN_THRESHOLD = 1_000_000n;

function formatAmountInput(raw: string): string {
  const digits = toEnglishDigits(raw).replace(/[^\d]/g, '').slice(0, 15);
  return digits ? toPersianDigits(digits.replace(/\B(?=(\d{3})+(?!\d))/g, '٬')) : '';
}

function resolveToToman(raw: string): {
  tomanString: string;
  amount: bigint;
  interpretedAsFullToman: boolean;
  canConvertToMillion: boolean;
} {
  const digits = toEnglishDigits(raw).replace(/[^\d]/g, '').slice(0, 15);
  if (!digits) {
    return {
      tomanString: '',
      amount: 0n,
      interpretedAsFullToman: false,
      canConvertToMillion: false,
    };
  }
  const num = BigInt(digits);
  if (num <= 0n) {
    return {
      tomanString: '',
      amount: 0n,
      interpretedAsFullToman: false,
      canConvertToMillion: false,
    };
  }
  const interpretedAsFullToman = num >= FULL_TOMAN_THRESHOLD;
  const amount = interpretedAsFullToman ? num : num * 1_000_000n;
  return {
    tomanString: amount.toString(),
    amount,
    interpretedAsFullToman,
    canConvertToMillion: interpretedAsFullToman && num % 1_000_000n === 0n,
  };
}

function formatTomanWordsFa(amount: bigint): string {
  if (amount <= 0n) return '';
  if (amount >= 1_000_000_000n) {
    const whole = amount / 1_000_000_000n;
    const dec = (amount % 1_000_000_000n) / 100_000_000n;
    return dec > 0n
      ? `${toPersianDigits(whole.toString())}٫${toPersianDigits(dec.toString())} میلیارد تومان`
      : `${toPersianDigits(whole.toString())} میلیارد تومان`;
  }
  if (amount >= 1_000_000n) {
    const whole = amount / 1_000_000n;
    const dec = (amount % 1_000_000n) / 100_000n;
    return dec > 0n
      ? `${toPersianDigits(whole.toString())}٫${toPersianDigits(dec.toString())} میلیون تومان`
      : `${toPersianDigits(whole.toString())} میلیون تومان`;
  }
  return `${toPersianDigits(amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '٬'))} تومان`;
}

function updateMoneyField(field: RawMoneyField, raw: string): void {
  rawMoney[field] = toEnglishDigits(raw).replace(/[^\d]/g, '').slice(0, 15);
}

function convertFieldToMillion(field: RawMoneyField): void {
  const resolved = resolveToToman(rawMoney[field]);
  if (resolved.canConvertToMillion) {
    rawMoney[field] = (resolved.amount / 1_000_000n).toString();
  }
}

const hasWifeSelected = computed(
  () => form.deceasedGender === 'male' && form.spouseCount > 0,
);

const isSplitActive = computed(
  () => splitMovableImmovable.value && hasWifeSelected.value,
);

function toggleSplitEstate(): void {
  if (!splitMovableImmovable.value) {
    if (!rawMoney.movable && rawMoney.total) {
      rawMoney.movable = rawMoney.total;
    }
    splitMovableImmovable.value = true;
  } else {
    const sum = resolveToToman(rawMoney.movable).amount + resolveToToman(rawMoney.immovable).amount;
    rawMoney.total = sum > 0n && sum % 1_000_000n === 0n ? (sum / 1_000_000n).toString() : sum > 0n ? sum.toString() : '';
    splitMovableImmovable.value = false;
  }
}

const resolvedMoney = computed(() => ({
  total: resolveToToman(rawMoney.total),
  movable: resolveToToman(rawMoney.movable),
  immovable: resolveToToman(rawMoney.immovable),
  debts: resolveToToman(rawMoney.debts),
  will: resolveToToman(rawMoney.will),
}));

const isWillOverThird = computed(() => {
  if (!form.estate.enabled) return false;
  const gross = isSplitActive.value
    ? resolvedMoney.value.movable.amount + resolvedMoney.value.immovable.amount
    : resolvedMoney.value.total.amount;
  if (gross <= 0n) return false;
  const afterDebts =
    gross > resolvedMoney.value.debts.amount ? gross - resolvedMoney.value.debts.amount : 0n;
  return resolvedMoney.value.will.amount > afterDebts / 3n;
});

watch(isWillOverThird, (overThird) => {
  if (!overThird && form.estate.willApprovedByHeirs) {
    form.estate.willApprovedByHeirs = false;
  }
});

function addGrandchildBranch(): void {
  const branch: GrandchildBranch = {
    id: nextBranchId('gc'),
    parentGender: 'son',
    sons: 1,
    daughters: 0,
  };
  form.class1.grandchildBranches.push(branch);
}

function updateGrandchildBranch(
  id: string,
  patch: { parentGender?: 'male' | 'female'; sons?: number; daughters?: number },
): void {
  const target = form.class1.grandchildBranches.find((b) => b.id === id);
  if (!target) return;
  if (patch.parentGender) target.parentGender = patch.parentGender === 'male' ? 'son' : 'daughter';
  if (patch.sons !== undefined) target.sons = patch.sons;
  if (patch.daughters !== undefined) target.daughters = patch.daughters;
}

function addSiblingBranch(): void {
  const branch: SiblingChildBranch = {
    id: nextBranchId('sb'),
    relation: 'full',
    parentGender: 'male',
    sons: 1,
    daughters: 0,
  };
  form.class2.siblingChildBranches.push(branch);
}

function updateSiblingBranch(
  id: string,
  patch: {
    relation?: 'full' | 'paternal' | 'maternal';
    parentGender?: 'male' | 'female';
    sons?: number;
    daughters?: number;
  },
): void {
  const target = form.class2.siblingChildBranches.find((b) => b.id === id);
  if (!target) return;
  Object.assign(target, patch);
}

function addClass3Branch(): void {
  const branch: Class3ChildBranch = {
    id: nextBranchId('c3'),
    tier: 'paternal',
    relation: 'full',
    parentGender: 'male',
    sons: 1,
    daughters: 0,
  };
  form.class3.childBranches.push(branch);
}

function updateClass3Branch(
  id: string,
  patch: {
    tier?: 'paternal' | 'maternal';
    relation?: 'full' | 'paternal' | 'maternal';
    parentGender?: 'male' | 'female';
    sons?: number;
    daughters?: number;
  },
): void {
  const target = form.class3.childBranches.find((b) => b.id === id);
  if (!target) return;
  Object.assign(target, patch);
}

const grandchildViews = computed(() =>
  form.class1.grandchildBranches.map((b) => ({
    id: b.id,
    primaryBadge: b.parentGender === 'son' ? 'از پسر فوت‌شده' : 'از دختر فوت‌شده',
    parentGender: b.parentGender === 'son' ? ('male' as const) : ('female' as const),
    sons: b.sons,
    daughters: b.daughters,
  })),
);

const siblingBranchViews = computed(() =>
  form.class2.siblingChildBranches.map((b) => ({
    id: b.id,
    primaryBadge: b.relation === 'full' ? 'پدر و مادری' : b.relation === 'paternal' ? 'فقط پدری' : 'فقط مادری',
    parentGender: b.parentGender,
    relation: b.relation,
    sons: b.sons,
    daughters: b.daughters,
  })),
);

const class3BranchViews = computed(() =>
  form.class3.childBranches.map((b) => ({
    id: b.id,
    primaryBadge: b.tier === 'paternal' ? 'تیره پدری' : 'تیره مادری',
    parentGender: b.parentGender,
    relation: b.relation,
    tier: b.tier,
    sons: b.sons,
    daughters: b.daughters,
  })),
);

const effectiveInput = computed<InheritanceInput>(() => ({
  ...form,
  estate: {
    enabled: form.estate.enabled,
    movableToman: isSplitActive.value
      ? resolvedMoney.value.movable.tomanString
      : resolvedMoney.value.total.tomanString,
    immovableToman: isSplitActive.value ? resolvedMoney.value.immovable.tomanString : '0',
    debtsToman: resolvedMoney.value.debts.tomanString,
    willToman: resolvedMoney.value.will.tomanString,
    willApprovedByHeirs: form.estate.willApprovedByHeirs,
  },
}));

const result = computed(() => calculateInheritance(effectiveInput.value));
const canProceedFromHeirs = computed(() => result.value.status === 'ok');

const summaryLine = computed(() => {
  const parts: string[] = [];
  parts.push(`متوفی: ${form.deceasedGender === 'male' ? 'مرد' : 'زن'}`);
  if (form.spouseCount > 0) {
    parts.push(
      form.deceasedGender === 'female'
        ? 'شوهر دائم زنده'
        : `${toPersianDigits(form.spouseCount)} زوجه دائم`,
    );
  } else {
    parts.push('بدون همسر دائم');
  }

  const effectiveClass = result.value.activeClass;
  if (effectiveClass === 'class1') {
    const c1Parts: string[] = [];
    if (form.class1.fatherAlive) c1Parts.push('پدر');
    if (form.class1.motherAlive) c1Parts.push('مادر');
    if (form.class1.sons > 0) c1Parts.push(`${toPersianDigits(form.class1.sons)} پسر`);
    if (form.class1.daughters > 0) c1Parts.push(`${toPersianDigits(form.class1.daughters)} دختر`);
    if (hasActiveGrandchildren.value) c1Parts.push('نوه');
    if (c1Parts.length > 0) parts.push(c1Parts.join('، '));
  } else if (effectiveClass === 'class2') {
    parts.push('وراث طبقه دوم (اجداد / خواهر و برادر)');
  } else if (effectiveClass === 'class3') {
    parts.push('وراث طبقه سوم (عمو، عمه، دایی و خاله)');
  } else {
    parts.push('انحصار به همسر دائم');
  }

  if (result.value.estateSummary) {
    parts.push('با محاسبه تومانی');
  }

  return parts.join('  ·  ');
});

function handleEditStep(target: 'deceased' | 'heirs' | 'estate'): void {
  if (target === 'heirs' && form.activeClass !== 'class1') {
    goToStep('other_relatives');
    return;
  }
  goToStep(target);
}
</script>

<template>
  <div ref="rootRef" class="mx-auto max-w-3xl scroll-mt-24 print:max-w-none">
    <nav
      v-if="step !== 'report'"
      aria-label="مراحل محاسبه سهم‌الارث"
      class="mb-8 border-b border-border pb-5 print:hidden"
    >
      <div class="flex items-center">
        <template v-for="(item, idx) in wizardSteps" :key="item.key">
          <button
            type="button"
            :disabled="item.num >= currentStepNumber"
            class="group flex shrink-0 items-center gap-2 rounded-lg text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-default"
            :class="
              currentStepNumber === item.num
                ? 'font-bold text-primary'
                : currentStepNumber > item.num
                  ? 'font-medium text-accent-text hover:text-primary'
                  : 'text-muted-foreground'
            "
            @click="handleStepClick(item.key, item.num)"
          >
            <span
              class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums transition-colors"
              :class="
                currentStepNumber === item.num
                  ? 'bg-primary text-primary-foreground'
                  : currentStepNumber > item.num
                    ? 'bg-accent/15 text-accent-text group-hover:bg-accent/25'
                    : 'bg-surface-subtle text-muted-foreground'
              "
            >
              <Check v-if="currentStepNumber > item.num" aria-hidden="true" class="h-3.5 w-3.5" />
              <template v-else>{{ toPersianDigits(item.num) }}</template>
            </span>
            <span class="hidden sm:inline">{{ item.label }}</span>
          </button>

          <div
            v-if="idx < wizardSteps.length - 1"
            aria-hidden="true"
            class="mx-3 h-px flex-1 transition-colors duration-300"
            :class="currentStepNumber > item.num ? 'bg-accent' : 'bg-border'"
          />
        </template>
      </div>

      <p class="mt-2.5 text-[11px] font-bold text-accent-text sm:hidden">
        گام {{ toPersianDigits(currentStepNumber) }} از ۳: {{ currentWizardStepLabel }}
      </p>
    </nav>

    <div v-if="step === 'deceased'" class="flex min-h-[450px] flex-col gap-7 sm:min-h-[470px]">
      <div class="space-y-1.5">
        <h2 class="text-xl font-bold text-primary sm:text-2xl">
          مشخصات متوفی و همسر دائم
        </h2>
        <p class="text-sm text-muted-foreground">
          پاسخ‌ها را انتخاب کنید تا سهم قانونی هر وارث دقیق و شفاف محاسبه شود.
        </p>
      </div>

      <div class="flex-1 divide-y divide-border">
        <div class="space-y-3 pb-6">
          <p class="text-sm font-bold text-foreground">جنسیت متوفی چه بوده است؟</p>
          <div class="grid grid-cols-2 gap-3">
            <button
              type="button"
              :aria-pressed="form.deceasedGender === 'male'"
              class="flex h-14 items-center justify-between rounded-xl border px-4 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:px-5 sm:text-base"
              :class="
                form.deceasedGender === 'male'
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-surface text-foreground hover:border-primary/40 hover:bg-surface-subtle/50'
              "
              @click="setDeceasedGender('male')"
            >
              <span>مرد</span>
              <span
                class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors"
                :class="form.deceasedGender === 'male' ? 'border-accent bg-accent text-accent-foreground' : 'border-input-border'"
              >
                <Check v-if="form.deceasedGender === 'male'" aria-hidden="true" class="h-3 w-3" />
              </span>
            </button>

            <button
              type="button"
              :aria-pressed="form.deceasedGender === 'female'"
              class="flex h-14 items-center justify-between rounded-xl border px-4 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:px-5 sm:text-base"
              :class="
                form.deceasedGender === 'female'
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-surface text-foreground hover:border-primary/40 hover:bg-surface-subtle/50'
              "
              @click="setDeceasedGender('female')"
            >
              <span>زن</span>
              <span
                class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors"
                :class="form.deceasedGender === 'female' ? 'border-accent bg-accent text-accent-foreground' : 'border-input-border'"
              >
                <Check v-if="form.deceasedGender === 'female'" aria-hidden="true" class="h-3 w-3" />
              </span>
            </button>
          </div>
        </div>

        <div class="space-y-3 pt-6">
          <p class="text-sm font-bold text-foreground">
            {{ form.deceasedGender === 'male' ? 'آیا متوفی همسر دائم (زوجه) زنده دارد؟' : 'آیا متوفی شوهر دائم زنده دارد؟' }}
          </p>
          <div class="grid grid-cols-2 gap-3">
            <button
              type="button"
              :aria-pressed="form.spouseCount > 0"
              class="flex h-14 items-center justify-between rounded-xl border px-4 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:px-5"
              :class="
                form.spouseCount > 0
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-surface text-foreground hover:border-primary/40 hover:bg-surface-subtle/50'
              "
              @click="setSpouseAlive(true)"
            >
              <span>بله، زنده است</span>
              <span
                class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors"
                :class="form.spouseCount > 0 ? 'border-accent bg-accent text-accent-foreground' : 'border-input-border'"
              >
                <Check v-if="form.spouseCount > 0" aria-hidden="true" class="h-3 w-3" />
              </span>
            </button>

            <button
              type="button"
              :aria-pressed="form.spouseCount === 0"
              class="flex h-14 items-center justify-between rounded-xl border px-4 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:px-5"
              :class="
                form.spouseCount === 0
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-surface text-foreground hover:border-primary/40 hover:bg-surface-subtle/50'
              "
              @click="setSpouseAlive(false)"
            >
              <span>ندارد / فوت شده</span>
              <span
                class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors"
                :class="form.spouseCount === 0 ? 'border-accent bg-accent text-accent-foreground' : 'border-input-border'"
              >
                <Check v-if="form.spouseCount === 0" aria-hidden="true" class="h-3 w-3" />
              </span>
            </button>
          </div>

          <div
            class="min-h-[76px] pt-2 transition-opacity duration-200"
            :class="form.deceasedGender === 'male' && form.spouseCount > 0 ? 'opacity-100' : 'pointer-events-none opacity-0'"
            :inert="!(form.deceasedGender === 'male' && form.spouseCount > 0)"
          >
            <div class="border-t border-border/70 pt-2">
              <ToolsInheritanceStepper
                label="تعداد همسران دائم زنده"
                hint="سهم قانونی همسران به صورت مساوی بین آن‌ها تقسیم می‌شود"
                :model-value="Math.max(1, form.spouseCount)"
                :min="1"
                :max="4"
                unit-label="نفر"
                @update:model-value="form.spouseCount = $event"
              />
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-2 text-[11px] text-muted-foreground">
            <span>مشاهده مثال آماده:</span>
            <button
              type="button"
              class="font-bold text-primary/80 underline-offset-4 transition-colors hover:text-accent-text hover:underline"
              @click="applyPreset('male_family')"
            >
              همسر + پسر و دختر
            </button>
            <span class="text-border">·</span>
            <button
              type="button"
              class="font-bold text-primary/80 underline-offset-4 transition-colors hover:text-accent-text hover:underline"
              @click="applyPreset('female_parents')"
            >
              شوهر + پدر و مادر
            </button>
          </div>
        </div>
      </div>

      <div class="mt-auto flex items-center justify-end border-t border-border pt-6">
        <button
          type="button"
          class="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-8 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:w-auto"
          @click="goToStep('heirs')"
        >
          <span>ادامه</span>
          <ArrowLeft aria-hidden="true" class="h-4 w-4" />
        </button>
      </div>
    </div>

    <div v-else-if="step === 'heirs'" class="flex min-h-[450px] flex-col gap-6 sm:min-h-[470px]">
      <div class="space-y-1.5">
        <h2 class="text-xl font-bold text-primary sm:text-2xl">
          پدر، مادر و فرزندان زنده متوفی
        </h2>
        <p class="text-sm text-muted-foreground">
          فقط افرادی را که در زمان فوت متوفی زنده بوده‌اند مشخص کنید.
        </p>
      </div>

      <div class="flex-1">
        <div class="divide-y divide-border border-y border-border">
          <div class="grid grid-cols-1 gap-3 py-5 sm:grid-cols-2">
            <button
              type="button"
              :aria-pressed="form.class1.fatherAlive"
              class="flex h-12 items-center justify-between rounded-xl border px-4 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              :class="
                form.class1.fatherAlive
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-surface text-foreground hover:border-primary/40'
              "
              @click="form.class1.fatherAlive = !form.class1.fatherAlive"
            >
              <span>پدر در قید حیات است</span>
              <Check
                aria-hidden="true"
                class="h-4 w-4 transition-opacity"
                :class="form.class1.fatherAlive ? 'opacity-100 text-accent' : 'opacity-20'"
              />
            </button>

            <button
              type="button"
              :aria-pressed="form.class1.motherAlive"
              class="flex h-12 items-center justify-between rounded-xl border px-4 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              :class="
                form.class1.motherAlive
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-surface text-foreground hover:border-primary/40'
              "
              @click="form.class1.motherAlive = !form.class1.motherAlive"
            >
              <span>مادر در قید حیات است</span>
              <Check
                aria-hidden="true"
                class="h-4 w-4 transition-opacity"
                :class="form.class1.motherAlive ? 'opacity-100 text-accent' : 'opacity-20'"
              />
            </button>
          </div>

          <div class="divide-y divide-border/70 py-1">
            <ToolsInheritanceStepper
              label="تعداد پسران زنده"
              :model-value="form.class1.sons"
              @update:model-value="form.class1.sons = $event"
            />
            <ToolsInheritanceStepper
              label="تعداد دختران زنده"
              :model-value="form.class1.daughters"
              @update:model-value="form.class1.daughters = $event"
            />
          </div>

          <div
            class="grid transition-[grid-template-rows,opacity] duration-200 ease-out"
            :class="showMotherBlockedToggle ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'"
            :inert="!showMotherBlockedToggle"
          >
            <div class="overflow-hidden">
              <div class="py-4">
                <label class="flex cursor-pointer items-start gap-3 text-xs leading-6 text-foreground">
                  <input
                    v-model="form.class1.motherBlocked"
                    type="checkbox"
                    class="mt-1 h-4 w-4 shrink-0 accent-primary"
                  >
                  <span>
                    <strong>آیا متوفی حداقل ۲ برادر (یا ۱ برادر و ۲ خواهر، یا ۴ خواهر) زنده دارد؟</strong>
                    <span class="block text-[11px] text-muted-foreground">
                      در کنار پدر زنده، بودن این خواهر و برادرها سهم مادر را کمتر می‌کند.
                    </span>
                  </span>
                </label>
              </div>
            </div>
          </div>

          <div
            class="grid transition-[grid-template-rows,opacity] duration-200 ease-out"
            :class="!hasDirectChildrenC1 ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'"
            :inert="hasDirectChildrenC1"
          >
            <div class="overflow-hidden">
              <div class="space-y-3 py-4">
                <label class="flex cursor-pointer items-center justify-between gap-3 text-sm font-medium text-foreground">
                  <span>آیا متوفی نوه (فرزندِ پسر یا دختر فوت‌شده) زنده دارد؟</span>
                  <input
                    v-model="form.class1.useGrandchildren"
                    type="checkbox"
                    class="h-4 w-4 shrink-0 accent-primary"
                  >
                </label>

                <div
                  class="grid transition-[grid-template-rows,opacity] duration-200 ease-out"
                  :class="form.class1.useGrandchildren ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'"
                  :inert="!form.class1.useGrandchildren"
                >
                  <div class="overflow-hidden">
                    <ToolsInheritanceBranchEditor
                      title="نوه‌های متوفی"
                      description="برای هر پسر یا دختر فوت‌شده که فرزند زنده دارد، یک ردیف اضافه کنید."
                      add-label="افزودن"
                      :branches="grandchildViews"
                      @add="addGrandchildBranch"
                      @remove="form.class1.grandchildBranches = form.class1.grandchildBranches.filter((b) => b.id !== $event)"
                      @update="updateGrandchildBranch"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          class="mt-5 flex w-full items-center justify-between gap-3 rounded-xl border border-dashed border-border bg-surface-subtle/50 px-4 py-3 text-right transition-colors hover:border-primary/40 hover:bg-surface-subtle"
          @click="enterOtherRelatives"
        >
          <span class="min-w-0">
            <span class="block text-xs font-bold text-primary">هیچ‌کدام زنده نیستند؟</span>
            <span class="block text-[11px] text-muted-foreground">بررسی خواهر و برادر، پدربزرگ و مادربزرگ، عمو و دایی</span>
          </span>
          <ChevronLeft aria-hidden="true" class="h-4 w-4 shrink-0 text-accent" />
        </button>

        <div class="mt-3 min-h-[1.5rem] text-xs leading-6">
          <p v-if="!hasAnyClass1Heir && form.spouseCount > 0" class="text-muted-foreground">
            هیچ وارثی در این بخش انتخاب نشده؛ اگر ادامه دهید، سهم به عنوان انحصار به همسر دائم محاسبه می‌شود.
          </p>
          <p v-else-if="!canProceedFromHeirs" class="font-medium text-warning">
            برای ادامه، حداقل یکی از وراث زنده را مشخص کنید یا از گزینه «بررسی سایر اقوام» استفاده نمایید.
          </p>
        </div>
      </div>

      <div class="mt-auto flex items-center justify-between gap-4 border-t border-border pt-6">
        <button
          type="button"
          class="inline-flex h-11 items-center gap-1.5 px-2 text-sm font-bold text-muted-foreground transition-colors hover:text-primary"
          @click="goToStep('deceased')"
        >
          <ArrowRight aria-hidden="true" class="h-4 w-4" />
          <span>مرحله قبل</span>
        </button>

        <button
          type="button"
          :disabled="!canProceedFromHeirs"
          class="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-7 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-40"
          @click="goToStep('estate')"
        >
          <span>ادامه</span>
          <ArrowLeft aria-hidden="true" class="h-4 w-4" />
        </button>
      </div>
    </div>

    <div v-else-if="step === 'other_relatives'" class="flex min-h-[450px] flex-col gap-6 sm:min-h-[470px]">
      <div class="space-y-1.5">
        <button
          type="button"
          class="mb-1 inline-flex items-center gap-1 text-xs font-bold text-accent-text hover:underline"
          @click="returnToClass1"
        >
          <ArrowRight aria-hidden="true" class="h-3.5 w-3.5" />
          <span>بازگشت به پدر، مادر، فرزندان و نوه‌ها</span>
        </button>
        <h2 class="text-xl font-bold text-primary sm:text-2xl">
          کدام گروه از نزدیکان متوفی در قید حیات هستند؟
        </h2>
        <p class="text-sm text-muted-foreground">
          بر اساس قانون مدنی ایران، نزدیک‌ترین گروه زنده مانع ارث بردن گروه‌های بعدی می‌شود.
        </p>
      </div>

      <div class="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
        <button
          type="button"
          :aria-pressed="form.activeClass === 'class2'"
          class="flex w-full items-center justify-between gap-3 px-4 py-4 text-right transition-colors"
          :class="form.activeClass === 'class2' ? 'bg-primary/6' : 'hover:bg-surface-subtle/60'"
          @click="form.activeClass = 'class2'"
        >
          <div class="space-y-0.5">
            <p class="text-sm font-bold text-primary">خواهر و برادر یا پدربزرگ و مادربزرگ</p>
            <p class="text-xs text-muted-foreground">اگر خواهر و برادر فوت شده باشند، فرزندانشان هم شامل می‌شوند</p>
          </div>
          <span
            class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border"
            :class="form.activeClass === 'class2' ? 'border-primary bg-primary text-primary-foreground' : 'border-input-border'"
          >
            <Check v-if="form.activeClass === 'class2'" aria-hidden="true" class="h-3 w-3" />
          </span>
        </button>

        <button
          type="button"
          :aria-pressed="form.activeClass === 'class3'"
          class="flex w-full items-center justify-between gap-3 px-4 py-4 text-right transition-colors"
          :class="form.activeClass === 'class3' ? 'bg-primary/6' : 'hover:bg-surface-subtle/60'"
          @click="form.activeClass = 'class3'"
        >
          <div class="space-y-0.5">
            <p class="text-sm font-bold text-primary">عمو، عمه، دایی یا خاله</p>
            <p class="text-xs text-muted-foreground">اگر هیچ‌کدام زنده نباشند، فرزندانشان شامل می‌شوند</p>
          </div>
          <span
            class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border"
            :class="form.activeClass === 'class3' ? 'border-primary bg-primary text-primary-foreground' : 'border-input-border'"
          >
            <Check v-if="form.activeClass === 'class3'" aria-hidden="true" class="h-3 w-3" />
          </span>
        </button>

        <button
          type="button"
          :aria-pressed="form.activeClass === 'spouse_only'"
          class="flex w-full items-center justify-between gap-3 px-4 py-4 text-right transition-colors"
          :class="form.activeClass === 'spouse_only' ? 'bg-primary/6' : 'hover:bg-surface-subtle/60'"
          @click="form.activeClass = 'spouse_only'"
        >
          <div class="space-y-0.5">
            <p class="text-sm font-bold text-primary">هیچ‌کدام — فقط همسر زنده است</p>
            <p class="text-xs text-muted-foreground">وقتی متوفی هیچ خویشاوند نسبی زنده‌ای ندارد</p>
          </div>
          <span
            class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border"
            :class="form.activeClass === 'spouse_only' ? 'border-primary bg-primary text-primary-foreground' : 'border-input-border'"
          >
            <Check v-if="form.activeClass === 'spouse_only'" aria-hidden="true" class="h-3 w-3" />
          </span>
        </button>
      </div>

      <div v-if="form.activeClass === 'class2'" class="space-y-5 divide-y divide-border border-t border-border pt-2">
        <div class="space-y-2 py-4">
          <label class="flex cursor-pointer items-center justify-between text-sm font-bold text-primary">
            <span>پدربزرگ یا مادربزرگ زنده دارد</span>
            <input v-model="form.class2.hasGrandparents" type="checkbox" class="h-4 w-4 accent-primary">
          </label>
          <div v-if="form.class2.hasGrandparents" class="divide-y divide-border/70 pt-2">
            <ToolsInheritanceStepper label="پدربزرگ پدری" :model-value="form.class2.paternalGrandfathers" :max="10" @update:model-value="form.class2.paternalGrandfathers = $event" />
            <ToolsInheritanceStepper label="مادربزرگ پدری" :model-value="form.class2.paternalGrandmothers" :max="10" @update:model-value="form.class2.paternalGrandmothers = $event" />
            <ToolsInheritanceStepper label="پدربزرگ مادری" :model-value="form.class2.maternalGrandfathers" :max="10" @update:model-value="form.class2.maternalGrandfathers = $event" />
            <ToolsInheritanceStepper label="مادربزرگ مادری" :model-value="form.class2.maternalGrandmothers" :max="10" @update:model-value="form.class2.maternalGrandmothers = $event" />
          </div>
        </div>

        <div class="space-y-3 py-4">
          <label class="flex cursor-pointer items-center justify-between text-sm font-bold text-primary">
            <span>برادر یا خواهر زنده دارد</span>
            <input v-model="form.class2.hasSiblings" type="checkbox" class="h-4 w-4 accent-primary">
          </label>

          <div v-if="form.class2.hasSiblings" class="space-y-4 pt-2">
            <div>
              <p class="mb-1 text-xs font-bold text-foreground">از یک پدر و مادر (ابوینی)</p>
              <div class="grid grid-cols-1 gap-x-6 divide-y divide-border/70 sm:grid-cols-2 sm:divide-y-0">
                <ToolsInheritanceStepper label="برادر پدرومادری" :model-value="form.class2.fullBrothers" @update:model-value="form.class2.fullBrothers = $event" />
                <ToolsInheritanceStepper label="خواهر پدرومادری" :model-value="form.class2.fullSisters" @update:model-value="form.class2.fullSisters = $event" />
              </div>
            </div>

            <div class="border-t border-border/70 pt-3" :class="hasFullSibsC2 ? 'opacity-55' : ''">
              <div class="mb-1 flex items-center justify-between gap-2">
                <p class="text-xs font-bold text-foreground">فقط از طرف پدر (ابی)</p>
                <span v-if="hasFullSibsC2" class="text-[11px] font-medium text-warning">با حضور ابوینی ارث نمی‌برند</span>
              </div>
              <div class="grid grid-cols-1 gap-x-6 divide-y divide-border/70 sm:grid-cols-2 sm:divide-y-0">
                <ToolsInheritanceStepper label="برادر پدری" :model-value="form.class2.paternalBrothers" @update:model-value="form.class2.paternalBrothers = $event" />
                <ToolsInheritanceStepper label="خواهر پدری" :model-value="form.class2.paternalSisters" @update:model-value="form.class2.paternalSisters = $event" />
              </div>
            </div>

            <div class="border-t border-border/70 pt-3">
              <p class="mb-1 text-xs font-bold text-foreground">فقط از طرف مادر (امی — سهم مساوی)</p>
              <div class="grid grid-cols-1 gap-x-6 divide-y divide-border/70 sm:grid-cols-2 sm:divide-y-0">
                <ToolsInheritanceStepper label="برادر مادری" :model-value="form.class2.maternalBrothers" @update:model-value="form.class2.maternalBrothers = $event" />
                <ToolsInheritanceStepper label="خواهر مادری" :model-value="form.class2.maternalSisters" @update:model-value="form.class2.maternalSisters = $event" />
              </div>
            </div>
          </div>
        </div>

        <div v-if="!hasDirectSibsC2" class="space-y-3 py-4">
          <label class="flex cursor-pointer items-center justify-between text-sm font-medium text-foreground">
            <span>فرزندان برادر یا خواهر فوت‌شده زنده هستند؟</span>
            <input v-model="form.class2.useSiblingChildren" type="checkbox" class="h-4 w-4 accent-primary">
          </label>
          <ToolsInheritanceBranchEditor
            v-if="form.class2.useSiblingChildren"
            title="شاخه‌های فرزندان برادر/خواهر فوت‌شده"
            description="برای هر برادر یا خواهر فوت‌شده که فرزند زنده دارد، یک شاخه ثبت کنید (ماده ۹۲۵)."
            add-label="افزودن شاخه"
            show-relation
            male-parent-label="برادر فوت‌شده"
            female-parent-label="خواهر فوت‌شده"
            :branches="siblingBranchViews"
            @add="addSiblingBranch"
            @remove="form.class2.siblingChildBranches = form.class2.siblingChildBranches.filter((b) => b.id !== $event)"
            @update="updateSiblingBranch"
          />
        </div>
      </div>

      <div v-else-if="form.activeClass === 'class3'" class="space-y-5 divide-y divide-border border-t border-border pt-2">
        <div class="space-y-3 py-4">
          <label class="flex cursor-pointer items-center justify-between text-sm font-bold text-primary">
            <span>عمو یا عمه زنده دارد (تیره پدری)</span>
            <input v-model="form.class3.hasPaternalUncles" type="checkbox" class="h-4 w-4 accent-primary">
          </label>

          <div v-if="form.class3.hasPaternalUncles" class="space-y-4 pt-2">
            <div>
              <p class="mb-1 text-xs font-bold text-foreground">پدرومادری (ابوینی)</p>
              <div class="grid grid-cols-1 gap-x-6 divide-y divide-border/70 sm:grid-cols-2 sm:divide-y-0">
                <ToolsInheritanceStepper label="عموی پدرومادری" :model-value="form.class3.paternalFullMales" @update:model-value="form.class3.paternalFullMales = $event" />
                <ToolsInheritanceStepper label="عمه پدرومادری" :model-value="form.class3.paternalFullFemales" @update:model-value="form.class3.paternalFullFemales = $event" />
              </div>
            </div>

            <div class="border-t border-border/70 pt-3" :class="hasPatFullClass3 ? 'opacity-55' : ''">
              <div class="mb-1 flex items-center justify-between gap-2">
                <p class="text-xs font-bold text-foreground">فقط پدری (ابی)</p>
                <span v-if="hasPatFullClass3" class="text-[11px] font-medium text-warning">با حضور ابوینی ارث نمی‌برند</span>
              </div>
              <div class="grid grid-cols-1 gap-x-6 divide-y divide-border/70 sm:grid-cols-2 sm:divide-y-0">
                <ToolsInheritanceStepper label="عموی پدری" :model-value="form.class3.paternalAbiMales" @update:model-value="form.class3.paternalAbiMales = $event" />
                <ToolsInheritanceStepper label="عمه پدری" :model-value="form.class3.paternalAbiFemales" @update:model-value="form.class3.paternalAbiFemales = $event" />
              </div>
            </div>

            <div class="border-t border-border/70 pt-3">
              <p class="mb-1 text-xs font-bold text-foreground">فقط مادری (امی — سهم مساوی)</p>
              <div class="grid grid-cols-1 gap-x-6 divide-y divide-border/70 sm:grid-cols-2 sm:divide-y-0">
                <ToolsInheritanceStepper label="عموی مادری" :model-value="form.class3.paternalAmiMales" @update:model-value="form.class3.paternalAmiMales = $event" />
                <ToolsInheritanceStepper label="عمه مادری" :model-value="form.class3.paternalAmiFemales" @update:model-value="form.class3.paternalAmiFemales = $event" />
              </div>
            </div>
          </div>
        </div>

        <div class="space-y-3 py-4">
          <label class="flex cursor-pointer items-center justify-between text-sm font-bold text-primary">
            <span>دایی یا خاله زنده دارد (تیره مادری — سهم مساوی)</span>
            <input v-model="form.class3.hasMaternalUncles" type="checkbox" class="h-4 w-4 accent-primary">
          </label>

          <div v-if="form.class3.hasMaternalUncles" class="space-y-4 pt-2">
            <div>
              <p class="mb-1 text-xs font-bold text-foreground">پدرومادری (ابوینی)</p>
              <div class="grid grid-cols-1 gap-x-6 divide-y divide-border/70 sm:grid-cols-2 sm:divide-y-0">
                <ToolsInheritanceStepper label="دایی پدرومادری" :model-value="form.class3.maternalFullMales" @update:model-value="form.class3.maternalFullMales = $event" />
                <ToolsInheritanceStepper label="خاله پدرومادری" :model-value="form.class3.maternalFullFemales" @update:model-value="form.class3.maternalFullFemales = $event" />
              </div>
            </div>

            <div class="border-t border-border/70 pt-3" :class="hasMatFullClass3 ? 'opacity-55' : ''">
              <div class="mb-1 flex items-center justify-between gap-2">
                <p class="text-xs font-bold text-foreground">فقط پدری (ابی)</p>
                <span v-if="hasMatFullClass3" class="text-[11px] font-medium text-warning">با حضور ابوینی ارث نمی‌برند</span>
              </div>
              <div class="grid grid-cols-1 gap-x-6 divide-y divide-border/70 sm:grid-cols-2 sm:divide-y-0">
                <ToolsInheritanceStepper label="دایی پدری" :model-value="form.class3.maternalAbiMales" @update:model-value="form.class3.maternalAbiMales = $event" />
                <ToolsInheritanceStepper label="خاله پدری" :model-value="form.class3.maternalAbiFemales" @update:model-value="form.class3.maternalAbiFemales = $event" />
              </div>
            </div>

            <div class="border-t border-border/70 pt-3">
              <p class="mb-1 text-xs font-bold text-foreground">فقط مادری (امی)</p>
              <div class="grid grid-cols-1 gap-x-6 divide-y divide-border/70 sm:grid-cols-2 sm:divide-y-0">
                <ToolsInheritanceStepper label="دایی مادری" :model-value="form.class3.maternalAmiMales" @update:model-value="form.class3.maternalAmiMales = $event" />
                <ToolsInheritanceStepper label="خاله مادری" :model-value="form.class3.maternalAmiFemales" @update:model-value="form.class3.maternalAmiFemales = $event" />
              </div>
            </div>
          </div>
        </div>

        <div v-if="showArticle936Toggle" class="py-4">
          <label class="flex cursor-pointer items-start gap-3 text-xs leading-6 text-foreground">
            <input
              v-model="form.class3.article936FullMaleCousin"
              type="checkbox"
              class="mt-1 h-4 w-4 shrink-0 accent-primary"
            >
            <span>
              <strong>آیا یک پسرعموی پدرومادری هم در قید حیات است؟</strong>
              <span class="block text-[11px] text-muted-foreground">
                طبق استثنای ماده ۹۳۶ قانون مدنی، پسرعموی ابوینی تنها عموی ابی را از ارث محروم می‌کند.
              </span>
            </span>
          </label>
        </div>

        <div v-if="directClass3Count === 0" class="space-y-3 py-4">
          <label class="flex cursor-pointer items-center justify-between text-sm font-medium text-foreground">
            <span>فرزندان عمو/عمه یا دایی/خاله فوت‌شده زنده هستند؟</span>
            <input v-model="form.class3.useChildren" type="checkbox" class="h-4 w-4 accent-primary">
          </label>
          <ToolsInheritanceBranchEditor
            v-if="form.class3.useChildren"
            title="شاخه‌های فرزندان عمو/عمه و دایی/خاله"
            description="برای هر یک که فرزند زنده دارد یک شاخه ثبت کنید (ماده ۹۳۷)."
            add-label="افزودن شاخه"
            show-tier
            show-relation
            male-parent-label="عمو / دایی فوت‌شده"
            female-parent-label="عمه / خاله فوت‌شده"
            :branches="class3BranchViews"
            @add="addClass3Branch"
            @remove="form.class3.childBranches = form.class3.childBranches.filter((b) => b.id !== $event)"
            @update="updateClass3Branch"
          />
        </div>
      </div>

      <p
        v-else-if="form.spouseCount === 0"
        class="rounded-xl border border-warning-border bg-warning-surface px-4 py-3 text-xs font-medium leading-6 text-warning"
      >
        در گام اول همسری انتخاب نشده است. برای محاسبه انحصار به همسر،
        <button
          type="button"
          class="font-bold underline"
          @click="goToStep('deceased')"
        >
          به گام ۱ برگردید
        </button>
        و همسر دائم را مشخص کنید.
      </p>

      <div class="mt-auto flex items-center justify-between gap-4 border-t border-border pt-6">
        <button
          type="button"
          class="inline-flex h-11 items-center gap-1.5 px-2 text-sm font-bold text-muted-foreground transition-colors hover:text-primary"
          @click="returnToClass1"
        >
          <ArrowRight aria-hidden="true" class="h-4 w-4" />
          <span>بازگشت</span>
        </button>

        <button
          type="button"
          :disabled="!canProceedFromHeirs"
          class="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-7 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-40"
          @click="goToStep('estate')"
        >
          <span>ادامه</span>
          <ArrowLeft aria-hidden="true" class="h-4 w-4" />
        </button>
      </div>
    </div>

    <div v-else-if="step === 'estate'" class="flex min-h-[450px] flex-col gap-6 sm:min-h-[470px]">
      <div class="space-y-1.5">
        <h2 class="text-xl font-bold text-primary sm:text-2xl">
          محاسبه مبلغ تومانی و شرایط خاص
        </h2>
        <p class="text-sm text-muted-foreground">
          این گام اختیاری است؛ اگر فقط نسبت قانونی را می‌خواهید، مستقیماً گزارش را ببینید.
        </p>
      </div>

      <div class="flex-1 divide-y divide-border border-y border-border">
        <div class="space-y-4 py-5">
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              :aria-pressed="!form.estate.enabled"
              class="flex items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-right transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              :class="
                !form.estate.enabled
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-surface text-foreground hover:border-primary/40 hover:bg-surface-subtle/50'
              "
              @click="form.estate.enabled = false"
            >
              <span class="space-y-0.5">
                <span class="block text-sm font-bold">فقط نسبت قانونی</span>
                <span
                  class="block text-[11px]"
                  :class="!form.estate.enabled ? 'text-primary-foreground/75' : 'text-muted-foreground'"
                >
                  کسر و درصد سهم هر وارث
                </span>
              </span>
              <span
                class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors"
                :class="!form.estate.enabled ? 'border-accent bg-accent text-accent-foreground' : 'border-input-border'"
              >
                <Check v-if="!form.estate.enabled" aria-hidden="true" class="h-3 w-3" />
              </span>
            </button>

            <button
              type="button"
              :aria-pressed="form.estate.enabled"
              class="flex items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-right transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              :class="
                form.estate.enabled
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-surface text-foreground hover:border-primary/40 hover:bg-surface-subtle/50'
              "
              @click="form.estate.enabled = true"
            >
              <span class="space-y-0.5">
                <span class="block text-sm font-bold">همراه با مبلغ تومانی</span>
                <span
                  class="block text-[11px]"
                  :class="form.estate.enabled ? 'text-primary-foreground/75' : 'text-muted-foreground'"
                >
                  برآورد مبلغ دقیق سهم هر نفر
                </span>
              </span>
              <span
                class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors"
                :class="form.estate.enabled ? 'border-accent bg-accent text-accent-foreground' : 'border-input-border'"
              >
                <Check v-if="form.estate.enabled" aria-hidden="true" class="h-3 w-3" />
              </span>
            </button>
          </div>

          <div
            class="grid transition-[grid-template-rows,opacity] duration-250 ease-out"
            :class="form.estate.enabled ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'"
            :inert="!form.estate.enabled"
          >
            <div class="overflow-hidden px-0.5">
              <div class="space-y-5 pt-3 pb-1">
                <p class="text-xs text-muted-foreground">
                  مبلغ‌ها را به <strong class="text-primary">میلیون تومان</strong> بنویسید — مثلاً برای ۲٫۵ میلیارد تومان: <span dir="ltr" class="font-bold text-foreground">2500</span>
                </p>

                <div v-if="!isSplitActive" class="space-y-1">
                  <label class="block space-y-1">
                    <span class="block text-xs font-bold text-foreground">ارزش کل اموال متوفی</span>
                    <span class="block text-[11px] text-muted-foreground">جمع تقریبی پول نقد، خودرو، طلا، خانه و زمین</span>
                    <div class="mt-1 flex h-12 items-stretch overflow-hidden rounded-xl border border-input-border bg-input-bg transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
                      <input
                        type="text"
                        inputmode="numeric"
                        dir="ltr"
                        :value="formatAmountInput(rawMoney.total)"
                        placeholder="2500"
                        class="min-w-0 flex-1 bg-transparent px-4 text-right text-base font-bold tabular-nums text-foreground outline-none placeholder:text-input-placeholder"
                        @input="updateMoneyField('total', ($event.target as HTMLInputElement).value)"
                      >
                      <span class="flex shrink-0 items-center border-r border-border bg-surface-subtle/75 px-3.5 text-xs font-medium text-muted-foreground">
                        میلیون تومان
                      </span>
                    </div>
                  </label>

                  <p
                    class="min-h-[1.35rem] text-[11px] leading-5 transition-opacity duration-150"
                    :class="[
                      resolvedMoney.total.amount > 0n ? 'opacity-100' : 'opacity-0',
                      resolvedMoney.total.interpretedAsFullToman ? 'text-warning' : 'text-accent-text',
                    ]"
                  >
                    <template v-if="resolvedMoney.total.amount > 0n && resolvedMoney.total.interpretedAsFullToman">
                      به نظر می‌رسد به تومان وارد کرده‌اید — معادل <strong>{{ formatTomanWordsFa(resolvedMoney.total.amount) }}</strong> حساب می‌شود.
                      <button
                        v-if="resolvedMoney.total.canConvertToMillion"
                        type="button"
                        class="mr-1 font-bold underline"
                        @click="convertFieldToMillion('total')"
                      >
                        تبدیل به میلیون
                      </button>
                    </template>
                    <template v-else-if="resolvedMoney.total.amount > 0n">
                      معادل <strong>{{ formatTomanWordsFa(resolvedMoney.total.amount) }}</strong>
                    </template>
                  </p>
                </div>

                <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div class="space-y-1">
                    <label class="block space-y-1">
                      <span class="block text-xs font-bold text-foreground">اموال قابل جابه‌جایی (منقول)</span>
                      <span class="block text-[11px] text-muted-foreground">پول نقد، حساب بانکی، خودرو، طلا و وسایل</span>
                      <div class="mt-1 flex h-11 items-stretch overflow-hidden rounded-xl border border-input-border bg-input-bg transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
                        <input
                          type="text"
                          inputmode="numeric"
                          dir="ltr"
                          :value="formatAmountInput(rawMoney.movable)"
                          placeholder="500"
                          class="min-w-0 flex-1 bg-transparent px-3.5 text-right text-sm font-bold tabular-nums text-foreground outline-none placeholder:text-input-placeholder"
                          @input="updateMoneyField('movable', ($event.target as HTMLInputElement).value)"
                        >
                        <span class="flex shrink-0 items-center border-r border-border bg-surface-subtle/75 px-3 text-[11px] font-medium text-muted-foreground">
                          میلیون
                        </span>
                      </div>
                    </label>
                    <p
                      class="min-h-[1.35rem] text-[11px] leading-5 transition-opacity duration-150"
                      :class="[
                        resolvedMoney.movable.amount > 0n ? 'opacity-100' : 'opacity-0',
                        resolvedMoney.movable.interpretedAsFullToman ? 'text-warning' : 'text-accent-text',
                      ]"
                    >
                      <template v-if="resolvedMoney.movable.amount > 0n && resolvedMoney.movable.interpretedAsFullToman">
                        به تومان حساب شد: <strong>{{ formatTomanWordsFa(resolvedMoney.movable.amount) }}</strong>
                        <button
                          v-if="resolvedMoney.movable.canConvertToMillion"
                          type="button"
                          class="mr-1 font-bold underline"
                          @click="convertFieldToMillion('movable')"
                        >
                          تبدیل
                        </button>
                      </template>
                      <template v-else-if="resolvedMoney.movable.amount > 0n">
                        معادل <strong>{{ formatTomanWordsFa(resolvedMoney.movable.amount) }}</strong>
                      </template>
                    </p>
                  </div>

                  <div class="space-y-1">
                    <label class="block space-y-1">
                      <span class="block text-xs font-bold text-foreground">ملک و زمین (غیرمنقول)</span>
                      <span class="block text-[11px] text-muted-foreground">خانه، آپارتمان، مغازه، زمین و باغ</span>
                      <div class="mt-1 flex h-11 items-stretch overflow-hidden rounded-xl border border-input-border bg-input-bg transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
                        <input
                          type="text"
                          inputmode="numeric"
                          dir="ltr"
                          :value="formatAmountInput(rawMoney.immovable)"
                          placeholder="2000"
                          class="min-w-0 flex-1 bg-transparent px-3.5 text-right text-sm font-bold tabular-nums text-foreground outline-none placeholder:text-input-placeholder"
                          @input="updateMoneyField('immovable', ($event.target as HTMLInputElement).value)"
                        >
                        <span class="flex shrink-0 items-center border-r border-border bg-surface-subtle/75 px-3 text-[11px] font-medium text-muted-foreground">
                          میلیون
                        </span>
                      </div>
                    </label>
                    <p
                      class="min-h-[1.35rem] text-[11px] leading-5 transition-opacity duration-150"
                      :class="[
                        resolvedMoney.immovable.amount > 0n ? 'opacity-100' : 'opacity-0',
                        resolvedMoney.immovable.interpretedAsFullToman ? 'text-warning' : 'text-accent-text',
                      ]"
                    >
                      <template v-if="resolvedMoney.immovable.amount > 0n && resolvedMoney.immovable.interpretedAsFullToman">
                        به تومان حساب شد: <strong>{{ formatTomanWordsFa(resolvedMoney.immovable.amount) }}</strong>
                        <button
                          v-if="resolvedMoney.immovable.canConvertToMillion"
                          type="button"
                          class="mr-1 font-bold underline"
                          @click="convertFieldToMillion('immovable')"
                        >
                          تبدیل
                        </button>
                      </template>
                      <template v-else-if="resolvedMoney.immovable.amount > 0n">
                        معادل <strong>{{ formatTomanWordsFa(resolvedMoney.immovable.amount) }}</strong>
                      </template>
                    </p>
                  </div>
                </div>

                <button
                  v-if="hasWifeSelected"
                  type="button"
                  class="inline-flex items-center gap-2 rounded-lg border border-border bg-surface-subtle/50 px-3 py-2 text-xs font-bold text-primary transition-colors hover:border-primary/40 hover:bg-surface-subtle"
                  @click="toggleSplitEstate"
                >
                  <SlidersHorizontal aria-hidden="true" class="h-3.5 w-3.5 text-accent" />
                  <span>
                    {{
                      isSplitActive
                        ? 'برگشت به یک مبلغ کلی'
                        : 'تفکیک پول و وسایل از ملک و زمین برای سهم همسر زن (اختیاری)'
                    }}
                  </span>
                </button>

                <div class="grid grid-cols-1 gap-4 border-t border-border/70 pt-4 sm:grid-cols-2">
                  <div class="space-y-1">
                    <label class="block space-y-1">
                      <span class="block text-xs font-bold text-foreground">بدهی‌ها و مهریه (اختیاری)</span>
                      <span class="block text-[11px] text-muted-foreground">وام، بدهی متوفی، مهریه و کفن‌ودفن</span>
                      <div class="mt-1 flex h-11 items-stretch overflow-hidden rounded-xl border border-input-border bg-input-bg transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
                        <input
                          type="text"
                          inputmode="numeric"
                          dir="ltr"
                          :value="formatAmountInput(rawMoney.debts)"
                          placeholder="200"
                          class="min-w-0 flex-1 bg-transparent px-3.5 text-right text-sm tabular-nums text-foreground outline-none placeholder:text-input-placeholder"
                          @input="updateMoneyField('debts', ($event.target as HTMLInputElement).value)"
                        >
                        <span class="flex shrink-0 items-center border-r border-border bg-surface-subtle/75 px-3 text-[11px] font-medium text-muted-foreground">
                          میلیون
                        </span>
                      </div>
                    </label>
                    <p
                      class="min-h-[1.35rem] text-[11px] leading-5 transition-opacity duration-150"
                      :class="[
                        resolvedMoney.debts.amount > 0n ? 'opacity-100' : 'opacity-0',
                        resolvedMoney.debts.interpretedAsFullToman ? 'text-warning' : 'text-accent-text',
                      ]"
                    >
                      <template v-if="resolvedMoney.debts.amount > 0n && resolvedMoney.debts.interpretedAsFullToman">
                        به تومان حساب شد: <strong>{{ formatTomanWordsFa(resolvedMoney.debts.amount) }}</strong>
                        <button
                          v-if="resolvedMoney.debts.canConvertToMillion"
                          type="button"
                          class="mr-1 font-bold underline"
                          @click="convertFieldToMillion('debts')"
                        >
                          تبدیل
                        </button>
                      </template>
                      <template v-else-if="resolvedMoney.debts.amount > 0n">
                        معادل <strong>{{ formatTomanWordsFa(resolvedMoney.debts.amount) }}</strong>
                      </template>
                    </p>
                  </div>

                  <div class="space-y-1">
                    <label class="block space-y-1">
                      <span class="block text-xs font-bold text-foreground">وصیت‌نامه (اختیاری)</span>
                      <span class="block text-[11px] text-muted-foreground">اگر متوفی مبلغی را وصیت کرده است</span>
                      <div class="mt-1 flex h-11 items-stretch overflow-hidden rounded-xl border border-input-border bg-input-bg transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
                        <input
                          type="text"
                          inputmode="numeric"
                          dir="ltr"
                          :value="formatAmountInput(rawMoney.will)"
                          placeholder="100"
                          class="min-w-0 flex-1 bg-transparent px-3.5 text-right text-sm tabular-nums text-foreground outline-none placeholder:text-input-placeholder"
                          @input="updateMoneyField('will', ($event.target as HTMLInputElement).value)"
                        >
                        <span class="flex shrink-0 items-center border-r border-border bg-surface-subtle/75 px-3 text-[11px] font-medium text-muted-foreground">
                          میلیون
                        </span>
                      </div>
                    </label>
                    <p
                      class="min-h-[1.35rem] text-[11px] leading-5 transition-opacity duration-150"
                      :class="[
                        resolvedMoney.will.amount > 0n ? 'opacity-100' : 'opacity-0',
                        resolvedMoney.will.interpretedAsFullToman ? 'text-warning' : 'text-accent-text',
                      ]"
                    >
                      <template v-if="resolvedMoney.will.amount > 0n && resolvedMoney.will.interpretedAsFullToman">
                        به تومان حساب شد: <strong>{{ formatTomanWordsFa(resolvedMoney.will.amount) }}</strong>
                        <button
                          v-if="resolvedMoney.will.canConvertToMillion"
                          type="button"
                          class="mr-1 font-bold underline"
                          @click="convertFieldToMillion('will')"
                        >
                          تبدیل
                        </button>
                      </template>
                      <template v-else-if="resolvedMoney.will.amount > 0n">
                        معادل <strong>{{ formatTomanWordsFa(resolvedMoney.will.amount) }}</strong>
                      </template>
                    </p>
                  </div>
                </div>

                <div
                  class="grid transition-[grid-template-rows,opacity] duration-200 ease-out"
                  :class="isWillOverThird ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'"
                  :inert="!isWillOverThird"
                >
                  <div class="overflow-hidden">
                    <label class="flex cursor-pointer items-start gap-2.5 rounded-xl border border-warning-border/80 bg-warning-surface/65 p-3 text-xs leading-6 text-foreground">
                      <input
                        v-model="form.estate.willApprovedByHeirs"
                        type="checkbox"
                        class="mt-1 h-4 w-4 shrink-0 accent-primary"
                      >
                      <span>
                        <strong>آیا همه وراث با این مبلغ وصیت موافق‌اند؟</strong>
                        <span class="block text-[11px] text-muted-foreground">
                          مبلغ واردشده بیشتر از یک‌سوم اموال است؛ اگر وراث موافق نباشند، طبق قانون فقط تا یک‌سوم حساب می‌شود.
                        </span>
                      </span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="py-4">
          <button
            type="button"
            :aria-expanded="showSpecialFlags"
            class="flex w-full items-center justify-between gap-2 text-right text-sm font-bold text-primary"
            @click="showSpecialFlags = !showSpecialFlags"
          >
            <span>شرایط خاص پرونده (اختیاری)</span>
            <ChevronDown
              aria-hidden="true"
              class="h-4 w-4 text-muted-foreground transition-transform duration-200"
              :class="showSpecialFlags ? 'rotate-180' : ''"
            />
          </button>

          <div
            class="grid transition-[grid-template-rows,opacity] duration-200 ease-out"
            :class="showSpecialFlags ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'"
            :inert="!showSpecialFlags"
          >
            <div class="overflow-hidden">
              <div class="space-y-2.5 pt-4">
                <label class="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-foreground">
                  <input v-model="form.flags.hasDispute" type="checkbox" class="h-4 w-4 accent-primary">
                  <span>بین وراث اختلاف هست یا کسی برای فروش و تقسیم همکاری نمی‌کند.</span>
                </label>

                <label class="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-foreground">
                  <input v-model="form.flags.hasPregnancy" type="checkbox" class="h-4 w-4 accent-primary">
                  <span>در زمان فوت، خانم باردار (فرزندِ به‌دنیا‌نیامده) وجود داشته است.</span>
                </label>

                <label class="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-foreground">
                  <input v-model="form.flags.hasAbsentHeir" type="checkbox" class="h-4 w-4 accent-primary">
                  <span>یکی از وراث ناپدید است و از زنده یا مرده بودنش خبری نیست.</span>
                </label>

                <p class="pt-1 text-[11px] leading-6 text-muted-foreground">
                  در موارد خاص مثل اختلاف دین، قتل یا طلاق در زمان بیماری، محاسبه نهایی نیاز به بررسی وکیل دارد.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="mt-auto flex items-center justify-between gap-4 border-t border-border pt-6">
        <button
          type="button"
          class="inline-flex h-11 items-center gap-1.5 px-2 text-sm font-bold text-muted-foreground transition-colors hover:text-primary"
          @click="handleEditStep('heirs')"
        >
          <ArrowRight aria-hidden="true" class="h-4 w-4" />
          <span>مرحله قبل</span>
        </button>

        <button
          type="button"
          class="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-7 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          @click="goToStep('report')"
        >
          <span>مشاهده گزارش سهم‌الارث</span>
          <ArrowLeft aria-hidden="true" class="h-4 w-4" />
        </button>
      </div>
    </div>

    <ToolsInheritanceResultPanel
      v-else
      :result="result"
      :summary-line="summaryLine"
      :site-name="siteName"
      :lawyer-name="lawyerName"
      :lawyer-phone="lawyerPhone"
      :site-url="siteUrl"
      @open-triage="emit('openTriage', result.summaryText)"
      @edit-step="handleEditStep"
      @restart="resetAll"
    />
  </div>
</template>
