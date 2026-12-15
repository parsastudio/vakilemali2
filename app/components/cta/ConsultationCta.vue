<script setup lang="ts">
import { ArrowLeft, MessageSquare, Phone } from 'lucide-vue-next';
import {
  buildEitaaHref,
  buildPhoneHref,
  buildWhatsappHref,
  formatPhoneDisplay,
  getCategoryCtaCopy,
} from '~/core/ctaContent';
import { BAR_ADMISSION_JALALI_YEAR, getPracticeYears } from '~/core/date';
import type { CtaChannel, CtaPlacement } from '~/domain/analytics';

const props = withDefaults(
  defineProps<{
    phoneNumber: string;
    eitaaId: string;
    lawyerName: string;
    lawyerTitle?: string;
    categorySlug?: string | null;
    placement?: CtaPlacement;
  }>(),
  {
    lawyerTitle: '',
    categorySlug: 'default',
    placement: 'article_cta',
  },
);

const emit = defineEmits<{
  trackCta: [channel: CtaChannel, placement: CtaPlacement];
}>();

const practiceYears = getPracticeYears();
const resolvedLawyerTitle = computed(
  () =>
    props.lawyerTitle ||
    `وکیل پایه یک دادگستری • ${toPersianDigits(practiceYears)} سال سابقه (از ${toPersianDigits(BAR_ADMISSION_JALALI_YEAR)})`,
);
const copy = computed(() => getCategoryCtaCopy(props.categorySlug));
const phoneHref = computed(() => buildPhoneHref(props.phoneNumber));
const eitaaHref = computed(() => buildEitaaHref(props.eitaaId));
const whatsappHref = computed(() => buildWhatsappHref(props.phoneNumber));
</script>

<template>
  <aside class="my-10 rounded-2xl border border-border bg-surface p-6 sm:p-8">
    <div class="flex flex-col gap-6 md:flex-row md:items-center md:gap-8">
      <div class="flex items-center gap-4 md:w-56 md:shrink-0 md:flex-col md:items-start md:border-l md:border-border md:pl-6">
        <div class="h-16 w-16 shrink-0 overflow-hidden rounded-full border border-border bg-surface-subtle md:h-20 md:w-20">
          <UiAppImage
            src="/uploads/lawyer-avatar.webp"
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

        <div class="flex flex-col flex-wrap gap-2.5 pt-1 sm:flex-row">
          <a
            :href="eitaaHref"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-light"
            @click="emit('trackCta', 'eitaa', placement)"
          >
            <UiEitaaIcon class="h-4 w-4 text-accent" />
            <span>گفتگو در ایتا</span>
            <ArrowLeft class="h-4 w-4" />
          </a>

          <a
            :href="whatsappHref"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface-subtle px-4 py-3 text-sm font-bold text-primary transition-colors hover:border-primary"
            @click="emit('trackCta', 'whatsapp', placement)"
          >
            <MessageSquare class="h-4 w-4 text-secondary" />
            <span>واتساپ</span>
          </a>

          <a
            :href="phoneHref"
            class="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface-subtle px-4 py-3 text-sm font-bold text-primary transition-colors hover:border-primary"
            @click="emit('trackCta', 'phone', placement)"
          >
            <Phone class="h-4 w-4 text-accent" />
            <span dir="ltr" class="tabular-nums">{{ formatPhoneDisplay(phoneNumber) }}</span>
          </a>
        </div>
      </div>
    </div>
  </aside>
</template>
