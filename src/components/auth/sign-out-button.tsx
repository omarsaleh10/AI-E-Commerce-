"use client";

import { useState } from "react";

import { signOutShopper } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { useTrailBusy } from "@/components/trail-loader";
import { createBrowserSupabase } from "@/lib/supabase/browser";

/**
 * Sign out in the browser first so cart/wishlist listeners see SIGNED_OUT,
 * then clear httpOnly cookies on the server and redirect home.
 */
export function SignOutButton() {
  const [pending, setPending] = useState(false);
  useTrailBusy(pending);

  async function handleSignOut(): Promise<void> {
    setPending(true);

    const supabase = createBrowserSupabase();
    if (supabase !== null) {
      await supabase.auth.signOut();
    }

    await signOutShopper();
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      className="w-full"
      disabled={pending}
      onClick={() => void handleSignOut()}
    >
      {pending ? "Signing out…" : "Sign out"}
    </Button>
  );
}
