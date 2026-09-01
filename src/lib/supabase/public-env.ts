/**
 * Publishable Supabase credentials. Safe to import from Client Components:
 * only NEXT_PUBLIC_ names reach the browser.
 *
 * Returns null when Auth cannot run (catalogue still falls back locally).
 */
export function getPublicSupabaseEnv(): { url: string; key: string } | null {
  // Only NEXT_PUBLIC_ names reach the browser. Auth (header + cart) must
  // agree with that, even when this helper is called from a Server Component.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (url === undefined || url.length === 0 || key === undefined || key.length === 0) {
    return null;
  }

  try {
    new URL(url);
  } catch {
    return null;
  }

  return { url, key };
}
