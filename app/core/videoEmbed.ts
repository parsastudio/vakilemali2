export type VideoEmbedDescriptor =
  | { kind: 'script'; containerId: string; src: string }
  | { kind: 'iframe'; src: string };

const ALLOWED_VIDEO_HOSTS = new Set(['www.aparat.com', 'aparat.com']);

function normalizeAparatUrl(rawUrl: string): URL | null {
  try {
    const url = new URL(rawUrl.trim());
    if (!ALLOWED_VIDEO_HOSTS.has(url.hostname)) {
      return null;
    }
    if (url.protocol === 'http:') {
      url.protocol = 'https:';
    }
    if (url.protocol !== 'https:') {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}

export function extractAparatWatchUrl(embedSrc: string): string | null {
  const url = normalizeAparatUrl(embedSrc);
  if (!url) return null;

  const videohashMatch = /\/videohash\/([a-zA-Z0-9]+)/i.exec(url.pathname);
  if (videohashMatch?.[1]) {
    return `https://www.aparat.com/v/${videohashMatch[1]}`;
  }

  const shortEmbedMatch = /^\/embed\/([a-zA-Z0-9]+)/i.exec(url.pathname);
  if (shortEmbedMatch?.[1]) {
    return `https://www.aparat.com/v/${shortEmbedMatch[1]}`;
  }

  return null;
}

export function parseVideoEmbedDescriptor(rawEmbed: string | null | undefined): VideoEmbedDescriptor | null {
  if (!rawEmbed || !rawEmbed.trim()) {
    return null;
  }

  const scriptMatch = /<script[^>]*\bsrc=["']([^"']+)["'][^>]*>/i.exec(rawEmbed);
  if (scriptMatch && scriptMatch[1]) {
    const url = normalizeAparatUrl(scriptMatch[1]);
    if (url && url.pathname.startsWith('/embed/')) {
      const divIdMatch = /<div[^>]*\bid=["']([^"']+)["'][^>]*>/i.exec(rawEmbed);
      const rawId = divIdMatch?.[1] ?? 'aparat-embed';
      const containerId = rawId.replace(/[^a-zA-Z0-9_-]/g, '') || 'aparat-embed';
      return {
        kind: 'script',
        containerId,
        src: url.toString(),
      };
    }
    return null;
  }

  const iframeMatch = /<iframe[^>]*\bsrc=["']([^"']+)["'][^>]*>/i.exec(rawEmbed);
  if (iframeMatch && iframeMatch[1]) {
    const url = normalizeAparatUrl(iframeMatch[1]);
    if (url) {
      return {
        kind: 'iframe',
        src: url.toString(),
      };
    }
    return null;
  }

  return null;
}
