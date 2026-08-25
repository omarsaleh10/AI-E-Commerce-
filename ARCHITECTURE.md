# Trailmark Outfitters — Full Project Description

A complete architectural handoff for this codebase. Written to be read start to
finish by someone (or something) with no prior context.

---

## 1. What this project is

A single-brand e-commerce storefront for a fictional outdoor gear company,
"Trailmark Outfitters", whose distinguishing feature is a **conversational
shopping assistant that searches the catalogue by meaning rather than
keywords**, and that can **rewrite the storefront's filter state through LLM
tool calls**.

The catalogue is deliberately small and fixed: **20 products across 6
categories**. It is a demo/portfolio application, not a live commerce system —
there is no checkout, no payment, no inventory, no authentication, and no user
accounts. Everything else (semantic search, tool calling, cart, theming,
responsive design, SEO metadata) is genuinely implemented rather than mocked.

Three ideas define the architecture:

1. **The URL is the single source of truth for filter state.** The nav, the
   filter rail, and the AI assistant all write to the same query-string
   contract, and the server re-renders from it. No client-side filter store.
2. **Every external service is optional.** Missing Supabase falls back to a
   bundled catalogue with in-process vector search. Missing Groq disables only
   the chat. The app never crashes on absent configuration; it renders setup
   instructions instead.
3. **Semantic search is one primitive reused three ways** — shopper queries,
   assistant tool calls, and "you might also like" recommendations on product
   pages all hit the same embedding + cosine-similarity path.

---

## 2. Tech stack

| Concern            | Choice                                                                 |
| ------------------ | ---------------------------------------------------------------------- |
| Framework          | Next.js `15.5.23`, App Router, React Server Components                 |
| UI runtime         | React `19.2.8` / react-dom `19.2.8`                                    |
| Language           | TypeScript `^5`, strict + extra safety flags (see §13)                  |
| Styling            | Tailwind CSS `v4` (CSS-first `@theme`, no `tailwind.config.js`)         |
| Component library  | shadcn/ui `^4.19.0` CLI, generated on **Base UI** (`@base-ui/react ^1.7.0`) — *not* Radix |
| Icons              | `lucide-react ^1.34.0`                                                 |
| Theming            | `next-themes ^0.4.6`, class strategy                                   |
| Toasts             | `sonner ^2.0.8`                                                        |
| AI orchestration   | Vercel AI SDK — `ai ^7.0.78`, `@ai-sdk/react ^4.0.81`                  |
| LLM provider       | Groq via `@ai-sdk/groq ^4.0.30`                                        |
| LLM model          | `openai/gpt-oss-120b` (overridable with `GROQ_MODEL`)                  |
| Embeddings         | Transformers.js (`@huggingface/transformers ^4.2.0`), model `onnx-community/all-MiniLM-L6-v2-ONNX`, **384 dimensions**, runs locally |
| Database           | Supabase Postgres (`@supabase/supabase-js ^2.112.4`) + `pgvector`      |
| URL state          | `nuqs ^2.10.0`                                                         |
| Validation         | `zod ^4.4.3` at every runtime boundary                                 |
| Image processing   | `sharp ^0.35.3` (dev only, one-off asset conversion)                   |
| Script runner      | `tsx ^4.23.12` for the seed script                                     |
| Lint               | ESLint `9` + `eslint-config-next`                                      |
| Fonts              | `next/font/google` — Geist (body), Geist Mono, Fraunces (display serif) |

**Notably absent by choice:** no state management library (Redux/Zustand/Jotai),
no data-fetching library (React Query/SWR), no ORM (Prisma/Drizzle), no form
library, no test framework, no CSS-in-JS, no `tailwind.config.js`.

---

## 3. Commands

```bash
npm install
cp .env.example .env.local   # then fill in values
npm run dev                  # dev server on :3000
npm run build                # production build
npm start                    # serve the production build
npm run typecheck            # tsc --noEmit
npm run lint                 # eslint
npm run seed                 # embed + upsert the 20 products into Supabase
npm run images               # convert new public/ PNG art to WebP
```

`npm run seed` is idempotent — product UUIDs are hardcoded, so it upserts in
place with `onConflict: "id"` rather than duplicating rows.

---

## 4. Environment variables

Defined in `.env.example`; real values live in `.env.local` (gitignored).

| Purpose       | Preferred name                         | Also accepted                                   |
| ------------- | -------------------------------------- | ----------------------------------------------- |
| Project URL   | `NEXT_PUBLIC_SUPABASE_URL`             | `SUPABASE_URL`                                  |
| Read key      | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_ANON_KEY` |
| Seed-only key | `SUPABASE_SECRET_KEY`                  | `SUPABASE_SERVICE_ROLE_KEY`                     |
| LLM key       | `GROQ_API_KEY`                         | —                                               |
| LLM model     | `GROQ_MODEL`                           | defaults to `openai/gpt-oss-120b`               |

Multiple names are accepted because Supabase is mid-migration between key
systems (legacy anon JWT vs. new `sb_publishable_…`), and the dashboard suggests
`NEXT_PUBLIC_` prefixes. See `readSupabaseEnv()` in `src/lib/env.ts`.

**Security model:** the publishable key is safe to expose — row level security,
not secrecy, protects the data — though this app only ever reads it server-side.
The secret key bypasses RLS and is used **exclusively** by `scripts/seed.ts`.

---

## 5. Directory map

```
src/
  app/                            # App Router
    layout.tsx                    # Root layout: fonts, all providers, header/footer, Toaster
    page.tsx                      # Landing page (static, revalidate = 3600)
    globals.css                   # Tailwind v4 @theme tokens, light + dark palettes
    not-found.tsx                 # 404
    robots.ts                     # robots.txt route
    sitemap.ts                    # sitemap.xml route (built from the static catalogue)
    shop/
      page.tsx                    # Catalogue listing: filter rail, sort, chips (dynamic)
      loading.tsx                 # Skeleton for the shop route
    products/[slug]/page.tsx      # Product detail page + generateMetadata (dynamic)
    api/chat/route.ts             # POST handler: streamText + the two AI tools

  components/
    site-header.tsx               # Server. Sticky navbar, announcement bar
    site-footer.tsx               # Server
    mobile-nav.tsx                # Client. Hamburger -> left Sheet
    theme-provider.tsx            # Client. next-themes wrapper
    theme-toggle.tsx              # Client. Sun/moon button
    product-card.tsx              # Server. Grid tile with stretched link + quick-add
    product-grid.tsx              # Server. Responsive grid + empty state
    product-rail.tsx              # Server. Scroll-on-mobile / grid-on-desktop row
    setup-notice.tsx              # Client. Actionable "run these SQL files" panel

    cart/
      cart-provider.tsx           # Client. Context + useReducer + localStorage
      cart-sheet.tsx              # Client. Drawer, line items, subtotal, checkout stub
      add-to-cart-button.tsx      # Client. Icon-only quick-add for grid tiles
      add-to-cart-form.tsx        # Client. Quantity stepper + add button for the PDP

    chat/
      assistant-context.tsx       # Client. Open/close state, so any page can raise the panel
      assistant-sheet.tsx         # Client. The slide-over shell (mounted once in layout)
      assistant-trigger.tsx       # Client. AssistantIconTrigger (navbar) + AssistantButton (CTA)
      chat-panel.tsx              # Client. useChat, message rendering, tool-call interception
      product-carousel.tsx        # Client. Generative UI for search_products results

    product/
      related-products.tsx        # Server async + skeleton. Vector-similarity recommendations

    shop/
      filter-rail.tsx             # Client. FilterRail + ActiveFilterChips (both nuqs writers)
      filter-sheet.tsx            # Client. Mobile wrapper putting FilterRail in a Sheet
      sort-select.tsx             # Client. Native <select> bound to the ?sort param

    ui/                           # shadcn/ui generated primitives (Base UI based)
      button, sheet, badge, separator, skeleton, sonner, scroll-area   # in use
      card, input, dropdown-menu, slider, tabs                        # installed, currently unused

  lib/
    types.ts                      # SOURCE OF TRUTH: zod schemas for Product, filters, sort
    catalogue.ts                  # The 20 products + toEmbeddingText()
    embeddings.ts                 # Transformers.js pipeline, embed() / embedAll()
    supabase.ts                   # server-only. selectProducts(), matchProducts()
    products.ts                   # server-only. FACADE: Supabase-or-local decision lives here
    filter-products.ts            # Pure filtering + sorting over in-memory arrays
    filter-params.ts              # nuqs parsers, loaders, and the /shop URL serializer
    env.ts                        # server-only. Lazy, memoised, per-service env validation
    ai/schemas.ts                 # Tool input/output schemas + the ChatMessage type
    nav.ts                        # Category display copy + representative imagery
    slug.ts                       # toSlug() / findBySlug()
    colors.ts                     # Colour-name -> swatch hex map
    format.ts                     # formatPrice(), describeFilters()
    utils.ts                      # cn() (clsx + tailwind-merge)

scripts/
  seed.ts                         # Embeds the catalogue and upserts to Supabase
  optimize-images.mjs             # PNG -> WebP via sharp (one-off asset pipeline)

supabase/
  01_schema.sql                   # pgvector extension, products table, indexes, RLS
  02_match_products.sql           # The similarity-search RPC

public/
  hero-ridgeline.webp             # Landing hero
  products/*.webp                 # 20 generated product photos
```

---

## 6. Data model

### Postgres (`supabase/01_schema.sql`)

```sql
create table public.products (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  description text not null,
  price       numeric(10,2) not null check (price >= 0),
  category    text not null check (category in
                ('jackets','tops','pants','footwear','accessories','gear')),
  color       text not null,
  image_url   text not null,
  embedding   vector(384),
  created_at  timestamptz not null default now()
);
```

Indexes:

- `products_embedding_idx` — **HNSW** with `vector_cosine_ops`. HNSW was chosen
  over IVFFlat because it needs no `lists` training step.
- `products_category_idx`, `products_price_idx` — plain B-trees for the
  attribute filters.

RLS is **enabled** with a single policy: `select` granted to `anon` and
`authenticated`. No insert/update/delete policy exists at all — writes happen
only through the service-role key, which bypasses RLS entirely.

### The similarity RPC (`supabase/02_match_products.sql`)

```sql
public.match_products(
  query_embedding      vector(384),
  match_count          int     default 8,
  similarity_threshold float   default 0.15,
  filter_category      text    default null,
  filter_color         text    default null,
  min_price            numeric default null,
  max_price            numeric default null
) returns table (id, name, description, price, category, color, image_url, similarity)
```

Two deliberate design points, both load-bearing:

1. **Attribute filters are applied inside the function**, in the same `WHERE`
   clause as the vector predicate. Filtering *after* a `LIMIT` would return the
   best N rows overall and then shrink that to possibly zero; filtering inside
   returns the best N rows *that satisfy the constraints*.
2. **`ORDER BY p.embedding <=> query_embedding`** uses the raw distance
   operator, not the derived `similarity` alias. Only the raw operator can be
   served by the HNSW index.

Similarity is computed as `1 - (embedding <=> query_embedding)`. This maps
linearly onto a 0–1 score **only because the embedder L2-normalises its
vectors** — see §8.

### TypeScript mirror (`src/lib/types.ts`)

Zod schemas use `snake_case` (`image_url`) to mirror the Postgres columns
exactly, so Supabase rows and RPC responses validate with no hand-maintained
mapping layer.

- `CATEGORIES` — the 6-value tuple, reused for the enum, the SQL check
  constraint, and the LLM system prompt.
- `productSchema` → `Product`
- `scoredProductSchema` = `productSchema.extend({ similarity })` → `ScoredProduct`
- `productFiltersSchema` → `ProductFilters`, with `EMPTY_FILTERS` as the neutral
  value. Fields: `category`, `color`, `minPrice`, `maxPrice`, `ids`.
- `SORT_OPTIONS` = `featured | price-asc | price-desc | name`
- `image_url` accepts either an absolute URL **or** a root-relative path,
  because product art now ships from `public/`.

`ProductFilters.ids` is special: it is a *result* of semantic search (an ordered
relevance list), never an input to it, and is deliberately **never** synced to
the URL because it would fill the address bar with UUIDs.

---

## 7. Data access and graceful degradation

`src/lib/products.ts` is the **only** module the UI imports for product data. It
is the single place that decides between Postgres and the local fallback:

```
fetchProducts(filters)      -> isSupabaseConfigured() ? selectProducts()  : filterProducts(CATALOGUE)
searchProducts({query,...}) -> isSupabaseConfigured() ? matchProducts()   : in-process cosine search
findProductBySlug(slug)     -> fetchProducts() then findBySlug()
relatedProducts(product, 4) -> searchProducts(toEmbeddingText(product), limit+1), minus itself
```

The local fallback embeds all 20 catalogue entries once per process (memoised in
a module-level promise) and does a plain dot product, so the storefront *and*
the assistant remain fully functional with nothing but a `GROQ_API_KEY`.

Both `supabase.ts` and `products.ts` import `"server-only"`, which makes it a
build error to pull them into a client component.

**Three distinct failure states are handled separately:**

| State                                    | Behaviour                                                |
| ---------------------------------------- | -------------------------------------------------------- |
| Supabase not configured                  | Silent fallback to the bundled catalogue                  |
| Configured but tables missing / not seeded | `<SetupNotice>` with the exact SQL files and commands to run |
| Groq not configured                      | `/api/chat` returns HTTP **503** with an actionable message |

Query failures are caught in the page components and rendered as setup guidance
rather than thrown, so a half-configured project never shows an error overlay.

---

## 8. Semantic search pipeline

`src/lib/embeddings.ts`:

- Model: `onnx-community/all-MiniLM-L6-v2-ONNX`, **384 dimensions**.
- Runs **locally** via Transformers.js — no API key, no quota, no per-call cost.
  The tradeoff is a one-time ~25 MB model download on the first call per process.
- The pipeline is memoised in a module-scope promise so the model loads exactly
  once and stays warm.
- `embedAll(texts)` uses `{ pooling: "mean", normalize: true }`. **The
  `normalize: true` is critical**: it is what makes cosine distance in Postgres
  equivalent to a dot product, and what makes `1 - distance` a clean 0–1 score.
- `Tensor.tolist()` is typed loosely, so the output shape is validated with zod
  (`array(array(number).length(384))`) at that boundary.

This module deliberately imports neither `server-only` nor anything from
Next.js, so `scripts/seed.ts` can reuse it under plain Node via `tsx`.

**What gets embedded** is not the description alone. `toEmbeddingText()` in
`catalogue.ts` concatenates name + category + colour + description, so
attribute-flavoured queries ("something warm in red") still match well:

```
"Alpine Shell Jacket Category: jackets. Colour: red. A three-layer waterproof hardshell…"
```

Similarity threshold is **0.15** in both paths (the SQL function's default
parameter and `SIMILARITY_THRESHOLD` in `products.ts`).

**Native-module constraint:** Transformers.js loads `onnxruntime-node`, a native
addon. This forces two things — `serverExternalPackages: ["@huggingface/transformers", "onnxruntime-node"]`
in `next.config.ts` to keep the `.node` binaries out of the bundler graph, and
the **Node runtime** (not Edge) for `/api/chat`.

---

## 9. The AI pipeline, end to end

### Server: `src/app/api/chat/route.ts`

- `maxDuration = 30`, default Node runtime.
- Guard: returns 503 if `isGroqConfigured()` is false.
- Incoming messages are validated with `validateUIMessages<ChatMessage>()`;
  malformed bodies get a 400.
- `streamText({ model: groq(env.GROQ_MODEL), system: SYSTEM_PROMPT, messages, stopWhen: isStepCount(4), tools })`
- Responds with `result.toUIMessageStreamResponse()`.

**`stopWhen: isStepCount(4)` is essential and easy to break.** The AI SDK
default stops after a single step, which would end the turn on the tool call and
never produce a spoken reply. Four steps allow *search → filter → speak* within
one turn.

The system prompt injects the live `CATEGORIES` list, and instructs the model to
pass shopper *intent* rather than keywords (because the search is semantic), to
never invent products, prices or availability, and to keep replies to two or
three sentences since the product cards render themselves.

### The two tools

| Tool              | Input                                          | Output                          |
| ----------------- | ---------------------------------------------- | ------------------------------- |
| `search_products` | `query` (required, min 2 chars) + optional `category`, `color`, `minPrice`, `maxPrice` | `{ query, products: ScoredProduct[] }` (limit **6**) |
| `update_filters`  | all four constraints, all optional             | `{ filters: ProductFilters, matched: number }` |

Schemas live in `src/lib/ai/schemas.ts` with `.describe()` on every field —
those descriptions are the model's actual documentation, so editing them changes
model behaviour. `update_filters` is documented as **replacing the entire filter
set**, so the model must restate every constraint that should remain active.

`toFilters()` in the route widens the model's optional arguments into the app's
explicit `null`-based `ProductFilters` shape.

### Type-safe generative UI

```ts
export type ChatTools = {
  search_products: { input: SearchProductsInput; output: SearchProductsOutput };
  update_filters:  { input: UpdateFiltersInput;  output: UpdateFiltersOutput  };
};
export type ChatMessage = UIMessage<unknown, UIDataTypes, ChatTools>;
```

Because both the route and the client derive from this one type, the client can
switch on `part.type === "tool-search_products"` and get **fully typed**
`part.output`. `ai/schemas.ts` is kept free of any server-only import precisely
so client components can share it.

### Client: `src/components/chat/chat-panel.tsx`

- `useChat<ChatMessage>({ transport })`, where `transport` is a
  `DefaultChatTransport` created at **module scope** — recreating it per render
  would reset the in-flight request.
- Renders per message part: `text` (user bubbles right, assistant plain left),
  `tool-search_products` (loading → `<ProductCarousel>` → error states), and
  `tool-update_filters` (filter chips + match count).
- **Tool-call side effects are applied exactly once.** Tool parts replay on
  every render, so applied `toolCallId`s are tracked in a `useRef<Set<string>>`.
- On an `update_filters` result it calls
  `router.push(serializeFilters("/shop", {...}))` and closes the panel. It
  navigates to `/shop` unconditionally, because the assistant can be opened from
  any page and filters are only meaningful against the grid.

---

## 10. Routing and rendering strategy

| Route                | Rendering                     | Why                                            |
| -------------------- | ----------------------------- | ---------------------------------------------- |
| `/`                  | **Static**, `revalidate = 3600` | Prerendered; hourly ISR window picks up catalogue edits without a redeploy |
| `/shop`              | **Dynamic**                   | Reads `searchParams` for filters and sort       |
| `/products/[slug]`   | **Dynamic**                   | Per-slug data plus a streamed Suspense boundary |
| `/api/chat`          | Dynamic, Node runtime         | Native embedding addon, streaming response      |
| `/robots.txt`, `/sitemap.xml` | Static               | Derived from the bundled catalogue              |

Production build (verified): **103 kB** shared First Load JS; `/` 157 kB,
`/shop` 187 kB.

**Deliberate omission:** `/products/[slug]` has **no `generateStaticParams`**.
Adding it would make builds depend on the database being reachable at build
time. The sitemap sidesteps the same problem by generating from `CATALOGUE`
rather than querying Postgres.

**Streaming:** the product page wraps `<RelatedProducts>` in `<Suspense>` with a
skeleton fallback, because computing recommendations requires running the
embedding model and is slower than the rest of the page.

**Category pages are query strings, not routes.** `/shop?category=jackets`
rather than `/categories/jackets`, so the nav, the filter rail, and the
assistant all write to one URL contract.

**Slugs are derived, not stored.** `toSlug(name)` produces
`alpine-shell-jacket`; lookups scan the 20-row catalogue. This keeps pretty URLs
without a schema migration or a unique index to maintain. A real catalogue would
persist the slug as a column.

---

## 11. URL-as-state (`nuqs`)

`src/lib/filter-params.ts` is the whole contract:

```ts
filterParsers      = { category, color, minPrice, maxPrice }   // parseAsStringLiteral / String / Float
sortParsers        = { sort: parseAsStringLiteral(SORT_OPTIONS).withDefault("featured") }
shopParsers        = { ...filterParsers, ...sortParsers }

loadFilterParams   = createLoader(filterParsers)     // server: read
loadShopParams     = createLoader(shopParsers)       // server: read
serializeFilters   = createSerializer(filterParsers) // client: build /shop?... URLs
toProductFilters() // params -> ProductFilters (adds ids: null)
```

Parsers come from `nuqs/server` because the module is consumed by both the
Server Components that read `searchParams` and the client components that write
them. Sort is kept in a separate parser group because it is presentation, not
filtering, and must not leak into `ProductFilters`.

Writers all use `{ shallow: false }`, which re-runs the Server Component so the
grid refetches from the source of truth. `<NuqsAdapter>` is mounted in the root
layout.

Three independent writers, one contract: `FilterRail`/`ActiveFilterChips`
(`useQueryStates`), `SortSelect` (`useQueryStates`), and `ChatPanel`
(`serializeFilters` + `router.push`).

---

## 12. Design system

### Colour tokens (`src/app/globals.css`)

Tailwind v4 CSS-first configuration — `@theme inline` maps semantic names to CSS
custom properties. There is **no `tailwind.config.js`**.

All colours are authored in **OKLCH** with a slight warm hue on the neutrals so
nothing reads as clinical grey. Beyond the standard shadcn tokens, three custom
ones exist: `--sand` (warm surface used behind product photography), `--clay`
and `--clay-foreground` (the single warm accent, used for the cart badge).

- Light: warm off-white background, deep forest green primary (`oklch(0.395 0.055 155)`).
- Dark: warm charcoal background, lighter sage primary (`oklch(0.735 0.083 152)`).
- `--radius: 0.5rem`, with the shadcn scale derived from it.

Two custom classes: `.eyebrow` (small tracked uppercase kickers) and a
`no-scrollbar` utility for the mobile product rails.

### Typography

- Body: **Geist**, exposed as `--font-body` → Tailwind `font-sans`.
- Display: **Fraunces** (variable, with `SOFT`/`WONK` axes), exposed as
  `--font-serif-display` → Tailwind `font-display`. Reserved for large headings.
- Mono: **Geist Mono**.

**Critical gotcha:** the font variable classes must be applied to `<html>`, not
`<body>`. `globals.css` applies `font-sans` to `html`, and a variable defined on
`body` is not in scope for its own parent — the result is a silent fallback to
Times on the entire site. This bug existed and was fixed; do not reintroduce it.

### Dark mode

`next-themes` with `attribute="class"`, `defaultTheme="system"`, `enableSystem`,
`disableTransitionOnChange`. `<html>` carries `suppressHydrationWarning` because
the theme script mutates its class before React hydrates. `ThemeToggle` gates
its icon behind a `mounted` flag to avoid a hydration mismatch while reserving
the button's footprint to prevent layout shift.

### Component conventions

- Server Components by default; `"use client"` only where interactivity demands
  it, kept as low in the tree as possible.
- Base UI (not Radix) means polymorphism uses a **`render` prop**, not
  `asChild`: `<Button render={<Link href="/shop" />}>`. For plain links,
  `buttonVariants({ className })` is applied directly to `<Link>`.
- Product cards use the **stretched-link** pattern — an `<h3><Link>` with
  `after:absolute after:inset-0` covering the card, and the quick-add button
  layered above at `z-20`. This keeps a clickable card without nesting a
  `<button>` inside an `<a>`, which is invalid HTML.
- Sheets (`Sheet`/`SheetContent side="left|right"`) back the mobile nav, the
  cart, the assistant, and the mobile filters.

### Product imagery

20 generated studio product photos on a consistent warm sand backdrop, plus a
golden-hour hero. They arrived as ~2 MB PNGs each (46 MB total) and were
converted to WebP by `scripts/optimize-images.mjs` — **46 MB → 2 MB**. Next's
image optimiser additionally serves AVIF. No `remotePatterns` are configured
because nothing is remote.

---

## 13. Cart

`src/components/cart/cart-provider.tsx` — React Context + `useReducer`, no
external state library.

- Actions: `hydrate`, `add`, `setQuantity`, `remove`, `clear`. Quantities are
  clamped to 1–99; setting a quantity below 1 removes the line.
- Derived values (`count`, `subtotal`) are computed in a `useMemo`.
- **Persistence:** `localStorage` under `trailmark.cart.v1`. The reducer starts
  from an empty array so server and client markup agree, then adopts storage in
  an effect after mount. Stored JSON is validated with zod on read, and cleared
  if it fails to parse — a schema change can never wedge a user's cart.
- The drawer shows a free-shipping progress line against a **$150** threshold.
- **Checkout is intentionally a toast, not a flow.**

---

## 14. Code conventions and invariants

These are the rules the codebase holds itself to. Breaking them is how this
project regresses.

1. **`src/lib/types.ts` is the single source of truth** for product and filter
   shapes. Everything else derives from it.
2. **Validate at every runtime boundary with zod** — env vars, DB rows, RPC
   responses, tool arguments, `localStorage`, tensor output.
3. **`snake_case` for DB-shaped types**, so Supabase results validate with no
   mapping layer.
4. **TypeScript strictness is non-negotiable.** Beyond `strict`:
   `noUncheckedIndexedAccess`, `noImplicitOverride`,
   `noFallthroughCasesInSwitch`, `noUnusedLocals`, `noUnusedParameters`,
   `forceConsistentCasingInFileNames`. `@typescript-eslint/no-explicit-any` is
   an **error**, and type imports must be inline (`import { type Foo }`).
   `src/components/ui/**` is exempt from the import-style rule since it is
   generated.
5. **`server-only` guards** `env.ts`, `supabase.ts`, and `products.ts`.
6. **Env validation is lazy and memoised**, so `next build` and unrelated routes
   work without secrets present.
7. **Comments explain *why*, never *what*.** The existing comments document
   non-obvious constraints (why HNSW, why `stopWhen(4)`, why normalise, why the
   font variable placement). Match that bar.
8. **Path alias `@/*` → `./src/*`.**

---

## 15. What is deliberately not built

Do not treat these as bugs:

- No checkout, payment, shipping, tax, or inventory.
- No authentication, user accounts, orders, or wishlists.
- No product variants — no size or fit selection, one image per product.
- No search input in the navbar (semantic search is the assistant's job).
- No reviews, ratings, or stock levels.
- No pagination (20 products fit one page).
- No tests of any kind, and no CI.
- Footer "Help" and "About" columns are plain text, not links — there are no
  pages behind them.
- `metadataBase` and the sitemap/robots URLs are hardcoded to
  `http://localhost:3000` and must be changed before any real deployment.
- Five installed shadcn primitives are currently unused: `card`, `input`,
  `dropdown-menu`, `slider`, `tabs`.

---

## 16. Hard-won gotchas

Every one of these cost real debugging time.

1. **Font variables must be on `<html>`, not `<body>`** (see §12). Symptom: the
   entire site silently renders in Times.
2. **`stopWhen: isStepCount(4)`** — without it the assistant calls a tool and
   never speaks.
3. **`normalize: true` on the embedder** is what makes the Postgres cosine math
   valid. Removing it silently corrupts every similarity score.
4. **`ORDER BY` the raw `<=>` operator**, not the derived `similarity` alias, or
   the HNSW index is bypassed.
5. **Filter inside `match_products`**, not after it, or constrained searches
   return empty.
6. **`serverExternalPackages`** is mandatory for `onnxruntime-node`; the `.node`
   binaries fail to resolve at runtime without it.
7. **`outputFileTracingRoot: process.cwd()`** — a stray lockfile in the user's
   home directory makes Next infer the wrong workspace root and mistrace server
   files.
8. **Groq deprecates models.** `llama-3.3-70b-versatile` began returning
   `404 model_not_found` mid-project. `GROQ_MODEL` exists so this is a config
   change, not a code change; check the Groq model list when chat 503s or 404s.
9. **The transport must be module-scoped** in `chat-panel.tsx`.
10. **Tool parts replay on every render** — side effects need the applied-ids ref.
11. **Windows/dev-server friction:** `next build` fails with `EPERM` on
    `.next/trace` while `next dev` is running. Stop the dev server and clear
    `.next` before building.
12. **A browser automation tool that injects DOM attributes** (e.g.
    `data-cursor-ref`) will produce React hydration warnings that are *not* app
    bugs. Check whether the attribute diff contains only injected attributes
    before chasing one.

---

## 17. Setting up from scratch

```bash
npm install
cp .env.example .env.local
```

1. Add `GROQ_API_KEY` from <https://console.groq.com/keys>. At this point
   `npm run dev` already gives you a fully working storefront **and** assistant
   against the bundled catalogue — Supabase is optional.
2. For Postgres-backed search: create a Supabase project, copy
   **Project Settings → API Keys** into `.env.local`.
3. In the Supabase dashboard, **SQL Editor → New query**, run
   `supabase/01_schema.sql`, then `supabase/02_match_products.sql`.
4. Add `SUPABASE_SECRET_KEY`, then `npm run seed`. First run downloads the
   ~25 MB embedding model.

The UI tells you which of these steps is outstanding rather than erroring.
