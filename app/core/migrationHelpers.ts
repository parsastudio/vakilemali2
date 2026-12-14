import { getTehranDateKey } from '~/core/date';
import { normalizeLegacyWordPressHtml } from '~/core/htmlProcessor';
import { normalizeSlug } from '~/core/normalize';

export function stripNullBytes(value: string): string {
  return value.replace(/\0/g, '');
}

export function normalizeOptionalString(value: string | null | undefined, maxLength?: number): string | null {
  if (!value) return null;
  const cleaned = stripNullBytes(value).trim();
  if (!cleaned) return null;
  return maxLength ? cleaned.slice(0, maxLength) : cleaned;
}

export function parseMysqlTimestampToIso(value: Date | string | null | undefined, fallbackIso: string): string {
  if (!value) return fallbackIso;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? fallbackIso : value.toISOString();
  }
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith('0000-00-00')) {
    return fallbackIso;
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? fallbackIso : parsed.toISOString();
}

export function parseMysqlDateOnly(value: Date | string): string | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : getTehranDateKey(value);
  }
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith('0000-00-00')) {
    return null;
  }
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
  if (match && match[1]) {
    return match[1];
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : getTehranDateKey(parsed);
}

export function normalizeThumbnailPath(rawPath: string | null | undefined): string | null {
  const cleaned = normalizeOptionalString(rawPath);
  if (!cleaned) return null;

  let pathOnly = cleaned;
  if (/^https?:\/\//i.test(cleaned)) {
    try {
      const url = new URL(cleaned);
      pathOnly = url.pathname;
    } catch {
      pathOnly = cleaned;
    }
  }

  pathOnly = pathOnly.replace(/^\/?wp-content\/uploads\//i, '/uploads/');
  if (!pathOnly.startsWith('/')) {
    pathOnly = pathOnly.startsWith('uploads/') ? `/${pathOnly}` : `/uploads/${pathOnly}`;
  }
  return pathOnly.slice(0, 500);
}

export function normalizeLegacyContentHtml(rawHtml: string | null | undefined): string {
  if (!rawHtml) return '';
  const rewrittenUrls = stripNullBytes(rawHtml)
    .replace(/https?:\/\/(?:www\.)?vakilemali\.com\/wp-content\/uploads\//gi, '/uploads/')
    .replace(/\/wp-content\/uploads\//gi, '/uploads/')
    .replace(/(src=["'])https?:\/\/(?:www\.)?vakilemali\.com\/uploads\//gi, '$1/uploads/');

  return normalizeLegacyWordPressHtml(rewrittenUrls);
}

export function decodeLegacySlug(raw: string | null | undefined, fallbackTitle: string, fallbackPrefix: string, id: number): string {
  const trimmed = stripNullBytes((raw ?? '').trim());
  let decoded: string;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    decoded = trimmed;
  }
  return decoded || normalizeSlug(fallbackTitle, 200) || `${fallbackPrefix}-${id}`;
}

export function ensureUniqueSlug(candidate: string, id: number, usedSlugs: Set<string>, maxLen = 255): string {
  const base = candidate.slice(0, maxLen) || `item-${id}`;
  if (!usedSlugs.has(base)) {
    usedSlugs.add(base);
    return base;
  }
  const suffix = `-${id}`;
  const deduped = `${base.slice(0, maxLen - suffix.length)}${suffix}`;
  usedSlugs.add(deduped);
  return deduped;
}

export function topologicalSortByParent<T extends { id: number; parentId: number | null }>(items: T[]): T[] {
  const byId = new Map<number, T>();
  for (const item of items) {
    byId.set(item.id, item);
  }

  const sanitized = items.map((item) => ({
    ...item,
    parentId:
      item.parentId !== null && item.parentId !== item.id && byId.has(item.parentId)
        ? item.parentId
        : null,
  }));

  const resolvedMap = new Map<number, T>();
  for (const item of sanitized) {
    resolvedMap.set(item.id, item);
  }

  const visited = new Map<number, 'visiting' | 'done'>();
  const ordered: T[] = [];

  function visit(node: T): void {
    const state = visited.get(node.id);
    if (state === 'done') return;
    if (state === 'visiting') {
      node.parentId = null;
      return;
    }

    visited.set(node.id, 'visiting');

    if (node.parentId !== null) {
      const parent = resolvedMap.get(node.parentId);
      if (parent) {
        if (visited.get(parent.id) === 'visiting') {
          node.parentId = null;
        } else {
          visit(parent);
        }
      } else {
        node.parentId = null;
      }
    }

    visited.set(node.id, 'done');
    ordered.push(node);
  }

  for (const item of sanitized) {
    visit(item);
  }

  return ordered;
}
