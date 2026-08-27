import { type Category } from "@/lib/types";

export type CategoryLink = {
  category: Category;
  label: string;
  blurb: string;
  /** A representative shot, reused for the landing page tiles. */
  image: string;
};

/** Display copy for each catalogue category, used by the nav and landing tiles. */
export const CATEGORY_LINKS: readonly CategoryLink[] = [
  {
    category: "jackets",
    label: "Jackets",
    blurb: "Shells, coats and blazers",
    image: "/products/alpine-shell.webp",
  },
  {
    category: "tops",
    label: "Tops",
    blurb: "Tees, shirts and knitwear",
    image: "/products/civic-oxford.webp",
  },
  {
    category: "pants",
    label: "Pants",
    blurb: "Jeans, trousers and shorts",
    image: "/products/selvedge-jean.webp",
  },
  {
    category: "dresses",
    label: "Dresses",
    blurb: "Day, knit and evening",
    image: "/products/column-slip.webp",
  },
  {
    category: "footwear",
    label: "Footwear",
    blurb: "Trail, sneakers and boots",
    image: "/products/pavement-sneaker.webp",
  },
  {
    category: "accessories",
    label: "Accessories",
    blurb: "Bags, belts and scarves",
    image: "/products/crossbody-tote.webp",
  },
  {
    category: "gear",
    label: "Bags",
    blurb: "Daypacks and weekenders",
    image: "/products/overnight-weekender.webp",
  },
];

export function categoryHref(category: Category): string {
  return `/shop?category=${category}`;
}
