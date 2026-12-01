import "server-only";
import { z } from "zod";

/**
 * Runtime environment for the Next.js app only.
 *
 * `scripts/seed.ts` deliberately does not import this module: `server-only`
 * throws outside the React Server runtime, so the seed parses its own copy.
 *
 * Supabase, Groq, and the admin credentials are validated independently so that
 * a missing Groq key still lets the catalogue render, a missing database still
 * lets the chat answer from the local catalogue, and a storefront with no
 * `ADMIN_PASSWORD` simply has no working admin route.
 */

const supabaseEnvSchema = z.object({
  url: z.url(),
  key: z.string().min(1, "Supabase publishable/anon key is empty"),
});

/**
 * Supabase is mid-migration between key systems: older projects issue an anon
 * JWT, newer ones a `sb_publishable_...` key, and the dashboard suggests
 * `NEXT_PUBLIC_` names. All of them are accepted so that whatever the dashboard
 * hands you works without edits.
 *
 * The publishable key is safe to expose by design — row level security, not
 * secrecy, is what protects the data. Catalogue reads still happen server-side.
 * Shopper Auth uses the same key from the browser via `@supabase/ssr`.
 */
function readSupabaseEnv(): unknown {
  return {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL,
    key:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
      process.env.SUPABASE_PUBLISHABLE_KEY ??
      process.env.SUPABASE_ANON_KEY,
  };
}

/**
 * Credentials for `/admin`. The secret key bypasses row level security, which is
 * the only way to write to `public.products`, so it is deliberately grouped with
 * the password that guards the route: without both, admin is unavailable rather
 * than unprotected.
 */
const adminEnvSchema = z.object({
  url: z.url(),
  secretKey: z
    .string()
    .min(1, "set SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY)"),
  password: z
    .string()
    .min(8, "ADMIN_PASSWORD must be at least 8 characters"),
});

function readAdminEnv(): unknown {
  return {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL,
    secretKey:
      process.env.SUPABASE_SECRET_KEY ??
      process.env.SUPABASE_SERVICE_ROLE_KEY,
    password: process.env.ADMIN_PASSWORD,
  };
}

const groqEnvSchema = z.object({
  GROQ_API_KEY: z.string().min(1, "GROQ_API_KEY is empty"),
  // Groq decommissioned the Llama 3.x chat models; check
  // https://console.groq.com/docs/models for what your key can reach.
  GROQ_MODEL: z.string().min(1).default("openai/gpt-oss-120b"),
  GROQ_FALLBACK_MODEL: z.string().min(1).default("openai/gpt-oss-20b"),
});

export type SupabaseEnv = z.infer<typeof supabaseEnvSchema>;
export type AdminEnv = z.infer<typeof adminEnvSchema>;
export type GroqEnv = z.infer<typeof groqEnvSchema>;

function formatIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
    .join("\n");
}

/**
 * Validated lazily rather than at module load so that `next build` and any
 * route that does not touch these services still works without secrets.
 */
function lazy<T>(
  schema: z.ZodType<T>,
  label: string,
  read: () => unknown = () => process.env,
) {
  let cached: T | undefined;

  const get = (): T => {
    if (cached) return cached;

    const parsed = schema.safeParse(read());

    if (!parsed.success) {
      throw new Error(
        `Missing ${label} configuration. Copy .env.example to .env.local and fill in:\n${formatIssues(parsed.error)}`,
      );
    }

    cached = parsed.data;
    return cached;
  };

  const isConfigured = (): boolean =>
    cached !== undefined || schema.safeParse(read()).success;

  return { get, isConfigured };
}

const supabaseEnv = lazy(supabaseEnvSchema, "Supabase", readSupabaseEnv);
const adminEnv = lazy(adminEnvSchema, "admin", readAdminEnv);
const groqEnv = lazy(groqEnvSchema, "Groq");

export const getSupabaseEnv = supabaseEnv.get;
export const isSupabaseConfigured = supabaseEnv.isConfigured;

export const getAdminEnv = adminEnv.get;
export const isAdminConfigured = adminEnv.isConfigured;

export const getGroqEnv = groqEnv.get;
export const isGroqConfigured = groqEnv.isConfigured;
