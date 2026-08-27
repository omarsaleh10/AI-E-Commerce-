import Link from "next/link";

import { CATEGORY_LINKS, categoryHref } from "@/lib/nav";

const HELP_LINKS = [
  "Shipping & returns",
  "Size guide",
  "Repairs",
  "Contact us",
] as const;

const ABOUT_LINKS = [
  "Our materials",
  "Sustainability",
  "Field testing",
  "Stockists",
] as const;

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t bg-sand/40">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <p className="font-display text-lg font-semibold">Trailmark</p>
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
              Outfitters for long days above the treeline, and for the ones that
              never leave town. Built plainly, repaired rather than replaced.
            </p>
          </div>

          <nav className="space-y-3">
            <p className="eyebrow text-muted-foreground">Shop</p>
            <ul className="space-y-2">
              {CATEGORY_LINKS.map((link) => (
                <li key={link.category}>
                  <Link
                    href={categoryHref(link.category)}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="space-y-3">
            <p className="eyebrow text-muted-foreground">Help</p>
            <ul className="space-y-2">
              {HELP_LINKS.map((label) => (
                <li key={label} className="text-sm text-muted-foreground">
                  {label}
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <p className="eyebrow text-muted-foreground">About</p>
            <ul className="space-y-2">
              {ABOUT_LINKS.map((label) => (
                <li key={label} className="text-sm text-muted-foreground">
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} Trailmark Outfitters</p>
          <p>A demo storefront. Nothing here actually ships.</p>
        </div>
      </div>
    </footer>
  );
}
