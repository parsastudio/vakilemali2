export interface AdminRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  query?: Record<string, string | number | boolean | undefined>;
  body?: Record<string, unknown> | FormData;
}

type AdminJsonResponse = Record<string, unknown> | unknown[] | string | number | boolean | null;

export function useAdminApi() {
  const requestFetch = useRequestFetch();
  const { handleUnauthorized } = useAuth();

  function onAdminResponseError(ctx: { response: { status: number } }): void {
    if (ctx.response.status === 401) {
      void handleUnauthorized();
    }
  }

  async function adminRequest<T>(url: string, options?: AdminRequestOptions): Promise<T> {
    try {
      const response = await requestFetch<AdminJsonResponse>(url, {
        method: options?.method,
        query: options?.query,
        body: options?.body,
      });
      return response as unknown as T;
    } catch (err: unknown) {
      const fetchErr = err as {
        statusCode?: number;
        status?: number;
        response?: { status?: number };
      };
      const status = fetchErr?.statusCode ?? fetchErr?.status ?? fetchErr?.response?.status;
      if (status === 401) {
        await handleUnauthorized();
      }
      throw err;
    }
  }

  return {
    adminRequest,
    onAdminResponseError,
  };
}
