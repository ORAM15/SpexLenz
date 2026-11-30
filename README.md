# SpexLenz

A new eyewear storefront for Nairobi — eyeglasses, sunglasses and screen glasses, with virtual try-on, Gold membership and free eye-test booking.

**Live demo:** https://oram15.github.io/SpexLenz/ (GitHub Pages, free).

## What SpexLenz is

SpexLenz is a fresh brand and a fresh codebase. It is **not** EyeKart with a new skin: the name, the copy, the layout and the structure are new. Only the *product data* (frames, specs, prices) comes from EyeKart, because those are the real frames Oram already has. Everything the customer sees — the words, the sections, the buttons — was written fresh for SpexLenz.

## Where things come from

| Piece | Source | What was taken |
|---|---|---|
| Product data — 13 frames (SKUs EK-902, EK-804, EK-102, EK-915, EK-505, EK-308, EK-612, EK-007, EK-420, EK-204, EK-714, EK-522, EK-001): names, specs, variants, gallery photo URLs, prices | EyeKart catalog (`~/workspace/projects/EyeKart/assets/js/catalog-data.js`, read-only — SpexLenz never edits it) | Exact values, copied by script into `data.js`. Brand changed to "SpexLenz". One-line descriptions are fresh. |
| Layout, UI structure and flows | Lens2Cart (lens2cart.com), reverse-engineered 2026-12-01 with morluto/rea + a live browser walk | **Patterns only**: header nav, trust marquee, shop-by-shape tiles, % OFF + Gold price on cards, "See It. Try It." section, spec-forward product pages, Gold membership page, free eye-test booking, cart drawer, collection try-on, pointer-tilt cards. |
| Layout, UI structure and flows | Lenskart (lenskart.com), reverse-engineered 2026-12-01 with morluto/rea + a live browser walk | **Patterns only**: 3-step lens configurator, frame-size S/M/L/XL, full-screen search overlay with live suggestions + recent searches, buying guide, Try at Home + Home Eye Test services, shop-by-material tiles, home FAQ, live-camera try-on, store card with open/closed status. Full detail in `docs/lenskart-teardown-2026-12-01.md`. |
| Copy, reviews, photos of the store | Written fresh for SpexLenz | No Lens2Cart text, review text, product names or images were copied. No Lens2Cart prices were copied — every price shown is an EyeKart price. |

Gold price = 75% of the sale price (25% member saving), rounded to whole KSh.
% OFF = round((1 − sale ÷ compare-at) × 100). EK-902 has no compare-at price in the EyeKart source, so it shows **no** % OFF badge and no compare-at price — that is deliberate, not a bug.

## How to run (no build step, no npm)

This is a plain static site — HTML + CSS + JS, zero dependencies. Just open it:

```bash
cd SpexLenz
python3 -m http.server 8000
# then open http://localhost:8000
```

Or double-click `index.html`. (The HTTP server route is more reliable for localStorage in some browsers.)

## Pages (hash routes — one `index.html`)

| Route | Page |
|---|---|
| `#/` | Home — hero, shop-by-shape, featured frames, try-on banner, demo reviews, Gold banner, store info |
| `#/shop` | Shop — category tabs, shape / gender filters, sort, live search. `?cat=sunglasses`, `?shape=round`, `?q=aviator` |
| `#/product/EK-902` | Product detail — 3-step lens configurator (power type → lenses → power), colour swatches, spec table with size band, Gold upsell |
| `#/gold` | Gold membership — KSh 500/year, benefits, FAQ, join/leave (demo) |
| `#/book` | Book a free eye test — form saved to localStorage, confirmation reference |
| `#/tryon` | Virtual try-on — live camera (with photo-upload fallback) or one uploaded face photo, swipe the catalog, drag/resize/rotate the frame overlay |
| `#/services` | Services — Try at Home (pick up to 4 frames, request a trial) and Home Eye Test, both demo |
| `#/buying-guide` | Buying Guide — frame parts, sizes, face shapes, materials, lens coatings, prescription types, care tips, in plain words |
| `#/wishlist` | Wishlist — frames saved with the ♥, stored in this browser only |
| `#/finder` | Frame Finder — 4-question quiz (face shape, use, budget, fit) recommending 3 frames |
| `#/size-guide` | How frame sizes work — E-B-T, front width and fit labels, in plain words |
| `#/stores` | Our stores — demo Nairobi store, hours, book a free eye test |
| `#/about` | About SpexLenz |

Other features: cart drawer (add / remove / quantity, Gold totals, demo checkout — no payment taken, and the chosen lens power is shown on each cart line), full-screen search overlay (live suggestions + recent searches, saved in `spexlenz-recent-searches`), header search, newsletter signup (localStorage only), pointer-parallax tilt cards (disabled under `prefers-reduced-motion` and on touch devices), mobile-responsive layout. Shop cards carry colour swatches you can tap to pick a colour and a "Try at home" button; product pages have a sticky bottom bar (name, price, quantity, Add to Cart / Buy Frame Only) that hides while the main buy buttons are on screen; product pages also show similar frames, a lens guide for that frame's lens types, and a link to the size guide. The shop has a filter sidebar with counts per facet (including Frame size S/M/L/XL), a price-range slider and a Grid/List toggle, all sharing one filter state with the category tabs, shape chips, sort and search.

## How to deploy free

**GitHub Pages** (simplest — repo already exists at https://github.com/ORAM15/SpexLenz):
1. Push this folder to the repo (`main` branch).
2. GitHub → repo Settings → Pages → Source: "Deploy from a branch", branch `main`, folder `/ (root)`.
3. The site goes live at `https://oram15.github.io/SpexLenz/`.

**Vercel** (alternative): import the same repo, no build command, output directory `.` (root). It deploys as a static site.

## Latest update — v3 (1 Dec 2026)

The Lenskart gaps are filled: 3-step lens configurator on product pages (power type → lenses → power, with the power choice stored on the cart line), frame-size S/M/L/XL filter + size display, full-screen search overlay with live suggestions and recent searches, Buying Guide page, Services page (Try at Home up to 4 frames + Home Eye Test), shop-by-material tiles on the home page, home FAQ accordion, live-camera try-on with photo fallback, and a stores page with live open/closed status. Full detail in `docs/lenskart-teardown-2026-12-01.md`.

## Latest update — v2 (1 Dec 2026)

The Lens2Cart gaps are filled: sticky product bottom bar, colour swatches on shop cards, shop sidebar with facet counts + price slider + Grid/List toggle, wishlist (♥, `spexlenz-wishlist` in localStorage), similar frames on product pages, Frame Finder quiz, size guide, per-frame lens guide, Stores page, and a home "Member offers" strip (Gold 25% only — no other discounts invented). Full detail in `docs/lens2cart-teardown-2026-12-01.md`. A live-browser walk of lenskart.com is still running and will add a second pass later.

## What is demo (not real)

- **Reviews** on the home page — 6 short sample reviews, labelled DEMO. Replace with real SpexLenz customer reviews.
- **Store info** — address and phone are placeholders ("to be confirmed"). Hours shown (Mon–Fri 9–6, Sat 9–5, Sun 9–2) are demo data copied from the reference pattern.
- **Checkout** — demo only. No payment is taken, no order is placed, the cart lives in the browser.
- **Eye-test booking** — saved in the visitor's browser (localStorage) only. No email/SMS goes anywhere.
- **Gold membership** — joining is a demo toggle. No KSh 500 is charged.
- **Lens package prices** (KSh 1,200–4,500) — demo prices, to be confirmed.
- **Try-on overlay** — a simple 2D photo overlay (draggable/resizable) or a live-camera preview. It is not face-tracking 3D try-on.
- **Try at Home + Home Eye Test** — demo services. Trial requests are saved in the visitor's browser only; no frames are sent and no tester visits. No fee is charged in this demo.
- **Product photos** — the EyeKart catalog gallery URLs, reused as-is. Real SpexLenz photos to be added later.
- **Kids category** — the 13-frame catalog has no kids frames, so the Kids page shows an honest empty state for now.

## What Oram needs to decide next

1. **Real store address + phone** — replace the DEMO placeholders in the home page, footer and About page.
2. **Real photos** — product photos (and any store/brand photos) for SpexLenz.
3. **Real Gold terms** — confirm the KSh 500/year price, the 25% saving, exclusions, renewal and cancellation rules.
4. **Real lens package prices** — confirm or replace the demo lens prices on product pages.
5. **Real reviews** — replace the 6 demo reviews with genuine customer words (with permission).
6. **Kids frames** — add kids products to the catalog, or drop the Kids nav link.
7. **Checkout + booking backend** — pick how real orders and real eye-test bookings should work (M-Pesa, WhatsApp, email, or a form service) — none is wired up yet.
8. **EK-902 price** — it shows KSh 18,500 with no compare-at price, as listed in the EyeKart source. Confirm this is the price SpexLenz should show.

## Files

- `index.html` — page shell, header, marquee, footer, cart drawer
- `styles.css` — all styling (light theme)
- `app.js` — router, shop filters, product page, cart, Gold, booking, try-on, tilt
- `data.js` — the 13 products (adapted from EyeKart, brand "SpexLenz")
