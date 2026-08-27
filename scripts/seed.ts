import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { z } from "zod";

import { CATALOGUE, toEmbeddingText } from "@/lib/catalogue";
import { EMBEDDING_MODEL, embedAll } from "@/lib/embeddings";

config({ path: ".env.local" });

/**
 * Parsed separately from `src/lib/env.ts`: that module is `server-only` (it
 * throws outside the React Server runtime) and must never see the service-role
 * key, which is required here to write past row level security.
 */
const seedEnvSchema = z.object({
  url: z.url(),
  secretKey: z
    .string()
    .min(1, "set SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY)"),
});

/** Accepts both the new secret-key and the legacy service-role naming. */
function readSeedEnv(): unknown {
  return {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL,
    secretKey:
      process.env.SUPABASE_SECRET_KEY ??
      process.env.SUPABASE_SERVICE_ROLE_KEY,
  };
}

async function main(): Promise<void> {
  const parsedEnv = seedEnvSchema.safeParse(readSeedEnv());

  if (!parsedEnv.success) {
    const details = parsedEnv.error.issues
      .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("\n");
    throw new Error(`Missing seed credentials in .env.local:\n${details}`);
  }

  const supabase = createClient(
    parsedEnv.data.url,
    parsedEnv.data.secretKey,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  console.log(
    `Embedding ${CATALOGUE.length} products with ${EMBEDDING_MODEL}.`,
  );
  console.log("The first run downloads the model (~25MB) and may take a minute.");

  const vectors = await embedAll(CATALOGUE.map(toEmbeddingText));

  if (vectors.length !== CATALOGUE.length) {
    throw new Error(
      `Expected ${CATALOGUE.length} embeddings, received ${vectors.length}.`,
    );
  }

  const rows = CATALOGUE.map((product, index) => {
    const embedding = vectors[index];

    if (!embedding) {
      throw new Error(`No embedding produced for "${product.name}".`);
    }

    return { ...product, embedding };
  });

  console.log(`Upserting ${rows.length} rows into public.products.`);

  const { error: upsertError } = await supabase
    .from("products")
    .upsert(rows, { onConflict: "id" });

  if (upsertError) {
    throw new Error(
      `Upsert failed: ${upsertError.message}. Did you run supabase/01_schema.sql? If dresses fail the category check, run supabase/03_add_dresses.sql and seed again.`,
    );
  }

  const { count, error: countError } = await supabase
    .from("products")
    .select("id", { count: "exact", head: true });

  if (countError) {
    throw new Error(`Verification query failed: ${countError.message}`);
  }

  console.log(`Done. public.products now holds ${count ?? 0} rows.`);
}

main().catch((error: unknown) => {
  console.error(`\nSeed failed.\n${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
