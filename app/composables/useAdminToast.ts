export interface AdminToastItem {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

export function useAdminToast() {
  const toasts = useState<AdminToastItem[]>('admin-toasts', () => []);

  function dismiss(id: number): void {
    toasts.value = toasts.value.filter((t) => t.id !== id);
  }

  function push(type: AdminToastItem['type'], message: string, durationMs = 4000): void {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    toasts.value = [...toasts.value, { id, type, message }];

    if (import.meta.client) {
      setTimeout(() => {
        dismiss(id);
      }, durationMs);
    }
  }

  return {
    toasts: readonly(toasts),
    push,
    dismiss,
    success: (message: string) => push('success', message),
    error: (message: string) => push('error', message),
    info: (message: string) => push('info', message),
  };
}
