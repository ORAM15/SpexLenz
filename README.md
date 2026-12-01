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
| `#/cart` | Your cart — items, Gold upsell, coupon box (demo: no coupons exist), expandable bill details, demo checkout |
| `#/gold` | Gold membership — KSh 500/year, benefits, FAQ, join/leave (demo), or add Gold to the cart as a product |
| `#/book` | Book a free eye test — form saved to localStorage, confirmation reference |
| `#/tryon` | Virtual try-on — live camera (with photo-upload fallback) or one uploaded face photo, swipe the catalog, drag/resize/rotate the frame overlay |
| `#/services` | Services — Try at Home (pick up to 4 frames, request a trial) and Home Eye Test, both demo |
| `#/buying-guide` | Buying Guide — frame parts, sizes, face shapes, materials, lens coatings, prescription types, care tips, in plain words |
| `#/wishlist` | Wishlist — frames saved with the ♥, stored in this browser only |
| `#/finder` | Frame Finder — 4-question quiz (face shape, use, budget, fit) recommending 3 frames |
| `#/size-guide` | How frame sizes work — E-B-T, front width and fit labels, in plain words |
| `#/stores` | Our stores — demo Nairobi store, hours, book a free eye test |
| `#/about` | About SpexLenz |

Other features: cart drawer (add / remove / quantity, Gold totals, demo checkout — no payment taken, and the chosen lens power is shown on each cart line), full-screen search overlay (live suggestions + recent searches, saved in `spexlenz-recent-searches`), header search with a rotating placeholder, newsletter signup (localStorage only), pointer-parallax tilt cards (disabled under `prefers-reduced-motion` and on touch devices), mobile-responsive layout. Shop cards carry colour swatches you can tap to pick a colour, a camera try-on button, and a "Try at home" button; product pages have a sticky info column (the buy panel stays pinned while the gallery scrolls) with a "Select Lenses" button opening the 3-step lens drawer; product pages also show similar frames, a lens guide for that frame's lens types, and a link to the size guide. The shop has a right filter drawer with counts per facet (including Frame size S/M/L/XL) and a price-range slider, sharing one filter state with the category tabs, shape chips, sort and search. The home page has a "Recently viewed" row (real visits only) and a "See It. Try It." section explaining the two try-on entries (live camera and photo upload).

## How to deploy free

**GitHub Pages** (simplest — repo already exists at https://github.com/ORAM15/SpexLenz):
1. Push this folder to the repo (`main` branch).
2. GitHub → repo Settings → Pages → Source: "Deploy from a branch", branch `main`, folder `/ (root)`.
3. The site goes live at `https://oram15.github.io/SpexLenz/`.

**Vercel** (alternative): import the same repo, no build command, output directory `.` (root). It deploys as a static site.

## Latest update — v5 pattern sweep (1 Dec 2026)

The final pattern sweep — everything left in the Lens2Cart and Lenskart teardowns that is real, data-backed and implementable, embedded in SpexLenz's own words and branding:

- **Lens2Cart UI:** rotating header search placeholder (4 real prompts); live cart total in the header cart button; camera try-on button on shop cards and list rows; Shop by frame type tabs on home (Full Rim 10, Rimless 1, Semi-Rimless 1, Browline 1 — real counts); a bigger "See It. Try It." home section with the two try-on entries (live camera + photo upload); Gold sold as a product (Add Gold to cart — KSh 500, shown as a removable cart line in the drawer and on the cart page); Gold FAQ expanded to 7 questions with concrete benefits only; benefits strip under the hero (free delivery / 7-day returns / free eye test / free repair, demo-labelled — 7-day matches the product page and FAQ); Recently viewed row on home (real visits only, max 6); PDP benefits strip extended to 5 grounded items (store pickup, 7-day return window, free eye test, free repair check, free delivery for Gold members — the old "1-year warranty" claim was removed: no warranty length is stated in the catalog data or anywhere else).
- **Lenskart UX:** card test added to the size guide (rough guide, not a measurement); coupon box on the cart page — any code entered gets the honest answer "No coupons available at the moment." and the total never changes; "Try On" button in the shop toolbar; lens drawer filter pills verified to actually filter the package list (every pill matches at least one package).
- See "Pattern coverage" below for what was deliberately *not* embedded and why.

## Pattern coverage — Lens2Cart UI + Lenskart UX (v5, 1 Dec 2026)

The line drawn for this sweep: every **observable pattern** is embedded in SpexLenz's own words, branding and data. What cannot be embedded is their actual text, images, brand names, prices, code, vendor tech, real variant photos (each product has exactly 1 gallery image), and anything needing real sales data or real photos.

### Lens2Cart UI — embedded

- Rotating header search placeholder (4 real prompts) · live cart total in the header cart button · camera try-on button on shop cards and list rows · Shop by frame type tabs on home (real counts) · "See It. Try It." home section with both try-on entries · Gold sold as a product (KSh 500 cart line) · Gold FAQ, 7 questions, concrete benefits only · benefits strip under the hero · Recently viewed row (real visits only) · PDP benefits strip, 5 grounded items.
- From earlier versions: % OFF + Gold price on cards, shape tiles, spec-forward product pages, cart drawer, free eye-test booking form, pointer-tilt cards, colour swatches on cards, filter sidebar/drawer with counts + price slider, wishlist, similar frames, Frame Finder quiz, size guide, lens guide, stores page.

### Lens2Cart UI — deliberately NOT embedded

- SpecFit / TrynShop vendor try-on — a paid third-party widget; SpexLenz uses its own camera + photo try-on.
- "Best Sellers / New Arrivals" tabs — no real sales data or arrival dates exist; inventing them would be fake.
- Inconsistent % OFF (31% on the homepage vs 30% on collections for the same price pair) and inconsistent ratings — SpexLenz computes % OFF once from the numbers.
- Any Lens2Cart text, images, product names, reviews or prices — patterns only, all copy fresh.

### Lenskart UX — embedded

- Card test in the size guide (rough guide, not a measurement) · coupon box on the cart page (honest "no coupons" answer) · "Try On" button in the shop toolbar · lens drawer filter pills that actually filter the package list.
- From earlier versions: 3-step lens drawer (power type → lens package → power entry, power carried to the cart line), frame-size S/M/L/XL facet + display, full-screen search overlay with live suggestions + recent searches, buying guide, Try at Home + Home Eye Test services, shop-by-material tiles, home FAQ, live-camera try-on with photo fallback, stores page with open/closed status, transparent-to-solid sticky header, full-screen dark mega-menu, full-height hero carousel (manual advance, no auto-advance), right filter drawer, sticky product info column, dedicated cart page with expandable bill details.

### Lenskart UX — deliberately NOT embedded

- 3D face model and 360° viewer beyond the existing DEMO placeholder — needs vendor tech and real multi-angle photos.
- Campaign films — no video assets exist; the hero uses photo slides with a slow zoom.
- Login walls on wishlist, cart and booking — SpexLenz stays guest-friendly.
- Pincode gate for delivery information — SpexLenz shows a generic delivery estimate instead.
- Camera-only try-on with a dead end when blocked — SpexLenz always offers photo upload as a fallback.
- The ~27-group filter drawer — overkill for a 13-frame catalog; 8 facet groups suffice.
- Any Lenskart text, brand names, images, prices or code.

## Latest update — v4 QA fixes (1 Dec 2026)

A real-browser QA pass on the v4 live site found 7 code issues; all fixed, none committed yet:

1. **Sticky product column** — the buy panel scrolled off because the accordions sat outside the product grid, so the sticky column's grid row ended at its own height. The grid now has a tall left column (gallery + accordions + similar frames) and the info column is sticky inside that row, with its own internal scroll if it is taller than the viewport. On mobile the buy panel still sits right after the gallery.
2. **Lens drawer overlap** — drawers are now mutually exclusive: opening the cart, lens or filter drawer instantly closes any other open drawer, so "Frame Only" no longer leaves the lens drawer open behind the cart.
3. **Clipped headings** — `scroll-margin-top` (100px) on anchored elements, so headings no longer land under the sticky header after scroll-to.
4. **Filter Reset** — Reset now clears the applied filters immediately (grid, URL, count chip), not just the draft in the drawer. Sort and search text are kept.
5. **"All frames 0"** — the Category facet's "All frames" row now shows the true total (13) instead of 0, and no longer disappears when another category is picked.
6. **Cosmetics** — guaranteed space in "Gold price: KSh 8,400 (members save 25%)"; "Store pickup — free in Nairobi" no longer strands "Nairobi" alone on a line; the cart drawer's subtotal now follows the last item instead of sitting under a large empty gap; the shape scroller's native scrollbar is hidden (scroll still works).
7. **Swatches** — adding to cart from a shop card now uses the colour picked on that card (previously it always used the first variant). Colour names update everywhere (card label, product page, cart line); the photo does not swap, because there are no per-variant photos — see "Known issue — product photos" above.

## Latest update — v3 (1 Dec 2026)

The Lenskart gaps are filled: 3-step lens configurator on product pages (power type → lenses → power, with the power choice stored on the cart line), frame-size S/M/L/XL filter + size display, full-screen search overlay with live suggestions and recent searches, Buying Guide page, Services page (Try at Home up to 4 frames + Home Eye Test), shop-by-material tiles on the home page, home FAQ accordion, live-camera try-on with photo fallback, and a stores page with live open/closed status. Full detail in `docs/lenskart-teardown-2026-12-01.md`.

## Latest update — v2 (1 Dec 2026)

The Lens2Cart gaps are filled: sticky product bottom bar, colour swatches on shop cards, shop sidebar with facet counts + price slider + Grid/List toggle, wishlist (♥, `spexlenz-wishlist` in localStorage), similar frames on product pages, Frame Finder quiz, size guide, per-frame lens guide, Stores page, and a home "Member offers" strip (Gold 25% only — no other discounts invented). Full detail in `docs/lens2cart-teardown-2026-12-01.md`. A live-browser walk of lenskart.com is still running and will add a second pass later.

## What is demo (not real)

- **Reviews** on the home page — 6 short sample reviews, labelled DEMO. Replace with real SpexLenz customer reviews.
- **Store info** — address and phone are placeholders ("to be confirmed"). Hours shown (Mon–Fri 9–6, Sat 9–5, Sun 9–2) are demo data copied from the reference pattern.
- **Checkout** — demo only. No payment is taken, no order is placed, the cart lives in the browser.
- **Eye-test booking** — saved in the visitor's browser (localStorage) only. No email/SMS goes anywhere.
- **Gold membership** — joining is a demo toggle, or Gold can be added to the cart as a KSh 500 product line. No KSh 500 is charged either way.
- **Lens package prices** (KSh 1,200–4,500) — demo prices, to be confirmed.
- **Try-on overlay** — a simple 2D photo overlay (draggable/resizable) or a live-camera preview. It is not face-tracking 3D try-on.
- **Try at Home + Home Eye Test** — demo services. Trial requests are saved in the visitor's browser only; no frames are sent and no tester visits. No fee is charged in this demo.
- **Product photos** — the EyeKart catalog gallery URLs, reused as-is. Real SpexLenz photos to be added later.
- **Kids category** — the 13-frame catalog has no kids frames, so the Kids page shows an honest empty state for now.

## Known issue — product photos (found by real-browser QA, 1 Dec 2026)

**This cannot be fixed in code.** The gallery images come from the EyeKart catalog data (`data.js`, one photo per product) and several of them are screenshots of the EyeKart website itself, not clean product photos. Until Oram supplies real SpexLenz photos, the site labels photos as EyeKart catalog photos wherever they appear — no AI replacement photos were generated and no other images were hotlinked.

Affected uses seen in the QA:

- **Home hero, slides 2–3** — screenshots of the EyeKart site, with baked-in EyeKart UI and text.
- **Category images for Sunglasses and Gold** — EyeKart screenshots, not product photos.
- **Try at Home photo edges** — EyeKart UI visible at the edges of the photo.
- **Product cards** — Safari Aviator (EK-915), Gigiri (EK-505), Muthaiga (EK-308), Upper Hill (EK-007), Grand Rift (EK-001) and Naivasha (EK-522) show EyeKart screenshots, including `$` prices and camera EXIF text baked into the image.
- **Trending "Kibera" card (EK-902)** — the photo is mostly a marble surface; the glasses are barely visible or not visible at all.

Related limitation: every product has **exactly 1 gallery image** in the data, while most products have 2–4 colour variants. So tapping a colour swatch updates the colour name, the selection ring and the cart line — but the photo cannot change, because there is no photo of that colour. A true per-variant image swap needs real per-variant SpexLenz photos from Oram.

## What Oram needs to decide next

1. **Real store address + phone** — replace the DEMO placeholders in the home page, footer and About page.
2. **Real photos** — product photos (and any store/brand photos) for SpexLenz.
3. **Real Gold terms** — confirm the KSh 500/year price, the 25% saving, exclusions, renewal and cancellation rules.
4. **Real lens package prices** — confirm or replace the demo lens prices on product pages.
5. **Real reviews** — replace the 6 demo reviews with genuine customer words (with permission).
6. **Kids frames** — add kids products to the catalog, or drop the Kids nav link.
7. **Checkout + booking backend** — pick how real orders and real eye-test bookings should work (M-Pesa, WhatsApp, email, or a form service) — none is wired up yet.
8. **EK-902 price** — it shows KSh 18,500 with no compare-at price, as listed in the EyeKart source. Confirm this is the price SpexLenz should show.
9. **Returns window** — 7-day is now used consistently everywhere (hero strip, product page, FAQ); confirm the real policy with the uncle before launch.

## Files

- `index.html` — page shell, header, marquee, footer, cart drawer
- `styles.css` — all styling (light theme)
- `app.js` — router, shop filters, product page, cart, Gold, booking, try-on, tilt
- `data.js` — the 13 products (adapted from EyeKart, brand "SpexLenz")
