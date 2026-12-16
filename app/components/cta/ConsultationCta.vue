<script setup lang="ts">
import { CheckCircle2, FileText, Phone } from 'lucide-vue-next';
import {
  buildEitaaHref,
  buildPhoneHref,
  buildWhatsappHref,
  formatPhoneDisplay,
  getCategoryCtaCopy,
} from '~/core/ctaContent';
import { BAR_ADMISSION_JALALI_YEAR, getPracticeYears } from '~/core/date';
import type { CtaChannel, CtaIntentAction, CtaPlacement } from '~/domain/analytics';
import type { ResolvedCtaCopy } from '~/domain/cta';

const props = withDefaults(
  defineProps<{
    phoneNumber: string;
    eitaaId: string;
    lawyerName: string;
    lawyerTitle?: string;
    ctaCopy?: ResolvedCtaCopy;
    categorySlug?: string | null;
    placement?: CtaPlacement;
  }>(),
  {
    lawyerTitle: '',
    ctaCopy: undefined,
    categorySlug: 'default',
    placement: 'article_cta',
  },
);

const emit = defineEmits<{
  openTriage: [];
  trackCta: [channel: CtaChannel, placement: CtaPlacement];
  trackIntent: [action: CtaIntentAction, placement: CtaPlacement];
}>();

const showPhoneNumber = ref(false);

function revealPhone(): void {
  if (!showPhoneNumber.value) {
    showPhoneNumber.value = true;
    emit('trackIntent', 'phone_reveal', props.placement);
  }
}
const practiceYears = getPracticeYears();
const resolvedLawyerTitle = computed(
  () =>
    props.lawyerTitle ||
    `وکیل پایه یک دادگستری • ${toPersianDigits(practiceYears)} سال سابقه (از ${toPersianDigits(BAR_ADMISSION_JALALI_YEAR)})`,
);
const copy = computed(() => props.ctaCopy ?? getCategoryCtaCopy(props.categorySlug));
const phoneHref = computed(() => buildPhoneHref(props.phoneNumber));
const eitaaHref = computed(() => buildEitaaHref(props.eitaaId));
const whatsappHref = computed(() =>
  buildWhatsappHref(props.phoneNumber, copy.value.whatsappText),
);
</script>

<template>
  <aside class="my-10 rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-8">
    <div class="flex flex-col gap-6 md:flex-row md:items-start md:gap-8">
      <div class="flex items-center gap-4 md:w-52 md:shrink-0 md:flex-col md:items-start md:border-l md:border-border md:pl-6">
        <div class="h-16 w-16 shrink-0 overflow-hidden rounded-full border border-border bg-surface-subtle md:h-20 md:w-20">
          <UiAppImage
            src="/lawyer-avatar.webp"
            :alt="lawyerName"
            img-class="h-full w-full object-cover"
          />
        </div>
        <div>
          <h3 class="text-base font-bold text-primary">{{ lawyerName }}</h3>
          <p class="mt-1 text-xs leading-5 text-muted-foreground">{{ resolvedLawyerTitle }}</p>
        </div>
      </div>

      <div class="flex-1 space-y-4">
        <div>
          <h2 class="text-xl font-bold leading-snug text-primary sm:text-2xl">{{ copy.title }}</h2>
          <p class="mt-2 text-sm leading-7 text-muted-foreground">{{ copy.sub }}</p>
        </div>

        <ul class="space-y-1.5 border-y border-border/80 py-3 text-xs text-foreground/90">
          <li class="flex items-center gap-2">
            <CheckCircle2 class="h-3.5 w-3.5 shrink-0 text-secondary" />
            <span>ارزیابی اولیه مدارک و اعلام امکان پیگیری پیش از طرح دعوا</span>
          </li>
          <li class="flex items-center gap-2">
            <CheckCircle2 class="h-3.5 w-3.5 shrink-0 text-secondary" />
            <span>مشاوره تخصصی (حضوری در تهران یا تلفنی) با تعیین وقت قبلی</span>
          </li>
          <li class="flex items-center gap-2">
            <CheckCircle2 class="h-3.5 w-3.5 shrink-0 text-secondary" />
            <span>اعلام شفاف شانس پرونده و حق‌الوکاله پیش از عقد قرارداد</span>
          </li>
        </ul>

        <p class="text-[11px] leading-5 text-muted-foreground">
          {{ copy.scopeNote }}
        </p>

        <div class="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
          <a
            :href="eitaaHref"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-light"
            @click="emit('trackCta', 'eitaa', placement)"
          >
            <UiEitaaIcon class="h-4 w-4 text-accent" />
            <span>ارسال مدرک یا ویس در ایتا</span>
          </a>

          <a
            :href="whatsappHref"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center justify-center gap-2 rounded-lg border border-primary/35 bg-surface-subtle px-5 py-3 text-sm font-bold text-primary transition-colors hover:border-primary"
            @click="emit('trackCta', 'whatsapp', placement)"
          >
            <UiWhatsappIcon class="h-4 w-4 text-secondary" />
            <span>ارسال در واتساپ</span>
          </a>
        </div>

        <div class="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
            @click="emit('openTriage')"
          >
            <FileText class="h-3.5 w-3.5 text-accent" />
            <span>ثبت رسمی خلاصه پرونده (فرم)</span>
          </button>

          <button
            v-if="!showPhoneNumber"
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-bold text-muted-foreground transition-colors hover:border-primary hover:text-primary"
            @click="revealPhone"
          >
            <Phone class="h-3.5 w-3.5 text-accent" />
            <span>تماس جهت رزرو وقت مشاوره</span>
          </button>
        </div>

        <div
          v-if="showPhoneNumber"
          class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-xs"
        >
          <a
            :href="phoneHref"
            dir="ltr"
            class="inline-flex items-center gap-1.5 font-bold tabular-nums text-primary hover:text-accent-text"
            @click="emit('trackCta', 'phone', placement)"
          >
            <Phone class="h-3.5 w-3.5 text-accent" />
            <span>{{ formatPhoneDisplay(phoneNumber) }}</span>
          </a>
          <span class="text-[11px] text-muted-foreground">
            شنبه تا چهارشنبه ۹:۳۰ تا ۱۷:۳۰ — صرفاً جهت رزرو وقت مشاوره (بدون مشاوره رایگان تلفنی)
          </span>
        </div>
      </div>
    </div>
  </aside>
</template>
