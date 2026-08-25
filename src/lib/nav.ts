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
    blurb: "Shells, down and softshell",
    image: "/products/alpine-shell.webp",
  },
  {
    category: "tops",
    label: "Layers",
    blurb: "Base layers and midlayers",
    image: "/products/hearth-fleece.webp",
  },
  {
    category: "pants",
    label: "Pants",
    blurb: "Trousers and shorts",
    image: "/products/granite-pant.webp",
  },
  {
    category: "footwear",
    label: "Footwear",
    blurb: "Trail, approach and camp",
    image: "/products/talus-runner.webp",
  },
  {
    category: "accessories",
    label: "Accessories",
    blurb: "Socks and headwear",
    image: "/products/tundra-beanie.webp",
  },
  {
    category: "gear",
    label: "Packs",
    blurb: "Daypacks and expedition",
    image: "/products/vertex-daypack.webp",
  },
];

export function categoryHref(category: Category): string {
  return `/shop?category=${category}`;
}
