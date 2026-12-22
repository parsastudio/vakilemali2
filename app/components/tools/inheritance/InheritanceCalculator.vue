<script setup lang="ts">
import { ArrowDown, RotateCcw, SlidersHorizontal, Wallet } from 'lucide-vue-next';
import { toEnglishDigits, toPersianDigits } from '~/core/normalize';
import { calculateInheritance } from '~/core/tools/inheritance';
import type {
  Class3ChildBranch,
  GrandchildBranch,
  InheritanceClass,
  InheritanceInput,
  SiblingChildBranch,
} from '~/domain/tools/inheritance';

const emit = defineEmits<{
  openTriage: [summaryText: string];
  copySummary: [summaryText: string];
}>();

defineProps<{
  copiedSummary: boolean;
}>();

let branchSeq = 1;
const nextBranchId = (prefix: string): string => `${prefix}-${branchSeq++}`;

function createDefaultState(): InheritanceInput {
  return {
    deceasedGender: 'male',
    spouseCount: 1,
    activeClass: 'class1',
    class1: {
      fatherAlive: true,
      motherAlive: true,
      motherBlocked: false,
      sons: 1,
      daughters: 1,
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
const showSpecialFlags = ref(false);

const classOptions: ReadonlyArray<{ value: InheritanceClass; label: string; sub: string }> = [
  { value: 'class1', label: 'طبقه اول', sub: 'پدر، مادر، اولاد یا نوه' },
  { value: 'class2', label: 'طبقه دوم', sub: 'اجداد، خواهر و برادر' },
  { value: 'class3', label: 'طبقه سوم', sub: 'عمو، عمه، دایی و خاله' },
  { value: 'spouse_only', label: 'فقط همسر', sub: 'بدون هیچ وارث نسبی' },
];

function setDeceasedGender(gender: 'male' | 'female'): void {
  form.deceasedGender = gender;
  if (gender === 'female' && form.spouseCount > 1) {
    form.spouseCount = 1;
  }
}

function resetAll(): void {
  Object.assign(form, createDefaultState());
  showSpecialFlags.value = false;
}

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

const hasDirectChildrenC1 = computed(
  () => form.class1.sons > 0 || form.class1.daughters > 0,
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

function formatAmountInput(raw: string): string {
  const digits = toEnglishDigits(raw).replace(/[^\d]/g, '').slice(0, 15);
  return digits ? toPersianDigits(digits.replace(/\B(?=(\d{3})+(?!\d))/g, '٬')) : '';
}

function updateEstateField(
  field: 'movableToman' | 'immovableToman' | 'debtsToman' | 'willToman',
  raw: string,
): void {
  form.estate[field] = toEnglishDigits(raw).replace(/[^\d]/g, '').slice(0, 15);
}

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
    primaryBadge: b.relation === 'full' ? 'ابوینی' : b.relation === 'paternal' ? 'ابی' : 'امی',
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

const result = computed(() => calculateInheritance(form));
</script>

<template>
  <div class="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
    <div class="space-y-6 lg:col-span-7">
      <div class="flex items-center justify-between gap-3">
        <p class="text-xs font-bold text-muted-foreground">
          اطلاعات را وارد کنید؛ نتیجه به‌صورت لحظه‌ای سمت مقابل به‌روز می‌شود.
        </p>
        <div class="flex items-center gap-2">
          <a
            href="#inheritance-result"
            class="inline-flex items-center gap-1 rounded-lg border border-accent/40 bg-accent/10 px-2.5 py-1.5 text-[11px] font-bold text-accent-text lg:hidden"
          >
            <span>مشاهده نتیجه</span>
            <ArrowDown aria-hidden="true" class="h-3 w-3" />
          </a>
          <button
            type="button"
            class="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-primary"
            @click="resetAll"
          >
            <RotateCcw aria-hidden="true" class="h-3.5 w-3.5" />
            <span>بازنشانی</span>
          </button>
        </div>
      </div>

      <fieldset class="space-y-3 rounded-2xl border border-border bg-surface-subtle/40 p-4">
        <legend class="px-1.5 text-xs font-bold text-primary">
          ۱. جنسیت و همسر متوفی
        </legend>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div class="space-y-1.5">
            <span class="block text-[11px] font-bold text-muted-foreground">متوفی</span>
            <UiSegmentedTabs
              :model-value="form.deceasedGender"
              variant="surface"
              full-width
              :options="[
                { value: 'male', label: 'مرد' },
                { value: 'female', label: 'زن' },
              ]"
              @update:model-value="setDeceasedGender"
            />
          </div>

          <div class="space-y-1.5">
            <span class="block text-[11px] font-bold text-muted-foreground">
              {{ form.deceasedGender === 'male' ? 'همسر(ان) دائم زنده' : 'شوهر دائم زنده' }}
            </span>

            <UiSegmentedTabs
              v-if="form.deceasedGender === 'female'"
              :model-value="form.spouseCount > 0 ? 'yes' : 'no'"
              variant="surface"
              full-width
              :options="[
                { value: 'yes', label: 'زنده است' },
                { value: 'no', label: 'ندارد / فوت‌شده' },
              ]"
              @update:model-value="form.spouseCount = $event === 'yes' ? 1 : 0"
            />

            <ToolsInheritanceStepper
              v-else
              label="تعداد زوجه دائم"
              :model-value="form.spouseCount"
              :max="4"
              unit-label="نفر"
              @update:model-value="form.spouseCount = $event"
            />
          </div>
        </div>
      </fieldset>

      <fieldset class="space-y-4 rounded-2xl border border-border bg-surface-subtle/40 p-4">
        <legend class="px-1.5 text-xs font-bold text-primary">
          ۲. نزدیک‌ترین بازماندگان زنده متوفی چه کسانی هستند؟
        </legend>

        <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button
            v-for="opt in classOptions"
            :key="opt.value"
            type="button"
            :aria-pressed="form.activeClass === opt.value"
            class="rounded-xl border px-3 py-2.5 text-right transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            :class="
              form.activeClass === opt.value
                ? 'border-primary bg-primary text-primary-foreground shadow-card'
                : 'border-border bg-surface text-foreground hover:border-primary/40'
            "
            @click="form.activeClass = opt.value"
          >
            <span class="block text-xs font-bold">{{ opt.label }}</span>
            <span
              class="mt-0.5 block truncate text-[10px]"
              :class="
                form.activeClass === opt.value
                  ? 'text-primary-foreground/80'
                  : 'text-muted-foreground'
              "
            >
              {{ opt.sub }}
            </span>
          </button>
        </div>

        <div v-if="form.activeClass === 'class1'" class="space-y-3 pt-1">
          <div class="grid grid-cols-2 gap-2.5">
            <label
              class="flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-bold transition-colors"
              :class="
                form.class1.fatherAlive
                  ? 'border-primary/45 bg-primary/5 text-primary'
                  : 'border-border bg-surface text-muted-foreground'
              "
            >
              <span>پدر زنده است</span>
              <input v-model="form.class1.fatherAlive" type="checkbox" class="h-4 w-4 accent-primary">
            </label>

            <label
              class="flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-bold transition-colors"
              :class="
                form.class1.motherAlive
                  ? 'border-primary/45 bg-primary/5 text-primary'
                  : 'border-border bg-surface text-muted-foreground'
              "
            >
              <span>مادر زنده است</span>
              <input v-model="form.class1.motherAlive" type="checkbox" class="h-4 w-4 accent-primary">
            </label>
          </div>

          <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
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

          <label
            v-if="showMotherBlockedToggle"
            class="flex cursor-pointer items-start gap-2.5 rounded-xl border border-warning-border/80 bg-warning-surface/65 p-3 text-xs"
          >
            <input
              v-model="form.class1.motherBlocked"
              type="checkbox"
              class="mt-0.5 h-4 w-4 shrink-0 accent-primary"
            >
            <span class="leading-6 text-foreground">
              <strong>حاجب مادر دارد (ماده ۸۹۲):</strong> وجود حداقل ۲ برادر، یا ۱ برادر و ۲ خواهر، یا ۴ خواهر (ابوینی یا ابی) در کنار پدر زنده.
            </span>
          </label>

          <div v-if="!hasDirectChildrenC1" class="space-y-2.5">
            <label class="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-surface px-3.5 py-2.5 text-xs font-bold text-foreground">
              <span>متوفی نوه (فرزندِ فرزند فوت‌شده) دارد؟</span>
              <input v-model="form.class1.useGrandchildren" type="checkbox" class="h-4 w-4 accent-primary">
            </label>

            <ToolsInheritanceBranchEditor
              v-if="form.class1.useGrandchildren"
              title="شاخه‌های اولاد اولاد (نوه‌ها)"
              description="برای هر فرزند فوت‌شده که نوه زنده دارد یک شاخه اضافه کنید (ماده ۹۱۱)."
              add-label="افزودن شاخه"
              :branches="grandchildViews"
              @add="addGrandchildBranch"
              @remove="form.class1.grandchildBranches = form.class1.grandchildBranches.filter((b) => b.id !== $event)"
              @update="updateGrandchildBranch"
            />
          </div>
        </div>

        <div v-else-if="form.activeClass === 'class2'" class="space-y-3 pt-1">
          <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label
              class="flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-bold"
              :class="
                form.class2.hasGrandparents
                  ? 'border-primary/45 bg-primary/5 text-primary'
                  : 'border-border bg-surface text-muted-foreground'
              "
            >
              <span>اجداد و جدات زنده دارد</span>
              <input v-model="form.class2.hasGrandparents" type="checkbox" class="h-4 w-4 accent-primary">
            </label>

            <label
              class="flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-bold"
              :class="
                form.class2.hasSiblings
                  ? 'border-primary/45 bg-primary/5 text-primary'
                  : 'border-border bg-surface text-muted-foreground'
              "
            >
              <span>برادر یا خواهر زنده دارد</span>
              <input v-model="form.class2.hasSiblings" type="checkbox" class="h-4 w-4 accent-primary">
            </label>
          </div>

          <div
            v-if="form.class2.hasGrandparents"
            class="grid grid-cols-1 gap-2 rounded-xl border border-border bg-surface p-3 sm:grid-cols-2"
          >
            <p class="text-[11px] font-bold text-muted-foreground sm:col-span-2">
              فقط نزدیک‌ترین نسل زنده اجداد (ماده ۸۹۰)
            </p>
            <ToolsInheritanceStepper label="جد پدری" :model-value="form.class2.paternalGrandfathers" :max="10" @update:model-value="form.class2.paternalGrandfathers = $event" />
            <ToolsInheritanceStepper label="جده پدری" :model-value="form.class2.paternalGrandmothers" :max="10" @update:model-value="form.class2.paternalGrandmothers = $event" />
            <ToolsInheritanceStepper label="جد مادری" :model-value="form.class2.maternalGrandfathers" :max="10" @update:model-value="form.class2.maternalGrandfathers = $event" />
            <ToolsInheritanceStepper label="جده مادری" :model-value="form.class2.maternalGrandmothers" :max="10" @update:model-value="form.class2.maternalGrandmothers = $event" />
          </div>

          <div
            v-if="form.class2.hasSiblings"
            class="space-y-3 rounded-xl border border-border bg-surface p-3"
          >
            <div class="space-y-2">
              <p class="text-[11px] font-bold text-primary">برادر و خواهر ابوینی (پدر و مادری)</p>
              <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <ToolsInheritanceStepper label="برادر ابوینی" :model-value="form.class2.fullBrothers" @update:model-value="form.class2.fullBrothers = $event" />
                <ToolsInheritanceStepper label="خواهر ابوینی" :model-value="form.class2.fullSisters" @update:model-value="form.class2.fullSisters = $event" />
              </div>
            </div>

            <div class="space-y-2 border-t border-border/70 pt-2.5">
              <div class="flex items-center justify-between gap-2">
                <p class="text-[11px] font-bold text-primary">برادر و خواهر ابی (فقط پدری)</p>
                <span v-if="hasFullSibsC2" class="text-[10px] font-bold text-warning">محروم در حضور ابوینی (م ۹۱۸)</span>
              </div>
              <div class="grid grid-cols-1 gap-2 sm:grid-cols-2" :class="hasFullSibsC2 ? 'opacity-60' : ''">
                <ToolsInheritanceStepper label="برادر ابی" :model-value="form.class2.paternalBrothers" @update:model-value="form.class2.paternalBrothers = $event" />
                <ToolsInheritanceStepper label="خواهر ابی" :model-value="form.class2.paternalSisters" @update:model-value="form.class2.paternalSisters = $event" />
              </div>
            </div>

            <div class="space-y-2 border-t border-border/70 pt-2.5">
              <p class="text-[11px] font-bold text-primary">برادر و خواهر امی (فقط مادری — بالسویه)</p>
              <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <ToolsInheritanceStepper label="برادر امی" :model-value="form.class2.maternalBrothers" @update:model-value="form.class2.maternalBrothers = $event" />
                <ToolsInheritanceStepper label="خواهر امی" :model-value="form.class2.maternalSisters" @update:model-value="form.class2.maternalSisters = $event" />
              </div>
            </div>
          </div>

          <div v-if="!hasDirectSibsC2" class="space-y-2.5">
            <label class="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-surface px-3.5 py-2.5 text-xs font-bold text-foreground">
              <span>فرزندان برادر یا خواهر فوت‌شده (اولاد اخوه)؟</span>
              <input v-model="form.class2.useSiblingChildren" type="checkbox" class="h-4 w-4 accent-primary">
            </label>

            <ToolsInheritanceBranchEditor
              v-if="form.class2.useSiblingChildren"
              title="شاخه‌های اولاد اخوه (ماده ۹۲۵)"
              description="برای هر برادر یا خواهر فوت‌شده که فرزند زنده دارد یک شاخه ثبت کنید."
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

        <div v-else-if="form.activeClass === 'class3'" class="space-y-3 pt-1">
          <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label
              class="flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-bold"
              :class="
                form.class3.hasPaternalUncles
                  ? 'border-primary/45 bg-primary/5 text-primary'
                  : 'border-border bg-surface text-muted-foreground'
              "
            >
              <span>عمو یا عمه زنده دارد (تیره پدری)</span>
              <input v-model="form.class3.hasPaternalUncles" type="checkbox" class="h-4 w-4 accent-primary">
            </label>

            <label
              class="flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-bold"
              :class="
                form.class3.hasMaternalUncles
                  ? 'border-primary/45 bg-primary/5 text-primary'
                  : 'border-border bg-surface text-muted-foreground'
              "
            >
              <span>دایی یا خاله زنده دارد (تیره مادری)</span>
              <input v-model="form.class3.hasMaternalUncles" type="checkbox" class="h-4 w-4 accent-primary">
            </label>
          </div>

          <div
            v-if="form.class3.hasPaternalUncles"
            class="space-y-3 rounded-xl border border-border bg-surface p-3"
          >
            <p class="text-[11px] font-bold text-accent-text">اعمام و عمات (تیره پدری — ۲/۳ در اجتماع با اخوال)</p>

            <div class="space-y-2">
              <p class="text-[11px] font-bold text-primary">عمو و عمه ابوینی (پدر و مادری)</p>
              <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <ToolsInheritanceStepper label="عموی ابوینی" :model-value="form.class3.paternalFullMales" @update:model-value="form.class3.paternalFullMales = $event" />
                <ToolsInheritanceStepper label="عمه ابوینی" :model-value="form.class3.paternalFullFemales" @update:model-value="form.class3.paternalFullFemales = $event" />
              </div>
            </div>

            <div class="space-y-2 border-t border-border/70 pt-2.5">
              <div class="flex items-center justify-between gap-2">
                <p class="text-[11px] font-bold text-primary">عمو و عمه ابی (فقط پدری)</p>
                <span v-if="hasPatFullClass3" class="text-[10px] font-bold text-warning">محروم در حضور ابوینی (م ۹۳۰)</span>
              </div>
              <div class="grid grid-cols-1 gap-2 sm:grid-cols-2" :class="hasPatFullClass3 ? 'opacity-60' : ''">
                <ToolsInheritanceStepper label="عموی ابی" :model-value="form.class3.paternalAbiMales" @update:model-value="form.class3.paternalAbiMales = $event" />
                <ToolsInheritanceStepper label="عمه ابی" :model-value="form.class3.paternalAbiFemales" @update:model-value="form.class3.paternalAbiFemales = $event" />
              </div>
            </div>

            <div class="space-y-2 border-t border-border/70 pt-2.5">
              <p class="text-[11px] font-bold text-primary">عمو و عمه امی (فقط مادری — بالسویه)</p>
              <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <ToolsInheritanceStepper label="عموی امی" :model-value="form.class3.paternalAmiMales" @update:model-value="form.class3.paternalAmiMales = $event" />
                <ToolsInheritanceStepper label="عمه امی" :model-value="form.class3.paternalAmiFemales" @update:model-value="form.class3.paternalAmiFemales = $event" />
              </div>
            </div>
          </div>

          <div
            v-if="form.class3.hasMaternalUncles"
            class="space-y-3 rounded-xl border border-border bg-surface p-3"
          >
            <p class="text-[11px] font-bold text-accent-text">اخوال و خالات (تیره مادری — مطلقاً بالسویه)</p>

            <div class="space-y-2">
              <p class="text-[11px] font-bold text-primary">دایی و خاله ابوینی (پدر و مادری)</p>
              <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <ToolsInheritanceStepper label="دایی ابوینی" :model-value="form.class3.maternalFullMales" @update:model-value="form.class3.maternalFullMales = $event" />
                <ToolsInheritanceStepper label="خاله ابوینی" :model-value="form.class3.maternalFullFemales" @update:model-value="form.class3.maternalFullFemales = $event" />
              </div>
            </div>

            <div class="space-y-2 border-t border-border/70 pt-2.5">
              <div class="flex items-center justify-between gap-2">
                <p class="text-[11px] font-bold text-primary">دایی و خاله ابی (فقط پدری)</p>
                <span v-if="hasMatFullClass3" class="text-[10px] font-bold text-warning">محروم در حضور ابوینی (م ۹۳۰)</span>
              </div>
              <div class="grid grid-cols-1 gap-2 sm:grid-cols-2" :class="hasMatFullClass3 ? 'opacity-60' : ''">
                <ToolsInheritanceStepper label="دایی ابی" :model-value="form.class3.maternalAbiMales" @update:model-value="form.class3.maternalAbiMales = $event" />
                <ToolsInheritanceStepper label="خاله ابی" :model-value="form.class3.maternalAbiFemales" @update:model-value="form.class3.maternalAbiFemales = $event" />
              </div>
            </div>

            <div class="space-y-2 border-t border-border/70 pt-2.5">
              <p class="text-[11px] font-bold text-primary">دایی و خاله امی (فقط مادری — بالسویه)</p>
              <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <ToolsInheritanceStepper label="دایی امی" :model-value="form.class3.maternalAmiMales" @update:model-value="form.class3.maternalAmiMales = $event" />
                <ToolsInheritanceStepper label="خاله امی" :model-value="form.class3.maternalAmiFemales" @update:model-value="form.class3.maternalAmiFemales = $event" />
              </div>
            </div>
          </div>

          <label
            v-if="showArticle936Toggle"
            class="flex cursor-pointer items-start gap-2.5 rounded-xl border border-warning-border/80 bg-warning-surface/65 p-3 text-xs"
          >
            <input
              v-model="form.class3.article936FullMaleCousin"
              type="checkbox"
              class="mt-0.5 h-4 w-4 shrink-0 accent-primary"
            >
            <span class="leading-6 text-foreground">
              <strong>استثنای ماده ۹۳۶:</strong> آیا یک پسرعموی ابوینی هم زنده است؟ (در این حالت پسرعموی ابوینی، عموی ابی تنها را محروم می‌کند.)
            </span>
          </label>

          <div v-if="directClass3Count === 0" class="space-y-2.5">
            <label class="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-surface px-3.5 py-2.5 text-xs font-bold text-foreground">
              <span>فرزندان عمو/عمه یا دایی/خاله (اولاد طبقه سوم)؟</span>
              <input v-model="form.class3.useChildren" type="checkbox" class="h-4 w-4 accent-primary">
            </label>

            <ToolsInheritanceBranchEditor
              v-if="form.class3.useChildren"
              title="شاخه‌های اولاد اعمام و اخوال (ماده ۹۳۷)"
              description="برای هر عمو، عمه، دایی یا خاله فوت‌شده که فرزند زنده دارد یک شاخه اضافه کنید."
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
          v-else
          class="rounded-xl border border-border bg-surface p-3.5 text-xs leading-6 text-muted-foreground"
        >
          در نبود هیچ وارث نسبی در طبقات اول تا سوم، سهم همسر طبق ماده ۹۴۹ محاسبه می‌شود: اگر متوفی زن باشد کل ترکه به شوهر می‌رسد و اگر متوفی مرد باشد، زوجه فقط ۱/۴ را می‌برد.
        </p>
      </fieldset>

      <UiCollapsibleCard
        :is-open="form.estate.enabled"
        header-class="px-4 py-3.5"
        body-class="space-y-3 p-4"
        @toggle="form.estate.enabled = !form.estate.enabled"
      >
        <template #title>
          <Wallet aria-hidden="true" class="h-4 w-4 text-accent" />
          <span>محاسبه مبلغ تومانی و تفکیک ملک (اختیاری)</span>
        </template>

        <template #meta>
          <span
            class="rounded-md border px-2 py-0.5 text-[10px] font-bold"
            :class="
              form.estate.enabled
                ? 'border-accent/35 bg-accent/10 text-accent-text'
                : 'border-border bg-surface-subtle text-muted-foreground'
            "
          >
            {{ form.estate.enabled ? 'فعال' : 'خاموش' }}
          </span>
        </template>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label class="space-y-1">
            <span class="block text-xs font-bold text-foreground">اموال منقول (پول، خودرو، طلا...)</span>
            <input
              type="text"
              inputmode="numeric"
              dir="ltr"
              :value="formatAmountInput(form.estate.movableToman)"
              placeholder="تومان"
              class="h-11 w-full rounded-xl border border-input-border bg-input-bg px-3.5 text-left text-sm tabular-nums text-foreground outline-none focus:border-primary"
              @input="updateEstateField('movableToman', ($event.target as HTMLInputElement).value)"
            >
          </label>

          <label class="space-y-1">
            <span class="block text-xs font-bold text-foreground">اموال غیرمنقول (ملک و زمین)</span>
            <input
              type="text"
              inputmode="numeric"
              dir="ltr"
              :value="formatAmountInput(form.estate.immovableToman)"
              placeholder="تومان"
              class="h-11 w-full rounded-xl border border-input-border bg-input-bg px-3.5 text-left text-sm tabular-nums text-foreground outline-none focus:border-primary"
              @input="updateEstateField('immovableToman', ($event.target as HTMLInputElement).value)"
            >
          </label>

          <label class="space-y-1">
            <span class="block text-xs font-bold text-foreground">دیون، مهریه حال، کفن‌ودفن و حقوق عینی</span>
            <input
              type="text"
              inputmode="numeric"
              dir="ltr"
              :value="formatAmountInput(form.estate.debtsToman)"
              placeholder="تومان"
              class="h-11 w-full rounded-xl border border-input-border bg-input-bg px-3.5 text-left text-sm tabular-nums text-foreground outline-none focus:border-primary"
              @input="updateEstateField('debtsToman', ($event.target as HTMLInputElement).value)"
            >
          </label>

          <label class="space-y-1">
            <span class="block text-xs font-bold text-foreground">مبلغ وصیت (تا ۱/۳ بدون اجازه ورثه)</span>
            <input
              type="text"
              inputmode="numeric"
              dir="ltr"
              :value="formatAmountInput(form.estate.willToman)"
              placeholder="تومان"
              class="h-11 w-full rounded-xl border border-input-border bg-input-bg px-3.5 text-left text-sm tabular-nums text-foreground outline-none focus:border-primary"
              @input="updateEstateField('willToman', ($event.target as HTMLInputElement).value)"
            >
          </label>
        </div>

        <label class="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
          <input v-model="form.estate.willApprovedByHeirs" type="checkbox" class="h-4 w-4 accent-primary">
          <span>وصیت مازاد بر یک‌سوم توسط تمام وراث تنفیذ (تایید) شده است.</span>
        </label>
      </UiCollapsibleCard>

      <UiCollapsibleCard
        :is-open="showSpecialFlags"
        header-class="px-4 py-3"
        body-class="space-y-2 p-4"
        @toggle="showSpecialFlags = !showSpecialFlags"
      >
        <template #title>
          <SlidersHorizontal aria-hidden="true" class="h-4 w-4 text-accent" />
          <span>شرایط خاص پرونده (اختیاری)</span>
        </template>

        <template #meta>
          <span class="text-[11px] font-medium text-muted-foreground">
            اختلاف، جنین، غایب
          </span>
        </template>

        <label class="flex cursor-pointer items-center gap-2.5 rounded-lg p-2 text-xs font-medium text-foreground hover:bg-surface-subtle">
          <input v-model="form.flags.hasDispute" type="checkbox" class="h-4 w-4 accent-primary">
          <span>بین وراث اختلاف وجود دارد یا یکی از وراث برای فروش/تقسیم همکاری نمی‌کند.</span>
        </label>

        <label class="flex cursor-pointer items-center gap-2.5 rounded-lg p-2 text-xs font-medium text-foreground hover:bg-surface-subtle">
          <input v-model="form.flags.hasPregnancy" type="checkbox" class="h-4 w-4 accent-primary">
          <span>در زمان فوت، وارث جنین (حمل) وجود داشته است.</span>
        </label>

        <label class="flex cursor-pointer items-center gap-2.5 rounded-lg p-2 text-xs font-medium text-foreground hover:bg-surface-subtle">
          <input v-model="form.flags.hasAbsentHeir" type="checkbox" class="h-4 w-4 accent-primary">
          <span>یکی از وراث غایب مفقودالاثر است.</span>
        </label>

        <p class="mt-1 rounded-lg bg-surface-subtle px-3 py-2 text-[11px] leading-6 text-muted-foreground">
          موارد خاص خارج از محاسبه خودکار (نیازمند بررسی حقوقی): قتل عمد مورث، اختلاف دین، لعان، ولدالزنا، طلاق یا عقد در مرض موت، فوت هم‌زمان (غرق و هدم)، نکاح منقطع، حبوه، وارث خنثی و اجداد غیرهم‌درجه.
        </p>
      </UiCollapsibleCard>
    </div>

    <div class="lg:sticky lg:top-24 lg:col-span-5">
      <ToolsInheritanceResultPanel
        :result="result"
        :copied="copiedSummary"
        @copy="emit('copySummary', result.summaryText)"
        @open-triage="emit('openTriage', result.summaryText)"
      />
    </div>
  </div>
</template>
