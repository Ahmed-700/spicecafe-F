# Spices Cafe: online menu + WhatsApp ordering + admin panel

Next.js 16 (App Router, TypeScript) · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage) · Motion

- **Customer site:** home, full menu with search and filters, deals, item options (sizes, extras), and a cart. The cart's **"Order Now on WhatsApp"** button opens the cafe's WhatsApp with the order already typed out (items, extras, notes, prices and total). The customer just presses Send.
- **Admin panel** (`/admin`): menu items and prices, photos, sold-out switches, deals (with a **deal builder**: pick menu items, add drinks, set your own price), add-ons, categories, and cafe settings (contact details, opening hours, open/closed, logo and home photo).

There is no online checkout, payment or order tracking: orders arrive on WhatsApp.

The database, its security rules and the seed menu live in the separate **`spices-cafe-supabase`** repository (SQL files you run once in Supabase).

---

## 1. Requirements

- Node.js 20 or newer (`node -v`)
- A Supabase project just for the cafe

## 2. Set up the database (one time)

Follow the README in the **`spices-cafe-supabase`** repository:

1. In the Supabase **SQL Editor**, run `01_schema.sql`, then `02_seed.sql` (the full menu).
2. **Authentication → Users → Add user** (owner email + password, tick *Auto Confirm*), then run `03_create_owner.sql` with that email.
3. **Authentication → Sign In / Providers → Email:** turn off "Allow new users to sign up".

## 3. Configure and run

```bash
npm install
cp .env.example .env.local      # then fill in the Supabase URL and publishable key
npm run dev                     # http://localhost:3000   (admin: http://localhost:3000/admin)
```

| Script | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / run it |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit tests (prices, WhatsApp message, opening hours) |
| `npm run icons` | Regenerate the icon set after adding names to `scripts/gen-icons.mjs` |

> The menu pages are pre-built for speed and refresh automatically when you change something in the admin panel. `npm run build` reads the menu from Supabase, so set `.env.local` first.

## 4. Admin login

Open `/admin` and log in with the owner email and password from step 2.
To change the password: Supabase Dashboard → Authentication → Users → your user → "Send password recovery" (or set a new one there).

## 5. Editing the menu and photos

Everything is done in the admin panel, with no code changes:

- **Prices, sizes, names, descriptions:** *Menu Items* → ✏️ on an item.
- **Sold out:** flip the switch next to the item, or tap a size to mark only that size sold out.
- **Photos:** open an item → *Upload photo* (resized and converted to WebP automatically, max 5 MB). Category photos are under *Categories*, and the logo and home page photo are under *Cafe Settings*. Until a photo is uploaded, the site shows a branded placeholder tile.
- **Deals:** *Deals* → **Create a deal**: search the menu and tap sizes to add items, type any drinks or extras in "Also included", then enter the deal price. The page shows what the items normally cost and how much customers save.
- **Extras:** *Add-ons & Sizes*: flat price (cheese slice) or per-size price (pizza toppings).
- **Open / closed, opening hours, announcement bar, contact details, social links:** *Cafe Settings*. The green "Cafe open" button at the top switches the website's open/closed badge.

## 6. Deploying

### Vercel

1. Push this repository to GitHub, then on [vercel.com](https://vercel.com): *Add New → Project* → import it. Leave **Root Directory** empty (`./`). `vercel.json` sets the framework, commands and Singapore region.
2. Add the 3 environment variables from `.env.example` (`NEXT_PUBLIC_SITE_URL` = your live address, no trailing slash).
3. Deploy. Every `git push` redeploys automatically.

### Any Node server (Render, Railway, VPS)

Build command `npm ci && npm run build`, start command `npm start` (it uses the `PORT` the host provides).

## 7. Backups

Supabase → Database → Backups (daily backups on paid plans). On the free plan, export regularly:
`npx supabase db dump --db-url "<connection string>" -f backup.sql`.

## 8. How it is built (for developers)

| Piece | Where |
|---|---|
| Customer pages | `src/app/(site)/` |
| Cart + WhatsApp order button | `src/components/site/Cart.tsx`, message text in `src/lib/whatsapp-order.ts` |
| Prices (sizes, extras) | `src/lib/pricing.ts` (tested in `pricing.test.ts`) |
| Menu/settings data (cached, refreshed on admin edits) | `src/lib/menu.ts` |
| Admin pages and actions | `src/app/admin/` (`actions.ts`, login in `auth-actions.ts`) |
| Deal builder | `src/components/admin/DealBuilder.tsx` + `ItemEditor.tsx` |
| Admin speed (prefetching, private cache) | `src/lib/admin-data.ts`, `src/lib/auth.ts` |
| Login protection | `src/proxy.ts` + `src/lib/auth.ts` + database Row Level Security |
| Design tokens (from Google Stitch) | `src/app/globals.css` |

**Security:** visitors can only read the menu (enforced by the database). Only a logged-in OWNER can change the menu, prices, photos or settings; every admin action re-checks the login, and the database enforces it again. Login attempts are rate-limited, uploaded images are type/size checked and re-encoded, and security headers are set in `next.config.ts`.

The database still contains the order tables and functions from the original online-checkout design. They are unused and harmless.
