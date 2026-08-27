"use client";

import { Streamdown } from "streamdown";

import { cn } from "@/lib/utils";

import "streamdown/styles.css";

export function AssistantMarkdown({
  text,
  isAnimating = false,
  className,
}: {
  text: string;
  isAnimating?: boolean;
  className?: string;
}) {
  return (
    <Streamdown
      animated
      controls={false}
      isAnimating={isAnimating}
      className={cn(
        "text-sm leading-relaxed break-words",
        "[&>:first-child]:mt-0 [&>:last-child]:mb-0",
        "[&_p]:my-2",
        "[&_strong]:font-semibold",
        "[&_em]:italic",
        "[&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground",
        "[&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:marker:text-muted-foreground",
        "[&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:marker:text-muted-foreground",
        "[&_li]:my-0.5",
        "[&_blockquote]:my-2 [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground",
        "[&_code]:rounded-md [&_code]:bg-muted [&_code]:px-1 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.85em]",
        "[&_pre]:my-2 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:p-3",
        "[&_pre_code]:bg-transparent [&_pre_code]:p-0",
        "[&_hr]:my-3 [&_hr]:border-border",
        className,
      )}
    >
      {text}
    </Streamdown>
  );
}
