/** Same-origin path only — used as the post-login `next` query. */
export function safeInternalPath(value: string | null | undefined): string {
  if (value === undefined || value === null || value.length === 0) {
    return "/";
  }

  if (!value.startsWith("/") || value.startsWith("//") || value.includes("://")) {
    return "/";
  }

  return value;
}
