import "server-only";

import { createServerClient } from "@supabase/ssr";
import { type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

import { getPublicSupabaseEnv } from "@/lib/supabase/public-env";

/**
 * Cookie-bound client for Server Components, actions, and route handlers.
 * Catalogue reads still use `src/lib/supabase.ts` (no session).
 */
export async function createServerSupabase(): Promise<SupabaseClient | null> {
  const env = getPublicSupabaseEnv();
  if (env === null) return null;

  const cookieStore = await cookies();

  return createServerClient(env.url, env.key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Components cannot set cookies; middleware refreshes the session.
        }
      },
    },
  });
}
