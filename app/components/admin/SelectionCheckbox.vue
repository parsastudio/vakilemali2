<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    checked: boolean;
    ariaLabel: string;
    inputClass?: string;
  }>(),
  {
    inputClass: 'h-4 w-4 cursor-pointer accent-primary',
  },
);

const emit = defineEmits<{
  toggle: [shiftKey: boolean];
}>();

function handleClick(e: MouseEvent): void {
  if (e.shiftKey && typeof window !== 'undefined') {
    window.getSelection()?.removeAllRanges();
  }
  const target = e.currentTarget as HTMLInputElement;
  emit('toggle', e.shiftKey);
  void nextTick(() => {
    target.checked = props.checked;
  });
}
</script>

<template>
  <input
    type="checkbox"
    :checked="checked"
    :aria-label="ariaLabel"
    :class="inputClass"
    @click="handleClick"
  >
</template>
