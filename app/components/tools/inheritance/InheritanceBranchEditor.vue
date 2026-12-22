<script setup lang="ts">
import { Plus, Trash2 } from 'lucide-vue-next';

export interface SimpleBranchView {
  id: string;
  primaryBadge: string;
  parentGender: 'male' | 'female';
  sons: number;
  daughters: number;
  relation?: 'full' | 'paternal' | 'maternal';
  tier?: 'paternal' | 'maternal';
}

withDefaults(
  defineProps<{
    title: string;
    description: string;
    addLabel: string;
    branches: readonly SimpleBranchView[];
    showRelation?: boolean;
    showTier?: boolean;
    maleParentLabel?: string;
    femaleParentLabel?: string;
  }>(),
  {
    showRelation: false,
    showTier: false,
    maleParentLabel: 'پسر فوت‌شده',
    femaleParentLabel: 'دختر فوت‌شده',
  },
);

const emit = defineEmits<{
  add: [];
  remove: [id: string];
  update: [
    id: string,
    patch: {
      parentGender?: 'male' | 'female';
      sons?: number;
      daughters?: number;
      relation?: 'full' | 'paternal' | 'maternal';
      tier?: 'paternal' | 'maternal';
    },
  ];
}>();

const relationOptions = [
  { value: 'full' as const, label: 'ابوینی (پدر و مادری)' },
  { value: 'paternal' as const, label: 'ابی (فقط پدری)' },
  { value: 'maternal' as const, label: 'امی (فقط مادری)' },
];

const tierOptions = [
  { value: 'paternal' as const, label: 'تیره پدری (عمو/عمه)' },
  { value: 'maternal' as const, label: 'تیره مادری (دایی/خاله)' },
];
</script>

<template>
  <div class="space-y-3 rounded-xl border border-dashed border-border bg-surface-subtle/50 p-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="space-y-0.5">
        <p class="text-xs font-bold text-primary">{{ title }}</p>
        <p class="text-[11px] leading-5 text-muted-foreground">{{ description }}</p>
      </div>

      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        @click="emit('add')"
      >
        <Plus class="h-3.5 w-3.5" />
        <span>{{ addLabel }}</span>
      </button>
    </div>

    <div v-if="branches.length > 0" class="space-y-2.5">
      <div
        v-for="(branch, idx) in branches"
        :key="branch.id"
        class="space-y-3 rounded-xl border border-border bg-surface p-3.5"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-bold text-accent-text">
            شاخه {{ toPersianDigits(idx + 1) }} — {{ branch.primaryBadge }}
          </span>

          <button
            type="button"
            aria-label="حذف شاخه"
            class="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-destructive-surface hover:text-destructive"
            @click="emit('remove', branch.id)"
          >
            <Trash2 class="h-3.5 w-3.5" />
          </button>
        </div>

        <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <UiSegmentedTabs
            :model-value="branch.parentGender"
            full-width
            :options="[
              { value: 'male', label: maleParentLabel },
              { value: 'female', label: femaleParentLabel },
            ]"
            @update:model-value="emit('update', branch.id, { parentGender: $event })"
          />

          <UiAppSelect
            v-if="showRelation && branch.relation"
            :model-value="branch.relation"
            :options="relationOptions"
            trigger-class="h-9 w-full rounded-lg border border-input-border bg-surface-subtle px-3 text-xs font-bold text-foreground"
            @update:model-value="emit('update', branch.id, { relation: $event })"
          />

          <UiAppSelect
            v-if="showTier && branch.tier"
            :model-value="branch.tier"
            :options="tierOptions"
            trigger-class="h-9 w-full rounded-lg border border-input-border bg-surface-subtle px-3 text-xs font-bold text-foreground"
            @update:model-value="emit('update', branch.id, { tier: $event })"
          />
        </div>

        <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <ToolsInheritanceStepper
            label="فرزندان پسر"
            :model-value="branch.sons"
            @update:model-value="emit('update', branch.id, { sons: $event })"
          />
          <ToolsInheritanceStepper
            label="فرزندان دختر"
            :model-value="branch.daughters"
            @update:model-value="emit('update', branch.id, { daughters: $event })"
          />
        </div>
      </div>
    </div>
  </div>
</template>
