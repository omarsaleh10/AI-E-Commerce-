import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { cookies } from "next/headers";

import { getAdminEnv, isAdminConfigured } from "@/lib/env";

/**
 * A single shared password for `/admin`, held in an httpOnly cookie.
 *
 * The cookie carries an HMAC of a fixed label keyed by the password rather than
 * the password itself, which means there is no session table to keep and
 * rotating `ADMIN_PASSWORD` invalidates every outstanding session for free.
 */

const COOKIE_NAME = "trailmark_admin";
const SESSION_LABEL = "admin-session-v1";
const SESSION_MAX_AGE = 60 * 60 * 12;

function tokenFor(password: string): string {
  return createHmac("sha256", password).update(SESSION_LABEL).digest("hex");
}

/** `timingSafeEqual` throws on length mismatch, and a wrong-length token is a
 *  malformed value rather than a near miss, so rejecting it early leaks nothing. */
function tokensMatch(candidate: string, expected: string): boolean {
  if (candidate.length !== expected.length) return false;

  return timingSafeEqual(Buffer.from(candidate), Buffer.from(expected));
}

export async function isSignedIn(): Promise<boolean> {
  if (!isAdminConfigured()) return false;

  const cookie = (await cookies()).get(COOKIE_NAME)?.value;

  if (cookie === undefined) return false;

  return tokensMatch(cookie, tokenFor(getAdminEnv().password));
}

export async function signIn(password: string): Promise<boolean> {
  const expected = getAdminEnv().password;

  // Compared as digests so the check stays constant-time across passwords of
  // different lengths.
  if (!tokensMatch(tokenFor(password), tokenFor(expected))) return false;

  (await cookies()).set(COOKIE_NAME, tokenFor(expected), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });

  return true;
}

export async function signOut(): Promise<void> {
  (await cookies()).delete(COOKIE_NAME);
}

/**
 * Server actions are public endpoints regardless of what rendered the form, so
 * every mutation calls this instead of trusting the page-level gate.
 */
export async function requireAdmin(): Promise<void> {
  if (!(await isSignedIn())) {
    throw new Error("Not signed in to admin.");
  }
}
