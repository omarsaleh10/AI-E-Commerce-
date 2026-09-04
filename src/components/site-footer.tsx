import Link from "next/link";

import { CATEGORY_LINKS, categoryHref } from "@/lib/nav";
import { GITHUB_URL } from "@/lib/site";

const OMAR_LINKS = [
  { href: GITHUB_URL, label: "GitHub", external: true },
] as const;

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t bg-sand/40">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <p className="font-display text-lg font-semibold">Omar Saleh</p>
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
              A clothing shop you can talk to. Built as a portfolio demo, not a
              real store. Ask the assistant who made this.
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

          <nav className="space-y-3">
            <p className="eyebrow text-muted-foreground">Omar</p>
            <ul className="space-y-2">
              {OMAR_LINKS.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              <li className="text-sm text-muted-foreground">CV, coming soon</li>
            </ul>
          </nav>

          <nav className="space-y-3">
            <p className="eyebrow text-muted-foreground">This demo</p>
            <ul className="space-y-2">
              <li>
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  Source on GitHub
                </a>
              </li>
            </ul>
          </nav>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} Omar Saleh</p>
          <p>Portfolio demo. Nothing here ships.</p>
        </div>
      </div>
    </footer>
  );
}
