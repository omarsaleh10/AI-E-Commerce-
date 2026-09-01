import Image from "next/image";
import { type Metadata } from "next";
import { redirect } from "next/navigation";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { SavedSearches } from "@/components/search/saved-searches";
import { getShopperProfile } from "@/lib/shopper";

export const metadata: Metadata = {
  title: "Account",
  robots: { index: false, follow: false },
};

export default async function AccountPage() {
  const profile = await getShopperProfile();
  if (profile === null) {
    redirect("/login?next=/account");
  }

  const name = profile.display_name ?? profile.email ?? "Shopper";

  return (
    <div className="mx-auto max-w-lg space-y-8 px-4 py-16">
      <div className="flex flex-col gap-6 rounded-xl border p-6">
        <div className="flex items-center gap-4">
          {profile.avatar_url !== null ? (
            <span className="relative size-14 overflow-hidden rounded-full bg-sand">
              <Image
                src={profile.avatar_url}
                alt=""
                fill
                sizes="56px"
                className="object-cover"
              />
            </span>
          ) : (
            <span className="flex size-14 items-center justify-center rounded-full bg-muted text-lg font-medium">
              {name.slice(0, 1).toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <h1 className="font-display text-xl font-semibold">{name}</h1>
            {profile.email !== null && (
              <p className="truncate text-sm text-muted-foreground">
                {profile.email}
              </p>
            )}
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          Your cart, saved pieces, and recent searches sync while you are signed
          in. Checkout is still a demo — nothing here actually ships.
        </p>

        <SignOutButton />
      </div>

      <section className="space-y-3">
        <div>
          <h2 className="font-display text-lg font-semibold">Recent searches</h2>
          <p className="text-sm text-muted-foreground">
            Continue a shop search or an assistant question.
          </p>
        </div>
        <SavedSearches />
      </section>
    </div>
  );
}
