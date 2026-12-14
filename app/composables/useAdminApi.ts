export interface AdminRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  query?: Record<string, string | number | boolean | undefined>;
  body?: Record<string, unknown> | FormData;
}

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
      return await requestFetch<T>(url, {
        method: options?.method,
        query: options?.query,
        body: options?.body,
      });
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
