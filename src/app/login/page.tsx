import { type Metadata } from "next";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/auth/login-form";
import { safeInternalPath } from "@/lib/auth-paths";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Sign in",
};

const CALLBACK_ERRORS: Record<string, string> = {
  missing_code: "That sign-in link was incomplete. Try again.",
  config: "Supabase is not configured.",
  exchange: "That sign-in link expired or was already used. Try again.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const next = safeInternalPath(
    typeof params.next === "string" ? params.next : "/",
  );

  const supabase = await createServerSupabase();
  if (supabase === null) {
    return (
      <div className="mx-auto max-w-sm px-4 py-16 text-center">
        <h1 className="font-display text-xl font-semibold">Sign in</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Add the Supabase publishable URL and key to enable shopper accounts.
        </p>
      </div>
    );
  }

  const { data } = await supabase.auth.getClaims();
  if (data?.claims) {
    redirect(next);
  }

  const errorKey = typeof params.error === "string" ? params.error : undefined;
  const errorMessage =
    errorKey === undefined
      ? null
      : (CALLBACK_ERRORS[errorKey] ?? "Sign-in failed. Try again.");

  return (
    <div className="px-4 py-16">
      <LoginForm next={next} errorMessage={errorMessage ?? null} />
    </div>
  );
}
