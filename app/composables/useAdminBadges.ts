import type { AdminBadgesDto } from '~/domain/stats';

export function useAdminBadges() {
  const badges = useState<AdminBadgesDto>('admin-badges', () => ({
    pendingComments: 0,
    newInquiries: 0,
  }));
  const isLoaded = useState<boolean>('admin-badges-loaded', () => false);
  const { adminRequest } = useAdminApi();

  async function fetchBadges(force = false): Promise<AdminBadgesDto> {
    if (isLoaded.value && !force) {
      return badges.value;
    }

    try {
      const data = await adminRequest<AdminBadgesDto>('/api/admin/badges');
      badges.value = data;
      isLoaded.value = true;
      return data;
    } catch {
      return badges.value;
    }
  }

  async function refresh(): Promise<void> {
    await fetchBadges(true);
  }

  return {
    badges: readonly(badges),
    fetchBadges,
    refresh,
  };
}
