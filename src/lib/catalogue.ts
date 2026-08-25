import { type Product } from "@/lib/types";

/**
 * The seed source of truth for `scripts/seed.ts`, and the local fallback the
 * grid renders when Supabase is not configured.
 *
 * Ids are fixed rather than generated so re-running the seed upserts in place
 * instead of duplicating rows. Artwork lives in `public/products` and is
 * generated art, converted to WebP by `scripts/optimize-images.mjs`.
 */
export const CATALOGUE: readonly Product[] = [
  {
    id: "1a2b3c4d-1111-4a1b-8c01-0123456789ab",
    name: "Alpine Shell Jacket",
    description:
      "A three-layer waterproof hardshell with pit zips and a helmet-compatible hood, built for exposed ridgelines in driving rain.",
    price: 189,
    category: "jackets",
    color: "red",
    image_url: "/products/alpine-shell.webp",
  },
  {
    id: "2b3c4d5e-2222-4a2b-8c02-0123456789ac",
    name: "Summit Down Parka",
    description:
      "800-fill responsibly sourced down in a baffled box-wall construction, rated for still air down to minus twenty.",
    price: 329,
    category: "jackets",
    color: "black",
    image_url: "/products/summit-parka.webp",
  },
  {
    id: "3c4d5e6f-3333-4a3b-8c03-0123456789ad",
    name: "Trailhead Rain Jacket",
    description:
      "A packable two-layer rain shell that stuffs into its own chest pocket, ideal for shoulder-season day hikes on a budget.",
    price: 96,
    category: "jackets",
    color: "red",
    image_url: "/products/trailhead-rain.webp",
  },
  {
    id: "d6e7f809-dddd-4adb-8c0d-0123456789b7",
    name: "Cirrus Windbreaker",
    description:
      "An eighty-gram ripstop wind shell that disappears into a hip pocket, cutting cold gusts on ridge traverses without trapping sweat.",
    price: 74,
    category: "jackets",
    color: "yellow",
    image_url: "/products/cirrus-windbreaker.webp",
  },
  {
    id: "f8091a2b-ffff-4afb-8c0f-0123456789b9",
    name: "Basalt Softshell Jacket",
    description:
      "A stretch-woven softshell with a brushed backer that sheds spindrift and breathes hard on steep winter approaches.",
    price: 158,
    category: "jackets",
    color: "grey",
    image_url: "/products/basalt-softshell.webp",
  },
  {
    id: "4d5e6f70-4444-4a4b-8c04-0123456789ae",
    name: "Merino Base Layer Crew",
    description:
      "Featherweight 150gsm merino wool that regulates temperature and resists odour across multi-day trips without washing.",
    price: 78,
    category: "tops",
    color: "grey",
    image_url: "/products/merino-crew.webp",
  },
  {
    id: "5e6f7081-5555-4a5b-8c05-0123456789af",
    name: "Sunfade Cotton Tee",
    description:
      "A relaxed garment-dyed organic cotton tee that softens with every wash, cut for everyday wear around camp or town.",
    price: 32,
    category: "tops",
    color: "white",
    image_url: "/products/sunfade-tee.webp",
  },
  {
    id: "6f708192-6666-4a6b-8c06-0123456789b0",
    name: "Ridge Flannel Shirt",
    description:
      "Brushed midweight cotton flannel with a buttoned chest pocket, warm enough to layer over a base on cold mornings.",
    price: 68,
    category: "tops",
    color: "blue",
    image_url: "/products/ridge-flannel.webp",
  },
  {
    id: "e7f8091a-eeee-4aeb-8c0e-0123456789b8",
    name: "Hearth Fleece Pullover",
    description:
      "A high-loft grid fleece with a deep half zip that dumps heat fast, the classic midlayer for cold belays and camp evenings.",
    price: 89,
    category: "tops",
    color: "burgundy",
    image_url: "/products/hearth-fleece.webp",
  },
  {
    id: "708192a3-7777-4a7b-8c07-0123456789b1",
    name: "Granite Hiking Pant",
    description:
      "Abrasion-resistant stretch nylon with articulated knees and a DWR finish that shrugs off light rain and trail scree.",
    price: 112,
    category: "pants",
    color: "olive",
    image_url: "/products/granite-pant.webp",
  },
  {
    id: "8192a3b4-8888-4a8b-8c08-0123456789b2",
    name: "Canyon Trail Short",
    description:
      "A quick-drying seven-inch short with a mesh liner and zippered valuables pocket for hot desert approaches.",
    price: 54,
    category: "pants",
    color: "tan",
    image_url: "/products/canyon-short.webp",
  },
  {
    id: "92a3b4c5-9999-4a9b-8c09-0123456789b3",
    name: "Bouldering Jogger",
    description:
      "Soft double-knit cotton blend with a gusseted crotch and tapered leg, built for high steps at the climbing gym.",
    price: 84,
    category: "pants",
    color: "black",
    image_url: "/products/bouldering-jogger.webp",
  },
  {
    id: "091a2b3c-0a0a-4b0b-8c10-0123456789ba",
    name: "Dune Convertible Pant",
    description:
      "Zip-off legs turn a lightweight travel trouser into shorts, with a sun-blocking weave for long days on exposed desert trail.",
    price: 98,
    category: "pants",
    color: "khaki",
    image_url: "/products/dune-convertible.webp",
  },
  {
    id: "a3b4c5d6-aaaa-4aab-8c0a-0123456789b4",
    name: "Talus Trail Runner",
    description:
      "An aggressive lugged outsole with a rock plate and drainage ports, tuned for technical descents and creek crossings.",
    price: 145,
    category: "footwear",
    color: "orange",
    image_url: "/products/talus-runner.webp",
  },
  {
    id: "1a2b3c4e-1b1b-4b1b-8c11-0123456789bb",
    name: "Scree Approach Shoe",
    description:
      "A sticky rubber toe rand and flat lacing give confident purchase on slabby fourth-class rock and long talus approaches.",
    price: 128,
    category: "footwear",
    color: "grey",
    image_url: "/products/scree-approach.webp",
  },
  {
    id: "2b3c4d5f-2c2c-4b2b-8c12-0123456789bc",
    name: "Aurora Insulated Bootie",
    description:
      "A synthetic-insulated camp bootie with a grippy sole, keeping toes warm inside the tent on sub-freezing nights.",
    price: 165,
    category: "footwear",
    color: "black",
    image_url: "/products/aurora-bootie.webp",
  },
  {
    id: "b4c5d6e7-bbbb-4abb-8c0b-0123456789b5",
    name: "Backcountry Wool Sock",
    description:
      "Cushioned merino crew sock with a seamless toe and reinforced heel to prevent blisters on long approach days.",
    price: 22,
    category: "accessories",
    color: "navy",
    image_url: "/products/wool-sock.webp",
  },
  {
    id: "3c4d5e60-3d3d-4b3b-8c13-0123456789bd",
    name: "Tundra Beanie",
    description:
      "A double-layer merino beanie that fits under a climbing helmet and stays put in wind without pressure points.",
    price: 28,
    category: "accessories",
    color: "red",
    image_url: "/products/tundra-beanie.webp",
  },
  {
    id: "c5d6e7f8-cccc-4acb-8c0c-0123456789b6",
    name: "Vertex 30L Daypack",
    description:
      "A streamlined thirty-litre pack with a framesheet, hydration sleeve, and ice axe loops for fast alpine days.",
    price: 134,
    category: "gear",
    color: "green",
    image_url: "/products/vertex-daypack.webp",
  },
  {
    id: "4d5e6f71-4e4e-4b4b-8c14-0123456789be",
    name: "Cairn 55L Trek Pack",
    description:
      "A load-hauling fifty-five-litre expedition pack with a transferable hipbelt and rain cover for week-long traverses.",
    price: 219,
    category: "gear",
    color: "blue",
    image_url: "/products/cairn-trek.webp",
  },
];

/** The text that gets embedded, richer than the description alone so that
 *  attribute-flavoured queries ("something warm in red") still match well. */
export function toEmbeddingText(product: Product): string {
  return [
    product.name,
    `Category: ${product.category}.`,
    `Colour: ${product.color}.`,
    product.description,
  ].join(" ");
}
