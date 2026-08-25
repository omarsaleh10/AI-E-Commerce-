import "server-only";
import { z } from "zod";

/**
 * Runtime environment for the Next.js app only.
 *
 * `scripts/seed.ts` deliberately does not import this module: `server-only`
 * throws outside the React Server runtime, and the seed needs the secret key,
 * which must never be reachable from a request path.
 *
 * Supabase and Groq are validated independently so that a missing Groq key
 * still lets the catalogue render, and a missing database still lets the chat
 * answer from the local catalogue.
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
 * secrecy, is what protects the data — but it is still only read server-side
 * here.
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

const groqEnvSchema = z.object({
  GROQ_API_KEY: z.string().min(1, "GROQ_API_KEY is empty"),
  // Groq decommissioned the Llama 3.x chat models; check
  // https://console.groq.com/docs/models for what your key can reach.
  GROQ_MODEL: z.string().min(1).default("openai/gpt-oss-120b"),
});

export type SupabaseEnv = z.infer<typeof supabaseEnvSchema>;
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
const groqEnv = lazy(groqEnvSchema, "Groq");

export const getSupabaseEnv = supabaseEnv.get;
export const isSupabaseConfigured = supabaseEnv.isConfigured;

export const getGroqEnv = groqEnv.get;
export const isGroqConfigured = groqEnv.isConfigured;
