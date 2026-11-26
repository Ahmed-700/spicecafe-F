# Spices Cafe: website + online ordering + admin panel

Next.js 16 (App Router, TypeScript) · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage, Realtime) · Motion

- **Customer site:** home, full menu with search and filters, item customisation (sizes, extras), cart, checkout (Delivery / Take Away / Dine-in, cash payment), live order tracking, WhatsApp ordering.
- **Admin panel** (`/admin`): live orders with a sound alert, one-tap status updates, kitchen ticket and receipt printing (80 mm), menu, prices, photos, deals, add-ons, categories, cafe settings and opening hours, staff accounts, and a sales dashboard.

The database, its security rules and the pricing logic live in the separate **`spices-cafe-supabase`** repository (SQL files you run once in Supabase).

---

## 1. Requirements

- Node.js 20 or newer (`node -v`)
- A free Supabase project: [supabase.com](https://supabase.com) → New project. **Use a new project just for the cafe.**

## 2. Set up the database (one time)

Follow the README in the **`spices-cafe-supabase`** repository:

1. In the Supabase **SQL Editor**, run `01_schema.sql`, then `02_seed.sql` (the full menu).
2. **Authentication → Users → Add user** (owner email + password, tick *Auto Confirm*), then run `03_create_owner.sql` with that email.
3. **Authentication → Sign In / Providers → Email:** turn off "Allow new users to sign up".

## 3. Configure and run

```bash
cd spices-cafe-web
npm install
cp .env.example .env.local      # then fill in the 3 Supabase values
npm run dev                     # http://localhost:3000   (admin: http://localhost:3000/admin)
```

| Script | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / run it |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit tests (pricing, phone validation, status rules, opening hours) |
| `npm run icons` | Regenerate the icon set after adding names to `scripts/gen-icons.mjs` |

> The menu pages are pre-built for speed and refresh automatically when you change something in the admin panel. `npm run build` reads the menu from Supabase, so set `.env.local` first.

## 4. Admin login

Open `/admin` and log in with the owner email and password from step 2.

- **Change your password:** Supabase Dashboard → Authentication → Users → your user → "Send password recovery", or ask another OWNER to use *Staff Accounts → Reset password*.
- **Add staff:** Admin → *Staff Accounts*. **STAFF** can handle orders and mark items sold out. **OWNER** can change everything.

## 5. Editing the menu and photos

Everything is done in the admin panel, with no code changes:

- **Prices, sizes, names, descriptions:** *Menu Items* → ✏️ on an item.
- **Sold out:** flip the switch next to the item, or tap a size to mark only that size sold out.
- **Photos:** open an item → *Upload photo*. Photos are resized and converted to WebP automatically (max 5 MB). Category photos are under *Categories*, and the logo and home page photo are under *Cafe Settings*. Until a photo is uploaded, the site shows a branded placeholder tile.
- **Deals:** *Deals*: price plus a "What's included" list (one line per thing).
- **Extras:** *Add-ons & Sizes*: flat price (cheese slice) or per-size price (pizza toppings).
- **Delivery fee, minimum order, opening hours, announcement bar, social links:** *Cafe Settings*.

## 6. Deploying

### Vercel (recommended)

1. Push this repository to GitHub, then on [vercel.com](https://vercel.com): *Add New → Project* → import it. The app is at the top of the repository, so leave **Root Directory** empty (`./`).
2. Add the 4 environment variables from `.env.example` (`NEXT_PUBLIC_SITE_URL` = your real domain).
3. Deploy, then add your domain under *Settings → Domains*.

The first build needs the database set up (step 2), because it reads the menu.

### Any Node server (VPS) with PM2

```bash
cd spices-cafe-web
npm ci
npm run build
npx pm2 start "npm start -- -p 3000" --name spices-cafe
npx pm2 save
```

Put Nginx or Caddy in front for HTTPS. If you run more than one server instance, set `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` to the same value on all of them.

## 7. Backups

- Supabase takes daily backups automatically on paid plans (Dashboard → Database → Backups).
- On the free plan, make your own copy regularly: Dashboard → Database → Backups, or with the CLI:
  `npx supabase db dump --db-url "<connection string>" -f backup.sql` (connection string from *Project Settings → Database*).

## 8. How it is built (for developers)

| Piece | Where |
|---|---|
| Pages (customer site) | `src/app/(site)/` |
| Admin pages | `src/app/admin/` (server actions in `actions.ts`, login in `auth-actions.ts`) |
| Placing an order | `src/app/actions/order.ts` → database function `place_order` (recalculates every price) |
| Shared pricing (cart display) | `src/lib/pricing.ts` (same rules as `_price_order` in SQL), tested in `pricing.test.ts` |
| Menu/settings data (cached, refreshed on admin edits) | `src/lib/menu.ts` |
| Login protection | `src/proxy.ts` (session refresh) + `src/lib/auth.ts` (checks on every admin page/action) + database RLS |
| Design tokens (from Google Stitch) | `src/app/globals.css` |

**Security:** every price is recalculated in the database; the browser's totals are ignored. Orders can only be created by the server (service key), and order status changes go through a database function that checks the staff role and the allowed transitions. Login and ordering are rate-limited. Uploaded images are type and size checked and re-encoded. Security headers (CSP, X-Frame-Options, Referrer-Policy) are set in `next.config.ts`.

**Rate limiting** is in-memory by default (fine for one server). On Vercel with heavy traffic, plug a shared store (e.g. Upstash Redis) into `src/lib/rate-limit.ts` via `setRateLimitStore()`.
