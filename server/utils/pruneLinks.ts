import { load } from 'cheerio';
import { resolveInternalLinkTarget } from '~/core/pruneAudit';
import type { PruneIncomingLinkDto } from '~/domain/postPrune';

const MAX_CONTEXT_HTML_LENGTH = 2000;
const MAX_CONTEXT_TEXT_LENGTH = 600;

export interface PruneSourcePostRow {
  id: number;
  title: string;
  slug: string;
  content: string;
  viewsLast30Days: number;
}

export function extractIncomingLinksForTargets(params: {
  sourcePosts: readonly PruneSourcePostRow[];
  targetIds: ReadonlySet<number>;
  targetIdBySlugLower: ReadonlyMap<string, number>;
  siteUrl: string;
}): Map<number, PruneIncomingLinkDto[]> {
  const result = new Map<number, PruneIncomingLinkDto[]>();
  for (const targetId of params.targetIds) {
    result.set(targetId, []);
  }

  for (const source of params.sourcePosts) {
    if (!source.content || !/href/i.test(source.content)) {
      continue;
    }

    const $ = load(source.content, null, false);
    const sourceInTargetList = params.targetIds.has(source.id);

    $('a[href]').each((_, el) => {
      const anchor = $(el);
      const rawHref = (anchor.attr('href') ?? '').trim();
      if (!rawHref) return;

      const resolved = resolveInternalLinkTarget(rawHref, params.siteUrl);
      if (!resolved) return;

      const matchedTargetId =
        resolved.kind === 'id'
          ? params.targetIds.has(resolved.postId)
            ? resolved.postId
            : null
          : params.targetIdBySlugLower.get(resolved.slug.toLowerCase()) ?? null;

      if (matchedTargetId === null || matchedTargetId === source.id) {
        return;
      }

      const closestBlock = anchor.closest('p, li, td, th, blockquote, h2, h3, h4, h5, h6');
      const contextNode = closestBlock.length > 0 ? closestBlock : anchor;
      const anchorText = anchor.text().replace(/\s+/g, ' ').trim();
      const rawContextHtml = ($.html(contextNode) ?? '').trim();
      const contextHtml =
        rawContextHtml.length > MAX_CONTEXT_HTML_LENGTH
          ? `${rawContextHtml.slice(0, MAX_CONTEXT_HTML_LENGTH)}...`
          : rawContextHtml;
      const contextText = contextNode
        .text()
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, MAX_CONTEXT_TEXT_LENGTH);

      const bucket = result.get(matchedTargetId);
      if (bucket) {
        bucket.push({
          sourcePostId: source.id,
          sourceTitle: source.title,
          sourceSlug: source.slug,
          sourceViewsLast30Days: source.viewsLast30Days,
          sourceInTargetList,
          rawHref,
          anchorText,
          contextHtml,
          contextText,
        });
      }
    });
  }

  for (const [targetId, links] of result.entries()) {
    links.sort(
      (a, b) =>
        Number(a.sourceInTargetList) - Number(b.sourceInTargetList) ||
        b.sourceViewsLast30Days - a.sourceViewsLast30Days ||
        a.sourcePostId - b.sourcePostId,
    );
    result.set(targetId, links);
  }

  return result;
}
