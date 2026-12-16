export interface AdminToastAction {
  label: string;
  onClick: () => void;
}

export interface AdminToastOptions {
  durationMs?: number;
  action?: AdminToastAction;
}

export interface AdminToastItem {
  id: number;
  type: 'success' | 'error';
  message: string;
  action?: AdminToastAction;
}

let nextToastId = 1;

export function useAdminToast() {
  const toasts = useState<AdminToastItem[]>('admin-toasts', () => []);

  function dismiss(id: number): void {
    toasts.value = toasts.value.filter((t) => t.id !== id);
  }

  function push(
    type: AdminToastItem['type'],
    message: string,
    optionsOrDuration: number | AdminToastOptions = 4000,
  ): number {
    const id = nextToastId++;
    const options =
      typeof optionsOrDuration === 'number'
        ? { durationMs: optionsOrDuration }
        : optionsOrDuration;
    const durationMs = options.durationMs ?? 4000;

    toasts.value = [
      ...toasts.value,
      {
        id,
        type,
        message,
        ...(options.action ? { action: options.action } : {}),
      },
    ];

    if (import.meta.client) {
      setTimeout(() => {
        dismiss(id);
      }, durationMs);
    }

    return id;
  }

  return {
    toasts: readonly(toasts),
    dismiss,
    success: (message: string, options?: number | AdminToastOptions) =>
      push('success', message, options),
    error: (message: string, options?: number | AdminToastOptions) =>
      push('error', message, options),
  };
}
