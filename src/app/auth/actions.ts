"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { safeInternalPath } from "@/lib/auth-paths";
import { createServerSupabase } from "@/lib/supabase/server";

async function appOrigin(): Promise<string> {
  const requestHeaders = await headers();
  const host =
    requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const proto = requestHeaders.get("x-forwarded-proto") ?? "http";

  if (host === null) return "http://localhost:3000";

  return `${proto}://${host}`;
}

export async function signInWithGithub(
  _previous: { error: string | null },
  formData: FormData,
): Promise<{ error: string | null }> {
  const supabase = await createServerSupabase();
  if (supabase === null) {
    return { error: "Supabase is not configured." };
  }

  const next = safeInternalPath(String(formData.get("next") ?? "/"));
  const origin = await appOrigin();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "github",
    options: {
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
      // GitHub hides emails by default; without this scope the Auth user has no email.
      scopes: "user:email",
    },
  });

  if (error !== null || data.url === null) {
    return { error: error?.message ?? "GitHub sign-in is not available." };
  }

  redirect(data.url);
}

export async function signInWithMagicLink(
  _previous: { error: string | null; sent: boolean },
  formData: FormData,
): Promise<{ error: string | null; sent: boolean }> {
  const supabase = await createServerSupabase();
  if (supabase === null) {
    return { error: "Supabase is not configured.", sent: false };
  }

  const email = String(formData.get("email") ?? "").trim();
  if (!email.includes("@")) {
    return { error: "Enter a valid email address.", sent: false };
  }

  const next = safeInternalPath(String(formData.get("next") ?? "/"));
  const origin = await appOrigin();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error !== null) {
    return { error: error.message, sent: false };
  }

  return { error: null, sent: true };
}

export async function signOutShopper(): Promise<void> {
  const supabase = await createServerSupabase();
  if (supabase !== null) {
    await supabase.auth.signOut();
  }

  redirect("/");
}
