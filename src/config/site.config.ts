/**
 * Single source of truth for the Safe Era public base URL.
 *
 * Update ONLY this value when migrating to a custom domain.
 * Every public link, QR code payload, membership/certificate verification URL,
 * canonical/OpenGraph tag, robots.txt sitemap URL, and sitemap.xml entry
 * derives from `PUBLIC_BASE_URL`.
 */
export const PUBLIC_BASE_URL = 'https://safe-era2.vercel.app';

/**
 * Bare host derived from `PUBLIC_BASE_URL` (e.g. "safe-era2.vercel.app").
 */
export const PUBLIC_HOST = PUBLIC_BASE_URL.replace(/^https?:\/\//i, '').replace(/\/+$/, '');

/**
 * Builds an absolute public URL from a relative path.
 */
export function buildPublicUrl(path = '/'): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${PUBLIC_BASE_URL}${normalizedPath}`;
}

/**
 * Builds the public verification URL for a membership card / QR code.
 */
export function buildMemberVerifyUrl(memberId?: string | null): string {
  const cleanId = String(memberId ?? '').trim();
  if (!cleanId) {
    return buildPublicUrl('/member');
  }
  return buildPublicUrl(`/member/${encodeURIComponent(cleanId)}`);
}

/**
 * Builds the public verification URL for a certificate / QR code.
 */
export function buildCertificateVerifyUrl(certificateId: string): string {
  const cleanId = String(certificateId ?? '').trim();
  return buildPublicUrl(`/certificate/${encodeURIComponent(cleanId)}`);
}

/**
 * Builds a display-friendly (no protocol) verification URL label.
 */
export function buildPublicDisplayUrl(path = '/'): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${PUBLIC_HOST}${normalizedPath}`;
}
