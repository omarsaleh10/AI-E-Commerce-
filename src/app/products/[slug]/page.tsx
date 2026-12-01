import { RotateCcw, Truck, Wrench } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AddToCartForm } from "@/components/cart/add-to-cart-form";
import { PdpContextBridge } from "@/components/product/pdp-context-bridge";
import { PdpStylist } from "@/components/product/pdp-stylist";
import { ProductGallery } from "@/components/product/product-gallery";
import {
  RelatedProducts,
  RelatedProductsSkeleton,
} from "@/components/product/related-products";
import { WishlistButton } from "@/components/wishlist/wishlist-button";
import { swatchFor } from "@/lib/colors";
import { formatPrice } from "@/lib/format";
import { CATEGORY_LINKS, categoryHref } from "@/lib/nav";
import { findProductBySlug } from "@/lib/products";

const SERVICES = [
  { icon: Truck, label: "Free shipping over $150" },
  { icon: RotateCcw, label: "30-day returns, no questions" },
  { icon: Wrench, label: "Demo store. Nothing actually ships." },
] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await findProductBySlug(slug).catch(() => null);

  if (!product) return { title: "Not found" };

  return {
    title: product.name,
    description: product.description,
    openGraph: {
      title: product.name,
      description: product.description,
      images: [{ url: product.image_url }],
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await findProductBySlug(slug);

  if (!product) notFound();

  const categoryLabel =
    CATEGORY_LINKS.find((link) => link.category === product.category)?.label ??
    product.category;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PdpContextBridge product={product} />

      <nav aria-label="Breadcrumb" className="mb-8 text-xs text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="transition-colors hover:text-foreground">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              href={categoryHref(product.category)}
              className="transition-colors hover:text-foreground"
            >
              {categoryLabel}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-foreground">{product.name}</li>
        </ol>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <ProductGallery name={product.name} imageUrl={product.image_url} />

        <div className="flex flex-col gap-7 lg:py-6">
          <div className="space-y-3">
            <Link
              href={categoryHref(product.category)}
              className="eyebrow text-muted-foreground transition-colors hover:text-foreground"
            >
              {categoryLabel}
            </Link>
            <h1 className="font-display text-3xl font-semibold sm:text-4xl">
              {product.name}
            </h1>
            <p className="font-mono text-2xl tabular-nums">
              {formatPrice(product.price)}
            </p>
          </div>

          <p className="text-[0.95rem] leading-relaxed text-muted-foreground">
            {product.description}
          </p>

          {product.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5" aria-label="Product attributes">
              {product.tags.map((tag) => (
                <Link
                  key={tag}
                  href={`/shop?q=${encodeURIComponent(tag)}`}
                  className="rounded-full border bg-background px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
                >
                  {tag}
                </Link>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className="size-6 rounded-full border"
                style={{ backgroundColor: swatchFor(product.color) }}
                aria-hidden="true"
              />
              <span className="text-sm capitalize">{product.color}</span>
            </div>
            <WishlistButton product={product} />
          </div>

          <AddToCartForm product={product} />

          <ul className="space-y-3 border-t pt-6">
            {SERVICES.map((service) => (
              <li
                key={service.label}
                className="flex items-center gap-2.5 text-sm text-muted-foreground"
              >
                <service.icon className="size-4 shrink-0 text-primary" />
                {service.label}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-16 sm:mt-20">
        <PdpStylist product={product} />
      </div>

      <div className="mt-20 sm:mt-24">
        <Suspense fallback={<RelatedProductsSkeleton />}>
          <RelatedProducts product={product} />
        </Suspense>
      </div>
    </div>
  );
}
