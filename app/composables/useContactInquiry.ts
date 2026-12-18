import type { CtaPlacement } from '~/domain/analytics';
import {
  CreateInquiryInputSchema,
  type ContactSubject,
  type InquiryCreatedDto,
} from '~/domain/contact';

interface ContactFormState {
  name: string;
  phone: string;
  subject: ContactSubject;
  message: string;
  placement?: CtaPlacement | null;
  sourcePostId?: number | null;
}

export function useContactInquiry() {
  const isSubmitting = ref(false);
  const isSuccess = ref(false);
  const successMessage = ref('');
  const errorMessage = ref<string | null>(null);

  async function submitInquiry(form: ContactFormState): Promise<boolean> {
    if (isSubmitting.value) {
      return false;
    }

    errorMessage.value = null;
    const { getAttributionForInquiry } = useAnalytics();
    const attribution = getAttributionForInquiry();

    const parsed = CreateInquiryInputSchema.safeParse({
      ...form,
      sourcePostId: form.sourcePostId ?? attribution.sourcePostId,
      sourceChannel: attribution.sourceChannel,
      placement: form.placement ?? 'contact_page',
      sessionId: attribution.sessionId,
    });
    if (!parsed.success) {
      errorMessage.value = parsed.error.issues[0]?.message || 'اطلاعات فرم نامعتبر است.';
      return false;
    }

    isSubmitting.value = true;
    try {
      const res = await $fetch<InquiryCreatedDto>('/api/contact', {
        method: 'POST',
        body: parsed.data,
      });
      isSuccess.value = true;
      successMessage.value = res.message;
      return true;
    } catch (err: unknown) {
      errorMessage.value = extractApiErrorMessage(
        err,
        'خطا در ثبت درخواست مشاوره. لطفاً دوباره تلاش کنید.',
      );
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  function reset(): void {
    isSuccess.value = false;
    successMessage.value = '';
    errorMessage.value = null;
  }

  return {
    isSubmitting: readonly(isSubmitting),
    isSuccess: readonly(isSuccess),
    successMessage: readonly(successMessage),
    errorMessage: readonly(errorMessage),
    submitInquiry,
    reset,
  };
}
