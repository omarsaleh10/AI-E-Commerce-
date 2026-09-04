import { ArrowRight, CreditCard, Search, SlidersHorizontal } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { AssistantButton } from "@/components/chat/assistant-trigger";
import { ExampleAskList, HomeHero } from "@/components/home-hero";
import { ProductRail } from "@/components/product-rail";
import { SetupNotice } from "@/components/setup-notice";
import { fallbackHeroPreview } from "@/lib/hero";
import { CATEGORY_LINKS, categoryHref } from "@/lib/nav";
import { fetchProducts } from "@/lib/products";
import { type Product } from "@/lib/types";

/**
 * The landing page prerenders at build time; an hourly revalidation window
 * means catalogue edits show up without a redeploy.
 */
export const revalidate = 3600;

const MIGRATION_STEPS = [
  "In the Supabase dashboard, open SQL Editor and run supabase/01_schema.sql.",
  "Run supabase/02_match_products.sql the same way.",
  "If the table already existed, also run supabase/03_add_dresses.sql.",
  "Run supabase/07_hybrid_search.sql for tagged hybrid search.",
  "Add SUPABASE_SECRET_KEY to .env.local, then run: npm run seed",
] as const;

const PROMISES = [
  {
    icon: Search,
    title: "Search by meaning",
    body: "Ask in your own words. The assistant finds pieces by intent, not keywords.",
  },
  {
    icon: SlidersHorizontal,
    title: "Filters that follow the chat",
    body: "Name a colour or a budget and the shop page updates to match.",
  },
  {
    icon: CreditCard,
    title: "Checkout is a prop",
    body: "The bag works. Payment does not. This is a portfolio demo, not a store.",
  },
] as const;

export default async function Home() {
  let products: Product[] = [];
  let queryError: string | null = null;

  try {
    products = await fetchProducts();
  } catch (error) {
    queryError = error instanceof Error ? error.message : String(error);
  }

  if (queryError !== null) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <SetupNotice
          title="Supabase is connected, but the catalogue table is not ready"
          steps={MIGRATION_STEPS}
          detail={queryError}
        />
      </div>
    );
  }

  const newArrivals = products.slice(0, 4);
  const underHundred = products
    .filter((product) => product.price < 100)
    .slice(0, 4);
  const hero = fallbackHeroPreview(products);

  return (
    <>
      <HomeHero
        initialPick={hero.pick}
        initialAlternatives={hero.alternatives}
      />

      <div className="mx-auto max-w-7xl space-y-20 px-4 py-16 sm:px-6 sm:py-20">
        <section className="space-y-6">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl font-semibold sm:text-3xl">
              Shop by category
            </h2>
            <p className="text-sm text-muted-foreground">
              {CATEGORY_LINKS.length} categories, {products.length} pieces.
              Everyday clothing in one catalogue.
            </p>
          </div>

          <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
            {CATEGORY_LINKS.map((link) => (
              <li key={link.category}>
                <Link
                  href={categoryHref(link.category)}
                  className="group/tile relative block aspect-4/5 overflow-hidden rounded-xl bg-sand sm:aspect-3/2"
                >
                  <Image
                    src={link.image}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 30vw, 45vw"
                    className="object-cover transition-transform duration-500 ease-out group-hover/tile:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4">
                    <div>
                      <p className="font-display text-lg font-semibold text-white">
                        {link.label}
                      </p>
                      <p className="text-xs text-white/75">{link.blurb}</p>
                    </div>
                    <ArrowRight className="size-4 shrink-0 text-white transition-transform group-hover/tile:translate-x-0.5" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <ProductRail
          title="New this season"
          description="The pieces we have been reaching for this season."
          products={newArrivals}
          href="/shop"
        />

        <section className="overflow-hidden rounded-2xl border bg-sand/50">
          <div className="grid gap-8 p-8 sm:p-12 lg:grid-cols-2 lg:items-center">
            <div className="space-y-4">
              <p className="eyebrow text-muted-foreground">
                Search that understands
              </p>
              <h2 className="font-display text-2xl font-semibold sm:text-3xl">
                Describe what you need. See the pieces.
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                The assistant reads meaning rather than matching keywords, so you
                can ask the way you would in a shop. It narrows the catalogue as
                you go.
              </p>
              <AssistantButton className="h-11 px-5 text-sm">
                Try the assistant
              </AssistantButton>
            </div>

            <ExampleAskList />
          </div>
        </section>

        <ProductRail
          title="Under $100"
          description="Everyday layers and small goods that will not eat the week's budget."
          products={underHundred}
          href="/shop?maxPrice=100"
          linkLabel="Shop all under $100"
        />

        <section className="grid gap-8 border-t pt-12 sm:grid-cols-3">
          {PROMISES.map((promise) => (
            <div key={promise.title} className="space-y-2">
              <promise.icon className="size-5 text-primary" />
              <p className="text-sm font-medium">{promise.title}</p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {promise.body}
              </p>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
