import { Database, TriangleAlert } from "lucide-react";

/**
 * Shown when Supabase is configured but not yet usable, so a missing migration
 * surfaces as actionable instructions rather than a server exception.
 */
export function SetupNotice({
  title,
  steps,
  detail,
}: {
  title: string;
  steps: readonly string[];
  detail?: string;
}) {
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-dashed p-6">
      <div className="flex items-center gap-2">
        <TriangleAlert className="size-4 text-muted-foreground" />
        <h2 className="font-medium">{title}</h2>
      </div>

      <ol className="flex flex-col gap-2 text-sm text-muted-foreground">
        {steps.map((step, index) => (
          <li key={step} className="flex gap-2">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-foreground">
              {index + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>

      {detail !== undefined && (
        <p className="flex items-start gap-2 rounded-lg bg-muted px-3 py-2 font-mono text-xs text-muted-foreground">
          <Database className="mt-0.5 size-3 shrink-0" />
          {detail}
        </p>
      )}
    </div>
  );
}
