"use client";

import { useActionState } from "react";

import {
  signInWithGithub,
  signInWithMagicLink,
} from "@/app/auth/actions";
import { TrailFormPending } from "@/components/trail-loader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const MAGIC_INITIAL = { error: null as string | null, sent: false };

const OAUTH_INITIAL = { error: null as string | null };

export function LoginForm({
  next,
  errorMessage,
}: {
  next: string;
  errorMessage: string | null;
}) {
  const [github, githubAction, githubPending] = useActionState(
    signInWithGithub,
    OAUTH_INITIAL,
  );
  const [magic, magicAction, magicPending] = useActionState(
    signInWithMagicLink,
    MAGIC_INITIAL,
  );

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6 rounded-xl border p-6">
      <div className="space-y-1.5">
        <h1 className="font-display text-xl font-semibold">Sign in</h1>
        <p className="text-sm text-muted-foreground">
          Save your cart across devices. Checkout is still a demo.
        </p>
      </div>

      {errorMessage !== null && (
        <p className="text-sm text-destructive">{errorMessage}</p>
      )}
      {github.error !== null && (
        <p className="text-sm text-destructive">{github.error}</p>
      )}

      <form action={githubAction}>
        <TrailFormPending />
        <input type="hidden" name="next" value={next} />
        <Button
          type="submit"
          size="lg"
          className="h-11 w-full gap-2"
          disabled={githubPending}
        >
          <GithubMark />
          {githubPending ? "Redirecting…" : "Continue with GitHub"}
        </Button>
      </form>

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>

      {magic.sent ? (
        <p className="text-sm text-muted-foreground">
          Check your inbox for a sign-in link. It expires quickly.
        </p>
      ) : (
        <form action={magicAction} className="space-y-3">
          <TrailFormPending />
          <input type="hidden" name="next" value={next} />
          <div className="space-y-1.5">
            <label htmlFor="email" className="text-sm font-medium">
              Email
            </label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="you@example.com"
              className="h-9"
              aria-invalid={magic.error !== null}
            />
          </div>
          {magic.error !== null && (
            <p className="text-sm text-destructive">{magic.error}</p>
          )}
          <Button
            type="submit"
            variant="outline"
            size="lg"
            className="h-11 w-full"
            disabled={magicPending}
          >
            {magicPending ? "Sending link…" : "Email me a link"}
          </Button>
        </form>
      )}
    </div>
  );
}

function GithubMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 2C6.48 2 2 6.58 2 12.26c0 4.52 2.87 8.35 6.84 9.71.5.1.68-.22.68-.49 0-.24-.01-.87-.01-1.71-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.9 1.57 2.36 1.12 2.94.86.09-.67.35-1.12.63-1.37-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.27 2.75 1.05A9.3 9.3 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.9-1.32 2.74-1.05 2.74-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.81-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.6.69.49A10.03 10.03 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z"
      />
    </svg>
  );
}
