import type { ResolvedCtaCopy } from '~/domain/cta';

export interface ActiveArticleCtaContext {
  path: string;
  articleTitle: string;
  ctaCopy: ResolvedCtaCopy;
}

export function useActiveArticleCta() {
  const activeArticleCta = useState<ActiveArticleCtaContext | null>(
    'active-article-cta',
    () => null,
  );

  function setActiveArticleCta(context: ActiveArticleCtaContext): void {
    activeArticleCta.value = context;
  }

  function clearActiveArticleCta(expectedPath: string): void {
    if (activeArticleCta.value?.path === expectedPath) {
      activeArticleCta.value = null;
    }
  }

  return {
    activeArticleCta: readonly(activeArticleCta),
    setActiveArticleCta,
    clearActiveArticleCta,
  };
}
