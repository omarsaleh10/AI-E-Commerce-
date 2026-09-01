import Image from "next/image";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { getShopperProfile } from "@/lib/shopper";
import { getPublicSupabaseEnv } from "@/lib/supabase/public-env";
import { cn } from "@/lib/utils";

export async function AuthStatus() {
  if (getPublicSupabaseEnv() === null) return null;

  const profile = await getShopperProfile();

  if (profile === null) {
    return (
      <Link
        href="/login"
        className={cn(buttonVariants({ variant: "ghost" }), "h-8 px-2.5 text-sm")}
      >
        Sign in
      </Link>
    );
  }

  const name = profile.display_name ?? profile.email ?? "Account";

  return (
    <Link
      href="/account"
      className="flex size-8 items-center justify-center overflow-hidden rounded-full bg-muted"
      aria-label={`Account, ${name}`}
    >
      {profile.avatar_url !== null ? (
        <span className="relative size-8">
          <Image
            src={profile.avatar_url}
            alt=""
            fill
            sizes="32px"
            className="object-cover"
          />
        </span>
      ) : (
        <span className="text-xs font-medium">
          {name.slice(0, 1).toUpperCase()}
        </span>
      )}
    </Link>
  );
}
