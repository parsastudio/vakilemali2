export function useAdminMutation() {
  const toast = useAdminToast();
  const { adminRequest } = useAdminApi();
  const isMutating = ref(false);

  async function run<T extends object>(
    request: () => Promise<T>,
    options: {
      fallbackError: string;
      successMessage?: string;
      onSuccess?: (result: T) => unknown;
      onError?: (err: unknown) => void;
    },
  ): Promise<T | null> {
    if (isMutating.value) return null;
    isMutating.value = true;
    try {
      const result = await request();
      const resultMessage =
        'message' in result && typeof result.message === 'string' ? result.message : undefined;
      const msg = options.successMessage ?? resultMessage;
      if (msg) {
        toast.success(msg);
      }
      await options.onSuccess?.(result);
      return result;
    } catch (err: unknown) {
      options.onError?.(err);
      toast.error(extractApiErrorMessage(err, options.fallbackError));
      return null;
    } finally {
      isMutating.value = false;
    }
  }

  return {
    isMutating: readonly(isMutating),
    adminRequest,
    run,
  };
}
