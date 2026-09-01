import { NextResponse } from "next/server";

import { safeInternalPath } from "@/lib/auth-paths";
import { createServerSupabase } from "@/lib/supabase/server";

export async function GET(request: Request): Promise<NextResponse> {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = safeInternalPath(url.searchParams.get("next"));

  if (code === null) {
    return NextResponse.redirect(new URL("/login?error=missing_code", url.origin));
  }

  const supabase = await createServerSupabase();
  if (supabase === null) {
    return NextResponse.redirect(new URL("/login?error=config", url.origin));
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error !== null) {
    return NextResponse.redirect(new URL("/login?error=exchange", url.origin));
  }

  return NextResponse.redirect(new URL(next, url.origin));
}
