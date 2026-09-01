/**
 * Canonical origin for metadata, sitemap, and robots.
 *
 * Set `NEXT_PUBLIC_SITE_URL` at **build** time (it is inlined). On Vercel,
 * preview deployments fall back to `VERCEL_URL` so OG tags are not localhost.
 */
export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit !== undefined && explicit.length > 0) {
    return originOf(explicit);
  }

  const vercelProduction = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProduction !== undefined && vercelProduction.length > 0) {
    return originOf(vercelProduction);
  }

  const vercel = process.env.VERCEL_URL?.trim();
  if (vercel !== undefined && vercel.length > 0) {
    return originOf(vercel);
  }

  return "http://localhost:3000";
}

function originOf(value: string): string {
  const href = value.includes("://") ? value : `https://${value}`;
  return new URL(href).origin;
}
