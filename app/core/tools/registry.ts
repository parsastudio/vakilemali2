import { INHERITANCE_TOOL_META } from '~/core/tools/inheritanceContent';
import type { ToolCategory, ToolMeta } from '~/domain/tools';

export const TOOL_CATEGORY_LABELS: Record<ToolCategory, string> = {
  inheritance: 'ارث و ترکه',
  financial: 'چک، سفته و دیون',
  litigation: 'دادرسی و اجرای احکام',
  family: 'خانواده و مهریه',
  contracts: 'قراردادها و تعهدات',
  labor: 'روابط کار',
};

export const TOOLS_REGISTRY: readonly ToolMeta[] = [INHERITANCE_TOOL_META];

export function getLiveTools(registry: readonly ToolMeta[] = TOOLS_REGISTRY): ToolMeta[] {
  return registry.filter((tool) => tool.status === 'live');
}

export function getUpcomingTools(registry: readonly ToolMeta[] = TOOLS_REGISTRY): ToolMeta[] {
  return registry.filter((tool) => tool.status === 'coming_soon');
}

export function getToolBySlug(
  slug: string,
  registry: readonly ToolMeta[] = TOOLS_REGISTRY,
): ToolMeta | null {
  const clean = slug.trim().toLowerCase();
  if (!clean) return null;
  return registry.find((tool) => tool.slug.toLowerCase() === clean) ?? null;
}

export function getRelatedTools(
  currentSlug: string,
  limit = 3,
  registry: readonly ToolMeta[] = TOOLS_REGISTRY,
): ToolMeta[] {
  const clean = currentSlug.trim().toLowerCase();
  const safeLimit = Math.max(0, Math.floor(limit));
  return getLiveTools(registry)
    .filter((tool) => tool.slug.toLowerCase() !== clean)
    .slice(0, safeLimit);
}

export function getAvailableToolCategories(
  tools: readonly ToolMeta[],
): ToolCategory[] {
  const seen = new Set<ToolCategory>();
  for (const tool of tools) {
    seen.add(tool.category);
  }
  return Array.from(seen);
}

export function formatToolReviewDate(lastReviewedIso: string): string {
  return `${lastReviewedIso}T12:00:00.000Z`;
}
