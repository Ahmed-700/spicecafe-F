# Spices Cafe: online menu + WhatsApp ordering + admin panel

Next.js 16 (App Router, TypeScript) · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage) · Motion

- **Customer site:** home, full menu with search and filters, deals, item options (sizes, extras), and a cart. Once a dish is in the cart, its **Add** button becomes **− 1 +**. The cart's **"Order Now on WhatsApp"** button opens the cafe's WhatsApp with the order already typed out (items, extras, notes, prices, total, order type, name, and for delivery the address and SIM call number). The customer just presses Send.
- **Admin panel** (`/admin`): menu items and prices, photos, sold-out switches, deals (with a **deal builder**: pick menu items, add drinks, set your own price), add-ons, categories, and cafe settings (contact details, opening hours, open/closed, logo and home photo).

There is no online checkout, payment or order tracking: orders arrive on WhatsApp.

The database, its security rules and the seed menu live in the separate **`spices-cafe-supabase`** repository (SQL files you run once in Supabase).

---

## 1. Requirements

- Node.js 20 or newer (`node -v`)
- A Supabase project just for the cafe

## 2. Set up the database (one time)

Follow the README in the **`spices-cafe-supabase`** repository:

1. In the Supabase **SQL Editor**, run `01_schema.sql`, then `02_seed.sql` (the full menu), then `04_timed_deals_and_showcase.sql` (deal hours, Happy Hour Deals, Home Showcase).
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
To change the password: admin panel → **My Account** → Change password (needs the current password; logs out the other devices). Only accounts with `can_manage_account` ticked in Supabase (`staff_members`, see `06_account_access.sql`) see My Account. If it's forgotten: Supabase Dashboard → Authentication → Users → the user → set a new password.
Recommended Supabase settings (Authentication → Sign In / Providers): **Allow new users to sign up** off; under **Email**: *Secure password change* off, *Require current password when updating* on, *Minimum password length* 8.

## 5. Editing the menu and photos

Everything is done in the admin panel, with no code changes:

- **Prices, sizes, names, descriptions:** *Menu Items* → ✏️ on an item.
- **Sold out:** flip the switch next to the item, or tap a size to mark only that size sold out.
- **Photos:** open an item → **Upload photo**, or **Take photo** on a phone (opens the camera). The photo is compressed in the browser before uploading (max 1600px, WebP, about 200–400 KB), shown in a preview framed like the menu card (✕ to discard and retake), and saved only when you tap **Use this photo**. Replacing or removing a photo also deletes the old file from storage. Category photos are under *Categories*, and the logo and home page photo are under *Cafe Settings*. Until a photo is uploaded, the site shows a branded placeholder tile.
- **Deals:** *Deals* → **Create a deal**: search the menu and tap sizes to add items, type any drinks or extras in "Also included", then enter the deal price. The page shows what the items normally cost and how much customers save.
- **Deal hours (lunch / late-night deals):** open a deal → *When is this deal available?* → *Only at certain times* (presets, or your own times and days, Pakistan time). Timed deals live in the **Happy Hour Deals** category, which gets its own section on the home page (after New Launches), its own menu tab and the top of the Deals page. Outside its hours a deal is greyed out and can't be ordered; a cart holding an ended deal can't be sent until it's removed.
- **Home Showcase:** *Home Showcase* → pick up to 8 dishes or deals for the rotating card at the top of the home page, set optional labels, the animation (Fade / Slide / Zoom) and how long each photo stays on screen (2–5 seconds).
- **Extras:** *Add-ons & Sizes*: flat price (cheese slice) or per-size price (pizza toppings).
- **Open / closed, opening hours, announcement bar, contact details, social links:** *Cafe Settings*. The green "Cafe open" button at the top switches the website's open/closed badge.

## 6. Deploying

### Vercel

1. Push this repository to GitHub, then on [vercel.com](https://vercel.com): *Add New → Project* → import it. Leave **Root Directory** empty (`./`). `vercel.json` sets the framework, commands and Singapore region.
2. Add the environment variables from `.env.example` (`NEXT_PUBLIC_SITE_URL` = your live address, no trailing slash), plus `CRON_SECRET` (see *Keep Supabase awake* below).
3. Deploy. Every `git push` redeploys automatically.

### Any Node server (Render, Railway, VPS)

Build command `npm ci && npm run build`, start command `npm start` (it uses the `PORT` the host provides).

## 7. Keep Supabase awake (free plan)

The free Supabase plan pauses a project after about a week without database activity. The public menu is cached, so customer visits don't touch the database. To prevent pausing, Vercel calls `/api/keep-alive` **once a day** (06:00 UTC, about 11:00 AM in Pakistan; set in `vercel.json`), which does one tiny read.

One-time setup:
1. Generate a long random secret, e.g. `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
2. Vercel → Settings → Environment Variables → add `CRON_SECRET` with that value → **Redeploy**.
3. Check it under Vercel → your project → **Settings → Cron Jobs** (or **Logs**: look for "Supabase keep-alive OK").

Without `CRON_SECRET` the route refuses every call (401), so nobody else can trigger it. It only reads, never changes anything.

## Installable app (PWA)

Customers can install the site from the browser: the banner (closing it hides it until the next visit, or 30 minutes away), **Install** in the top bar, **Install app** in the footer, or the shareable page **/install**. Needs HTTPS; `localhost` works for testing, but only with `npm run build && npm start` (the service worker is off in `npm run dev`).

- `src/app/manifest.ts`: name, colours, icons. Icons are made from the logo with `npm run app-icons`.
- `src/lib/service-worker.ts`: served at `/sw.js`. Saves only built files, icons and `public/offline.html`; never pages, prices, admin or Supabase data.
- `src/lib/install.ts`: which way this browser can install, and when the banner shows.
- `/install/print` and `public/install/*.png`: the QR code the owner prints from **Menu Items → Share the app**. Made with `npm run install-qr`; only needed again if the address changes.
- `src/components/site/AppPrompts.tsx`: install banner and the "New version ready" message (shown after a new deployment, not after menu edits).

## 8. Backups

Supabase → Database → Backups (daily backups on paid plans). On the free plan, export regularly:
`npx supabase db dump --db-url "<connection string>" -f backup.sql`.

## 9. How it is built (for developers)

| Piece | Where |
|---|---|
| Customer pages | `src/app/(site)/` |
| Cart + WhatsApp order button | `src/components/site/Cart.tsx`, message text in `src/lib/whatsapp-order.ts` |
| Prices (sizes, extras) | `src/lib/pricing.ts` (tested in `pricing.test.ts`) |
| Menu/settings data (cached, refreshed on admin edits) | `src/lib/menu.ts` |
| Admin pages and actions | `src/app/admin/` (`actions.ts`, login in `auth-actions.ts`) |
| Deal builder | `src/components/admin/DealBuilder.tsx` + `ItemEditor.tsx` |
| Photo upload (compression, camera, preview) | `src/lib/image-compress.ts` + `src/components/admin/ImageUploader.tsx`; server checks in `src/app/admin/actions.ts` |
| Deal hours (lunch / late-night deals) | `src/lib/deal-time.ts` (tested in `deal-time.test.ts`), `src/components/site/DealTime.tsx`, admin `src/components/admin/DealHours.tsx` |
| Home Showcase (rotating hero card) | `src/components/site/HeroShowcase.tsx`, admin `src/components/admin/ShowcaseManager.tsx` + `/admin/showcase` |
| Supabase keep-alive | `src/app/api/keep-alive/route.ts` + `vercel.json` (`crons`) |
| Admin speed (prefetching, private cache) | `src/lib/admin-data.ts`, `src/lib/auth.ts` |
| Change password (My Account) | `src/app/admin/(panel)/account/`, `src/components/admin/ChangePasswordForm.tsx`, `changePassword` in `src/app/admin/auth-actions.ts`, rules in `src/lib/password.ts` |
| SEO: site address, titles, canonicals | `src/lib/env.ts` (`SITE_URL`, always `https://www.spices.cafe` live), `src/lib/seo.ts`, `next.config.ts` (redirects `spicecafe.vercel.app`) |
| SEO: structured data (Restaurant, menus, breadcrumbs) | `src/lib/structured-data.ts` (tested in `structured-data.test.ts`), `src/components/site/JsonLd.tsx` |
| Printable menu PDF (`/menu.pdf`, admin "Menu PDF" card) | `src/lib/menu-pdf/` (layout planner tested in `layout.test.ts`, design in `MenuPdf.tsx`), route `src/app/menu.pdf/route.ts`, fonts in `assets/fonts/` (SIL Open Font License) |
| Login protection | `src/proxy.ts` + `src/lib/auth.ts` + database Row Level Security |
| Design tokens (from Google Stitch) | `src/app/globals.css` |

**Security:** visitors can only read the menu (enforced by the database). Only a logged-in OWNER can change the menu, prices, photos or settings; every admin action re-checks the login, and the database enforces it again. Login attempts are rate-limited, uploaded images are type/size checked and re-encoded, and security headers are set in `next.config.ts`.

The database still contains the order tables and functions from the original online-checkout design. They are unused and harmless.
