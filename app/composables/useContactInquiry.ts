import { normalizeInput, normalizePhoneNumber, normalizeText } from '~/core/normalize';
import {
  CreateInquiryInputSchema,
  type ContactSubject,
  type InquiryCreatedDto,
} from '~/domain/contact';

export interface ContactFormState {
  name: string;
  phone: string;
  subject: ContactSubject;
  message: string;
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
    const normalized = {
      name: normalizeInput(form.name),
      phone: normalizePhoneNumber(form.phone),
      subject: form.subject,
      message: normalizeText(form.message),
    };

    const parsed = CreateInquiryInputSchema.safeParse(normalized);
    if (!parsed.success) {
      errorMessage.value = parsed.error.issues[0]?.message || 'اطلاعات فرم نامعتبر است.';
      return false;
    }

    const { getAttributionForInquiry } = useAnalytics();
    const attribution = getAttributionForInquiry();

    isSubmitting.value = true;
    try {
      const res = await $fetch<InquiryCreatedDto>('/api/contact', {
        method: 'POST',
        body: {
          ...parsed.data,
          sourcePostId: attribution.sourcePostId,
          sourceChannel: attribution.sourceChannel,
        },
      });
      isSuccess.value = true;
      successMessage.value = res.message;
      return true;
    } catch (err: unknown) {
      const fetchErr = err as { data?: { message?: string } };
      errorMessage.value =
        fetchErr?.data?.message || 'خطا در ثبت درخواست مشاوره. لطفاً دوباره تلاش کنید.';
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
