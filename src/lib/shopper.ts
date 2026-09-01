import "server-only";
import { z } from "zod";

import { createServerSupabase } from "@/lib/supabase/server";

export const profileSchema = z.object({
  user_id: z.uuid(),
  email: z.string().nullable(),
  display_name: z.string().nullable(),
  avatar_url: z.string().nullable(),
});

export type ShopperProfile = z.infer<typeof profileSchema>;

export async function getShopperProfile(): Promise<ShopperProfile | null> {
  const supabase = await createServerSupabase();
  if (supabase === null) return null;

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const userId = claims?.sub;
  if (claims === undefined || typeof userId !== "string") return null;

  const email = typeof claims.email === "string" ? claims.email : null;
  const fallback: ShopperProfile = {
    user_id: userId,
    email,
    display_name: email === null ? null : (email.split("@")[0] ?? null),
    avatar_url: null,
  };

  const existing = await supabase
    .from("profiles")
    .select("user_id, email, display_name, avatar_url")
    .eq("user_id", userId)
    .maybeSingle();

  if (existing.error) return fallback;

  if (existing.data !== null) {
    const parsed = profileSchema.safeParse(existing.data);
    if (parsed.success) return parsed.data;
  }

  await supabase.from("profiles").upsert(fallback, { onConflict: "user_id" });

  return fallback;
}
