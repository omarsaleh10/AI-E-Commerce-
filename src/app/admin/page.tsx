import { readdir } from "node:fs/promises";
import path from "node:path";

import { LogOut } from "lucide-react";
import { type Metadata } from "next";

import { signOutAction } from "@/app/admin/actions";
import { AdminLogin } from "@/components/admin/admin-login";
import { ProductForm } from "@/components/admin/product-form";
import { ProductTable } from "@/components/admin/product-table";
import { SetupNotice } from "@/components/setup-notice";
import { TrailFormPending } from "@/components/trail-loader";
import { Button } from "@/components/ui/button";
import { isSignedIn } from "@/lib/admin-auth";
import { listProductsForAdmin } from "@/lib/admin-products";
import { isAdminConfigured } from "@/lib/env";
import { type Product } from "@/lib/types";

/** The embedder downloads its model on the first call in a cold process. */
export const maxDuration = 60;

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

const SETUP_STEPS = [
  "Add SUPABASE_SECRET_KEY to .env.local (Supabase dashboard → Project Settings → API Keys).",
  "Add ADMIN_PASSWORD to .env.local, at least 8 characters.",
  "Restart the dev server so the new variables are picked up.",
] as const;

const IMAGE_EXTENSIONS = new Set([".webp", ".png", ".jpg", ".jpeg", ".avif"]);

/** The form offers the art already on disk, so most products need no URL. */
async function listArtwork(): Promise<string[]> {
  try {
    const directory = path.join(process.cwd(), "public", "products");
    const files = await readdir(directory);

    return files
      .filter((file) => IMAGE_EXTENSIONS.has(path.extname(file).toLowerCase()))
      .sort()
      .map((file) => `/products/${file}`);
  } catch {
    return [];
  }
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">{children}</div>
  );
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!isAdminConfigured()) {
    return (
      <Shell>
        <SetupNotice
          title="The admin page is not configured yet"
          steps={SETUP_STEPS}
          detail="Writing to public.products needs the secret key, which bypasses row level security."
        />
      </Shell>
    );
  }

  if (!(await isSignedIn())) {
    return (
      <Shell>
        <AdminLogin />
      </Shell>
    );
  }

  const { edit } = await searchParams;
  const editId = typeof edit === "string" ? edit : null;

  let products: Product[] = [];
  let loadError: string | null = null;

  try {
    products = await listProductsForAdmin();
  } catch (error) {
    loadError = error instanceof Error ? error.message : String(error);
  }

  // An id that no longer exists (deleted in another tab) falls back to "add".
  const editing = products.find((product) => product.id === editId);
  const artwork = await listArtwork();

  return (
    <Shell>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-semibold">Catalogue</h1>
          <p className="text-sm text-muted-foreground">
            {products.length === 1
              ? "1 product in the database"
              : `${String(products.length)} products in the database`}
          </p>
        </div>

        <form action={signOutAction}>
          <TrailFormPending />
          <Button type="submit" variant="outline" size="lg">
            <LogOut /> Sign out
          </Button>
        </form>
      </header>

      {loadError !== null ? (
        <SetupNotice
          title="Supabase is connected, but the catalogue table is not ready"
          steps={[
            "In the Supabase dashboard, open SQL Editor and run supabase/01_schema.sql.",
            "Run supabase/02_match_products.sql the same way.",
            "If the table already existed, also run supabase/03_add_dresses.sql.",
          ]}
          detail={loadError}
        />
      ) : (
        <div className="space-y-10">
          <ProductForm
            key={editing?.id ?? "new"}
            product={editing}
            artwork={artwork}
          />

          <section className="space-y-3">
            <h2 className="font-display text-xl font-semibold">
              Everything in the store
            </h2>
            <ProductTable products={products} editingId={editing?.id ?? null} />
          </section>
        </div>
      )}
    </Shell>
  );
}
