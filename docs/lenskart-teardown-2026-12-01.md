# Lenskart reverse-engineering notes — 1 Dec 2026

How this was done: `morluto/rea` (REA 7.0.0) for the method, plus a live
browser walk of lenskart.com on 1 Dec 2026. Nothing was bought, no sign-in,
no form filled with real data. REA's own Playwright launch does not run in
this VM (bundled Chrome refuses outside Muse's browser), so the walk was
done in Muse's live browser instead — same evidence-led approach.

This file records PATTERNS only. No Lenskart text, brand names, prices,
images or code are copied into SpexLenz. SpexLenz prices come from EyeKart
(KSh); Gold is 75% of the sale price; EK-902 has no compare-at price and
no % OFF badge.

## Homepage (sections in order)

- Sticky header: logo, search, wishlist, cart, sign-in.
- Hero with rotating offers and category tiles (eyeglasses, sunglasses,
  screen glasses, kids).
- Shop-by-shape finder and shop-by-frame-type rows.
- Featured / best-seller carousels with product cards.
- "Try at Home" and "Home Eye Test" service banners.
- Trust strip (free shipping threshold, returns, warranty) and a footer
  with buying-guide and size-guide links.

## Listing pages

- Filter drawer with many facet groups (far more than a small catalog
  needs — about two dozen groups; we did NOT copy that depth).
- Sort, grid view, and infinite scroll instead of pagination.
- Cards show frame image, name, price, compare-at price and % OFF, plus
  colour swatches and a wishlist heart.

## Product page

- Image gallery with colour swatches and a size selector (S / M / L / XL
  frame sizes shown on the card and the detail page).
- Primary action is a "SELECT LENSES" button that opens the lens flow —
  the frame price alone is not the buy button.
- 360-degree view control on the gallery.
- Specs table (model, frame size, material, weight), similar frames, and
  a sticky buy bar.
- Wishlist and cart actions sit behind a sign-in prompt — we did NOT copy
  that: SpexLenz wishlist, booking and trial stay guest-friendly.

## Try-on

- Live-camera 3D face model: the walk found a camera-first flow with
  on-screen setup instructions (face the camera, good light, keep still).
- No photo-upload fallback was offered in the flow we walked — if the
  camera is unavailable or refused, the try-on is a dead end. That is a
  weakness, not a pattern: SpexLenz does camera AND photo upload, and
  never blocks on camera.

## 3-step lens flow (the pattern SpexLenz v3 copies)

1. Power type — with power, zero power, progressive, bifocal, frame only.
2. Choose lenses — lens packages shown as a combined Frame + Lens price,
   each with a plain-language benefit.
3. Add your power — submit later, enter manually, or upload a prescription.
   SpexLenz implements all three, on the product page (stacked sections,
   not a modal), and the chosen power is stored on the cart line.

## Services

- Try at Home: pick frames to try at home before buying. The reference
  charges a small trial fee (shown with a higher crossed-out fee) — SpexLenz
  records only the concept; our trial is a demo with no fee and no payment.
- Home Eye Test: an eye test done at the customer's home, booked from the
  same booking flow as the in-store test.

## Search

- Full-screen search overlay with a big input, live suggestions as you
  type, and recent searches. SpexLenz v3 copies this (suggestions from
  product names, shapes, collections and materials; recents in
  localStorage, max 5, clearable).

## Buying guide + frame-size guide

- A plain-language buying guide (frame parts, sizes, face shapes,
  materials, lens coatings, prescription types, care tips) and a frame-size
  guide with a "card test" for measuring. SpexLenz v3 has both
  (#/buying-guide, #/size-guide), written in our own words, with no
  medical claims.

## What was copied into SpexLenz v3

- 3-step lens configurator (on-page, stacked) with power carried to cart.
- Frame-size S/M/L/XL facet + size display on product pages.
- Full-screen search overlay with live suggestions + recent searches.
- Buying guide page and services pages (Try at Home, Home Eye Test).
- Shop-by-material tiles on the home page.
- Home FAQ accordion.
- Live-camera try-on with photo fallback.
- Stores page as a store card with live open/closed status.

## What was NOT copied (deliberately)

- The ~27-group filter drawer — too deep for a 13-frame catalog.
- Login walls on wishlist / cart / booking.
- Name + phone required before browsing or trying on.
- Pincode gate for delivery information.
- Camera-only try-on with no upload fallback.
- Any prices, offer wording, brand names, images or review text.

## Limits of this walk

- No checkout or populated-cart flow was observed (nothing added, nothing
  bought, per instructions).
- The lens configurator's payment and prescription-verification steps were
  not completed.
- Image-heavy effects (360 view, 3D face model quality) were observed in
  the live browser only; no frame-by-frame verification was done.
- The reference site changes often — treat this as a 1 Dec 2026 snapshot.
