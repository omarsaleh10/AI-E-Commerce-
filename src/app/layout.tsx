import type { Metadata } from "next";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";
import { NuqsAdapter } from "nuqs/adapters/next/app";

import { CartProvider } from "@/components/cart/cart-provider";
import { AssistantProvider } from "@/components/chat/assistant-context";
import { AssistantSheet } from "@/components/chat/assistant-sheet";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";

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
  metadataBase: new URL("http://localhost:3000"),
  title: {
    default: "Trailmark Outfitters — Gear for above the treeline",
    template: "%s · Trailmark Outfitters",
  },
  description:
    "Technical outdoor clothing and packs, with a conversational assistant that searches the catalogue by meaning rather than keywords.",
  openGraph: {
    title: "Trailmark Outfitters",
    description: "Technical outdoor clothing and packs, searchable by meaning.",
    type: "website",
    images: [{ url: "/hero-ridgeline.webp" }],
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
        <ThemeProvider>
          <NuqsAdapter>
            <CartProvider>
              <AssistantProvider>
                <div className="flex min-h-dvh flex-col">
                  <SiteHeader />
                  <main className="flex-1">{children}</main>
                  <SiteFooter />
                </div>
                <AssistantSheet />
                <Toaster position="bottom-center" />
              </AssistantProvider>
            </CartProvider>
          </NuqsAdapter>
        </ThemeProvider>
      </body>
    </html>
  );
}
