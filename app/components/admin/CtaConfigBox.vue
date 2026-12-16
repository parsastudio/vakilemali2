<script setup lang="ts">
import {
  Braces,
  Check,
  ChevronDown,
  Copy,
  Eye,
  RotateCcw,
  Sparkles,
} from 'lucide-vue-next';
import {
  buildCtaAiPromptPayload,
  CTA_MODE_OPTIONS,
  STAR_ARTICLE_CTA_PRESETS,
} from '~/core/ctaContent';
import {
  NullableCtaConfigSchema,
  type CtaConfig,
  type CtaMode,
  type ResolvedCtaCopy,
} from '~/domain/cta';

const props = withDefaults(
  defineProps<{
    modelValue: CtaConfig | null;
    ctaMode?: CtaMode;
    showModeSelector?: boolean;
    resolvedPreview: ResolvedCtaCopy;
    aiTargetType: 'post' | 'term';
    aiTargetTitle: string;
    aiCategoryName?: string | null;
    disabled?: boolean;
    heading?: string;
  }>(),
  {
    ctaMode: 'auto',
    showModeSelector: false,
    aiCategoryName: null,
    disabled: false,
    heading: 'تنظیمات قیف تبدیل (CTA)',
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: CtaConfig | null];
  'update:ctaMode': [value: CtaMode];
}>();

const hasCustomFields = computed(() =>
  Boolean(props.modelValue && Object.keys(props.modelValue).length > 0),
);

const isExpanded = ref(
  hasCustomFields.value || (props.showModeSelector && props.ctaMode !== 'auto'),
);

watch([hasCustomFields, () => props.ctaMode], ([custom, mode]) => {
  if (custom || (props.showModeSelector && mode !== 'auto')) {
    isExpanded.value = true;
  }
});
const activeTab = ref<'visual' | 'json'>('visual');
const visualStep = ref<'sidebar' | 'inline' | 'bottom'>('sidebar');
const showResolvedPreview = ref(false);
const jsonDraft = ref('');
const jsonError = ref<string | null>(null);
const copiedKey = ref<'prompt' | 'json' | null>(null);
const selectedPresetId = ref<string>('');

const hasSidebarOverride = computed(() => Boolean(props.modelValue?.hook));
const hasInlineOverride = computed(() =>
  Boolean(props.modelValue?.inlineTitle || props.modelValue?.inlineSub),
);
const hasBottomOverride = computed(() =>
  Boolean(props.modelValue?.title || props.modelValue?.sub || props.modelValue?.whatsappText),
);

const presetSelectOptions = computed(() => [
  { value: '', label: 'اعمال الگوی آماده سرچ‌کنسول (اختیاری)...' },
  ...STAR_ARTICLE_CTA_PRESETS.map((p) => ({ value: p.id, label: p.label })),
]);

function applyStarPreset(presetId: string): void {
  selectedPresetId.value = presetId;
  if (!presetId) return;
  const preset = STAR_ARTICLE_CTA_PRESETS.find((p) => p.id === presetId);
  if (!preset) return;
  emit('update:modelValue', { ...preset.config });
  selectedPresetId.value = '';
}

const statusBadge = computed(() => {
  if (hasCustomFields.value) {
    return {
      label: 'سفارشی',
      classes: 'bg-accent/15 text-accent-text border-accent/35',
    };
  }
  if (props.showModeSelector && props.ctaMode === 'early_stage') {
    return {
      label: 'پیش‌نیاز (نرم)',
      classes: 'bg-warning-surface text-warning border-warning-border',
    };
  }
  if (props.showModeSelector && props.ctaMode === 'general') {
    return {
      label: 'عمومی دفتر',
      classes: 'bg-primary/10 text-primary border-primary/20',
    };
  }
  return {
    label: 'پیش‌فرض دسته',
    classes: 'bg-surface-subtle text-muted-foreground border-border',
  };
});

function updateField(key: keyof CtaConfig, rawValue: string): void {
  const current = props.modelValue ?? {};
  const next: CtaConfig = {};
  const fields: ReadonlyArray<keyof CtaConfig> = [
    'hook',
    'inlineTitle',
    'inlineSub',
    'title',
    'sub',
    'whatsappText',
  ];

  for (const field of fields) {
    const value = field === key ? rawValue : current[field];
    if (typeof value === 'string' && value.trim().length > 0) {
      next[field] = value;
    }
  }

  emit('update:modelValue', Object.keys(next).length > 0 ? next : null);
}

function resetOverrides(): void {
  emit('update:modelValue', null);
  if (props.showModeSelector) {
    emit('update:ctaMode', 'auto');
  }
  jsonDraft.value = '';
  jsonError.value = null;
}

function openJsonTab(): void {
  activeTab.value = 'json';
  jsonError.value = null;
  jsonDraft.value = JSON.stringify(props.modelValue ?? {}, null, 2);
}

function applyJsonDraft(): void {
  jsonError.value = null;
  const trimmed = jsonDraft.value.trim();
  if (!trimmed || trimmed === '{}') {
    emit('update:modelValue', null);
    activeTab.value = 'visual';
    return;
  }

  let parsedRaw: unknown;
  try {
    parsedRaw = JSON.parse(trimmed);
  } catch {
    jsonError.value = 'فرمت JSON نامعتبر است. لطفاً براکت‌ها و نقل‌قول‌های استاندارد را بررسی کنید.';
    return;
  }

  const validated = NullableCtaConfigSchema.safeParse(parsedRaw);
  if (!validated.success) {
    jsonError.value = validated.error.issues[0]?.message || 'ساختار یا طول فیلدهای JSON معتبر نیست.';
    return;
  }

  emit('update:modelValue', validated.data);
  activeTab.value = 'visual';
}

async function copyText(key: 'prompt' | 'json', content: string): Promise<void> {
  if (!import.meta.client) return;
  await navigator.clipboard.writeText(content);
  copiedKey.value = key;
  setTimeout(() => {
    if (copiedKey.value === key) {
      copiedKey.value = null;
    }
  }, 2000);
}

function handleCopyAiPrompt(): void {
  const promptText = buildCtaAiPromptPayload({
    targetType: props.aiTargetType,
    targetTitle: props.aiTargetTitle || 'مطلب حقوقی',
    categoryName: props.aiCategoryName,
    currentEffective: props.resolvedPreview,
  });
  void copyText('prompt', promptText);
}

function handleCopyEffectiveJson(): void {
  const effective: Required<CtaConfig> = {
    hook: props.resolvedPreview.hook,
    inlineTitle: props.resolvedPreview.inlineTitle,
    inlineSub: props.resolvedPreview.inlineSub,
    title: props.resolvedPreview.title,
    sub: props.resolvedPreview.sub,
    whatsappText: props.resolvedPreview.whatsappText,
  };
  void copyText('json', JSON.stringify(effective, null, 2));
}
</script>

<template>
  <div class="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
    <button
      type="button"
      class="flex w-full items-center justify-between gap-2 px-4 py-3.5 text-right transition-colors hover:bg-surface-subtle/60"
      :aria-expanded="isExpanded"
      @click="isExpanded = !isExpanded"
    >
      <span class="flex min-w-0 items-center gap-2 text-sm font-bold text-primary">
        <Sparkles class="h-4 w-4 shrink-0 text-accent" />
        <span class="truncate">{{ heading }}</span>
      </span>

      <span class="flex shrink-0 items-center gap-2">
        <span
          class="rounded-md border px-2 py-0.5 text-[10px] font-bold"
          :class="statusBadge.classes"
        >
          {{ statusBadge.label }}
        </span>
        <ChevronDown
          class="h-4 w-4 text-muted-foreground transition-transform"
          :class="isExpanded ? 'rotate-180' : ''"
        />
      </span>
    </button>

    <div v-show="isExpanded" class="space-y-4 border-t border-border p-4">
      <div v-if="showModeSelector" class="space-y-1.5">
        <label class="block text-xs font-bold text-muted-foreground">حالت نمایش قیف در مقاله</label>
        <UiAppSelect
          :model-value="ctaMode"
          :options="CTA_MODE_OPTIONS"
          :disabled="disabled"
          trigger-class="h-10 w-full rounded-xl border border-input-border bg-surface-subtle px-3 text-xs font-bold text-foreground"
          @update:model-value="emit('update:ctaMode', $event)"
        />
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors"
          :class="
            activeTab === 'json'
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border bg-surface-subtle text-foreground hover:border-primary'
          "
          @click="activeTab === 'json' ? (activeTab = 'visual') : openJsonTab()"
        >
          <Braces class="h-3.5 w-3.5" />
          <span>{{ activeTab === 'json' ? 'بازگشت به فرم' : 'ابزار AI / JSON' }}</span>
        </button>

        <div class="flex items-center gap-1.5">
          <button
            v-if="activeTab === 'visual'"
            type="button"
            class="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2 py-1 text-[11px] font-bold text-muted-foreground hover:text-primary"
            @click="showResolvedPreview = !showResolvedPreview"
          >
            <Eye class="h-3.5 w-3.5" />
            <span>{{ showResolvedPreview ? 'بستن پیش‌نمایش' : 'پیش‌نمایش نهایی' }}</span>
          </button>

          <button
            v-if="hasCustomFields || (showModeSelector && ctaMode !== 'auto')"
            type="button"
            :disabled="disabled"
            title="بازگشت به پیش‌فرض دسته"
            class="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-destructive disabled:opacity-50"
            @click="resetOverrides"
          >
            <RotateCcw class="h-3.5 w-3.5" />
            <span>بازنشانی</span>
          </button>
        </div>
      </div>

      <div v-if="aiTargetType === 'post' && showModeSelector && activeTab === 'visual'" class="space-y-1">
        <UiAppSelect
          :model-value="selectedPresetId"
          :options="presetSelectOptions"
          :disabled="disabled"
          trigger-class="h-9 w-full rounded-xl border border-dashed border-accent/50 bg-accent/5 px-3 text-[11px] font-bold text-primary"
          @update:model-value="applyStarPreset"
        />
      </div>

      <div v-if="activeTab === 'visual'" class="space-y-3">
        <div class="grid grid-cols-3 gap-1 rounded-xl bg-surface-subtle p-1 text-[11px] font-bold">
          <button
            type="button"
            class="inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 transition-colors"
            :class="visualStep === 'sidebar' ? 'bg-surface text-primary shadow-card' : 'text-muted-foreground'"
            @click="visualStep = 'sidebar'"
          >
            <span v-if="hasSidebarOverride" class="h-1.5 w-1.5 rounded-full bg-accent" />
            <span>۱. سایدبار</span>
          </button>

          <button
            type="button"
            class="inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 transition-colors"
            :class="visualStep === 'inline' ? 'bg-surface text-primary shadow-card' : 'text-muted-foreground'"
            @click="visualStep = 'inline'"
          >
            <span v-if="hasInlineOverride" class="h-1.5 w-1.5 rounded-full bg-accent" />
            <span>۲. میانه مقاله</span>
          </button>

          <button
            type="button"
            class="inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 transition-colors"
            :class="visualStep === 'bottom' ? 'bg-surface text-primary shadow-card' : 'text-muted-foreground'"
            @click="visualStep = 'bottom'"
          >
            <span v-if="hasBottomOverride" class="h-1.5 w-1.5 rounded-full bg-accent" />
            <span>۳. انتها و واتساپ</span>
          </button>
        </div>

        <div v-if="visualStep === 'sidebar'" class="space-y-2 rounded-xl border border-border bg-surface-subtle/50 p-3">
          <label class="block text-[11px] font-bold text-primary">
            قلاب کوتاه سایدبار و نوار موبایل (۴ تا ۶ کلمه)
          </label>
          <input
            type="text"
            :value="modelValue?.hook ?? ''"
            :placeholder="resolvedPreview.hook"
            :disabled="disabled"
            maxlength="100"
            class="w-full rounded-lg border border-input-border bg-input-bg px-3 py-2 text-xs text-foreground outline-none placeholder:text-input-placeholder focus:border-primary"
            @input="updateField('hook', ($event.target as HTMLInputElement).value)"
          >
        </div>

        <div v-else-if="visualStep === 'inline'" class="space-y-2 rounded-xl border border-border bg-surface-subtle/50 p-3">
          <p class="text-[11px] font-bold text-primary">باکس میانه مقاله</p>
          <input
            type="text"
            :value="modelValue?.inlineTitle ?? ''"
            :placeholder="resolvedPreview.inlineTitle"
            :disabled="disabled"
            maxlength="160"
            class="w-full rounded-lg border border-input-border bg-input-bg px-2.5 py-1.5 text-xs text-foreground outline-none placeholder:text-input-placeholder focus:border-primary"
            @input="updateField('inlineTitle', ($event.target as HTMLInputElement).value)"
          >
          <textarea
            rows="2"
            :value="modelValue?.inlineSub ?? ''"
            :placeholder="resolvedPreview.inlineSub"
            :disabled="disabled"
            maxlength="320"
            class="w-full rounded-lg border border-input-border bg-input-bg px-2.5 py-1.5 text-xs leading-relaxed text-foreground outline-none placeholder:text-input-placeholder focus:border-primary"
            @input="updateField('inlineSub', ($event.target as HTMLTextAreaElement).value)"
          />
        </div>

        <div v-else class="space-y-2.5 rounded-xl border border-border bg-surface-subtle/50 p-3">
          <p class="text-[11px] font-bold text-primary">باکس اصلی انتهای مقاله و پیام واتساپ</p>
          <input
            type="text"
            :value="modelValue?.title ?? ''"
            :placeholder="resolvedPreview.title"
            :disabled="disabled"
            maxlength="180"
            class="w-full rounded-lg border border-input-border bg-input-bg px-2.5 py-1.5 text-xs text-foreground outline-none placeholder:text-input-placeholder focus:border-primary"
            @input="updateField('title', ($event.target as HTMLInputElement).value)"
          >
          <textarea
            rows="3"
            :value="modelValue?.sub ?? ''"
            :placeholder="resolvedPreview.sub"
            :disabled="disabled"
            maxlength="500"
            class="w-full rounded-lg border border-input-border bg-input-bg px-2.5 py-1.5 text-xs leading-relaxed text-foreground outline-none placeholder:text-input-placeholder focus:border-primary"
            @input="updateField('sub', ($event.target as HTMLTextAreaElement).value)"
          />
          <div class="space-y-1 border-t border-border/70 pt-2">
            <label class="block text-[11px] font-bold text-muted-foreground">
              متن آماده پیام واتساپ (اختیاری)
            </label>
            <textarea
              rows="2"
              :value="modelValue?.whatsappText ?? ''"
              :placeholder="resolvedPreview.whatsappText"
              :disabled="disabled"
              maxlength="400"
              class="w-full rounded-lg border border-input-border bg-input-bg px-2.5 py-1.5 text-xs leading-relaxed text-foreground outline-none placeholder:text-input-placeholder focus:border-primary"
              @input="updateField('whatsappText', ($event.target as HTMLTextAreaElement).value)"
            />
          </div>
        </div>

        <div
          v-if="showResolvedPreview"
          class="space-y-1.5 rounded-xl border border-dashed border-accent/45 bg-accent/5 p-3 text-[11px] leading-6"
        >
          <p class="font-bold text-accent-text">خروجی نهایی قابل نمایش به کاربر:</p>
          <template v-if="visualStep === 'sidebar'">
            <p class="font-bold text-primary">{{ resolvedPreview.hook }}</p>
          </template>
          <template v-else-if="visualStep === 'inline'">
            <p class="font-bold text-primary">{{ resolvedPreview.inlineTitle }}</p>
            <p class="text-muted-foreground">{{ resolvedPreview.inlineSub }}</p>
          </template>
          <template v-else>
            <p class="font-bold text-primary">{{ resolvedPreview.title }}</p>
            <p class="text-muted-foreground">{{ resolvedPreview.sub }}</p>
          </template>
        </div>
      </div>

      <div v-else class="space-y-3">
        <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            class="inline-flex items-center justify-center gap-1.5 rounded-xl border border-accent/40 bg-accent/10 px-3 py-2 text-[11px] font-bold text-accent-text transition-colors hover:bg-accent/20"
            @click="handleCopyAiPrompt"
          >
            <Check v-if="copiedKey === 'prompt'" class="h-3.5 w-3.5 text-success" />
            <Sparkles v-else class="h-3.5 w-3.5" />
            <span>{{ copiedKey === 'prompt' ? 'پرامپت کپی شد' : 'کپی پرامپت برای AI' }}</span>
          </button>

          <button
            type="button"
            class="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-subtle px-3 py-2 text-[11px] font-bold text-foreground transition-colors hover:border-primary"
            @click="handleCopyEffectiveJson"
          >
            <Check v-if="copiedKey === 'json'" class="h-3.5 w-3.5 text-success" />
            <Copy v-else class="h-3.5 w-3.5" />
            <span>{{ copiedKey === 'json' ? 'JSON کپی شد' : 'کپی مقادیر فعلی' }}</span>
          </button>
        </div>

        <textarea
          v-model="jsonDraft"
          rows="8"
          dir="ltr"
          :disabled="disabled"
          placeholder='{"hook": "...", "inlineTitle": "...", "title": "...", "sub": "..."}'
          class="w-full rounded-xl border border-input-border bg-input-bg p-3 text-left font-mono text-[11px] leading-relaxed text-foreground outline-none focus:border-primary"
        />

        <div
          v-if="jsonError"
          role="alert"
          class="rounded-xl border border-destructive-border bg-destructive-surface px-3 py-2 text-xs font-bold text-destructive"
        >
          {{ jsonError }}
        </div>

        <button
          type="button"
          :disabled="disabled"
          class="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-primary text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-light disabled:opacity-60"
          @click="applyJsonDraft"
        >
          <Check class="h-3.5 w-3.5" />
          <span>اعمال JSON به فرم</span>
        </button>
      </div>
    </div>
  </div>
</template>
