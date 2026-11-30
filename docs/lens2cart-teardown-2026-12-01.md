# Lens2Cart reverse-engineering notes — 1 Dec 2026

How this was done: `morluto/rea` (REA 7.0.0) for the method, plus a live
browser walk of lens2cart.com (1 Dec 2026, 01:43–02:08 IST). Nothing was
bought, no sign-in, no form filled with real data. REA's own Playwright
launch does not run in this VM (bundled Chrome refuses outside Muse's
browser), so the walk was done in Muse's live browser instead — same
evidence-led approach, screenshots/DOM in the browser session.

This file records PATTERNS only. No Lens2Cart text, images, product names,
reviews or prices are copied into SpexLenz. SpexLenz prices come from
EyeKart; Gold at KSh 500/yr is SpexLenz's own chosen price (see README).

## What Lens2Cart is

- Shopify store, Nairobi optical shop (Doctor's Park, 3rd Parklands).
- Homepage sections in order: header + nav, category tiles, shape finder,
  Shop by Frame Type tabs, featured carousel, Best Seller / New Arrival tabs,
  Men / Women / Kids tabs, "See It. Try It." try-on section, Weekend Special
  tabs, trust marquee, store block, testimonials, footer.
- Header: search with rotating placeholder, Sign In / My Account, Wishlist,
  Cart with KSh total, gold membership button in the nav.

## Try-on (the key finding)

- Provider: SpecFit by TrynShop (branded in-dialog, iframe-based).
- Product page entry: live-camera AR first — dialog opens with
  "Starting camera...". Controls inside: PD measuring, Edit PD, Add to Cart,
  Product Details, Share Look, Try On / Best Fit toggle, prev/next product
  arrows, colour thumbnails to switch frames inside try-on.
- Collection entry: photo-first — an "Add Your Photo" modal (Use Live Camera
  / Upload Photo, Take Photo, Retake, Add My Photo, "Photo Saved"), with the
  note that the photo stays in the browser and is never uploaded.
- SpexLenz today only does the photo-upload version. Live-camera AR is a
  future upgrade, and SpexLenz should NOT buy SpecFit — EyeKart's in-house
  VTO approach is the model; the pattern to copy is the two entry points
  (per-product camera + per-collection photo), not the vendor.

## Pricing pattern (verified across many cards)

- Three tiers on every discounted card: sale price, strikethrough
  compare-at price, % OFF badge, plus a separate Gold member-price banner
  with the absolute saving.
- Gold = 75% of the sale price (25% off sale). Sale is roughly 30% off
  compare-at. SpexLenz uses exactly this formula on EyeKart prices.
- Gold membership itself is sold as a simple product: KSh 500/year,
  12-month access, "Add to cart" — plus a persistent header button and a
  cart-drawer upsell.

## Product page

- Specs shown: SKU, E-B-T (eye-bridge-temple), frame size in mm + fit label,
  frame material, frame shape, weight in grams. Also 2-year warranty,
  7-day returns, free eye test, free repair, COD available.
- Buy flow: quantity stepper, "Choose Lenses" (Complete Glasses panel) and
  "Buy Frame Only" buttons, sticky bottom bar repeating name/price/quantity
  and both buttons. Accordions: About This Frame, Lens Types, Complete Lens
  Info. Similar Products + Customers also viewed carousels.
- SpexLenz already has: spec table, Complete vs Frame Only toggle, lens
  packages, sticky bar is still missing — add it next.

## Collections

- Left filter sidebar with counts per facet: Category, Price (range slider),
  Frame Type (Rimless / Full Rim / Half Rim / Metal / Plastic), Frame Shape,
  Gender, Temple Material, Weight (grams), Colour. Top pill nav across
  collections. Sort: Most Relevant / Best Selling / Price low-high / Price
  high-low / Newest. Grid/List toggle. 8 cards per page.
- Cards: 2 images each, colour swatch radios selectable on the card,
  camera-icon try-on button, price + compare-at + % OFF, Gold banner,
  "Choose Your Colors" button.
- SpexLenz already has: shape/gender/category filters, sort, search,
  swatches on product pages. Still missing: swatches ON the cards, left
  sidebar with counts, price slider, grid/list toggle.

## Gold membership

- Sold as a product, not a settings page. Benefits listed: 25% member
  savings, priority service, exclusive offers, 12-month access. FAQ with 7
  questions (membership, cost, benefits, sign-up, exclusions, cancel,
  auto-renew) — answers were truncated/timed out in the walk, not verified.
- SpexLenz already has the Gold page + join/leave demo toggle. The vague
  benefits ("priority service", "exclusive offers") are a weakness to avoid:
  SpexLenz Gold terms should be concrete.

## Booking (free eye test)

- Single-page request form, NOT a confirmed booking: appointment type
  (Eye test / Frame styling / Lens consultation / Repair), preferred date,
  preferred time, name, email, phone (optional), message, Send. Note says
  booking is subject to confirmation.
- SpexLenz booking already matches this (request form saved locally, SPX
  reference). Do not present it as a confirmed slot.

## Cart

- Drawer: item count, subtotal, Gold membership upsell block, empty state,
  Return to Shop. Cart page repeats the same + Secure checkout. No delivery
  or payment options are shown on an empty cart; populated-cart checkout
  could not be observed without adding an item (not done).
- SpexLenz already has: drawer, totals, Gold upsell, demo checkout (no
  payment taken). Good match.

## Search

- Header search box; results page shows result count, same filter taxonomy,
  sort limited to Most Relevant / Price low-high / Price high-low.

## Do NOT copy

- Inconsistent % OFF for the same price pair (31% on homepage, 30% on
  collections) and inconsistent ratings (4.8 homepage vs 4.7 store page).
  SpexLenz computes % OFF from the numbers, once, everywhere.
- No visible pagination control on collections even though `?page=2` works.
- Typos in the live UI, vague Gold benefits, repeated identical product
  names across variants, nav label that jumps straight to one collection.
- No tilt/parallax or scroll animation was observed in this walk (the Oct
  source-level tilt finding stands as source evidence only — do not assume
  the effect is visible to users).

## Limits of this walk

- Populated-cart checkout (delivery/payment) not observed. Post-photo
  try-on overlay and lens configurator did not open in the session. Gold
  FAQ answers not verified. Many product images failed to load in the test
  browser, so image-dependent effects are unverified. Site was slow in
  places (several clicks timed out).
