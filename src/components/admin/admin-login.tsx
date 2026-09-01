"use client";

import { Lock } from "lucide-react";
import { useActionState } from "react";

import { signInAction, type LoginState } from "@/app/admin/actions";
import { TrailFormPending } from "@/components/trail-loader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const INITIAL: LoginState = { error: null };

export function AdminLogin() {
  const [state, formAction, pending] = useActionState(signInAction, INITIAL);

  return (
    <form
      action={formAction}
      className="mx-auto flex w-full max-w-sm flex-col gap-5 rounded-xl border p-6"
    >
      <TrailFormPending />
      <div className="flex items-center gap-2">
        <Lock className="size-4 text-muted-foreground" />
        <h1 className="font-display text-xl font-semibold">Admin sign in</h1>
      </div>

      <div className="space-y-2">
        <label htmlFor="password" className="text-sm font-medium">
          Password
        </label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          autoFocus
          required
          aria-invalid={state.error !== null}
          aria-describedby={state.error === null ? undefined : "password-error"}
          className="h-9"
        />
        {state.error !== null && (
          <p id="password-error" className="text-sm text-destructive">
            {state.error}
          </p>
        )}
      </div>

      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Checking…" : "Sign in"}
      </Button>

      <p className="text-xs text-muted-foreground">
        Set <code className="font-mono">ADMIN_PASSWORD</code> in{" "}
        <code className="font-mono">.env.local</code> to change this.
      </p>
    </form>
  );
}
