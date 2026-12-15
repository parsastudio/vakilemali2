export type AdminConfirmTone = 'danger' | 'warning' | 'primary';

export interface AdminConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: AdminConfirmTone;
}

interface AdminConfirmState {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  tone: AdminConfirmTone;
}

let pendingResolver: ((accepted: boolean) => void) | null = null;

export function useAdminConfirm() {
  const state = useState<AdminConfirmState>('admin-confirm-modal', () => ({
    isOpen: false,
    title: '',
    message: '',
    confirmLabel: 'تایید',
    cancelLabel: 'انصراف',
    tone: 'danger',
  }));

  function resolveChoice(accepted: boolean): void {
    state.value.isOpen = false;
    const resolve = pendingResolver;
    pendingResolver = null;
    if (resolve) {
      resolve(accepted);
    }
  }

  function ask(options: AdminConfirmOptions): Promise<boolean> {
    if (!import.meta.client) {
      return Promise.resolve(false);
    }

    if (pendingResolver) {
      pendingResolver(false);
      pendingResolver = null;
    }

    state.value = {
      isOpen: true,
      title: options.title,
      message: options.message,
      confirmLabel: options.confirmLabel ?? 'تایید و ادامه',
      cancelLabel: options.cancelLabel ?? 'انصراف',
      tone: options.tone ?? 'danger',
    };

    return new Promise<boolean>((resolve) => {
      pendingResolver = resolve;
    });
  }

  return {
    state: readonly(state),
    ask,
    confirm: () => resolveChoice(true),
    cancel: () => resolveChoice(false),
  };
}
