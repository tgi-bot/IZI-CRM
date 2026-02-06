/**
 * Normalizes media URL by adding protocol if missing.
 * - data: and blob: URLs are returned as-is
 * - Absolute URLs (https/http) are returned as-is
 * - Protocol-relative URLs (//) get https:
 * - Host/path without protocol gets https://
 */
export function normalizeMediaUrl(url: string | undefined | null): string | undefined {
  if (!url) return undefined;

  if (url.startsWith('data:') || url.startsWith('blob:')) return url;

  if (url.startsWith('https://') || url.startsWith('http://')) return url;

  if (url.startsWith('//')) return `https:${url}`;

  return `https://${url}`;
}
