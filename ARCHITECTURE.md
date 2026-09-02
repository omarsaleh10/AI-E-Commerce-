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

The seed catalogue is **45 products across 7 categories** (including dresses),
bundled as a TypeScript literal so the storefront works with nothing but a Groq
key. Once Supabase is configured, `/admin` can add, edit, and delete rows in
Postgres; those writes re-embed on save when an embedder is available. It is
still a demo/portfolio application — there is no checkout, no payment, and no
inventory. Shopper sign-in is optional (GitHub or an email magic link via
Supabase Auth) and syncs the cart, wishlist, and recent searches; guests can
still browse, add to cart, and save pieces. `/admin` stays a shared password,
not a shopper OAuth account. The live site is meant to run on **Vercel** (Hobby
is enough); local Transformers.js cannot load there, so production search uses
Hugging Face or a keyword fallback.

Three ideas define the architecture:

1. **The URL is the single source of truth for filter and search state.** The
   nav, the filter rail, the navbar search, and the AI assistant all write to
   the same query-string contract (`category`, `color`, `minPrice`, `maxPrice`,
   `sort`, `q`), and the server re-renders from it. No client-side filter store.
2. **Every external service is optional.** Missing Supabase falls back to the
   bundled catalogue with in-process vector search and hides Sign in. Missing
   Groq disables only the chat. Missing `ADMIN_PASSWORD` / `SUPABASE_SECRET_KEY`
   disables only `/admin`. Missing `HF_TOKEN` on Vercel drops query embeddings
   to keyword matching; related products still work from stored vectors. The
   app never crashes on absent configuration; it renders setup instructions
   instead.
3. **Catalogue search is one primitive reused four ways** — the navbar dialog,
   the shop page when `?q=` is set, and assistant tool calls all hit
   `searchProducts` (vector when an embedder is available, otherwise lexical).
   "You might also like" is a fifth path that **does not embed at request time**:
   it compares stored `products.embedding` rows in Postgres.

---

## 2. Tech stack

| Concern            | Choice                                                                 |
| ------------------ | ---------------------------------------------------------------------- |
| Framework          | Next.js `15.5.23`, App Router, React Server Components                 |
| UI runtime         | React `19.2.8` / react-dom `19.2.8`                                    |
| Language           | TypeScript `^5`, strict + extra safety flags (see §16)                  |
| Styling            | Tailwind CSS `v4` (CSS-first `@theme`, no `tailwind.config.js`)         |
| Component library  | shadcn/ui `^4.19.0` CLI, generated on **Base UI** (`@base-ui/react ^1.7.0`) — *not* Radix |
| Icons              | `lucide-react ^1.34.0`                                                 |
| Theming            | `next-themes ^0.4.6`, class strategy                                   |
| Toasts             | `sonner ^2.0.8`                                                        |
| AI orchestration   | Vercel AI SDK — `ai ^7.0.78`, `@ai-sdk/react ^4.0.81`                  |
| Assistant markdown | `streamdown ^2.6.0` (streaming-safe renderer; incomplete markdown is fine) |
| LLM provider       | Groq via `@ai-sdk/groq ^4.0.30`                                        |
| LLM model          | `openai/gpt-oss-120b` (overridable with `GROQ_MODEL`)                  |
| Embeddings         | Same MiniLM-L6 **384-d** space everywhere. Local / seed: Transformers.js (`@huggingface/transformers ^4.2.0`, `onnx-community/all-MiniLM-L6-v2-ONNX`). Vercel: Hugging Face Inference (`sentence-transformers/all-MiniLM-L6-v2`) when `HF_TOKEN` is set; otherwise keyword fallback. Never load ONNX on Vercel. |
| Hosting            | Vercel (Hobby). `output: "standalone"`, Node `>=20`, `@vercel/analytics` |
| Database           | Supabase Postgres (`@supabase/supabase-js ^2.112.4`) + `pgvector`      |
| Shopper Auth       | Supabase Auth via `@supabase/ssr` `0.12.5` (GitHub + email magic link) |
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
npm run seed                 # embed + upsert the catalogue into Supabase
npm run images               # convert new public/ PNG art to WebP
```

`npm run seed` is idempotent — product UUIDs are hardcoded, so it upserts in
place with `onConflict: "id"` rather than duplicating rows.

---

## 4. Environment variables

Defined in `.env.example`; real values live in `.env.local` (gitignored).

| Purpose        | Preferred name                         | Also accepted                                   |
| -------------- | -------------------------------------- | ----------------------------------------------- |
| Public origin  | `NEXT_PUBLIC_SITE_URL`                 | Vercel `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL` at build |
| Project URL    | `NEXT_PUBLIC_SUPABASE_URL`             | `SUPABASE_URL`                                  |
| Read key       | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_ANON_KEY` |
| Write key      | `SUPABASE_SECRET_KEY`                  | `SUPABASE_SERVICE_ROLE_KEY`                     |
| Admin password | `ADMIN_PASSWORD`                       | —                                               |
| LLM key        | `GROQ_API_KEY`                         | —                                               |
| LLM model      | `GROQ_MODEL`                           | defaults to `openai/gpt-oss-120b`               |
| Query embeddings (Vercel) | `HF_TOKEN`                    | `HUGGINGFACE_API_KEY`                           |

`NEXT_PUBLIC_SITE_URL` is inlined at **build** time (`src/lib/site-url.ts`).
Do not set it to `http://localhost:3000` in the Vercel project or Open Graph,
sitemap, and robots will bake in localhost. Local default is still localhost.

Multiple names are accepted because Supabase is mid-migration between key
systems (legacy anon JWT vs. new `sb_publishable_…`), and the dashboard suggests
`NEXT_PUBLIC_` prefixes. See `readSupabaseEnv()` in `src/lib/env.ts`.

**Security model:** the publishable key is safe to expose — row level security,
not secrecy, protects the data. Catalogue reads still go through the
session-less server client in `src/lib/supabase.ts`. Shopper Auth also uses the
`NEXT_PUBLIC_` URL and publishable key in the browser (`@supabase/ssr`); without
those names Sign in is hidden and guests still shop. The secret key bypasses
RLS, so it is reachable from exactly two places: `scripts/seed.ts` (outside the
app entirely) and `src/lib/admin-products.ts`, which every caller reaches only
after `requireAdmin()`. `ADMIN_PASSWORD` is validated in the same group as the
secret key, so a project with one and not the other has **no** admin route
rather than an unprotected one. Shopper GitHub accounts never unlock `/admin`.

---

## 5. Directory map

```
next.config.ts                    # standalone, security headers, onnxruntime-node external, WebP-only images
eslint.config.mjs                 # next/core-web-vitals + no-explicit-any + inline type imports
tsconfig.json                     # strict + extra safety flags (see §16)
.env.example                      # accepted env names; copy to .env.local
src/middleware.ts                 # Refreshes Auth cookies (Next 15; not proxy.ts)
components.json                   # shadcn/ui (Base UI, lucide, zinc)

src/
  app/                            # App Router
    icon.svg                      # Favicon: three trail-blaze diamonds on sand
    apple-icon.png                # 180×180 home-screen icon
    layout.tsx                    # Root layout: fonts, providers (cart + wishlist + search memory), header/footer, TrailLoader, AssistantBubble, AssistantSheet, Toaster, Vercel Analytics
    page.tsx                      # Landing page (static, revalidate = 3600)
    loading.tsx                   # Route fallback: trail-blaze wait
    globals.css                   # Tailwind v4 @theme tokens, light + dark palettes, trail-loader motion
    not-found.tsx                 # 404
    robots.ts                     # robots.txt route (disallows /api/, /admin, /account, /auth/)
    sitemap.ts                    # sitemap.xml route (built from the static catalogue)
    login/
      page.tsx                    # GitHub + magic-link sign-in (redirects if already signed in)
      loading.tsx                 # Trail-blaze wait
    account/
      page.tsx                    # Profile + sign out; getClaims() then redirect to /login
      loading.tsx                 # Trail-blaze wait
    auth/
      actions.ts                  # GitHub / magic-link sign-in, signOutShopper
      callback/route.ts           # PKCE exchangeCodeForSession, then same-origin next
    shop/
      page.tsx                    # Catalogue listing: filters, sort, semantic ?q= (dynamic)
      loading.tsx                 # Skeleton grid plus trail blazes
    products/[slug]/
      page.tsx                    # Product detail page + generateMetadata (dynamic)
      loading.tsx                 # PDP skeleton with trail blazes
    admin/
      page.tsx                    # Password-gated catalogue editor (dynamic, noindex)
      loading.tsx                 # Trail-blaze wait
      actions.ts                  # Server actions: sign in/out + product create/update/delete
    api/chat/route.ts             # POST handler: streamText + the two AI tools, maxDuration 60
    api/search/route.ts           # GET handler: cached live suggestions for the navbar search

  components/
    site-header.tsx               # Server. Sticky navbar, announcement bar, SiteSearch
    site-search.tsx               # Client. Command-palette search dialog (Cmd/Ctrl+K) -> /shop?q=
    site-footer.tsx               # Server
    mobile-nav.tsx                # Client. Hamburger -> left Sheet
    theme-provider.tsx            # Client. next-themes wrapper
    theme-toggle.tsx              # Client. Sun/moon button
    trail-blazes.tsx              # Server. Three pulsing diamonds; safe for loading.tsx (no "use client")
    trail-loader.tsx              # Client. Top ridgeline bar; signalBusy / TrailFormPending
    product-card.tsx              # Server. Grid tile with stretched link + quick-add
    product-grid.tsx              # Server. Responsive grid + empty state (filter vs search copy)
    product-rail.tsx              # Server. Scroll-on-mobile / grid-on-desktop row
    setup-notice.tsx              # Server. Actionable "run these SQL files" panel

    cart/
      cart-provider.tsx           # Client. Context + useReducer; guest localStorage, signed-in Postgres
      cart-sheet.tsx              # Client. Drawer, line items, subtotal, checkout stub
      add-to-cart-button.tsx      # Client. Icon-only quick-add for grid tiles
      add-to-cart-form.tsx        # Client. Quantity stepper + add button for the PDP

    auth/
      login-form.tsx              # Client. GitHub button + magic-link field
      auth-status.tsx             # Server. Sign in link or avatar → /account; hidden without env
      sign-out-button.tsx         # Client. Signs out then clears in-memory cart/wishlist (server-only sign-out left stale guest storage)

    admin/
      admin-login.tsx             # Client. Single password field -> signInAction
      product-form.tsx            # Client. One form for add and edit, image picker + preview
      product-table.tsx           # Client. Row list with edit link and two-step delete

    chat/
      assistant-context.tsx       # Client. Open/close state, so any page can raise the panel
      assistant-sheet.tsx         # Client. The slide-over shell (mounted once in layout)
      assistant-trigger.tsx       # Client. AssistantIconTrigger (navbar) + AssistantButton (CTA)
      assistant-bubble.tsx        # Client. Floating bottom-right launcher, mounted in layout
      assistant-markdown.tsx      # Client. Streamdown renderer for assistant text
      chat-panel.tsx              # Client. useChat, message rendering, tool-call interception
      product-carousel.tsx        # Client. Generative UI for search_products results

    product/
      related-products.tsx        # Server async + skeleton. Stored-vector neighbours (no embedder)
      size-picker.tsx             # Client. XS–XL on the PDP; size travels with the cart line

    shop/
      filter-rail.tsx             # Client. FilterRail + ActiveFilterChips (facets and q)
      filter-sheet.tsx            # Client. Mobile wrapper putting FilterRail in a Sheet
      sort-select.tsx             # Client. Native <select> bound to the ?sort param

    search/
      search-memory-provider.tsx  # Client. Recent queries; signed-in rows go to saved_searches
      record-shop-search.tsx      # Client. Records ?q= from the shop page
      saved-searches.tsx          # Client. Account-page list of remembered queries

    wishlist/
      wishlist-provider.tsx       # Client. Context; guest localStorage, signed-in wishlist_items
      wishlist-button.tsx         # Client. Heart on product cards
      wishlist-sheet.tsx          # Client. Saved-pieces drawer

    ui/                           # shadcn/ui generated primitives (Base UI based)
      button, sheet, badge, separator, skeleton, sonner, scroll-area, dialog, input   # in use
      card, dropdown-menu, slider, tabs                               # installed, currently unused

  lib/
    types.ts                      # SOURCE OF TRUTH: zod schemas for Product, filters, sort
    catalogue.ts                  # The 45 seed products + toEmbeddingText()
    embeddings.ts                 # embed() / embedAll() / tryEmbedAll(); HF on Vercel, Transformers locally
    lexical-search.ts             # Keyword ranking when a query vector cannot be produced
    site-url.ts                   # Canonical origin for metadata, sitemap, robots
    supabase.ts                   # server-only. Catalogue reads + match_products / match_related_products
    supabase/
      public-env.ts               # NEXT_PUBLIC_ URL + key; null when Auth cannot run
      browser.ts                  # createBrowserClient for Auth + cart_items
      server.ts                   # createServerClient + cookies; getClaims() for identity
    shopper.ts                    # server-only. Profile via getClaims(); never getSession() for authz
    auth-paths.ts                 # safeInternalPath() for post-login redirects
    cart-storage.ts               # Guest localStorage + signed-in cart_items merge/persist
    products.ts                   # server-only. FACADE: fetch / searchProducts / searchProductsMany / relatedProducts
    admin-products.ts             # server-only. Secret-key writes; re-embeds on every save
    admin-auth.ts                 # server-only. Password check, session cookie, requireAdmin()
    product-form.ts               # Shared admin form contract (no server-only): schema + echo state
    filter-products.ts            # Pure filtering + sorting over in-memory arrays
    filter-params.ts              # nuqs parsers, loaders, serializers (filters, sort, q)
    env.ts                        # server-only. Lazy, memoised, per-service env validation
    ai/schemas.ts                 # Tool input/output schemas + the ChatMessage type
    ai/catalogue-context.ts       # Cached name-only stock list injected into the assistant prompt
    nav.ts                        # Category display copy + representative imagery
    slug.ts                       # toSlug() / findBySlug()
    colors.ts                     # Colour-name -> swatch hex map + KNOWN_COLORS for the admin form
    format.ts                     # formatPrice() (whole vs cents), describeFilters()
    utils.ts                      # cn() (clsx + tailwind-merge)

scripts/
  seed.ts                         # Embeds the catalogue and upserts to Supabase
  optimize-images.mjs             # PNG -> WebP via sharp (one-off asset pipeline)

supabase/
  01_schema.sql                   # pgvector extension, products table, indexes, RLS
  02_match_products.sql           # The similarity-search RPC
  03_add_dresses.sql              # Widens the category check on existing projects
  04_shopper_auth.sql             # profiles + cart_items, RLS, grants, Auth trigger
  05_shopper_extras.sql           # cart size, wishlist_items, saved_searches
  06_match_related_products.sql   # Neighbours from a product's stored embedding

public/
  hero-ridgeline.webp             # Landing hero
  products/*.webp                 # studio product photos (seed catalogue)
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
                ('jackets','tops','pants','dresses','footwear','accessories','gear')),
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
only through the service-role key, which bypasses RLS entirely. Shopper Auth
does **not** change this: catalogue reads stay public.

### Shopper tables (`supabase/04_shopper_auth.sql`)

Run after `01_schema.sql`. Policies authorize with `(select auth.uid())` only —
never `user_metadata` (user-editable). New tables are `GRANT`ed to
`authenticated` so the Data API can see them; `anon` has no access.

**`profiles`** — display only, one row per Auth user (`user_id` PK →
`auth.users` on delete cascade). Columns: `email`, `display_name`, `avatar_url`,
`created_at`. Trigger `handle_new_shopper` (`SECURITY DEFINER`, `search_path = ''`,
`EXECUTE` revoked from `public`/`anon`/`authenticated`) copies provider name and
picture on signup. RLS: own row select/update/insert. Column grant on update is
`display_name, avatar_url` only.

**`cart_items`** — signed-in cart. Identity PK, `user_id` + `product_id`
(both cascade), `quantity` 1–99, index on `user_id`. After
`05_shopper_extras.sql` each line also has `size` (1–24 chars, default
`One size`) and uniqueness is `(user_id, product_id, size)` so XS and M of
the same jacket are separate rows. RLS: select/insert/update/delete own
rows; UPDATE has `USING` and `WITH CHECK`. Sequence is granted to
`authenticated`. Guest carts stay in the browser.

### Shopper extras (`supabase/05_shopper_extras.sql`)

Run after `04_shopper_auth.sql`. Same `(select auth.uid())` pattern; `anon`
has no access.

**`wishlist_items`** — signed-in saved pieces. Unique `(user_id, product_id)`,
index on `user_id`. RLS: own-row select/insert/delete. Guest wishlists stay
in `localStorage`.

**`saved_searches`** — recent shop and assistant queries. Unique
`(user_id, query)`, `source` is `shop` or `assistant`, query length 2–160.
Newest write wins on conflict. Index `(user_id, created_at desc)`.

### Related products (`supabase/06_match_related_products.sql`)

```sql
public.match_related_products(
  source_id uuid,
  match_count int default 4,
  similarity_threshold float default 0.15
) returns table (…same columns as match_products…)
```

Joins `products` to itself on the **stored** embedding. No query-time model.
Granted to `anon` and `authenticated`. The PDP Suspense rail calls this RPC
and falls back to same-category siblings if the function is missing or the
source row has a null vector.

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

- `CATEGORIES` — the 7-value tuple (including `dresses`), reused for the enum, the SQL check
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

`src/lib/products.ts` is the **only** module the storefront imports for product
data. It is the single place that decides between Postgres and the local
fallback:

```
fetchProducts(filters)         -> isSupabaseConfigured() ? selectProducts() : filterProducts(CATALOGUE)
searchProducts({query,...})    -> searchProductsMany([query])[0]
searchProductsMany({queries})  -> one batched embed, then match_products per vector
                                  (or rankByLexicalMatch when no embedder)
findProductBySlug(slug)        -> fetchProducts() then findBySlug()
relatedProducts(product, 4)    -> match_related_products(id) when Supabase is up;
                                  otherwise local cosine / same-category fallback
```

`searchProductsMany` exists because Hugging Face **serialises concurrent
requests**. Three parallel `tryEmbed` calls take ~15s each; the same three
strings in one `embedAll` take ~2s. The assistant's outfit search therefore
embeds every garment query in a single HTTP call, then fans out the
`match_products` RPCs.

When `canAttemptQueryEmbed()` is false (Vercel without `HF_TOKEN`), or the
hosted embedder fails, both search paths fall back to
`rankByLexicalMatch` in `src/lib/lexical-search.ts` so the navbar and
assistant always return.

The local fallback embeds the whole bundled catalogue once per process
(memoised, and **never** on Vercel) and does a plain dot product, so the
storefront *and* the assistant remain fully functional with nothing but a
`GROQ_API_KEY` on a local machine. Admin-created products exist only in
Postgres; they disappear from the grid if Supabase credentials are removed,
because `CATALOGUE` is a TypeScript literal and is never written to.

`supabase.ts`, `products.ts`, `admin-products.ts`, `admin-auth.ts`, and `env.ts`
all import `"server-only"`, which makes it a build error to pull them into a
client component.

**Four distinct failure states are handled separately:**

| State                                    | Behaviour                                                |
| ---------------------------------------- | -------------------------------------------------------- |
| Supabase not configured                  | Silent fallback to the bundled catalogue; Sign in hidden |
| Configured but tables missing / not seeded | `<SetupNotice>` with the exact SQL files and commands to run |
| Groq not configured                      | `/api/chat` returns HTTP **503** with an actionable message |
| Admin env incomplete                     | `/admin` shows `<SetupNotice>` rather than an unprotected editor |
| `NEXT_PUBLIC_` Auth env missing          | Catalogue can still use legacy server env names; Sign in stays hidden |

Query failures are caught in the page components and rendered as setup guidance
rather than thrown, so a half-configured project never shows an error overlay.

### Catalogue writes (`/admin`)

Reads go through `products.ts` and degrade to the bundled catalogue; **writes do
not degrade**, because `CATALOGUE` is a TypeScript literal. `/admin` therefore
requires Supabase, and says so via `<SetupNotice>` when it is missing.

```
/admin page.tsx        -> isAdminConfigured() ? (isSignedIn() ? editor : <AdminLogin>) : <SetupNotice>
saveProductAction      -> requireAdmin() -> parseProductForm() -> slug conflict check -> insert | update
deleteProductAction    -> requireAdmin() -> delete
```

Four things are worth knowing:

- **Auth is a shared password, not a user table.** The cookie holds
  `HMAC-SHA256(ADMIN_PASSWORD, "admin-session-v1")`, so there is no session
  store, and rotating the password invalidates every session. Comparisons run on
  fixed-width digests via `timingSafeEqual`. The cookie is `httpOnly`,
  `sameSite=lax`, and `secure` in production. This is **not** Supabase Auth and
  is independent of shopper GitHub / magic-link sessions (see §14).
- **Every action re-checks.** A server action is a public POST endpoint whatever
  rendered its form, so `requireAdmin()` runs inside the action rather than
  relying on the page-level gate.
- **Saves re-embed when they can.** `insertProduct` / `updateProduct` call
  `tryEmbed`. Locally that writes the `vector(384)` in the same statement as
  the row. On Vercel without `HF_TOKEN` the vector is omitted so the save
  still succeeds; the product stays in the grid and in related-by-category
  fallbacks, but is invisible to `match_products` until it is re-saved with
  an embedder.
- **Slug conflicts are caught in the action.** Slugs are derived from names and
  not a stored column (see §10), so there is no unique index to lean on; the
  action scans for a name that slugifies the same and reports it as a field
  error.

The form itself is load-bearing in two more ways:

- **Every field is controlled.** React 19 resets uncontrolled inputs once a form
  action settles, which would wipe the form under someone who mistyped one field.
- **Rejections echo the submitted values.** `saveProductAction` returns
  `readProductValues(formData)` alongside the errors, and the form re-seeds from
  those. That covers the case where the browser (or a password manager) filled a
  `<select>` without firing a React `change` event.

`productInputSchema` in `src/lib/product-form.ts` is the shared contract: the
client form and the action validate against the same schema, including a
40-character minimum on the description (the text that gets embedded). The form
counts towards that same exported `MIN_DESCRIPTION`. Images are an `https://`
URL or a path into `public/products`; there is no upload.

Edit is `?edit=<uuid>` on the same page. A stale id (deleted in another tab)
falls back to the add form. Delete is a two-click confirm on the row, not a
modal. A successful write calls `revalidatePath("/", "layout")`: one catalogue
change affects the landing rails, the shop grid, every product page, and the
assistant's search results. The sitemap is the exception — it is still generated
from `CATALOGUE` so builds never depend on the database.

Same-URL server actions never change `pathname`/`search`, so the global trail
would start on submit and never finish. Every admin `<form action>` therefore
renders `<TrailFormPending />` (see §13), which drives the bar from
`useFormStatus().pending`.

The shop's colour facet unions the seed colours with the colours of the products
currently on the page, so a colour introduced in `/admin` becomes filterable
without a redeploy. A colour with no matching product in the current result set
drops out of the list; that is cheaper than a distinct-colours query on every
shop render.

---

## 8. Semantic search pipeline

`src/lib/embeddings.ts` — same 384-d MiniLM space as the seeded rows. Mixing
another model without re-seeding silently corrupts every score.

| Environment | How a query is embedded |
| ----------- | ----------------------- |
| Local / seed / Docker (`VERCEL` unset) | Transformers.js, `onnx-community/all-MiniLM-L6-v2-ONNX`. Lazy `import()`, memoised pipeline. First call downloads ~25 MB. `{ pooling: "mean", normalize: true }`. |
| Vercel with `HF_TOKEN` | `POST` to `router.huggingface.co/hf-inference/.../pipeline/feature-extraction` for `sentence-transformers/all-MiniLM-L6-v2`. 8s abort. Response is L2-normalised here (token matrices are mean-pooled). In-process cache, 200 entries. |
| Vercel without a token | `canAttemptQueryEmbed()` is false. Search never starts ONNX. Keyword fallback. |

**Never call `pipeline()` on Vercel.** `onnxruntime-node` hangs the serverless
function, which is what made similar items, navbar search, and the assistant
spin forever after the first deploy.

- `tryEmbed` / `tryEmbedAll` return `null` instead of throwing when the
  embedder is unavailable, so callers can fall back.
- `embedAll` is the only path that talks to HF or Transformers. Anything that
  embeds more than one string **must** go through it — concurrent HF calls
  are rate-limited into multi-second waits each.
- This module deliberately imports neither `server-only` nor anything from
  Next.js, so `scripts/seed.ts` can reuse it under plain Node via `tsx`.

Navbar `GET /api/search` wraps `searchProducts` in `unstable_cache`
(`revalidate: 120`). The dialog aborts after 12s and shows an error instead
of spinning.

**What gets embedded** is not the description alone. `toEmbeddingText()` in
`catalogue.ts` concatenates name + category + colour + description, so
attribute-flavoured queries ("something warm in red") still match well:

```
"Alpine Shell Jacket Category: jackets. Colour: red. A three-layer waterproof hardshell…"
```

Similarity threshold is **0.15** in both paths (the SQL function's default
parameter and `SIMILARITY_THRESHOLD` in `products.ts`).

**Four search consumers, one function.** `searchProducts` (and
`searchProductsMany` for the assistant) is the only query-time search entry
point. The navbar dialog and `/api/search` ask it for 6 live suggestions; the
shop page asks it for 20 when `?q=` is set; the assistant asks it for 6 (or
2–3 per garment when styling). "You might also like" does **not** go through
`searchProducts` anymore — see `match_related_products` in §6.

**Native-module constraint:** Transformers.js still loads `onnxruntime-node`
locally and for `npm run seed`. `serverExternalPackages` keeps the `.node`
binaries out of the bundler. Production request paths must not call that
pipeline. Routes stay on the **Node runtime** (not Edge).

---

## 9. The AI pipeline, end to end

### Server: `src/app/api/chat/route.ts`

- `maxDuration = 60`, default Node runtime.
- Guard: returns 503 if `isGroqConfigured()` is false.
- Incoming messages are validated with `validateUIMessages<ChatMessage>()`;
  malformed bodies get a 400.
- System prompt is built per request: live `CATEGORIES`, a cached name-only
  stock list from `getCatalogueContext()` (`unstable_cache`, 300s), and the
  store policies. The stock list is only so the model can *reason*; it must
  still call `search_products` so the shopper gets clickable cards.
- `streamText({ …, messages: convertToModelMessages(messages, { tools }), stopWhen: isStepCount(4), tools })`
- Responds with `result.toUIMessageStreamResponse()`.

**`stopWhen: isStepCount(4)` is essential and easy to break.** The AI SDK
default stops after a single step, which would end the turn on the tool call and
never produce a spoken reply. Four steps are enough now that an outfit is
*one* batched search → optional filter → speak. Sequential per-garment searches
were the 132-second Vercel-killer (each Groq step re-read a growing context).

**Prompt rules that override everything else** (keep them at the *top* of the
string — buried mid-prompt they were ignored):

1. Stay in scope. Decline general knowledge, news, coding, medicine, law,
   money. One friendly sentence, then steer back to shopping.
2. Never name another brand or shop, even to say we do not carry it, even if
   the shopper said the name first.
3. Show, do not offer. If a garment is mentioned, search in this turn. Never
   end on "let me know if you'd like to see it."

The model is also told to read occasion, season, weather, budget, and the
shopper's own words about who they are dressing; to build a full look in one
search; and to stay under ~120 words because the cards already show price
and image.

### The two tools

| Tool              | Input                                          | Output                          |
| ----------------- | ---------------------------------------------- | ------------------------------- |
| `search_products` | `queries` (1–7 strings) + optional `category`, `color`, `minPrice`, `maxPrice` | `{ query, products, alternatives }` |
| `update_filters`  | all four constraints, all optional             | `{ filters: ProductFilters, matched: number }` |

`MAX_SEARCH_QUERIES` is **7** (one per category). Cap it at 4 and a browse
question like "what do you have for men" is rejected by Groq
(`invalid_request_error`) before `execute` runs. The prompt asks for one or
two *broad* queries on browse, and one query per garment on outfits.

A specific ask (one query plus a colour or category — inferred from the
query text if the model omits them) returns **one pick** in `products` and
up to two nearby pieces in `alternatives`. Browse questions (one query, no
colour/category) return up to four equal picks and no alternatives. Outfit
searches (2+ queries) return the first hit per garment. Duplicates are
dropped. `toModelOutput` labels the pick versus “also consider” so the
model recommends only the first card. The carousel features a single pick
and an “Also consider” row when alternatives exist. Passing the same
`tools` object into `convertToModelMessages` keeps that trim on replayed
history.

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
- Renders per message part: `text` (user bubbles right, assistant markdown left
  via `<AssistantMarkdown>` / Streamdown, with `isAnimating` only on the last
  message while `status` is `submitted` or `streaming`),
  `tool-search_products` (trail-blaze wait → `<ProductCarousel>` → error states),
  and `tool-update_filters` (filter chips + match count). While `status` is
  `submitted`, a local `<TrailBlazes>` row says “Thinking…” — the chat form
  `preventDefault`s, so it does **not** raise the global top bar. Streaming
  already has its own busy UI.
- **Tool-call side effects are applied exactly once.** Tool parts replay on
  every render, so applied `toolCallId`s are tracked in a `useRef<Set<string>>`.
- On an `update_filters` result it calls
  `router.push(serializeFilters("/shop", {...}))` and closes the panel. It
  navigates to `/shop` unconditionally, because the assistant can be opened from
  any page and filters are only meaningful against the grid.

The panel is opened from three places, all of which read `setOpen` from
`AssistantProvider` in the root layout: the sparkle icon in the navbar
(`AssistantIconTrigger`), the landing-page CTA (`AssistantButton`), and the
floating bottom-right bubble (`AssistantBubble`). The bubble is `position:
fixed`, respects `env(safe-area-inset-bottom)`, collapses to an icon on small
screens, and hides (`aria-hidden`, `tabIndex=-1`) while the sheet is open so
two launchers never compete.

---

## 10. Routing and rendering strategy

| Route                | Rendering                     | Why                                            |
| -------------------- | ----------------------------- | ---------------------------------------------- |
| `/`                  | **Static**, `revalidate = 3600` | Prerendered; hourly ISR window picks up catalogue edits without a redeploy |
| `/shop`              | **Dynamic**                   | Reads `searchParams` for filters, sort, and `q` |
| `/products/[slug]`   | **Dynamic**                   | Per-slug data plus a streamed Suspense boundary |
| `/admin`             | **Dynamic**, `maxDuration = 60`, noindex | Reads a session cookie; saves try to embed      |
| `/login`             | **Dynamic**, noindex-able via robots     | Redirects if `getClaims()` already has a shopper |
| `/account`           | **Dynamic**, `robots: noindex`           | Requires shopper claims; otherwise `/login`      |
| `/auth/callback`     | Dynamic route handler                    | PKCE `exchangeCodeForSession`, then `next` path  |
| `/api/chat`          | Dynamic, Node runtime, `maxDuration = 60` | Groq stream + batched catalogue search          |
| `/api/search`        | Dynamic, Node runtime, `maxDuration = 30` | Cached live suggestions for the navbar dialog   |
| `/icon.svg`, `/apple-icon.png` | Static (file convention)     | Replaced the default Next.js `favicon.ico`      |
| `/robots.txt`, `/sitemap.xml` | Static               | Sitemap from the bundled catalogue; robots disallow `/api/`, `/admin`, `/account`, `/auth/` |

Each of `/`, `/shop`, `/products/[slug]`, `/admin`, `/login`, and `/account`
also has a `loading.tsx`. Those files render `<TrailBlazes>` (and the shop/PDP
keep their skeletons). They cover the RSC gap; the global top bar in
`<TrailLoader>` covers the click-to-commit gap. See §13.

`<TrailLoader>` is a Client Component in the root layout, so it is part of
every route's First Load JS. Re-run `next build` for current sizes rather than
trusting an older measurement.

**Deliberate omission:** `/products/[slug]` has **no `generateStaticParams`**.
Adding it would make builds depend on the database being reachable at build
time. The sitemap sidesteps the same problem by generating from `CATALOGUE`
rather than querying Postgres.

**Streaming:** the product page wraps `<RelatedProducts>` in `<Suspense>` with a
skeleton fallback. The rail is one SQL round-trip (`match_related_products`);
the skeleton is still useful on a cold connection. Errors in the rail render
nothing rather than hanging the page.

**Category pages are query strings, not routes.** `/shop?category=jackets`
rather than `/categories/jackets`, so the nav, the filter rail, and the
assistant all write to one URL contract. Semantic search is the same idea:
`/shop?q=warm+for+an+alpine+start` rather than a dedicated results route.

**Slugs are derived, not stored.** `toSlug(name)` produces
`alpine-shell-jacket`; lookups scan the catalogue. This keeps pretty URLs
without a schema migration or a unique index to maintain. A real catalogue would
persist the slug as a column. `/admin` therefore has to catch two products whose
names slugify the same, because Postgres cannot.

---

## 11. URL-as-state (`nuqs`)

`src/lib/filter-params.ts` is the whole contract:

```ts
filterParsers      = { category, color, minPrice, maxPrice }   // parseAsStringLiteral / String / Float
sortParsers        = { sort: parseAsStringLiteral(SORT_OPTIONS).withDefault("featured") }
searchParsers      = { q: parseAsString }                      // semantic query, not a facet
shopParsers        = { ...filterParsers, ...sortParsers, ...searchParsers }

loadFilterParams   = createLoader(filterParsers)     // server: read
loadShopParams     = createLoader(shopParsers)       // server: read
serializeFilters   = createSerializer(filterParsers) // assistant: write facets, leave q alone
serializeShop      = createSerializer(shopParsers)
serializeSearch    = createSerializer(searchParsers) // navbar: a fresh /shop?q=…, no leftover facets
toProductFilters() // params -> ProductFilters (adds ids: null)
```

Parsers come from `nuqs/server` because the module is consumed by both the
Server Components that read `searchParams` and the client components that write
them. Sort is kept in a separate parser group because it is presentation, not
filtering, and must not leak into `ProductFilters`. `q` is kept out for the same
reason: it is a search, not a facet. On the shop page, a `q` of at least 2
characters switches the data path from `fetchProducts` to `searchProducts`; the
active-filter chips treat it as a dismissible chip like any other constraint.

Writers all use `{ shallow: false }`, which re-runs the Server Component so the
grid refetches from the source of truth. `<NuqsAdapter>` is mounted in the root
layout.

Four independent writers, one contract: `FilterRail`/`ActiveFilterChips`
(`useQueryStates`), `SortSelect` (`useQueryStates`), `SiteSearch`
(`serializeSearch` + navigation), and `ChatPanel`
(`serializeFilters` + `router.push`).

### Navbar search (`src/components/site-search.tsx`)

A command-palette dialog in the header, opened by the trigger or `⌘K` /
`Ctrl+K`. The shortcut label is chosen after mount so the server HTML does not
guess the OS. Live results debounce against `GET /api/search?q=…` (min 2
characters, max 6 products, same `searchProducts` primitive, cached 120s).
The client aborts after 12s and shows an error instead of an infinite
"Searching…" state. While that fetch is in flight the dialog shows
`<TrailBlazes>` and calls `signalBusy()` / `signalIdle()` so the global trail
runs too (see §13). Submitting, or clicking
"View all results", navigates to `/shop?q=…` via `serializeSearch`, which
deliberately drops leftover category/colour/price/sort so a fresh meaning search
is not constrained by a previous browse. Product rows in the dialog are plain
`<Link>`s to the PDP. The dialog form `preventDefault`s, so the document-level
submit listener does not start a second trail for a query that is too short to
navigate.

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

Two custom classes plus the trail wait (see §13): `.eyebrow` (small tracked
uppercase kickers), a `no-scrollbar` utility for the mobile product rails, and
the CSS-only `.trail-blaze` / `.trail-loader-*` motion. `html[data-trail-busy]`
sets `cursor: progress`. `prefers-reduced-motion: reduce` freezes the blazes
and the hiking bar.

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
  cart, the wishlist, the assistant, and the mobile filters. The navbar search
  is a `Dialog`, not a sheet — it is a command palette, not a drawer.

### Product imagery

Studio product photos on a consistent warm sand backdrop, plus a golden-hour
hero. Trail pieces and the newer wardrobe shots share that backdrop so the grid
does not split into two visual languages. They arrived as large PNGs and were
converted to WebP by `scripts/optimize-images.mjs`. Next's
image optimiser is configured for **WebP only**: asking it to also emit AVIF
produced corrupt files for some sources (Alpine Shell at `w=640`, Basalt
Softshell at `w=384`), which showed as a broken image on refresh.

`/admin` accepts an arbitrary `https://` image URL, so `images.remotePatterns`
is `{ protocol: "https", hostname: "**" }`. The trade-off is that the optimiser
will fetch any https image on request; narrow this to known hosts if the app is
ever exposed publicly. Local `/products/*.webp` paths do not need a pattern.

---

## 13. Global trail loader

The wait is a **painted trail**, not a spinner and not a blocking overlay. Three
diamond blazes (the marks painted on a tree) pulse in place; on navigation they
also hike along a thin ridgeline at the top of the viewport. The page underneath
stays interactive (`pointer-events: none` on the bar).

The split between two modules is load-bearing:

| Module | `"use client"`? | Why |
| ------ | --------------- | --- |
| `src/components/trail-blazes.tsx` | No | CSS-only. Route-level `loading.tsx` files are Server Components and cannot import a client module without becoming a client boundary. |
| `src/components/trail-loader.tsx` | Yes | Needs `usePathname` / `useSearchParams`, history patching, and document listeners. `useSearchParams` is wrapped in `<Suspense fallback={null}>`. |

`<TrailLoader>` is mounted once in the root layout, next to the assistant
bubble. It is **not** nprogress and it is **not** a full-screen curtain.

**Start** (any one of these):

- Capture-phase click on a same-origin `<a>` that will actually change
  `pathname` or `search`. Capture runs *before* Next.js `<Link>` calls
  `preventDefault`, which would hide the click from a bubbling listener. Modified
  clicks, `_blank`, `download`, hash, and `mailto:` are ignored.
- `submit` on a form that did not `preventDefault` (native server actions).
- `popstate` (back/forward).
- `history.pushState` / `replaceState` whose URL differs from the current
  location. Filter/sort buttons are not links; they go through nuqs, which
  writes history. nuqs **reassigns** `history.pushState` after mount, so the
  wrapper is re-installed on an interval if the `__trail` mark is missing.
- `signalBusy()` / `useTrailBusy(true)` / `<TrailFormPending />` for work that
  never changes the URL.

**Finish** when `pathname` + `search` changes, or on `signalIdle()` /
`useTrailBusy(false)` / form pending falling to false. `html[data-trail-busy]`
is removed at the same time. A short finishing animation (bar to 100%, fade)
runs before the node unmounts.

**Who drives it today**

- Navigation and nuqs filter/sort: automatic.
- Navbar search fetch: `signalBusy` / `signalIdle` in `site-search.tsx`.
- Admin sign-in, save, delete, sign-out: `<TrailFormPending />` inside each
  `<form action>`. Same-URL actions would otherwise leave the bar stuck.
- Shopper GitHub / magic-link / account sign-out: the same `<TrailFormPending />`
  inside those forms.
- Chat: local `<TrailBlazes>` only. The composer `preventDefault`s.
- Add to cart: toast + check, no trail. The action is effectively instant.

Do not import `trail-loader.tsx` from `loading.tsx`. Import `trail-blazes.tsx`.

---

## 14. Shopper accounts (Supabase Auth)

Optional, and **separate from `/admin`**. Mixing catalogue writes into shopper
OAuth accounts is a security mess; the HMAC cookie in `src/lib/admin-auth.ts`
stays.

| Surface | Mechanism |
| ------- | --------- |
| Shopper | Supabase Auth: **GitHub** OAuth (PKCE) and **email magic link**. No email+password in v1. |
| Admin   | Shared `ADMIN_PASSWORD` HMAC cookie. Unchanged. |
| Guest   | Browse and cart without an account. Sign in is hidden when `NEXT_PUBLIC_` Supabase env is missing. |

Cookie-aware clients follow the Next.js SSR docs. This repo is Next **15.5**, so
session refresh lives in `src/middleware.ts`, not the Next 16 `proxy.ts` name.

- `src/lib/supabase.ts` — session-less catalogue reads (unchanged).
- `src/lib/supabase/browser.ts` — `createBrowserClient` for Auth + `cart_items`.
- `src/lib/supabase/server.ts` — `createServerClient` + Next cookies.
- Identity: **`getClaims()`**, never `getSession()`, for authorization.

`signInWithGithub` / `signInWithMagicLink` / `signOutShopper` are server
actions. `/auth/callback` exchanges the PKCE `code` and redirects to a
same-origin `next` path (`safeInternalPath`). The header shows Sign in or an
avatar linking to `/account` (name, email, picture, sign out).

Configure once in the dashboard (not in code): run `04_shopper_auth.sql` and
`05_shopper_extras.sql`;
Authentication → URL config (Site URL + `http://localhost:3000/auth/callback`
on the allow list); enable **Email** magic links and **GitHub**. Paste the
GitHub Client ID/secret. The authorized redirect is the **Supabase**
callback URI shown on that provider page.

---

## 15. Cart

`src/components/cart/cart-provider.tsx` — React Context + `useReducer`, no
external state library.

- Actions: `hydrate`, `add`, `setQuantity`, `remove`, `clear`. Quantities are
  clamped to 1–99; setting a quantity below 1 removes the line.
- Derived values (`count`, `subtotal`, `synced`) are computed in a `useMemo`.
- **Guest persistence:** `localStorage` under `trailmark.cart.v1`. The reducer
  starts from an empty array so server and client markup agree, then adopts
  storage in an effect after mount. Stored JSON is validated with zod on read,
  and cleared if it fails to parse — a schema change can never wedge a user's
  cart.
- **Signed in:** hydrate from `cart_items` joined to `products` (drop lines whose
  product is gone). Mutations write through the browser client. On
  `INITIAL_SESSION` / `SIGNED_IN`, guest lines merge into Postgres (sum
  quantities, cap 99), then the guest key is cleared. Ignore `TOKEN_REFRESHED` /
  `USER_UPDATED` so a token refresh does not refetch and wipe an optimistic cart.
- The drawer shows a free-shipping progress line against a **$150** threshold,
  and “Saved to your account” when `synced`.
- **Checkout is intentionally a toast, not a flow.**
- **Size:** the PDP `SizePicker` (XS–XL) is a demo; every piece still ships as
  shown. The chosen size is stored on the cart line. Signed-in uniqueness is
  `(user_id, product_id, size)`.

### Wishlist and search memory

Same guest / signed-in split as the cart. `WishlistProvider` hydrates from
`localStorage` (`trailmark.wishlist.v1`) or `wishlist_items`.
`SearchMemoryProvider` records shop `?q=` and assistant `search_products`
queries; signed-in rows go to `saved_searches` and appear on `/account`.

**Sign-out must be a Client Component** (`SignOutButton`). A server-only
`signOutShopper` left the in-memory cart and wishlist in the root-layout
providers until refresh, and could write the account cart back into guest
storage. The button signs out, then clears those providers without persisting
the signed-in bag as a guest bag.

---

## 16. Code conventions and invariants

These are the rules the codebase holds itself to. Breaking them is how this
project regresses.

1. **`src/lib/types.ts` is the single source of truth** for product and filter
   shapes. Everything else derives from it. The admin form is the exception:
   `productInputSchema` in `src/lib/product-form.ts` describes what a human
   types, not a row that already exists.
2. **Validate at every runtime boundary with zod** — env vars, DB rows, RPC
   responses, tool arguments, `localStorage`, tensor output, admin `FormData`.
3. **`snake_case` for DB-shaped types**, so Supabase results validate with no
   mapping layer.
4. **TypeScript strictness is non-negotiable.** Beyond `strict`:
   `noUncheckedIndexedAccess`, `noImplicitOverride`,
   `noFallthroughCasesInSwitch`, `noUnusedLocals`, `noUnusedParameters`,
   `forceConsistentCasingInFileNames`. `@typescript-eslint/no-explicit-any` is
   an **error**, and type imports must be inline (`import { type Foo }`).
   `src/components/ui/**` is exempt from the import-style rule since it is
   generated.
5. **`server-only` guards** `env.ts`, `supabase.ts`, `products.ts`,
   `admin-products.ts`, `admin-auth.ts`, `shopper.ts`,
   `src/lib/ai/catalogue-context.ts`, and `src/lib/supabase/server.ts`. The
   secret key never crosses into a Client Component. `public-env.ts` is
   deliberately not `server-only` so the browser client and middleware can
   share it. `embeddings.ts` is also not `server-only` so the seed script can
   import it.
6. **Env validation is lazy and memoised**, so `next build` and unrelated routes
   work without secrets present.
7. **Comments explain *why*, never *what*.** The existing comments document
   non-obvious constraints (why HNSW, why `stopWhen(4)`, why normalise, why the
   font variable placement, why trail blazes are a separate server-safe file).
   Match that bar.
8. **Path alias `@/*` → `./src/*`.**

---

## 17. What is deliberately not built

Do not treat these as bugs:

- No checkout, payment, shipping, tax, or inventory.
- Shopper accounts exist (GitHub or magic link) with a synced cart, wishlist,
  and recent searches. There are still no orders. `/admin` is a single shared
  password, not a user table — no roles, no audit trail, and shopper GitHub
  accounts cannot write the catalogue.
- Size on the PDP is a demo picker, not real inventory. One image per product.
- No image upload: `/admin` takes an https URL or a path into `public/products`.
- No reviews, ratings, or stock levels.
- No pagination. The seed is 45 products; `/admin` can grow the catalogue, and
  the shop currently renders the whole result set on one page.
- No tests of any kind, and no CI.
- Footer "Help" and "About" columns are plain text, not links — there are no
  pages behind them.
- The global trail is a top bar, not a blocking overlay. Add-to-cart does not
  drive it; chat streaming has its own local wait.
- `metadataBase`, sitemap, and robots use `getSiteUrl()`
  (`NEXT_PUBLIC_SITE_URL` at build time, then Vercel hostnames, then
  localhost). Set the public URL in Vercel **before** the production build.
- The sitemap is generated from `CATALOGUE`, so products added in `/admin` do
  not appear in it. Changing that would make `next build` depend on the database.
- Four installed shadcn primitives are currently unused: `card`,
  `dropdown-menu`, `slider`, `tabs`.

---

## 18. Hard-won gotchas

Every one of these cost real debugging time.

1. **Font variables must be on `<html>`, not `<body>`** (see §12). Symptom: the
   entire site silently renders in Times.
2. **`stopWhen: isStepCount(4)`** — without it the assistant calls a tool and
   never speaks. Do not raise this to "one search per garment": sequential
   Groq steps re-read the whole conversation and an outfit took ~132s.
3. **`normalize: true` on the embedder** is what makes the Postgres cosine math
   valid. Removing it silently corrupts every similarity score.
4. **`ORDER BY` the raw `<=>` operator**, not the derived `similarity` alias, or
   the HNSW index is bypassed.
5. **Filter inside `match_products`**, not after it, or constrained searches
   return empty.
6. **`serverExternalPackages`** is mandatory for `onnxruntime-node` locally;
   the `.node` binaries fail to resolve at runtime without it. **Never invoke
   that pipeline when `process.env.VERCEL === "1"`** — the function hangs and
   similar items / search / chat spin forever. Use HF or lexical fallback.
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
12. **A browser extension or automation tool that injects DOM attributes**
    (Bitwarden's `bis_skin_checked`, Cursor's `data-cursor-ref`) will produce
    React hydration warnings that are *not* app bugs. Check whether the
    attribute diff contains only injected attributes before chasing one.
13. **React 19 resets uncontrolled inputs** after a form action settles. The
    admin form is fully controlled, and rejections echo `FormData` back, because
    a single mistyped field would otherwise wipe the rest — and because a
    `<select>` filled without a React `change` event would snap back to its
    default on re-render.
14. **Do not re-enable AVIF** in `next.config.ts` `images.formats`. It produced
    corrupt files for some of the product WebPs.
15. **`formatPrice` splits whole and fractional amounts.** `minimumFractionDigits:
    0` on everything made `$99.5` look truncated once `/admin` allowed cents.
    Whole prices still render as `$329`; fractional ones as `$99.50`.
16. **`loading.tsx` must import `trail-blazes.tsx`, never `trail-loader.tsx`.**
    The loader is a Client Component (`useSearchParams`). Importing it from a
    route `loading.tsx` would force that fallback into a client boundary.
17. **Listen for internal `<a>` clicks in the capture phase.** Next.js `<Link>`
    `preventDefault`s; a bubbling listener never sees the navigation start.
18. **nuqs overwrites `history.pushState` after mount.** A one-shot monkey-patch
    is silently replaced. The trail wrapper re-installs if its `__trail` mark
    is gone, otherwise filter/sort clicks never raise the bar.
19. **Same-URL server actions never change `pathname`/`search`.** Pair them with
    `<TrailFormPending />` or the bar starts on submit and never finishes.
20. **Never authorize with `getSession()`.** Use `getClaims()` (server) so
    identity is verified, not read from an untrusted cookie store.
21. **Ignore `TOKEN_REFRESHED` in the cart listener.** Refetching on every
    refresh races an optimistic cart and can drop lines the shopper just added.
22. **This is Next 15: session refresh belongs in `src/middleware.ts`.** Newer
    Supabase docs name the file `proxy.ts` (Next 16). Copying that name here
    means cookies never refresh.
23. **Batch embeddings.** Hugging Face throttles concurrent MiniLM calls
    (~15s each). One request with N `inputs` is ~2s. `searchProductsMany` and
    `tryEmbedAll` exist for that reason.
24. **`search_products.queries` max is 7.** Groq validates the tool schema
    *before* `execute`. A browse question that sends one query per category
    fails with `invalid_request_error` if the cap is 4.
25. **Hard assistant rules belong at the top of the system prompt** and should
    be restated at the end. Mid-prompt "never name Nike" was ignored; the
    model echoed the brand and offered to show a shoe later.
26. **Sign-out that only runs on the server** leaves `CartProvider` /
    `WishlistProvider` holding the account bag until refresh. Use the client
    `SignOutButton` and do not write that bag into guest `localStorage`.
27. **Do not commit `NEXT_PUBLIC_SITE_URL=http://localhost:3000` to Vercel.**
    It is baked into OG tags at build time.

---

## 19. Setting up from scratch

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
   `supabase/01_schema.sql`, then `supabase/02_match_products.sql`. Existing
   projects that already ran those files also need `supabase/03_add_dresses.sql`
   before the next seed, or dresses will fail the category check. For shopper
   accounts, also run `supabase/04_shopper_auth.sql`, then
   `05_shopper_extras.sql` (wishlist, saved searches, cart sizes), then
   `06_match_related_products.sql` (similar items from stored vectors).
4. Add `SUPABASE_SECRET_KEY`, then `npm run seed`. First run downloads the
   ~25 MB embedding model (local Node only).
5. For production search on Vercel, add `HF_TOKEN` (Hugging Face, free) to
   the Vercel project — **not** `NEXT_PUBLIC_` — and redeploy. Without it,
   search and chat still work via keywords; related products do not need it.
6. To edit the catalogue from the browser, add `ADMIN_PASSWORD` and visit
   `/admin`. Restart the dev server so the new variable is picked up.
7. Shopper login: Authentication → URL Configuration — Site URL
   `NEXT_PUBLIC_SITE_URL` (`http://localhost:3000` in dev), redirect allow list
   `{SITE_URL}/auth/callback` and localhost for local work. Enable **Email**
   (magic link) and **GitHub**. Paste the GitHub Client ID/secret into
   Authentication → Providers (authorized redirect is the **Supabase**
   callback URI shown there, not this app's `/auth/callback`). Restart
   `next dev` after env changes.
8. Vercel: set `NEXT_PUBLIC_SITE_URL` to the production origin at **build**
   time, plus the same secrets as `.env.local` except localhost URLs. Do not
   paste a whole local env file that still says `localhost:3000`.

The UI tells you which of these steps is outstanding rather than erroring.
