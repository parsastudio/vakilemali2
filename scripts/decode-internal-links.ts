import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { load } from 'cheerio';
import { resolveCliDatabaseUrl } from '#server/db/pgUrl';
import * as schema from '#server/db/schema';
import { normalizeBaseUrl, safeDecodeUriComponent } from '~/core/routeUtils';

interface PostSnapshot {
  id: number;
  slug: string;
  status: string;
  type: string;
  redirectUrl: string | null;
}

interface TermSnapshot {
  id: number;
  slug: string;
  name: string;
}

interface SourceRef {
  postId: number;
  postSlug: string;
  detail?: string;
}

interface GroupedIssue {
  key: string;
  target: string;
  reason: string;
  occurrences: number;
  sources: Map<number, SourceRef>;
}

interface RawMention {
  postId: number;
  postSlug: string;
  location: string;
  value: string;
}

const KNOWN_LEGACY_STATIC_REDIRECTS: Readonly<Record<string, string>> = {
  '/مدارک-لازم-برای-انحصار-وراثت-و-مراحل-قا': '/مراحل-و-مدارک-لازم-برای-انحصار-وراثت',
  '/articles/مراحل-شکایت-چک-برگشتی': '/صفر-تا-صد-شکایت-چک',
};

const KNOWN_LEGACY_BRAND_ASSETS = new Set([
  '/uploads/logo.webp',
  '/logo.webp',
  '/uploads/lawyer-full.jpg',
  '/uploads/lawyer-avatar.webp',
]);

const STATIC_PUBLIC_PATHS = new Set(['/', '/about-us', '/contact', '/articles']);
const BYPASS_PREFIXES = ['/admin', '/login', '/api/', '/_nuxt/', '/__nuxt'];
const PERCENT_ENCODED_PATTERN = /%[0-9a-fA-F]{2}/;
const MAX_GROUPS_PER_SECTION = 40;
const MAX_SOURCES_PER_GROUP = 12;
const MAX_RAW_MENTIONS = 40;

function loadLocalEnvFile(filename = '.env'): void {
  const envPath = path.resolve(process.cwd(), filename);
  if (!existsSync(envPath)) {
    return;
  }

  const raw = readFileSync(envPath, 'utf8');
  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }

    const withoutExport = line.startsWith('export ') ? line.slice(7).trim() : line;
    const eqIndex = withoutExport.indexOf('=');
    if (eqIndex <= 0) {
      continue;
    }

    const key = withoutExport.slice(0, eqIndex).trim();
    if (!key || process.env[key] !== undefined) {
      continue;
    }

    let value = withoutExport.slice(eqIndex + 1).trim();
    if (
      value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'")))
    ) {
      value = value.slice(1, -1);
    }

    process.env[key] = value;
  }
}

function escapeRegExp(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isLivePublicPost(post: PostSnapshot): boolean {
  return post.status === 'published' && (!post.redirectUrl || post.redirectUrl.trim() === '');
}

function splitPathAndSuffix(rest: string): { rawPathname: string; rawSearch: string; rawHash: string } {
  const hashIdx = rest.indexOf('#');
  const rawHash = hashIdx === -1 ? '' : rest.slice(hashIdx);
  const withoutHash = hashIdx === -1 ? rest : rest.slice(0, hashIdx);
  const queryIdx = withoutHash.indexOf('?');
  const rawSearch = queryIdx === -1 ? '' : withoutHash.slice(queryIdx);
  const rawPathname = queryIdx === -1 ? withoutHash : withoutHash.slice(0, queryIdx);
  return { rawPathname: rawPathname || '/', rawSearch, rawHash };
}

function addGroupedIssue(
  map: Map<string, GroupedIssue>,
  target: string,
  reason: string,
  source: SourceRef,
): void {
  const key = `${target}::${reason}`;
  let group = map.get(key);
  if (!group) {
    group = {
      key,
      target,
      reason,
      occurrences: 0,
      sources: new Map<number, SourceRef>(),
    };
    map.set(key, group);
  }
  group.occurrences += 1;
  if (!group.sources.has(source.postId)) {
    group.sources.set(source.postId, source);
  }
}

function resolveTargetChain(
  startTarget: string,
  postsBySlug: ReadonlyMap<string, PostSnapshot>,
  canonicalHost: string,
): {
  finalPath: string;
  hops: number;
  loop: boolean;
  external: boolean;
  finalStatus: 'live' | 'unpublished' | 'missing' | 'static' | 'external';
  finalPostStatus?: string;
} {
  const allowedHosts = new Set([canonicalHost, `www.${canonicalHost}`]);
  const visited = new Set<string>();
  let current = startTarget.trim();
  let hops = 0;

  while (current && hops < 12) {
    if (/^https?:\/\//i.test(current)) {
      try {
        const parsed = new URL(current);
        if (!allowedHosts.has(parsed.hostname.toLowerCase())) {
          return {
            finalPath: current,
            hops: hops + 1,
            loop: false,
            external: true,
            finalStatus: 'external',
          };
        }
        current = safeDecodeUriComponent(parsed.pathname);
      } catch {
        return {
          finalPath: current,
          hops: hops + 1,
          loop: false,
          external: false,
          finalStatus: 'missing',
        };
      }
    }

    const cleanPath = safeDecodeUriComponent(current.split('#')[0]?.split('?')[0] ?? '')
      .replace(/\/+$/, '') || '/';

    if (visited.has(cleanPath)) {
      return {
        finalPath: cleanPath,
        hops,
        loop: true,
        external: false,
        finalStatus: 'missing',
      };
    }
    visited.add(cleanPath);

    if (STATIC_PUBLIC_PATHS.has(cleanPath)) {
      return {
        finalPath: cleanPath,
        hops,
        loop: false,
        external: false,
        finalStatus: 'static',
      };
    }

    const legacyNext = KNOWN_LEGACY_STATIC_REDIRECTS[cleanPath];
    if (legacyNext) {
      current = legacyNext;
      hops += 1;
      continue;
    }

    const slug = cleanPath.replace(/^\/+/, '');
    if (!slug || slug.includes('/')) {
      return {
        finalPath: cleanPath,
        hops,
        loop: false,
        external: false,
        finalStatus: 'missing',
      };
    }

    const found = postsBySlug.get(slug);
    if (!found) {
      return {
        finalPath: `/${slug}`,
        hops,
        loop: false,
        external: false,
        finalStatus: 'missing',
      };
    }

    if (found.redirectUrl?.trim()) {
      current = found.redirectUrl.trim();
      hops += 1;
      continue;
    }

    if (found.status !== 'published') {
      return {
        finalPath: `/${found.slug}`,
        hops,
        loop: false,
        external: false,
        finalStatus: 'unpublished',
        finalPostStatus: found.status,
      };
    }

    return {
      finalPath: `/${found.slug}`,
      hops,
      loop: false,
      external: false,
      finalStatus: 'live',
    };
  }

  return {
    finalPath: current,
    hops,
    loop: hops >= 12,
    external: false,
    finalStatus: 'missing',
  };
}

function formatChainReason(
  prefix: string,
  chain: ReturnType<typeof resolveTargetChain>,
): string {
  if (chain.loop) {
    return `${prefix} -> حلقه ریدایرکت در ${chain.finalPath}`;
  }
  const hopNote = chain.hops >= 2 ? ` (${chain.hops} پرش)` : '';
  if (chain.finalStatus === 'missing') {
    return `${prefix} -> مقصد نهایی وجود ندارد (404): ${chain.finalPath}${hopNote}`;
  }
  if (chain.finalStatus === 'unpublished') {
    return `${prefix} -> مقصد نهایی ${chain.finalPostStatus ?? 'منتشرنشده'} است (404): ${chain.finalPath}${hopNote}`;
  }
  if (chain.finalStatus === 'external') {
    return `${prefix} -> مقصد خارجی: ${chain.finalPath}${hopNote}`;
  }
  return `${prefix} -> مقصد زنده نهایی: ${chain.finalPath}${hopNote}`;
}

function printGroupedSection(title: string, map: ReadonlyMap<string, GroupedIssue>): void {
  if (map.size === 0) return;
  const groups = Array.from(map.values()).sort(
    (a, b) => b.occurrences - a.occurrences || b.sources.size - a.sources.size,
  );
  const totalOccurrences = groups.reduce((sum, g) => sum + g.occurrences, 0);
  console.log(`\n${title} — ${groups.length} مورد یکتا (${totalOccurrences} تکرار):`);

  for (const group of groups.slice(0, MAX_GROUPS_PER_SECTION)) {
    const sourceList = Array.from(group.sources.values());
    const shownSources = sourceList
      .slice(0, MAX_SOURCES_PER_GROUP)
      .map((s) => `#${s.postId} /${s.postSlug}${s.detail ? ` [${s.detail}]` : ''}`)
      .join(' , ');
    const more = sourceList.length > MAX_SOURCES_PER_GROUP
      ? ` ... (+${sourceList.length - MAX_SOURCES_PER_GROUP} مقاله دیگر)`
      : '';

    console.log(`  - ${group.target}  (${group.occurrences} بار در ${sourceList.length} مقاله)`);
    console.log(`    دلیل: ${group.reason}`);
    console.log(`    در مقالات: ${shownSources}${more}`);
  }

  if (groups.length > MAX_GROUPS_PER_SECTION) {
    console.log(`  ... و ${groups.length - MAX_GROUPS_PER_SECTION} گروه دیگر`);
  }
}

function printRawMentions(title: string, items: readonly RawMention[]): void {
  if (items.length === 0) return;
  console.log(`\n${title} (${items.length}):`);
  for (const item of items.slice(0, MAX_RAW_MENTIONS)) {
    const compact = item.value.length > 140 ? `${item.value.slice(0, 140)}...` : item.value;
    console.log(`  - [#${item.postId} /${item.postSlug}] (${item.location}): ${compact}`);
  }
  if (items.length > MAX_RAW_MENTIONS) {
    console.log(`  ... و ${items.length - MAX_RAW_MENTIONS} مورد دیگر`);
  }
}

async function main(): Promise<void> {
  loadLocalEnvFile();
  const siteArg = process.argv.slice(2).find((arg) => arg.startsWith('--site-url='));
  const rawSiteUrl =
    siteArg?.slice('--site-url='.length) ||
    process.env.NUXT_PUBLIC_SITE_URL ||
    'https://vakilemali.com';
  const baseUrl = normalizeBaseUrl(rawSiteUrl);
  const canonicalHost = new URL(baseUrl).hostname.toLowerCase().replace(/^www\./, '');
  const allowedHosts = new Set([canonicalHost, `www.${canonicalHost}`]);
  const hostRegex = new RegExp(escapeRegExp(canonicalHost), 'i');

  const databaseUrl = resolveCliDatabaseUrl();
  if (!databaseUrl) {
    console.error('ERROR: NUXT_DATABASE_URL (یا DATABASE_URL) در محیط یا فایل .env تنظیم نشده است.');
    process.exitCode = 1;
    return;
  }

  const client = postgres(databaseUrl, { max: 3, connect_timeout: 15 });
  const db = drizzle(client, { schema });

  try {
    const [allPosts, allTerms] = await Promise.all([
      db
        .select({
          id: schema.posts.id,
          slug: schema.posts.slug,
          status: schema.posts.status,
          type: schema.posts.type,
          redirectUrl: schema.posts.redirectUrl,
          content: schema.posts.content,
        })
        .from(schema.posts),
      db
        .select({
          id: schema.terms.id,
          slug: schema.terms.slug,
          name: schema.terms.name,
        })
        .from(schema.terms),
    ]);

    const postsBySlug = new Map<string, PostSnapshot>();
    const postsById = new Map<number, PostSnapshot>();
    const livePosts: Array<PostSnapshot & { content: string }> = [];
    let redirectedCount = 0;
    let archivedOrDraftCount = 0;

    for (const row of allPosts) {
      const snap: PostSnapshot = {
        id: row.id,
        slug: row.slug,
        status: row.status,
        type: row.type,
        redirectUrl: row.redirectUrl,
      };
      postsBySlug.set(row.slug, snap);
      postsById.set(row.id, snap);

      if (row.redirectUrl?.trim()) {
        redirectedCount += 1;
      } else if (row.status !== 'published') {
        archivedOrDraftCount += 1;
      } else {
        livePosts.push({ ...snap, content: row.content });
      }
    }

    const termsBySlug = new Map<string, TermSnapshot>();
    const termsById = new Map<number, TermSnapshot>();
    for (const term of allTerms) {
      termsBySlug.set(term.slug, term);
      termsById.set(term.id, term);
    }

    const broken404 = new Map<string, GroupedIssue>();
    const unpublishedTargets = new Map<string, GroupedIssue>();
    const redirectTargets = new Map<string, GroupedIssue>();
    const legacyRedirects = new Map<string, GroupedIssue>();
    const shortlinks = new Map<string, GroupedIssue>();
    const categoryIssues = new Map<string, GroupedIssue>();
    const selfLinks = new Map<string, GroupedIssue>();
    const unknownPaths = new Map<string, GroupedIssue>();
    const syntaxOrFormatIssues = new Map<string, GroupedIssue>();
    const mediaIssues = new Map<string, GroupedIssue>();
    const otherAttrMentions: RawMention[] = [];
    const rawTextMentions: RawMention[] = [];

    let totalInternalAnchors = 0;
    let totalHealthyAnchors = 0;
    let totalInternalMedia = 0;
    let livePostsWithInternalLinks = 0;

    for (const post of livePosts) {
      if (!post.content) continue;
      const lowerContent = post.content.toLowerCase();
      const mightHaveInternal =
        lowerContent.includes(canonicalHost) ||
        lowerContent.includes('href="/') ||
        lowerContent.includes("href='/");
      if (!mightHaveInternal) continue;

      const $ = load(post.content, null, false);
      let postHadInternalAnchor = false;

      $('a[href]').each((_, el) => {
        const node = $(el);
        const rawHref = node.attr('href');
        if (rawHref === undefined) return;

        const trimmed = rawHref.trim();
        if (!trimmed || trimmed.startsWith('#') || /^(?:mailto|tel|javascript|data):/i.test(trimmed)) {
          return;
        }

        const hasHostText = hostRegex.test(trimmed);
        let rawPathname = '';
        let rawSearch = '';
        let rawHash = '';
        let isRelative = false;

        if (trimmed.startsWith('//')) {
          try {
            const parsed = new URL(`https:${trimmed}`);
            if (!allowedHosts.has(parsed.hostname.toLowerCase())) return;
            const withoutScheme = trimmed.slice(2);
            const pathStart = withoutScheme.search(/[/?#]/);
            ({ rawPathname, rawSearch, rawHash } = splitPathAndSuffix(
              pathStart === -1 ? '/' : withoutScheme.slice(pathStart),
            ));
            addGroupedIssue(syntaxOrFormatIssues, rawHref, 'لینک protocol-relative (بدون https:)', {
              postId: post.id,
              postSlug: post.slug,
            });
          } catch {
            addGroupedIssue(syntaxOrFormatIssues, rawHref, 'URL نامعتبر (//)', {
              postId: post.id,
              postSlug: post.slug,
            });
            return;
          }
        } else if (trimmed.startsWith('/')) {
          isRelative = true;
          ({ rawPathname, rawSearch, rawHash } = splitPathAndSuffix(trimmed));
        } else if (/^https?:\/\//i.test(trimmed)) {
          try {
            const parsed = new URL(trimmed);
            const host = parsed.hostname.toLowerCase();
            if (!allowedHosts.has(host)) return;
            if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
              addGroupedIssue(syntaxOrFormatIssues, rawHref, `پورت غیراستاندارد (${parsed.port})`, {
                postId: post.id,
                postSlug: post.slug,
              });
            }
            if (!/^https:\/\//i.test(trimmed)) {
              addGroupedIssue(syntaxOrFormatIssues, rawHref, 'استفاده از http:// به‌جای https://', {
                postId: post.id,
                postSlug: post.slug,
              });
            }
            if (host !== canonicalHost) {
              addGroupedIssue(syntaxOrFormatIssues, rawHref, `استفاده از ${host} به‌جای ${canonicalHost}`, {
                postId: post.id,
                postSlug: post.slug,
              });
            }
            const withoutScheme = trimmed.replace(/^https?:\/\//i, '');
            const pathStart = withoutScheme.search(/[/?#]/);
            ({ rawPathname, rawSearch, rawHash } = splitPathAndSuffix(
              pathStart === -1 ? '/' : withoutScheme.slice(pathStart),
            ));
          } catch {
            addGroupedIssue(syntaxOrFormatIssues, rawHref, 'URL نامعتبر (خطای parse)', {
              postId: post.id,
              postSlug: post.slug,
            });
            return;
          }
        } else if (hasHostText) {
          addGroupedIssue(
            syntaxOrFormatIssues,
            rawHref,
            'پروتکل ناقص یا اشتباه (مثلاً بدون https:// یا تایپ‌غلط)',
            { postId: post.id, postSlug: post.slug },
          );
          return;
        } else {
          return;
        }

        totalInternalAnchors += 1;
        postHadInternalAnchor = true;

        if (rawHref !== trimmed) {
          addGroupedIssue(syntaxOrFormatIssues, rawHref, 'فاصله خالی در ابتدا یا انتهای href', {
            postId: post.id,
            postSlug: post.slug,
          });
        }
        if (/\s/.test(trimmed)) {
          addGroupedIssue(syntaxOrFormatIssues, rawHref, 'فاصله خالی داخل href', {
            postId: post.id,
            postSlug: post.slug,
          });
        }
        if (PERCENT_ENCODED_PATTERN.test(rawPathname)) {
          addGroupedIssue(syntaxOrFormatIssues, rawHref, 'مسیر هنوز درصد-انکدشده (%XX) است', {
            postId: post.id,
            postSlug: post.slug,
          });
        }
        if (isRelative && rawPathname !== '/') {
          addGroupedIssue(syntaxOrFormatIssues, rawHref, 'لینک نسبی داخلی (تبدیل‌نشده به مطلق)', {
            postId: post.id,
            postSlug: post.slug,
          });
        }
        if (rawPathname.length > 1 && rawPathname.endsWith('/')) {
          addGroupedIssue(syntaxOrFormatIssues, rawHref, 'اسلش اضافه انتهایی (پرش 301 اضافه)', {
            postId: post.id,
            postSlug: post.slug,
          });
        }

        const decodedPath = safeDecodeUriComponent(rawPathname).replace(/\/+$/, '') || '/';
        try {
          decodeURIComponent(rawPathname);
        } catch {
          addGroupedIssue(syntaxOrFormatIssues, rawHref, 'percent-encoding خراب (URIError)', {
            postId: post.id,
            postSlug: post.slug,
          });
        }

        const displayTarget = `${decodedPath}${rawSearch}${rawHash}`;
        const src: SourceRef = { postId: post.id, postSlug: post.slug };

        if (decodedPath.startsWith('/uploads/') || decodedPath.startsWith('/wp-content/uploads/')) {
          if (decodedPath.startsWith('/wp-content/uploads/')) {
            addGroupedIssue(mediaIssues, rawHref, 'لینک قدیمی /wp-content/uploads/ در تگ <a>', src);
          } else if (KNOWN_LEGACY_BRAND_ASSETS.has(decodedPath)) {
            addGroupedIssue(mediaIssues, rawHref, 'لینک به فایل قدیمی برند (ریدایرکت 301)', src);
          }
          return;
        }

        if (BYPASS_PREFIXES.some((prefix) => decodedPath === prefix || decodedPath.startsWith(prefix))) {
          addGroupedIssue(unknownPaths, displayTarget, 'لینک مقاله زنده به مسیر مدیریتی/سیستمی', src);
          return;
        }

        const legacyTarget = KNOWN_LEGACY_STATIC_REDIRECTS[decodedPath];
        if (legacyTarget) {
          const chain = resolveTargetChain(legacyTarget, postsBySlug, canonicalHost);
          addGroupedIssue(
            legacyRedirects,
            decodedPath,
            formatChainReason('ریدایرکت استاتیک قدیمی', chain),
            src,
          );
          return;
        }

        if (decodedPath === '/articles') {
          if (rawSearch) {
            const params = new URLSearchParams(rawSearch.slice(1));
            const rawCat = params.get('category')?.trim() ?? '';
            if (rawCat) {
              const decodedCat = safeDecodeUriComponent(rawCat);
              const isNumeric = /^\d+$/.test(decodedCat);
              const foundTerm = isNumeric
                ? termsById.get(Number(decodedCat))
                : termsBySlug.get(decodedCat);
              if (!foundTerm) {
                addGroupedIssue(
                  categoryIssues,
                  displayTarget,
                  `دسته‌بندی «${decodedCat}» در جدول terms یافت نشد`,
                  src,
                );
              } else if (isNumeric) {
                addGroupedIssue(
                  categoryIssues,
                  displayTarget,
                  `استفاده از ID عددی دسته به‌جای اسلاگ (/articles?category=${foundTerm.slug})`,
                  src,
                );
              } else {
                totalHealthyAnchors += 1;
              }
            } else {
              totalHealthyAnchors += 1;
            }
            if (params.get('sort') === 'random') {
              addGroupedIssue(categoryIssues, displayTarget, 'لینک به sort=random (noindex و بدون کش)', src);
            }
          } else {
            totalHealthyAnchors += 1;
          }
          return;
        }

        if (STATIC_PUBLIC_PATHS.has(decodedPath)) {
          totalHealthyAnchors += 1;
          return;
        }

        if (decodedPath.startsWith('/p/')) {
          const idPart = decodedPath.slice(3);
          const idNum = /^\d+$/.test(idPart) ? Number(idPart) : NaN;
          const target = Number.isFinite(idNum) ? postsById.get(idNum) : undefined;
          if (!target) {
            addGroupedIssue(broken404, decodedPath, 'لینک کوتاه ناموجود در دیتابیس (404)', src);
          } else if (target.redirectUrl?.trim()) {
            const chain = resolveTargetChain(target.redirectUrl, postsBySlug, canonicalHost);
            addGroupedIssue(
              shortlinks,
              decodedPath,
              formatChainReason('لینک کوتاه ریدایرکت‌دار', chain),
              src,
            );
          } else if (target.status !== 'published') {
            addGroupedIssue(
              shortlinks,
              decodedPath,
              `لینک کوتاه به مقاله ${target.status} (404)`,
              src,
            );
          } else {
            addGroupedIssue(
              shortlinks,
              decodedPath,
              `لینک کوتاه سالم (پیشنهاد جایگزینی مستقیم با /${target.slug})`,
              src,
            );
          }
          return;
        }

        const slug = decodedPath.replace(/^\/+/, '');
        if (!slug || slug.includes('/')) {
          addGroupedIssue(
            unknownPaths,
            displayTarget,
            'مسیر چندبخشی ناشناخته (احتمالاً بازمانده وردپرس / 404)',
            src,
          );
          return;
        }

        if (slug === post.slug) {
          addGroupedIssue(selfLinks, `/${slug}`, 'لینک خودارجاع (مقاله به خودش لینک داده)', src);
          return;
        }

        const matched = postsBySlug.get(slug);
        if (!matched) {
          addGroupedIssue(broken404, `/${slug}`, 'اسلاگ در جدول posts وجود ندارد (404 واقعی)', src);
          return;
        }

        if (matched.redirectUrl?.trim()) {
          const chain = resolveTargetChain(matched.redirectUrl, postsBySlug, canonicalHost);
          addGroupedIssue(
            redirectTargets,
            `/${slug}`,
            formatChainReason('مقاله ریدایرکت ۳۰۱ دارد', chain),
            src,
          );
          return;
        }

        if (matched.status !== 'published') {
          addGroupedIssue(
            unpublishedTargets,
            `/${slug}`,
            `مقاله با وضعیت ${matched.status} و بدون ریدایرکت (404 واقعی)`,
            src,
          );
          return;
        }

        totalHealthyAnchors += 1;
      });

      if (postHadInternalAnchor) {
        livePostsWithInternalLinks += 1;
      }

      $('*').each((_, el) => {
        if (el.type !== 'tag') return;
        const tag = el.name.toLowerCase();
        const attribs = el.attribs ?? {};

        for (const [attrName, attrValue] of Object.entries(attribs)) {
          if (tag === 'a' && attrName === 'href') continue;
          if (!attrValue || !hostRegex.test(attrValue)) continue;

          if ((tag === 'img' || tag === 'source' || tag === 'video' || tag === 'iframe') && attrName === 'src') {
            totalInternalMedia += 1;
            const trimmedVal = attrValue.trim();
            if (/^http:\/\//i.test(trimmedVal)) {
              addGroupedIssue(mediaIssues, trimmedVal, `${tag}[src] با http://`, {
                postId: post.id,
                postSlug: post.slug,
              });
            }
            if (/\/\/www\./i.test(trimmedVal)) {
              addGroupedIssue(mediaIssues, trimmedVal, `${tag}[src] با www.`, {
                postId: post.id,
                postSlug: post.slug,
              });
            }
            if (/\/wp-content\/uploads\//i.test(trimmedVal)) {
              addGroupedIssue(mediaIssues, trimmedVal, `${tag}[src] مسیر قدیمی /wp-content/uploads/`, {
                postId: post.id,
                postSlug: post.slug,
              });
            }
            if (PERCENT_ENCODED_PATTERN.test(trimmedVal)) {
              addGroupedIssue(mediaIssues, trimmedVal, `${tag}[src] دارای درصد-انکد (%XX)`, {
                postId: post.id,
                postSlug: post.slug,
              });
            }
            try {
              const parsed = new URL(trimmedVal.startsWith('//') ? `https:${trimmedVal}` : trimmedVal);
              const decodedAssetPath = safeDecodeUriComponent(parsed.pathname);
              if (KNOWN_LEGACY_BRAND_ASSETS.has(decodedAssetPath)) {
                addGroupedIssue(mediaIssues, trimmedVal, `${tag}[src] فایل قدیمی برند (ریدایرکت 301)`, {
                  postId: post.id,
                  postSlug: post.slug,
                });
              }
            } catch {
              addGroupedIssue(mediaIssues, trimmedVal, `${tag}[src] آدرس نامعتبر`, {
                postId: post.id,
                postSlug: post.slug,
              });
            }
          } else {
            otherAttrMentions.push({
              postId: post.id,
              postSlug: post.slug,
              location: `${tag}[${attrName}]`,
              value: attrValue,
            });
          }
        }
      });

      $.root()
        .contents()
        .each((_, node) => {
          if (node.type === 'text' && hostRegex.test(node.data)) {
            rawTextMentions.push({
              postId: post.id,
              postSlug: post.slug,
              location: 'text',
              value: node.data.replace(/\s+/g, ' ').trim(),
            });
          }
        });

      $('*').each((_, el) => {
        if (el.type !== 'tag') return;
        const tag = el.name.toLowerCase();
        if (tag === 'script' || tag === 'style') return;
        $(el)
          .contents()
          .each((__, child) => {
            if (child.type === 'text' && hostRegex.test(child.data)) {
              rawTextMentions.push({
                postId: post.id,
                postSlug: post.slug,
                location: `${tag} text`,
                value: child.data.replace(/\s+/g, ' ').trim(),
              });
            }
          });
      });
    }

    console.log('================ آمار کلی دیتابیس و اسکن ================');
    console.log(`دامنه هدف: ${baseUrl}`);
    console.log(`کل مقالات دیتابیس: ${allPosts.length}`);
    console.log(`مقالات زنده (published بدون redirectUrl): ${livePosts.length}`);
    console.log(`مقالات دارای redirectUrl (رد شده از اسکن): ${redirectedCount}`);
    console.log(`مقالات آرشیو/پیش‌نویس (رد شده از اسکن): ${archivedOrDraftCount}`);
    console.log(`کل دسته‌بندی‌ها (terms): ${allTerms.length}`);
    console.log(`مقالات زنده دارای لینک داخلی <a>: ${livePostsWithInternalLinks}`);
    console.log(`کل لینک‌های داخلی <a> در مقالات زنده: ${totalInternalAnchors}`);
    console.log(`لینک‌های سالم و مستقیم (live): ${totalHealthyAnchors}`);
    console.log(`کل منابع رسانه داخلی (img/src با ${canonicalHost}): ${totalInternalMedia}`);

    printGroupedSection('🔴 ۱. لینک‌های شکسته قطعی (404 واقعی)', broken404);
    printGroupedSection('🔴 ۲. لینک به مقالات آرشیو/پیش‌نویس (404 واقعی)', unpublishedTargets);
    printGroupedSection('🔴 ۳. مسیرهای چندبخشی ناشناخته / سیستمی', unknownPaths);
    printGroupedSection('🔴 ۴. خطاهای دسته‌بندی در /articles?category=', categoryIssues);
    printGroupedSection('🟠 ۵. لینک به مقالات ریدایرکت ۳۰۱ (پرش اضافه)', redirectTargets);
    printGroupedSection('🟠 ۶. لینک به ریدایرکت‌های استاتیک قدیمی', legacyRedirects);
    printGroupedSection('🟡 ۷. لینک‌های کوتاه /p/[id]', shortlinks);
    printGroupedSection('🟡 ۸. مشکلات فنی فرمت URL (%XX / http / www / اسلش اضافه / نسبی)', syntaxOrFormatIssues);
    printGroupedSection('🟡 ۹. لینک‌های خودارجاع (Self-Link)', selfLinks);
    printGroupedSection('🟡 ۱۰. موارد رسانه‌ای (img/wp-content/http/encoded)', mediaIssues);
    printRawMentions('ℹ️ ۱۱. سایر ویژگی‌های HTML حاوی دامنه داخلی', otherAttrMentions);
    printRawMentions('ℹ️ ۱۲. متن‌های خام حاوی vakilemali.com (خارج از href)', rawTextMentions);

    const hasAnyIssue =
      broken404.size > 0 ||
      unpublishedTargets.size > 0 ||
      unknownPaths.size > 0 ||
      categoryIssues.size > 0 ||
      redirectTargets.size > 0 ||
      legacyRedirects.size > 0 ||
      shortlinks.size > 0 ||
      syntaxOrFormatIssues.size > 0 ||
      selfLinks.size > 0 ||
      mediaIssues.size > 0 ||
      otherAttrMentions.length > 0 ||
      rawTextMentions.length > 0;

    if (!hasAnyIssue) {
      console.log('\n✅ هیچ لینک خراب، ریدایرکت‌دار یا ناهماهنگی‌ای در مقالات زنده پیدا نشد.');
    }
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error('Failed to audit internal links:', error);
  process.exitCode = 1;
});
