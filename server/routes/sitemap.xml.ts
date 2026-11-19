import { desc, max } from 'drizzle-orm';
import { getDb, schema } from '../db';
import { publishedPublicWhere } from '../utils/postFilters';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event);
  const baseUrl = (config.public.siteUrl || 'https://vakilemali.com').replace(/\/+$/, '');
  const db = getDb();

  setResponseHeader(event, 'Content-Type', 'application/xml; charset=utf-8');
  setResponseHeader(event, 'Cache-Control', 'public, max-age=3600, stale-while-revalidate=600');

  try {
    const [postRows, [latestRow]] = await Promise.all([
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

    const postEntries = postRows.map((post) => ({
      loc: `${baseUrl}/${encodeURIComponent(post.slug)}`,
      lastmod: new Date(post.updatedAt).toISOString(),
      changefreq: 'monthly',
      priority: '0.7',
    }));

    const urlNodes = [...staticEntries, ...postEntries]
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
  } catch {
    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${escapeXml(baseUrl)}</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>`;
  }
});
