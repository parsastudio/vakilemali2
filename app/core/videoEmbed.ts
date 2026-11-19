export type VideoEmbedDescriptor =
  | { kind: 'script'; containerId: string; src: string }
  | { kind: 'iframe'; src: string };

const ALLOWED_VIDEO_HOSTS = new Set(['www.aparat.com', 'aparat.com']);

export function parseVideoEmbedDescriptor(rawEmbed: string | null | undefined): VideoEmbedDescriptor | null {
  if (!rawEmbed || !rawEmbed.trim()) {
    return null;
  }

  const scriptMatch = /<script[^>]*\bsrc=["']([^"']+)["'][^>]*>/i.exec(rawEmbed);
  if (scriptMatch && scriptMatch[1]) {
    try {
      const url = new URL(scriptMatch[1]);
      if (url.protocol === 'https:' && ALLOWED_VIDEO_HOSTS.has(url.hostname) && url.pathname.startsWith('/embed/')) {
        const divIdMatch = /<div[^>]*\bid=["']([^"']+)["'][^>]*>/i.exec(rawEmbed);
        const rawId = divIdMatch?.[1] ?? 'aparat-embed';
        const containerId = rawId.replace(/[^a-zA-Z0-9_-]/g, '') || 'aparat-embed';
        return {
          kind: 'script',
          containerId,
          src: url.toString(),
        };
      }
    } catch {
      return null;
    }
  }

  const iframeMatch = /<iframe[^>]*\bsrc=["']([^"']+)["'][^>]*>/i.exec(rawEmbed);
  if (iframeMatch && iframeMatch[1]) {
    try {
      const url = new URL(iframeMatch[1]);
      if (url.protocol === 'https:' && ALLOWED_VIDEO_HOSTS.has(url.hostname)) {
        return {
          kind: 'iframe',
          src: url.toString(),
        };
      }
    } catch {
      return null;
    }
  }

  return null;
}
