import { createBrowserClient } from "@supabase/ssr";
import { type SupabaseClient } from "@supabase/supabase-js";

import { getPublicSupabaseEnv } from "@/lib/supabase/public-env";

let browserClient: SupabaseClient | null | undefined;

/**
 * Browser Auth + RLS client. Null when Supabase is not configured.
 * One instance per tab so cart, wishlist, and searches share SIGNED_OUT.
 */
export function createBrowserSupabase(): SupabaseClient | null {
  const env = getPublicSupabaseEnv();
  if (env === null) return null;

  // Never cache a client on the server — it would leak sessions across users.
  if (typeof window === "undefined") {
    return createBrowserClient(env.url, env.key);
  }

  if (browserClient === undefined) {
    browserClient = createBrowserClient(env.url, env.key);
  }

  return browserClient;
}
