import { isBypassedRoutePath, normalizePathname } from '~/core/routeUtils';
import type {
  AnalyticsDevice,
  AnalyticsSource,
  CtaChannel,
  CtaPlacement,
  PageKey,
  StaticPageKey,
} from '~/domain/analytics';

export const STATIC_PAGE_LABELS: Record<StaticPageKey, string> = {
  home: 'صفحه اصلی',
  articles: 'آرشیو مقالات',
  'about-us': 'درباره ما',
  contact: 'تماس با ما',
};

export const CTA_CHANNEL_LABELS: Record<CtaChannel, string> = {
  phone: 'تماس تلفنی',
  eitaa: 'پیام‌رسان ایتا',
  whatsapp: 'واتساپ',
  contact_form: 'فرم درخواست مشاوره',
};

export const CTA_PLACEMENT_LABELS: Record<CtaPlacement, string> = {
  header: 'هدر بالای سایت',
  footer: 'فوتر پایین سایت',
  mobile_drawer: 'منوی موبایل',
  article_cta: 'باکس مشاوره مقاله',
  floating_cta: 'نوار شناور پایین',
  home_hero: 'بخش اول صفحه اصلی',
  home_bottom: 'بخش پایانی صفحه اصلی',
  about_hero: 'بخش اول درباره ما',
  about_cta: 'باکس مشاوره درباره ما',
  contact_page: 'صفحه تماس با ما',
};

export const SOURCE_CHANNEL_LABELS: Record<AnalyticsSource, string> = {
  google: 'جستجوی گوگل',
  social: 'شبکه‌های اجتماعی',
  referral: 'ارجاع سایر سایت‌ها',
  direct: 'ورودی مستقیم',
};

const SEARCH_ENGINE_PATTERN =
  /(?:^|\.)(google|bing|yahoo|duckduckgo|yandex|baidu|ask|ecosia|startpage)\./i;
const SOCIAL_PATTERN =
  /(?:^|\.)(eitaa|t\.me|telegram|instagram|whatsapp|wa\.me|linkedin|twitter|x\.com|facebook|aparat|bale|soroush|rubika|virgool)\b/i;
const MOBILE_UA_PATTERN =
  /mobile|android|iphone|ipad|ipod|blackberry|iemobile|opera mini|windows phone/i;
const BOT_UA_PATTERN =
  /bot|crawler|spider|crawling|slurp|bing|google|baidu|yandex|facebookexternalhit|twitterbot|rogerbot|linkedinbot|embedly|quora\slink\spreview|showyoubot|outbrain|pinterest\/0\.|zeitgeist|vkShare|W3C_Validator|whatsapp|telegrambot|slackbot|discordbot|applebot|ahrefs|semrush|mj12bot|dotbot|bytespider|gptbot|claudebot|oai-searchbot|perplexitybot|ccbot|screaming\s?frog|headlesschrome|playwright|puppeteer|phantomjs|selenium|lighthouse|pagespeed|gtmetrix|pingdom|uptimerobot|curl|wget|python-requests|python-urllib|httpx|axios|go-http-client|node-fetch|undici/i;

>>>>>>>
<<<<<<< SEARCH
export function resolvePublicPageKey(rawPathname: string): PageKey | null {
  let pathname: string;
  try {
    pathname = decodeURIComponent(rawPathname);
  } catch {
    pathname = rawPathname;
  }

  if (pathname.length > 1 && pathname.endsWith('/')) {
    pathname = pathname.slice(0, -1);
  }

  if (
    pathname.startsWith('/admin') ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/api/') ||
    pathname.startsWith('/uploads/') ||
    pathname.startsWith('/p/')
  ) {
    return null;
  }

  if (pathname === '/') return 'home';
  if (pathname === '/articles') return 'articles';
  if (pathname === '/about-us') return 'about-us';
  if (pathname === '/contact') return 'contact';

  const trimmed = pathname.replace(/^\/+/, '');
  if (!trimmed || trimmed.includes('/') || RESERVED_SINGLE_SEGMENTS.has(trimmed)) {
    return null;
  }

  return 'post';
}
=======
export function resolvePublicPageKey(rawPathname: string): PageKey | null {
  const pathname = normalizePathname(rawPathname);
  if (isBypassedRoutePath(pathname)) {
    return null;
  }

  if (pathname === '/') return 'home';
  if (pathname === '/articles') return 'articles';
  if (pathname === '/about-us') return 'about-us';
  if (pathname === '/contact') return 'contact';

  const trimmed = pathname.replace(/^\/+/, '');
  if (!trimmed || trimmed.includes('/')) {
    return null;
  }

  return 'post';
}

export function classifySourceChannel(
  referrerUrl: string | null | undefined,
  utmSource: string | null | undefined,
  currentHost: string | null | undefined,
): AnalyticsSource {
  const cleanUtm = (utmSource ?? '').trim().toLowerCase();
  if (cleanUtm) {
    if (/(google|bing|search|organic)/i.test(cleanUtm)) return 'google';
    if (/(eitaa|telegram|instagram|whatsapp|social|rubika|bale)/i.test(cleanUtm)) return 'social';
  }

  const rawRef = (referrerUrl ?? '').trim();
  if (!rawRef) return 'direct';

  try {
    const refUrl = new URL(rawRef);
    const refHost = refUrl.hostname.toLowerCase();
    const ownHost = (currentHost ?? '').trim().toLowerCase();

    if (ownHost && refHost === ownHost) {
      return 'direct';
    }
    if (SEARCH_ENGINE_PATTERN.test(refHost)) {
      return 'google';
    }
    if (SOCIAL_PATTERN.test(refHost)) {
      return 'social';
    }
    return 'referral';
  } catch {
    return 'direct';
  }
}

export function detectDeviceType(userAgent: string | null | undefined): AnalyticsDevice {
  if (!userAgent) return 'desktop';
  return MOBILE_UA_PATTERN.test(userAgent) ? 'mobile' : 'desktop';
}

export function isKnownBotUserAgent(userAgent: string | null | undefined): boolean {
  const ua = (userAgent ?? '').trim();
  if (!ua) return true;
  return BOT_UA_PATTERN.test(ua);
}

export function isQualifyingEngagedRead(
  engagedSeconds: number,
  scrollDepthPercent: number,
): boolean {
  return engagedSeconds >= 15 || scrollDepthPercent >= 50;
}

export function resolvePublicPageKey(rawPathname: string): PageKey | null {
  let pathname: string;
  try {
    pathname = decodeURIComponent(rawPathname);
  } catch {
    pathname = rawPathname;
  }

  if (pathname.length > 1 && pathname.endsWith('/')) {
    pathname = pathname.slice(0, -1);
  }

  if (
    pathname.startsWith('/admin') ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/api/') ||
    pathname.startsWith('/uploads/') ||
    pathname.startsWith('/p/')
  ) {
    return null;
  }

  if (pathname === '/') return 'home';
  if (pathname === '/articles') return 'articles';
  if (pathname === '/about-us') return 'about-us';
  if (pathname === '/contact') return 'contact';

  const trimmed = pathname.replace(/^\/+/, '');
  if (!trimmed || trimmed.includes('/') || RESERVED_SINGLE_SEGMENTS.has(trimmed)) {
    return null;
  }

  return 'post';
}
