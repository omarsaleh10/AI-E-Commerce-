import { cn } from "@/lib/utils";

/**
 * Three stacked diamonds — a painted trail blaze. CSS-only, so route-level
 * `loading.tsx` files can render it without a client boundary.
 */
export function TrailBlazes({
  className,
  size = "md",
}: {
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const blaze = cn(
    "trail-blaze",
    size === "sm" && "trail-blaze-sm",
    size === "lg" && "trail-blaze-lg",
  );

  return (
    <span
      className={cn(
        "inline-flex items-center",
        size === "sm" && "gap-0.5",
        size === "md" && "gap-1",
        size === "lg" && "gap-1.5",
        className,
      )}
      aria-hidden="true"
    >
      <i className={blaze} />
      <i className={blaze} />
      <i className={blaze} />
    </span>
  );
}
