/** Normaliza y valida enlaces de video para recepción / diagnóstico. */

export function normalizeVideoUrl(raw: string): string | null {
  const t = raw.trim();
  if (!t) return null;
  try {
    const u = new URL(t.startsWith('http') ? t : `https://${t}`);
    if (!['http:', 'https:'].includes(u.protocol)) return null;
    return u.toString();
  } catch {
    return null;
  }
}

export function isVideoLink(url: string): boolean {
  return /youtube\.com|youtu\.be|drive\.google|vimeo\.com|facebook\.com|fb\.watch|tiktok\.com/i.test(url);
}
