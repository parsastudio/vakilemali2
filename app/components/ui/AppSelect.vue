<script setup lang="ts" generic="T extends string | number">
import { Check, ChevronDown } from 'lucide-vue-next';

export interface AppSelectOption<V extends string | number = string | number> {
  value: V;
  label: string;
  disabled?: boolean;
}

const props = withDefaults(
  defineProps<{
    id?: string;
    modelValue: T;
    options: readonly AppSelectOption<T>[];
    placeholder?: string;
    disabled?: boolean;
    triggerClass?: string;
    ariaLabel?: string;
  }>(),
  {
    id: undefined,
    placeholder: 'انتخاب کنید...',
    disabled: false,
    triggerClass:
      'h-12 w-full rounded-lg border border-input-border bg-input-bg px-4 text-sm text-foreground',
    ariaLabel: undefined,
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: T];
}>();

const triggerRef = ref<HTMLButtonElement | null>(null);
const panelRef = ref<HTMLDivElement | null>(null);
const isOpen = ref(false);
const highlightedIndex = ref(-1);

const panelStyle = ref<Record<string, string>>({});

const selectedOption = computed(
  () => props.options.find((opt) => opt.value === props.modelValue) ?? null,
);

function updatePosition(): void {
  const el = triggerRef.value;
  if (!el) return;

  const rect = el.getBoundingClientRect();
  if (rect.bottom < 0 || rect.top > window.innerHeight) {
    isOpen.value = false;
    return;
  }

  const gap = 6;
  const margin = 12;
  const spaceBelow = window.innerHeight - rect.bottom - gap - margin;
  const spaceAbove = rect.top - gap - margin;
  const openUpward = spaceBelow < 180 && spaceAbove > spaceBelow;
  const maxHeight = Math.max(120, Math.min(260, openUpward ? spaceAbove : spaceBelow));

  const baseStyle: Record<string, string> = {
    left: `${Math.round(rect.left)}px`,
    width: `${Math.round(rect.width)}px`,
    maxHeight: `${Math.round(maxHeight)}px`,
  };

  if (openUpward) {
    baseStyle.bottom = `${Math.round(window.innerHeight - rect.top + gap)}px`;
  } else {
    baseStyle.top = `${Math.round(rect.bottom + gap)}px`;
  }

  panelStyle.value = baseStyle;
}

function openDropdown(): void {
  if (props.disabled) return;
  const currentIdx = props.options.findIndex((o) => o.value === props.modelValue && !o.disabled);
  highlightedIndex.value = currentIdx >= 0 ? currentIdx : props.options.findIndex((o) => !o.disabled);
  updatePosition();
  isOpen.value = true;
}

function closeDropdown(): void {
  isOpen.value = false;
  highlightedIndex.value = -1;
}

function toggleDropdown(): void {
  if (isOpen.value) {
    closeDropdown();
  } else {
    openDropdown();
  }
}

function selectOption(option: AppSelectOption<T>): void {
  if (option.disabled) return;
  emit('update:modelValue', option.value);
  closeDropdown();
  triggerRef.value?.focus();
}

function moveHighlight(step: 1 | -1): void {
  if (props.options.length === 0) return;
  let next = highlightedIndex.value;
  for (let i = 0; i < props.options.length; i++) {
    next = (next + step + props.options.length) % props.options.length;
    if (!props.options[next]?.disabled) {
      highlightedIndex.value = next;
      return;
    }
  }
}

function handleTriggerKeyDown(e: KeyboardEvent): void {
  if (props.disabled) return;

  if (e.key === 'Escape' && isOpen.value) {
    e.preventDefault();
    closeDropdown();
    return;
  }

  if (e.key === 'ArrowDown') {
    e.preventDefault();
    if (!isOpen.value) {
      openDropdown();
    } else {
      moveHighlight(1);
    }
    return;
  }

  if (e.key === 'ArrowUp') {
    e.preventDefault();
    if (!isOpen.value) {
      openDropdown();
    } else {
      moveHighlight(-1);
    }
    return;
  }

  if ((e.key === 'Enter' || e.key === ' ') && isOpen.value) {
    e.preventDefault();
    const candidate = props.options[highlightedIndex.value];
    if (candidate && !candidate.disabled) {
      selectOption(candidate);
    }
  }
}

function handleDocumentPointerDown(e: PointerEvent): void {
  if (!isOpen.value) return;
  const target = e.target as Node;
  if (triggerRef.value?.contains(target) || panelRef.value?.contains(target)) {
    return;
  }
  closeDropdown();
}

function handleViewportScroll(e: Event): void {
  if (!isOpen.value) return;
  const target = e.target;
  if (target instanceof Node && panelRef.value?.contains(target)) {
    return;
  }
  updatePosition();
}

function handleWindowResize(): void {
  if (isOpen.value) {
    updatePosition();
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', handleDocumentPointerDown);
  window.addEventListener('scroll', handleViewportScroll, true);
  window.addEventListener('resize', handleWindowResize);
});

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handleDocumentPointerDown);
  window.removeEventListener('scroll', handleViewportScroll, true);
  window.removeEventListener('resize', handleWindowResize);
});
</script>

<template>
  <button
    :id="id"
    ref="triggerRef"
    type="button"
    role="combobox"
    :aria-expanded="isOpen"
    aria-haspopup="listbox"
    :aria-label="ariaLabel"
    :disabled="disabled"
    class="inline-flex items-center justify-between gap-2 text-right transition-colors outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-50"
    :class="[triggerClass, isOpen ? 'border-primary ring-2 ring-primary/15' : '']"
    @click="toggleDropdown"
    @keydown="handleTriggerKeyDown"
  >
    <span
      class="truncate"
      :class="selectedOption ? 'text-foreground' : 'text-muted-foreground'"
    >
      {{ selectedOption ? selectedOption.label : placeholder }}
    </span>
    <ChevronDown
      class="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200"
      :class="isOpen ? 'rotate-180 text-primary' : ''"
    />
  </button>

  <Teleport to="body">
    <div
      v-if="isOpen"
      ref="panelRef"
      role="listbox"
      :style="panelStyle"
      class="fixed z-[60] overflow-y-auto overscroll-contain rounded-xl border border-border bg-surface p-1.5 shadow-elevated"
    >
      <button
        v-for="(opt, idx) in options"
        :key="String(opt.value)"
        type="button"
        role="option"
        :aria-selected="opt.value === modelValue"
        :disabled="opt.disabled"
        class="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-right text-sm transition-colors disabled:opacity-45"
        :class="[
          opt.value === modelValue
            ? 'bg-primary/10 font-bold text-primary'
            : highlightedIndex === idx
              ? 'bg-surface-subtle text-foreground'
              : 'text-foreground hover:bg-surface-subtle',
        ]"
        @mouseenter="highlightedIndex = idx"
        @click="selectOption(opt)"
      >
        <span class="truncate">{{ opt.label }}</span>
        <Check
          v-if="opt.value === modelValue"
          class="h-4 w-4 shrink-0 text-accent"
        />
      </button>
    </div>
  </Teleport>
</template>
