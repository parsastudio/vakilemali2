import { desc, eq, max } from 'drizzle-orm';
import { normalizeBaseUrl } from '~/core/routeUtils';
import { getLiveTools } from '~/core/tools/registry';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapSitemapXml(entries: ReadonlyArray<{
  loc: string;
  lastmod: string;
  changefreq: string;
  priority: string;
}>): string {
  const urlNodes = entries
    .map(
      (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${entry.lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlNodes}
</urlset>`;
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event);
  const baseUrl = normalizeBaseUrl(config.public.siteUrl || 'https://vakilemali.com');
  const db = getDb();

  setResponseHeader(event, 'Content-Type', 'application/xml; charset=utf-8');
  setResponseHeader(event, 'Cache-Control', CACHE_CONTROL_PUBLIC_REVALIDATE);

  try {
    return await getTimelessCached(ISR_KEYS.sitemapData, async () => {
      const [postRows, [latestRow], termRows] = await Promise.all([
      db
        .select({
          slug: schema.posts.slug,
          updatedAt: schema.posts.updatedAt,
        })
        .from(schema.posts)
        .where(publishedPublicWhere())
        .orderBy(desc(schema.posts.updatedAt)),
      db
        .select({
          lastUpdated: max(schema.posts.updatedAt),
        })
        .from(schema.posts)
        .where(publishedPublicWhere()),
      db
        .selectDistinct({
          slug: schema.terms.slug,
        })
        .from(schema.terms)
        .innerJoin(schema.postTerms, eq(schema.terms.id, schema.postTerms.termId))
        .innerJoin(schema.posts, eq(schema.postTerms.postId, schema.posts.id))
        .where(publishedMainPostWhere()),
    ]);

    const latestIso = latestRow?.lastUpdated
      ? new Date(latestRow.lastUpdated).toISOString()
      : new Date().toISOString();

    const staticEntries = [
      { loc: baseUrl, lastmod: latestIso, changefreq: 'daily', priority: '1.0' },
      { loc: `${baseUrl}/about-us`, lastmod: latestIso, changefreq: 'monthly', priority: '0.5' },
      { loc: `${baseUrl}/contact`, lastmod: latestIso, changefreq: 'monthly', priority: '0.5' },
      { loc: `${baseUrl}/articles`, lastmod: latestIso, changefreq: 'daily', priority: '0.8' },
    ];

    const categoryEntries = termRows.map((term) => ({
      loc: `${baseUrl}/articles?category=${encodeURIComponent(term.slug)}`,
      lastmod: latestIso,
      changefreq: 'weekly',
      priority: '0.6',
    }));

    const liveTools = getLiveTools();
    const toolEntries =
      liveTools.length > 0
        ? [
            { loc: `${baseUrl}/tools`, lastmod: latestIso, changefreq: 'weekly', priority: '0.8' },
            ...liveTools.map((tool) => ({
              loc: `${baseUrl}${tool.path}`,
              lastmod: new Date(`${tool.lastReviewedIso}T00:00:00.000Z`).toISOString(),
              changefreq: 'monthly',
              priority: '0.8',
            })),
          ]
        : [];

    const postEntries = postRows.map((post) => ({
      loc: `${baseUrl}/${encodeURIComponent(post.slug)}`,
      lastmod: new Date(post.updatedAt).toISOString(),
      changefreq: 'monthly',
      priority: '0.7',
    }));

      return wrapSitemapXml([...staticEntries, ...toolEntries, ...categoryEntries, ...postEntries]);
    });
  } catch (error) {
    logServerError('sitemap.generation_failed', error);
    setResponseStatus(event, 503);
    setResponseHeader(event, 'Content-Type', 'text/plain; charset=utf-8');
    setResponseHeader(event, 'Cache-Control', 'no-store');
    setResponseHeader(event, 'Retry-After', 300);
    return 'Service temporarily unavailable';
  }
});
