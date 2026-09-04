import Link from "next/link";

import { AuthStatus } from "@/components/auth/auth-status";
import { CartSheet } from "@/components/cart/cart-sheet";
import { AssistantIconTrigger } from "@/components/chat/assistant-trigger";
import { MobileNav } from "@/components/mobile-nav";
import { SiteSearch } from "@/components/site-search";
import { ThemeToggle } from "@/components/theme-toggle";
import { WishlistSheet } from "@/components/wishlist/wishlist-sheet";
import { CATEGORY_LINKS, categoryHref } from "@/lib/nav";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
      <p className="border-b bg-muted/60 py-1.5 text-center text-xs text-muted-foreground">
        Made by Omar Saleh &middot; AI e-commerce portfolio demo &middot; Nothing
        here is for sale
      </p>

      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:px-6">
        <MobileNav />

        <Link
          href="/"
          className="font-display shrink-0 text-lg font-semibold tracking-tight sm:text-xl"
        >
          <span className="sm:hidden">Omar</span>
          <span className="hidden sm:inline">Omar Saleh</span>
        </Link>

        <nav className="ml-6 hidden items-center gap-1 xl:flex">
          <Link
            href="/shop"
            className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            All
          </Link>
          {CATEGORY_LINKS.map((link) => (
            <Link
              key={link.category}
              href={categoryHref(link.category)}
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-0.5">
          <SiteSearch />
          <AssistantIconTrigger />
          <ThemeToggle />
          <AuthStatus />
          <WishlistSheet />
          <CartSheet />
        </div>
      </div>
    </header>
  );
}
