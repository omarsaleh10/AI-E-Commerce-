import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-5 px-4 py-32 text-center">
      <p className="eyebrow text-muted-foreground">404</p>
      <h1 className="font-display text-3xl font-semibold">
        This page is as fictional as the checkout
      </h1>
      <p className="text-sm leading-relaxed text-muted-foreground">
        It moved, or it never existed. The catalogue is still here. Nothing in
        it actually ships.
      </p>
      <Link href="/shop" className={buttonVariants({ className: "h-11 px-5" })}>
        Back to the shop
      </Link>
    </div>
  );
}
