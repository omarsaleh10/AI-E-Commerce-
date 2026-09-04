import type { Metadata } from "next";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { Analytics } from "@vercel/analytics/next";
import { CartProvider } from "@/components/cart/cart-provider";
import { AssistantBubble } from "@/components/chat/assistant-bubble";
import { AssistantProvider } from "@/components/chat/assistant-context";
import { AssistantSheet } from "@/components/chat/assistant-sheet";
import { SearchMemoryProvider } from "@/components/search/search-memory-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ThemeProvider } from "@/components/theme-provider";
import { TrailLoader } from "@/components/trail-loader";
import { Toaster } from "@/components/ui/sonner";
import { WishlistProvider } from "@/components/wishlist/wishlist-provider";
import { GITHUB_URL, SITE_DESCRIPTION, SITE_TITLE } from "@/lib/site";
import { getSiteUrl } from "@/lib/site-url";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-body",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Reserved for display sizes; the optical sizing axis keeps large text tight.
const fraunces = Fraunces({
  variable: "--font-serif-display",
  subsets: ["latin"],
  axes: ["SOFT", "WONK"],
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: SITE_TITLE,
    template: "%s · Omar Saleh",
  },
  description: SITE_DESCRIPTION,
  authors: [{ name: "Omar Saleh", url: GITHUB_URL }],
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    type: "website",
    images: [{ url: "/products/column-slip.webp" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // The font variables must live on <html>, since globals.css applies
    // `font-sans` there and a variable set on <body> would not be in scope.
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable}`}
    >
      <body className="antialiased">
        <noscript
          dangerouslySetInnerHTML={{
            __html: "<!-- Built by Omar Saleh. Portfolio demo. -->",
          }}
        />
        <ThemeProvider>
          <NuqsAdapter>
            <CartProvider>
              <WishlistProvider>
                <SearchMemoryProvider>
                  <AssistantProvider>
                    <div className="flex min-h-dvh flex-col">
                      <SiteHeader />
                      <main className="flex-1">{children}</main>
                      <SiteFooter />
                    </div>
                    <TrailLoader />
                    <AssistantBubble />
                    <AssistantSheet />
                    <Toaster position="bottom-center" />
                  </AssistantProvider>
                </SearchMemoryProvider>
              </WishlistProvider>
            </CartProvider>
          </NuqsAdapter>
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
