import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { load } from 'cheerio';
import { resolveCliDatabaseUrl } from '#server/db/pgUrl';
import * as schema from '#server/db/schema';
import { hasContentTextChanged } from '~/core/postDirtyCheck';
import { normalizeBaseUrl, safeDecodeUriComponent } from '~/core/routeUtils';

interface PostSnapshot {
  id: number;
  slug: string;
  status: string;
  redirectUrl: string | null;
}

interface LinkSample {
  postId: number;
  from: string;
  to: string;
  tags: string[];
}

interface DiagnosticItem {
  postId: number;
  postSlug: string;
  href: string;
  reason: string;
}

interface SegmentDecodeResult {
  value: string;
  decodePasses: number;
  hadError: boolean;
  keptEncodedUnsafe: boolean;
}

const KNOWN_LEGACY_STATIC_REDIRECTS: Readonly<Record<string, string>> = {
  '/مدارک-لازم-برای-انحصار-وراثت-و-مراحل-قا': '/مراحل-و-مدارک-لازم-برای-انحصار-وراثت',
  '/articles/مراحل-شکایت-چک-برگشتی': '/صفر-تا-صد-شکایت-چک',
};

const STATIC_PUBLIC_PATHS = new Set(['/', '/about-us', '/contact', '/articles']);
const SKIP_DECODE_PREFIXES = ['/uploads/', '/wp-content/uploads/', '/api/', '/_nuxt/', '/__nuxt'];
const PERCENT_ENCODED_PATTERN = /%[0-9a-fA-F]{2}/;
const UNSAFE_DECODED_SEGMENT_PATTERN = /[\s"'<>\\/?#\u0000-\u001f\u007f]/;
const MAX_DECODE_PASSES = 3;
const MAX_SAMPLES = 25;
const MAX_DIAGNOSTICS = 50;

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

function parseArgs(argv: readonly string[]): { apply: boolean; siteUrl: string } {
  const apply = argv.includes('--apply');
  const siteArg = argv.find((arg) => arg.startsWith('--site-url='));
  const rawSiteUrl =
    siteArg?.slice('--site-url='.length) ||
    process.env.NUXT_PUBLIC_SITE_URL ||
    'https://vakilemali.com';

  return {
    apply,
    siteUrl: normalizeBaseUrl(rawSiteUrl),
  };
}

function shouldSkipDecodePath(pathname: string): boolean {
  const check = pathname.toLowerCase();
  return SKIP_DECODE_PREFIXES.some((prefix) => check.startsWith(prefix));
}

function decodeSegmentSafely(rawSegment: string): SegmentDecodeResult {
  if (!PERCENT_ENCODED_PATTERN.test(rawSegment)) {
    return {
      value: rawSegment,
      decodePasses: 0,
      hadError: false,
      keptEncodedUnsafe: false,
    };
  }

  let current = rawSegment;
  let decodePasses = 0;

  for (let pass = 0; pass < MAX_DECODE_PASSES; pass++) {
    if (!PERCENT_ENCODED_PATTERN.test(current)) {
      break;
    }

    let next: string;
    try {
      next = decodeURIComponent(current);
    } catch {
      if (pass === 0) {
        return {
          value: rawSegment,
          decodePasses: 0,
          hadError: true,
          keptEncodedUnsafe: false,
        };
      }
      break;
    }

    if (next === current) {
      break;
    }

    if (UNSAFE_DECODED_SEGMENT_PATTERN.test(next)) {
      return {
        value: current,
        decodePasses,
        hadError: false,
        keptEncodedUnsafe: true,
      };
    }

    current = next;
    decodePasses += 1;
  }

  return {
    value: current,
    decodePasses,
    hadError: false,
    keptEncodedUnsafe: false,
  };
}

function decodePathnameSafely(rawPathname: string): {
  pathname: string;
  changed: boolean;
  doubleEncoded: boolean;
  hadError: boolean;
  keptEncodedUnsafe: boolean;
} {
  const parts = rawPathname.split('/');
  let changed = false;
  let doubleEncoded = false;
  let hadError = false;
  let keptEncodedUnsafe = false;

  const decodedParts = parts.map((segment) => {
    const res = decodeSegmentSafely(segment);
    if (res.value !== segment) changed = true;
    if (res.decodePasses >= 2) doubleEncoded = true;
    if (res.hadError) hadError = true;
    if (res.keptEncodedUnsafe) keptEncodedUnsafe = true;
    return res.value;
  });

  return {
    pathname: decodedParts.join('/'),
    changed,
    doubleEncoded,
    hadError,
    keptEncodedUnsafe,
  };
}

function splitPathAndSuffix(rest: string): { rawPathname: string; rawSuffix: string } {
  const suffixIdx = rest.search(/[?#]/);
  if (suffixIdx === -1) {
    return { rawPathname: rest, rawSuffix: '' };
  }
  return {
    rawPathname: rest.slice(0, suffixIdx),
    rawSuffix: rest.slice(suffixIdx),
  };
}

function inspectInternalHref(
  rawHref: string,
  canonicalOrigin: string,
  canonicalHost: string,
): {
  isInternal: boolean;
  skipCheck: boolean;
  nextHref: string;
  pathname: string;
  tags: string[];
  hadError: boolean;
  keptEncodedUnsafe: boolean;
} | null {
  const trimmed = rawHref.trim();
  if (
    !trimmed ||
    trimmed.startsWith('#') ||
    /^(?:mailto|tel|javascript|data):/i.test(trimmed)
  ) {
    return null;
  }

  const allowedHosts = new Set([canonicalHost, `www.${canonicalHost}`]);
  let rawPathname = '';
  let rawSuffix = '';
  let wasRelative = false;
  let wasProtocolNormalized = false;
  let wasHostNormalized = false;

  if (trimmed.startsWith('//')) {
    let parsed: URL;
    try {
      parsed = new URL(`https:${trimmed}`);
    } catch {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    if (!allowedHosts.has(host) || (parsed.port && parsed.port !== '80' && parsed.port !== '443')) {
      return null;
    }
    wasProtocolNormalized = true;
    if (host !== canonicalHost) wasHostNormalized = true;
    const withoutScheme = trimmed.slice(2);
    const pathStart = withoutScheme.search(/[/?#]/);
    const rest = pathStart === -1 ? '/' : withoutScheme.slice(pathStart);
    ({ rawPathname, rawSuffix } = splitPathAndSuffix(rest));
  } else if (trimmed.startsWith('/')) {
    wasRelative = true;
    ({ rawPathname, rawSuffix } = splitPathAndSuffix(trimmed));
  } else if (/^https?:\/\//i.test(trimmed)) {
    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    if (!allowedHosts.has(host) || (parsed.port && parsed.port !== '80' && parsed.port !== '443')) {
      return null;
    }
    if (!/^https:\/\//i.test(trimmed)) wasProtocolNormalized = true;
    if (host !== canonicalHost) wasHostNormalized = true;
    const withoutScheme = trimmed.replace(/^https?:\/\//i, '');
    const pathStart = withoutScheme.search(/[/?#]/);
    const rest = pathStart === -1 ? '' : withoutScheme.slice(pathStart);
    ({ rawPathname, rawSuffix } = splitPathAndSuffix(rest));
  } else {
    return null;
  }

  const decodedCheckPath = safeDecodeUriComponent(rawPathname || '/');
  if (shouldSkipDecodePath(decodedCheckPath)) {
    return {
      isInternal: true,
      skipCheck: true,
      nextHref: rawHref,
      pathname: decodedCheckPath,
      tags: [],
      hadError: false,
      keptEncodedUnsafe: false,
    };
  }

  if (wasRelative && (rawPathname === '/' || rawPathname === '')) {
    return {
      isInternal: true,
      skipCheck: false,
      nextHref: rawHref,
      pathname: '/',
      tags: [],
      hadError: false,
      keptEncodedUnsafe: false,
    };
  }

  const decoded = decodePathnameSafely(rawPathname);
  let normalizedPath = decoded.pathname;
  const tags: string[] = [];

  if (rawHref !== trimmed) tags.push('trimmed');
  if (wasRelative) tags.push('rel-to-abs');
  if (wasProtocolNormalized) tags.push('http-to-https');
  if (wasHostNormalized) tags.push('strip-www');
  if (decoded.changed) tags.push(decoded.doubleEncoded ? 'double-decoded' : 'decoded');

  if (normalizedPath.length > 1 && normalizedPath.endsWith('/')) {
    normalizedPath = normalizedPath.replace(/\/+$/, '') || '/';
    tags.push('strip-trailing-slash');
  }

  if (normalizedPath && !normalizedPath.startsWith('/')) {
    normalizedPath = `/${normalizedPath}`;
  }

  const nextHref = `${canonicalOrigin}${normalizedPath}${rawSuffix}`;

  return {
    isInternal: true,
    skipCheck: false,
    nextHref,
    pathname: normalizedPath || '/',
    tags,
    hadError: decoded.hadError,
    keptEncodedUnsafe: decoded.keptEncodedUnsafe,
  };
}

function resolveRedirectChain(
  startSlug: string,
  postsBySlug: ReadonlyMap<string, PostSnapshot>,
): { finalTarget: string; loop: boolean } {
  const visited = new Set<string>([startSlug]);
  let current = postsBySlug.get(startSlug)?.redirectUrl?.trim() ?? '';

  for (let hop = 0; hop < 10 && current; hop++) {
    if (/^https?:\/\//i.test(current)) {
      return { finalTarget: current, loop: false };
    }
    const clean = safeDecodeUriComponent(current.split('#')[0]?.split('?')[0] ?? '')
      .replace(/^\/+|\/+$/g, '');
    if (visited.has(clean)) {
      return { finalTarget: `/${clean}`, loop: true };
    }
    visited.add(clean);
    const nextPost = postsBySlug.get(clean);
    if (!nextPost?.redirectUrl?.trim()) {
      return { finalTarget: `/${clean}`, loop: false };
    }
    current = nextPost.redirectUrl.trim();
  }

  return { finalTarget: current || `/${startSlug}`, loop: false };
}

function printDiagnosticGroup(title: string, items: readonly DiagnosticItem[]): void {
  if (items.length === 0) return;
  console.log(`\n${title} (${items.length}):`);
  for (const item of items.slice(0, MAX_DIAGNOSTICS)) {
    console.log(`  - [post #${item.postId} /${item.postSlug}] ${item.href} -> ${item.reason}`);
  }
  if (items.length > MAX_DIAGNOSTICS) {
    console.log(`  ... و ${items.length - MAX_DIAGNOSTICS} مورد دیگر`);
  }
}

async function main(): Promise<void> {
  loadLocalEnvFile();
  const { apply, siteUrl } = parseArgs(process.argv.slice(2));
  const databaseUrl = resolveCliDatabaseUrl();
  if (!databaseUrl) {
    console.error('ERROR: NUXT_DATABASE_URL (یا DATABASE_URL) در محیط یا فایل .env تنظیم نشده است.');
    process.exitCode = 1;
    return;
  }

  const parsedSiteUrl = new URL(siteUrl);
  const canonicalOrigin = `https://${parsedSiteUrl.hostname.toLowerCase().replace(/^www\./, '')}`;
  const canonicalHost = parsedSiteUrl.hostname.toLowerCase().replace(/^www\./, '');

  const client = postgres(databaseUrl, { max: 5, connect_timeout: 15 });
  const db = drizzle(client, { schema });

  try {
    console.log(
      `حالت اجرا: ${apply ? 'APPLY (ذخیره در دیتابیس)' : 'DRY-RUN (فقط گزارش، بدون تغییر)'}`,
    );
    console.log(`دامنه هدف: ${canonicalOrigin}`);

    const allPosts = await db
      .select({
        id: schema.posts.id,
        slug: schema.posts.slug,
        status: schema.posts.status,
        redirectUrl: schema.posts.redirectUrl,
        content: schema.posts.content,
      })
      .from(schema.posts);

    const postsBySlug = new Map<string, PostSnapshot>();
    const postsById = new Map<number, PostSnapshot>();
    for (const row of allPosts) {
      const snap: PostSnapshot = {
        id: row.id,
        slug: row.slug,
        status: row.status,
        redirectUrl: row.redirectUrl,
      };
      postsBySlug.set(row.slug, snap);
      postsById.set(row.id, snap);
    }

    const updates: Array<{ id: number; slug: string; nextContent: string; changedLinks: number }> = [];
    const samples: LinkSample[] = [];
    const tagCounts = new Map<string, number>();

    const decodeErrors: DiagnosticItem[] = [];
    const unsafeSkipped: DiagnosticItem[] = [];
    const legacyRedirects: DiagnosticItem[] = [];
    const redirectedTargets: DiagnosticItem[] = [];
    const unpublishedTargets: DiagnosticItem[] = [];
    const notFoundTargets: DiagnosticItem[] = [];
    const safetySkippedPosts: DiagnosticItem[] = [];

    let totalInternalAnchors = 0;
    let totalChangedLinks = 0;

    for (const post of allPosts) {
      if (!post.content || !post.content.toLowerCase().includes('<a')) {
        continue;
      }

      const $ = load(post.content, null, false);
      const anchors = $('a[href]');
      if (anchors.length === 0) {
        continue;
      }

      let postChangedLinks = 0;

      anchors.each((_, el) => {
        const node = $(el);
        const rawHref = node.attr('href');
        if (!rawHref) return;

        const info = inspectInternalHref(rawHref, canonicalOrigin, canonicalHost);
        if (!info) return;

        totalInternalAnchors += 1;

        if (info.hadError) {
          decodeErrors.push({
            postId: post.id,
            postSlug: post.slug,
            href: rawHref,
            reason: 'percent-encoding نامعتبر (URIError)',
          });
        }
        if (info.keptEncodedUnsafe) {
          unsafeSkipped.push({
            postId: post.id,
            postSlug: post.slug,
            href: rawHref,
            reason: 'دارای کاراکتر ناامن انکدشده (فاصله/اسلش/علامت سوال/...)',
          });
        }

        if (!info.skipCheck && info.nextHref !== rawHref) {
          node.attr('href', info.nextHref);
          postChangedLinks += 1;
          totalChangedLinks += 1;

          for (const tag of info.tags) {
            tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
          }

          if (samples.length < MAX_SAMPLES) {
            samples.push({
              postId: post.id,
              from: rawHref,
              to: info.nextHref,
              tags: info.tags,
            });
          }
        }

        if (info.skipCheck) {
          return;
        }

        const checkPath = info.pathname;
        if (STATIC_PUBLIC_PATHS.has(checkPath)) {
          return;
        }

        const legacyTarget = KNOWN_LEGACY_STATIC_REDIRECTS[checkPath];
        if (legacyTarget) {
          legacyRedirects.push({
            postId: post.id,
            postSlug: post.slug,
            href: info.nextHref,
            reason: `ریدایرکت قدیمی به ${canonicalOrigin}${legacyTarget}`,
          });
          return;
        }

        if (checkPath.startsWith('/p/')) {
          const idStr = checkPath.slice(3);
          const idNum = /^\d+$/.test(idStr) ? Number(idStr) : NaN;
          const target = Number.isFinite(idNum) ? postsById.get(idNum) : undefined;
          if (!target) {
            notFoundTargets.push({
              postId: post.id,
              postSlug: post.slug,
              href: info.nextHref,
              reason: 'لینک کوتاه ناموجود (404)',
            });
          } else if (target.redirectUrl?.trim()) {
            const chain = resolveRedirectChain(target.slug, postsBySlug);
            redirectedTargets.push({
              postId: post.id,
              postSlug: post.slug,
              href: info.nextHref,
              reason: chain.loop
                ? `حلقه ریدایرکت در ${chain.finalTarget}`
                : `لینک کوتاه ریدایرکت‌دار به ${chain.finalTarget}`,
            });
          } else if (target.status !== 'published') {
            unpublishedTargets.push({
              postId: post.id,
              postSlug: post.slug,
              href: info.nextHref,
              reason: `لینک کوتاه با وضعیت ${target.status} (404)`,
            });
          }
          return;
        }

        const slugCandidate = checkPath.replace(/^\/+/, '');
        if (!slugCandidate || slugCandidate.includes('/')) {
          return;
        }

        const matchedPost = postsBySlug.get(slugCandidate);
        if (!matchedPost) {
          notFoundTargets.push({
            postId: post.id,
            postSlug: post.slug,
            href: info.nextHref,
            reason: 'اسلاگ در دیتابیس یافت نشد (احتمال 404)',
          });
        } else if (matchedPost.redirectUrl?.trim()) {
          const chain = resolveRedirectChain(matchedPost.slug, postsBySlug);
          redirectedTargets.push({
            postId: post.id,
            postSlug: post.slug,
            href: info.nextHref,
            reason: chain.loop
              ? `حلقه ریدایرکت در ${chain.finalTarget}`
              : `مقاله ریدایرکت‌شده به ${chain.finalTarget}`,
          });
        } else if (matchedPost.status !== 'published') {
          unpublishedTargets.push({
            postId: post.id,
            postSlug: post.slug,
            href: info.nextHref,
            reason: `مقاله با وضعیت ${matchedPost.status} (احتمال 404)`,
          });
        }
      });

      if (postChangedLinks === 0) {
        continue;
      }

      const nextContent = $.html();
      if (!nextContent.trim()) {
        safetySkippedPosts.push({
          postId: post.id,
          postSlug: post.slug,
          href: '-',
          reason: 'خروجی HTML خالی شد (رد شد)',
        });
        continue;
      }

      const nextAnchorCount = $('a[href]').length;
      if (nextAnchorCount !== anchors.length) {
        safetySkippedPosts.push({
          postId: post.id,
          postSlug: post.slug,
          href: '-',
          reason: `تغییر غیرمنتظره تعداد تگ <a> (${anchors.length} -> ${nextAnchorCount})`,
        });
        continue;
      }

      if (hasContentTextChanged(post.content, nextContent)) {
        safetySkippedPosts.push({
          postId: post.id,
          postSlug: post.slug,
          href: '-',
          reason: 'متن خالص مقاله تغییر کرده بود (برای ایمنی رد شد)',
        });
        continue;
      }

      updates.push({
        id: post.id,
        slug: post.slug,
        nextContent,
        changedLinks: postChangedLinks,
      });
    }

    console.log('\n================ خلاصه گزارش ================');
    console.log(`تعداد کل مقالات بررسی‌شده: ${allPosts.length}`);
    console.log(`تعداد کل لینک‌های داخلی <a>: ${totalInternalAnchors}`);
    console.log(`تعداد مقالات نیازمند اصلاح: ${updates.length}`);
    console.log(`تعداد لینک‌های اصلاح‌شده: ${totalChangedLinks}`);

    if (tagCounts.size > 0) {
      console.log('\nتفکیک تغییرات:');
      for (const [tag, count] of tagCounts.entries()) {
        console.log(`  - ${tag}: ${count}`);
      }
    }

    if (samples.length > 0) {
      console.log(`\nنمونه تغییرات (حداکثر ${MAX_SAMPLES} مورد):`);
      for (const sample of samples) {
        console.log(`  [post #${sample.postId}] (${sample.tags.join(', ')})`);
        console.log(`    قبل: ${sample.from}`);
        console.log(`    بعد: ${sample.to}`);
      }
    }

    printDiagnosticGroup('خطاهای decode (URIError)', decodeErrors);
    printDiagnosticGroup('بخش‌های انکدشده ناامن (دست‌نخورده ماند)', unsafeSkipped);
    printDiagnosticGroup('رد شده توسط قفل ایمنی', safetySkippedPosts);
    printDiagnosticGroup('لینک به ریدایرکت‌های استاتیک قدیمی', legacyRedirects);
    printDiagnosticGroup('لینک به مقالات دارای ریدایرکت ۳۰۱', redirectedTargets);
    printDiagnosticGroup('لینک به مقالات آرشیو/پیش‌نویس', unpublishedTargets);
    printDiagnosticGroup('لینک‌های شکسته احتمالی (404)', notFoundTargets);

    if (!apply) {
      console.log('\nDRY-RUN تمام شد. برای اعمال تغییرات با فلگ --apply اجرا کنید.');
      return;
    }

    if (updates.length === 0) {
      console.log('\nهیچ پستی برای به‌روزرسانی وجود ندارد.');
      return;
    }

    await db.transaction(async (tx) => {
      for (const item of updates) {
        await tx
          .update(schema.posts)
          .set({ content: item.nextContent })
          .where(eq(schema.posts.id, item.id));
      }
    });

    console.log(`\nموفق: ${updates.length} مقاله بدون تغییر در updated_at به‌روزرسانی شدند.`);
    console.log('یادآوری: برای اعمال روی صفحات کش‌شده، «پاکسازی کش سایت» را از پنل ادمین اجرا کنید.');
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error('Failed to decode internal links:', error);
  process.exitCode = 1;
});
