import { type Product } from "@/lib/types";

/**
 * The seed source of truth for `scripts/seed.ts`, and the local fallback the
 * grid renders when Supabase is not configured.
 *
 * Ids are fixed rather than generated so re-running the seed upserts in place
 * instead of duplicating rows. Artwork lives in `public/products` and is
 * generated art, converted to WebP by `scripts/optimize-images.mjs`.
 */
export const CATALOGUE_ROWS = [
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
  {
    id: "5a1b2c3d-a001-4c01-8d01-0123456789c1",
    name: "Harbour Trench Coat",
    description:
      "A double-breasted cotton gabardine trench with a gun flap and storm belt, cut to wear over a suit or a sweater on wet city mornings.",
    price: 248,
    category: "jackets",
    color: "khaki",
    image_url: "/products/harbour-trench.webp",
  },
  {
    id: "5a1b2c3d-a002-4c01-8d01-0123456789c2",
    name: "Nightshift Wool Blazer",
    description:
      "An unstructured two-button blazer in midweight Italian wool, soft enough for all day at a desk and sharp enough for dinner after.",
    price: 268,
    category: "jackets",
    color: "navy",
    image_url: "/products/nightshift-blazer.webp",
  },
  {
    id: "5a1b2c3d-a003-4c01-8d01-0123456789c3",
    name: "Rivet Denim Jacket",
    description:
      "A classic trucker in fourteen-ounce indigo denim with copper rivets, meant to fade at the elbows and last a decade of weekends.",
    price: 148,
    category: "jackets",
    color: "indigo",
    image_url: "/products/rivet-denim.webp",
  },
  {
    id: "5a1b2c3d-a004-4c01-8d01-0123456789c4",
    name: "Courier Leather Jacket",
    description:
      "A slim racer in vegetable-tanned lambskin with a satin lining, the kind of black jacket that works over a tee or under a wool coat.",
    price: 420,
    category: "jackets",
    color: "black",
    image_url: "/products/courier-leather.webp",
  },
  {
    id: "5a1b2c3d-a005-4c01-8d01-0123456789c5",
    name: "Civic Oxford Shirt",
    description:
      "A button-down oxford in two-ply cotton with a gently curved hem, equally at home untucked on Friday or under a blazer on Monday.",
    price: 88,
    category: "tops",
    color: "white",
    image_url: "/products/civic-oxford.webp",
  },
  {
    id: "5a1b2c3d-a006-4c01-8d01-0123456789c6",
    name: "Loom Cashmere Crew",
    description:
      "A twelve-gauge cashmere crewneck with a clean rib at the cuff, light enough for the office and warm enough for a cold evening walk.",
    price: 198,
    category: "tops",
    color: "cream",
    image_url: "/products/loom-cashmere.webp",
  },
  {
    id: "5a1b2c3d-a007-4c01-8d01-0123456789c7",
    name: "Metro Heavy Hoodie",
    description:
      "A four-hundred-gram brushed fleece hoodie with a double-layer hood and kangaroo pocket, cut relaxed for commuting and weekends.",
    price: 92,
    category: "tops",
    color: "grey",
    image_url: "/products/metro-hoodie.webp",
  },
  {
    id: "5a1b2c3d-a008-4c01-8d01-0123456789c8",
    name: "Sable Silk Blouse",
    description:
      "A fluid silk blouse with a concealed placket and softly gathered cuffs, made to tuck into trousers or fall over a slip skirt.",
    price: 164,
    category: "tops",
    color: "burgundy",
    image_url: "/products/sable-blouse.webp",
  },
  {
    id: "5a1b2c3d-a009-4c01-8d01-0123456789c9",
    name: "Court Pique Polo",
    description:
      "A cotton pique polo with a three-button placket and a slightly longer back hem, for warm days when a shirt is too much.",
    price: 64,
    category: "tops",
    color: "green",
    image_url: "/products/court-polo.webp",
  },
  {
    id: "5a1b2c3d-a00a-4c01-8d01-0123456789ca",
    name: "Selvedge Straight Jean",
    description:
      "A straight-leg jean in fourteen-ounce Japanese selvedge denim, with a clean hem and a rise that sits at the natural waist.",
    price: 168,
    category: "pants",
    color: "indigo",
    image_url: "/products/selvedge-jean.webp",
  },
  {
    id: "5a1b2c3d-a00b-4c01-8d01-0123456789cb",
    name: "Studio Cotton Chino",
    description:
      "A tapered chino in garment-dyed stretch cotton, the everyday trouser for travel days, offices, and dinners that do not need a suit.",
    price: 98,
    category: "pants",
    color: "khaki",
    image_url: "/products/studio-chino.webp",
  },
  {
    id: "5a1b2c3d-a00c-4c01-8d01-0123456789cc",
    name: "Pressed Wool Trouser",
    description:
      "A flat-front trouser in Super 120s wool with a crease that holds, cut to pair with the Nightshift blazer or a knit and loafers.",
    price: 188,
    category: "pants",
    color: "charcoal",
    image_url: "/products/pressed-trouser.webp",
  },
  {
    id: "5a1b2c3d-a00d-4c01-8d01-0123456789cd",
    name: "Solace Linen Wide Leg",
    description:
      "A wide-leg linen trouser with a paper-bag waist and side pockets, cut for hot afternoons when nothing synthetic feels right.",
    price: 118,
    category: "pants",
    color: "cream",
    image_url: "/products/solace-linen.webp",
  },
  {
    id: "5a1b2c3d-a00e-4c01-8d01-0123456789ce",
    name: "Column Slip Dress",
    description:
      "A bias-cut slip in heavy sandwash silk that skims the body, long enough for dinner and simple enough to layer under a blazer.",
    price: 186,
    category: "dresses",
    color: "black",
    image_url: "/products/column-slip.webp",
  },
  {
    id: "5a1b2c3d-a00f-4c01-8d01-0123456789cf",
    name: "Meadow Wrap Dress",
    description:
      "A midi wrap in washed viscose with a self-tie waist, easy to pack and easy to dress up with a belt or down with sandals.",
    price: 142,
    category: "dresses",
    color: "olive",
    image_url: "/products/meadow-wrap.webp",
  },
  {
    id: "5a1b2c3d-a010-4c01-8d01-0123456789d0",
    name: "Gallery Shirt Dress",
    description:
      "A long-sleeve shirt dress in crisp cotton poplin with a removable belt, the one-piece answer to a gallery opening or a long lunch.",
    price: 154,
    category: "dresses",
    color: "blue",
    image_url: "/products/gallery-shirt-dress.webp",
  },
  {
    id: "5a1b2c3d-a011-4c01-8d01-0123456789d1",
    name: "After Hours Knit Dress",
    description:
      "A fitted midi in fine merino rib that stretches and recovers, warm enough for autumn evenings without a coat indoors.",
    price: 158,
    category: "dresses",
    color: "burgundy",
    image_url: "/products/after-hours-knit.webp",
  },
  {
    id: "5a1b2c3d-a012-4c01-8d01-0123456789d2",
    name: "Pavement Leather Sneaker",
    description:
      "A low-top in tumbled calfskin with a gum sole and removable insole, the city sneaker that still looks right with chinos.",
    price: 178,
    category: "footwear",
    color: "white",
    image_url: "/products/pavement-sneaker.webp",
  },
  {
    id: "5a1b2c3d-a013-4c01-8d01-0123456789d3",
    name: "Quay Chelsea Boot",
    description:
      "A pull-on Chelsea in burnished calf with elastic gussets and a stacked heel, equally at home with jeans or a wool trouser.",
    price: 248,
    category: "footwear",
    color: "black",
    image_url: "/products/quay-chelsea.webp",
  },
  {
    id: "5a1b2c3d-a014-4c01-8d01-0123456789d4",
    name: "Ledger Penny Loafer",
    description:
      "A hand-stitched penny loafer in tan leather with a leather sole, broken in by the second week and ready for years of office floors.",
    price: 226,
    category: "footwear",
    color: "tan",
    image_url: "/products/ledger-loafer.webp",
  },
  {
    id: "5a1b2c3d-a015-4c01-8d01-0123456789d5",
    name: "Plaza Ballet Flat",
    description:
      "A squared-toe ballet flat in buttery nappa with a cushioned footbed, made for days when heels are a rumour and walking is the plan.",
    price: 138,
    category: "footwear",
    color: "black",
    image_url: "/products/plaza-flat.webp",
  },
  {
    id: "5a1b2c3d-a016-4c01-8d01-0123456789d6",
    name: "Crossbody Leather Tote",
    description:
      "A structured tote in vegetable-tanned leather with a detachable strap and a laptop sleeve, sized for a workday that turns into dinner.",
    price: 214,
    category: "accessories",
    color: "tan",
    image_url: "/products/crossbody-tote.webp",
  },
  {
    id: "5a1b2c3d-a017-4c01-8d01-0123456789d7",
    name: "Narrow Italian Belt",
    description:
      "A thirty-millimetre belt in bridle leather with a brushed silver buckle, cut long enough to wear with high-rise jeans or a dress.",
    price: 78,
    category: "accessories",
    color: "black",
    image_url: "/products/narrow-belt.webp",
  },
  {
    id: "5a1b2c3d-a018-4c01-8d01-0123456789d8",
    name: "Meridian Wool Scarf",
    description:
      "A generous merino-and-cashmere scarf with fringed ends, light enough for a blazer and warm enough to wrap twice on a windy platform.",
    price: 86,
    category: "accessories",
    color: "rust",
    image_url: "/products/meridian-scarf.webp",
  },
  {
    id: "5a1b2c3d-a019-4c01-8d01-0123456789d9",
    name: "Overnight Canvas Weekender",
    description:
      "A forty-litre canvas weekender with leather handles and a shoe compartment, for two-night trips that do not deserve a rolling bag.",
    price: 176,
    category: "gear",
    color: "olive",
    image_url: "/products/overnight-weekender.webp",
  },
  {
    id: "5a1b2c3d-b001-4c01-8d01-0123456789e1",
    name: "Atelier Double-Breasted Overcoat",
    description:
      "A sweeping double-breasted coat tailored in heavy double-faced Italian wool, featuring horn buttons, relaxed shoulders, and deep welt pockets that layer effortlessly over knitwear.",
    price: 380,
    category: "jackets",
    color: "camel",
    image_url: "/products/atelier-overcoat.webp",
  },
  {
    id: "5a1b2c3d-b002-4c01-8d01-0123456789e2",
    name: "Merino Ribbed Turtleneck",
    description:
      "Spun from extra-fine 19.5-micron merino wool in a dense rib knit that holds its shape, providing lightweight warmth under a tailored blazer or trench.",
    price: 120,
    category: "tops",
    color: "charcoal",
    image_url: "/products/ribbed-turtleneck.webp",
  },
  {
    id: "5a1b2c3d-b003-4c01-8d01-0123456789e3",
    name: "Pleated Wide-Leg Wool Trouser",
    description:
      "High-rise trousers with double forward pleats and a generous drape through the leg, cut from wrinkle-resistant tropical wool with side adjusters.",
    price: 195,
    category: "pants",
    color: "navy",
    image_url: "/products/pleated-trouser-navy.webp",
  },
  {
    id: "5a1b2c3d-b004-4c01-8d01-0123456789e4",
    name: "Velvet Slip Midi Dress",
    description:
      "A bias-cut evening dress in lustrous silk-blend velvet with delicate spaghetti straps and a soft scoop neck, crafted for autumn dinners and gallery openings.",
    price: 210,
    category: "dresses",
    color: "burgundy",
    image_url: "/products/velvet-slip-dress.webp",
  },
  {
    id: "5a1b2c3d-b005-4c01-8d01-0123456789e5",
    name: "Lug-Sole Calfskin Derby",
    description:
      "Full-grain French calfskin with a storm welt and lightweight Vibram lug sole, combining traditional bench-made polish with weather-ready grip.",
    price: 225,
    category: "footwear",
    color: "black",
    image_url: "/products/lug-derby.webp",
  },
  {
    id: "5a1b2c3d-b006-4c01-8d01-0123456789e6",
    name: "Waxed Cotton Barn Jacket",
    description:
      "Ten-ounce weather-resistant waxed canvas with a soft corduroy collar, storm flap brass zip, and flannel-lined handwarmer pockets that age with character.",
    price: 265,
    category: "jackets",
    color: "olive",
    image_url: "/products/waxed-barn-jacket.webp",
  },
  {
    id: "5a1b2c3d-b007-4c01-8d01-0123456789e7",
    name: "Japanese Chambray Workshirt",
    description:
      "Selvedge cotton chambray with triple-needle chainstitch construction and cat-eye pearl buttons, soft-washed for an authentic broken-in drape.",
    price: 98,
    category: "tops",
    color: "blue",
    image_url: "/products/chambray-workshirt.webp",
  },
  {
    id: "5a1b2c3d-b008-4c01-8d01-0123456789e8",
    name: "Ecru Selvedge Denim Pant",
    description:
      "Thirteen-ounce unbleached selvedge denim woven on vintage shuttle looms, offering an architectural straight cut with subtle natural cotton-fleck texture.",
    price: 175,
    category: "pants",
    color: "cream",
    image_url: "/products/ecru-selvedge-jean.webp",
  },
  {
    id: "5a1b2c3d-b009-4c01-8d01-0123456789e9",
    name: "Storm Commuter Roll-Top Pack",
    description:
      "Welded waterproof TPU roll-top pack with a magnetic Fidlock buckle, padded 16-inch laptop sleeve, and reflective lash points for rainy bike commutes.",
    price: 155,
    category: "gear",
    color: "black",
    image_url: "/products/commuter-rolltop.webp",
  },
  {
    id: "5a1b2c3d-b010-4c01-8d01-0123456789ea",
    name: "Waxed Canvas Field Cap",
    description:
      "Low-profile six-panel cap in water-shedding dry waxed canvas with an adjustable bridle leather strap and brass buckle.",
    price: 42,
    category: "accessories",
    color: "brown",
    image_url: "/products/waxed-field-cap.webp",
  },
  {
    id: "5a1b2c3d-b011-4c01-8d01-0123456789eb",
    name: "Linen Camp-Collar Shirt",
    description:
      "Airy French flax linen with a convertible Cuban collar and mother-of-pearl buttons, designed for humid city walks and coastal getaways.",
    price: 85,
    category: "tops",
    color: "sand",
    image_url: "/products/linen-camp-shirt.webp",
  },
  {
    id: "5a1b2c3d-b012-4c01-8d01-0123456789ec",
    name: "Tiered Linen Sundress",
    description:
      "A breezy A-line silhouette with tiered gathered panels, deep side pockets, and an adjustable tie back in pure washed linen.",
    price: 160,
    category: "dresses",
    color: "white",
    image_url: "/products/tiered-linen-dress.webp",
  },
  {
    id: "5a1b2c3d-b013-4c01-8d01-0123456789ed",
    name: "Drawstring Linen Trouser",
    description:
      "Relaxed-fit linen pant featuring an elasticated drawstring waistband and tailored front crease, merging loungewear comfort with smart lines.",
    price: 115,
    category: "pants",
    color: "olive",
    image_url: "/products/drawstring-linen-pant.webp",
  },
  {
    id: "5a1b2c3d-b014-4c01-8d01-0123456789ee",
    name: "Woven Raffia Market Tote",
    description:
      "Hand-woven natural raffia tote bag trimmed with vegetable-tanned bridle leather handles, spacious enough for beach towels or farmers' market hauls.",
    price: 95,
    category: "accessories",
    color: "tan",
    image_url: "/products/raffia-market-tote.webp",
  },
  {
    id: "5a1b2c3d-b015-4c01-8d01-0123456789ef",
    name: "Minimalist Canvas Deck Sneaker",
    description:
      "Vulcanized organic canvas low-top sneaker with an OrthoLite cushioned footbed and siped rubber outsole for non-slip summer strolls.",
    price: 90,
    category: "footwear",
    color: "white",
    image_url: "/products/canvas-deck-sneaker.webp",
  },
];

/** Intent tokens stored on the row and baked into the embedding text. */
const PRODUCT_TAGS: Record<string, readonly string[]> = {
  "1a2b3c4d-1111-4a1b-8c01-0123456789ab": [
    "rain",
    "waterproof",
    "trail",
    "cold",
  ],
  "2b3c4d5e-2222-4a2b-8c02-0123456789ac": ["cold", "winter", "insulated"],
  "3c4d5e6f-3333-4a3b-8c03-0123456789ad": [
    "rain",
    "waterproof",
    "packable",
    "budget",
  ],
  "d6e7f809-dddd-4adb-8c0d-0123456789b7": ["packable", "trail", "heat"],
  "f8091a2b-ffff-4afb-8c0f-0123456789b9": ["trail", "cold", "softshell"],
  "4d5e6f70-4444-4a4b-8c04-0123456789ae": ["wool", "merino", "layer", "cold"],
  "5e6f7081-5555-4a5b-8c05-0123456789af": ["cotton", "casual", "everyday"],
  "6f708192-6666-4a6b-8c06-0123456789b0": ["casual", "weekend", "cotton"],
  "e7f8091a-eeee-4aeb-8c0e-0123456789b8": ["cold", "casual", "fleece"],
  "708192a3-7777-4a7b-8c07-0123456789b1": ["trail", "hike", "pants"],
  "8192a3b4-8888-4a8b-8c08-0123456789b2": ["heat", "trail", "shorts"],
  "92a3b4c5-9999-4a9b-8c09-0123456789b3": ["casual", "gym", "stretch"],
  "091a2b3c-0a0a-4b0b-8c10-0123456789ba": ["heat", "trail", "travel"],
  "a3b4c5d6-aaaa-4aab-8c0a-0123456789b4": ["trail", "run", "sneakers"],
  "1a2b3c4e-1b1b-4b1b-8c11-0123456789bb": ["trail", "hike", "approach"],
  "2b3c4d5f-2c2c-4b2b-8c12-0123456789bc": ["cold", "winter", "insulated"],
  "b4c5d6e7-bbbb-4abb-8c0b-0123456789b5": ["wool", "cold", "socks"],
  "3c4d5e60-3d3d-4b3b-8c13-0123456789bd": ["cold", "wool", "beanie"],
  "c5d6e7f8-cccc-4acb-8c0c-0123456789b6": ["trail", "daypack", "commute"],
  "4d5e6f71-4e4e-4b4b-8c14-0123456789be": ["trail", "travel", "pack"],
  "5a1b2c3d-a001-4c01-8d01-0123456789c1": [
    "rain",
    "office",
    "city",
    "tailored",
  ],
  "5a1b2c3d-a002-4c01-8d01-0123456789c2": [
    "office",
    "evening",
    "wool",
    "tailored",
  ],
  "5a1b2c3d-a003-4c01-8d01-0123456789c3": ["casual", "weekend", "denim"],
  "5a1b2c3d-a004-4c01-8d01-0123456789c4": ["leather", "evening", "black"],
  "5a1b2c3d-a005-4c01-8d01-0123456789c5": [
    "office",
    "cotton",
    "shirt",
    "everyday",
  ],
  "5a1b2c3d-a006-4c01-8d01-0123456789c6": ["office", "cold", "wool", "cashmere"],
  "5a1b2c3d-a007-4c01-8d01-0123456789c7": ["casual", "commute", "weekend"],
  "5a1b2c3d-a008-4c01-8d01-0123456789c8": ["silk", "evening", "office"],
  "5a1b2c3d-a009-4c01-8d01-0123456789c9": ["heat", "casual", "cotton"],
  "5a1b2c3d-a00a-4c01-8d01-0123456789ca": ["denim", "casual", "everyday"],
  "5a1b2c3d-a00b-4c01-8d01-0123456789cb": [
    "office",
    "travel",
    "everyday",
    "cotton",
  ],
  "5a1b2c3d-a00c-4c01-8d01-0123456789cc": [
    "office",
    "tailored",
    "wool",
    "evening",
  ],
  "5a1b2c3d-a00d-4c01-8d01-0123456789cd": ["heat", "linen", "casual"],
  "5a1b2c3d-a00e-4c01-8d01-0123456789ce": [
    "evening",
    "dinner",
    "silk",
    "black",
  ],
  "5a1b2c3d-a00f-4c01-8d01-0123456789cf": ["casual", "travel", "weekend"],
  "5a1b2c3d-a010-4c01-8d01-0123456789d0": ["office", "day", "cotton"],
  "5a1b2c3d-a011-4c01-8d01-0123456789d1": ["evening", "wool", "cold"],
  "5a1b2c3d-a012-4c01-8d01-0123456789d2": [
    "sneakers",
    "city",
    "leather",
    "everyday",
  ],
  "5a1b2c3d-a013-4c01-8d01-0123456789d3": ["leather", "office", "evening"],
  "5a1b2c3d-a014-4c01-8d01-0123456789d4": ["office", "leather", "tailored"],
  "5a1b2c3d-a015-4c01-8d01-0123456789d5": ["casual", "city", "walking"],
  "5a1b2c3d-a016-4c01-8d01-0123456789d6": ["office", "leather", "work", "bag"],
  "5a1b2c3d-a017-4c01-8d01-0123456789d7": ["leather", "everyday"],
  "5a1b2c3d-a018-4c01-8d01-0123456789d8": ["wool", "cold", "office"],
  "5a1b2c3d-a019-4c01-8d01-0123456789d9": ["travel", "canvas", "weekend"],
  "5a1b2c3d-b001-4c01-8d01-0123456789e1": [
    "office",
    "wool",
    "cold",
    "tailored",
    "evening",
  ],
  "5a1b2c3d-b002-4c01-8d01-0123456789e2": [
    "office",
    "wool",
    "cold",
    "merino",
  ],
  "5a1b2c3d-b003-4c01-8d01-0123456789e3": [
    "office",
    "tailored",
    "wool",
    "evening",
  ],
  "5a1b2c3d-b004-4c01-8d01-0123456789e4": [
    "evening",
    "dinner",
    "formal",
    "wedding",
  ],
  "5a1b2c3d-b005-4c01-8d01-0123456789e5": [
    "leather",
    "office",
    "evening",
    "city",
  ],
  "5a1b2c3d-b006-4c01-8d01-0123456789e6": [
    "rain",
    "waterproof",
    "heritage",
    "outdoor",
  ],
  "5a1b2c3d-b007-4c01-8d01-0123456789e7": [
    "casual",
    "cotton",
    "work",
    "everyday",
  ],
  "5a1b2c3d-b008-4c01-8d01-0123456789e8": [
    "denim",
    "casual",
    "everyday",
    "summer",
  ],
  "5a1b2c3d-b009-4c01-8d01-0123456789e9": [
    "rain",
    "waterproof",
    "commute",
    "bag",
  ],
  "5a1b2c3d-b010-4c01-8d01-0123456789ea": [
    "rain",
    "casual",
    "outdoor",
  ],
  "5a1b2c3d-b011-4c01-8d01-0123456789eb": [
    "heat",
    "summer",
    "linen",
    "casual",
  ],
  "5a1b2c3d-b012-4c01-8d01-0123456789ec": [
    "heat",
    "summer",
    "linen",
    "casual",
  ],
  "5a1b2c3d-b013-4c01-8d01-0123456789ed": [
    "heat",
    "summer",
    "linen",
    "casual",
  ],
  "5a1b2c3d-b014-4c01-8d01-0123456789ee": [
    "summer",
    "bag",
    "tote",
    "casual",
  ],
  "5a1b2c3d-b015-4c01-8d01-0123456789ef": [
    "sneakers",
    "summer",
    "canvas",
    "walking",
  ],
};

export const CATALOGUE: readonly Product[] = CATALOGUE_ROWS.map((row) => ({
  ...row,
  category: row.category as Product["category"],
  tags: [...(PRODUCT_TAGS[row.id] ?? [])],
}));

/** The text that gets embedded, richer than the description alone so that
 *  attribute-flavoured queries ("something warm in red") still match well. */
export function toEmbeddingText(
  product: Pick<Product, "name" | "description" | "category" | "color"> & {
    tags?: readonly string[];
  },
): string {
  const tags = product.tags ?? [];
  return [
    product.name,
    `Category: ${product.category}.`,
    `Colour: ${product.color}.`,
    tags.length > 0 ? `Tags: ${tags.join(", ")}.` : null,
    product.description,
  ]
    .filter((part) => part !== null)
    .join(" ");
}
