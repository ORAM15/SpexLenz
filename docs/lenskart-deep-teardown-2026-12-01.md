# Lenskart — deep teardown (patterns only) — 2026-12-01

Second, deeper pass over the reference eyewear storefront (live browser walk,
2026-12-01). Patterns and structure only. No reference text, brand names,
images or prices were copied; everything in SpexLenz keeps SpexLenz's own
branding, colours, words and the EyeKart product data (13 SKUs, KSh prices,
Gold = 75% of sale price).

## Header

- Sticky header. Transparent with light text while it sits over the hero;
  turns solid white with dark text after any scroll.
- Layout: logo left, nav centre-left, search / wishlist / cart icons right.
- A fixed circular help button sits bottom-right on every page and opens the
  home FAQ.

## Nav hover mega-menu

- Hovering a nav item opens a full-screen dark overlay; the page behind is
  dimmed.
- Left column: vertical grouping tabs (Shop / Services / Guides), each
  listing links to real routes.
- Right side: 3 large tiles — Frame Finder, Gold, Try at Home.
- Closes on Escape, on moving the pointer away, or on the X button.

## Search overlay

- Full-screen dark overlay, not a small dropdown.
- Large heading, one wide underlined input, close X.
- Live suggestions as you type (products, shapes, collections) plus recent
  searches and trending terms.
- Enter (or a suggestion) runs the search and lands on the filtered shop.

## Hero carousel

- Full-width, about full viewport height, 3 photo slides (still images with
  a slow Ken Burns zoom — labelled as photo slides, no video claim).
- Prev / Next arrows bottom-right; pause / play toggle bottom-left; a
  "slide 1 of 3" counter.
- Manual advance only, instant change, **no auto-advance** (the pause/play
  toggle pauses and resumes the slow zoom, since nothing auto-advances).

## Homepage block order

1. Hero carousel
2. Category tabs (Eyeglasses / Sunglasses / Try at Home / Gold) — one large
   image left, short intro + 3 tiles right; tab switch swaps content
   instantly, selected tab bold
3. Trending — 3 image tiles, 1 large left with heading overlaid + 2 smaller
   right
4. Shape scroller — horizontal strip of shape tiles (line drawing + label),
   left/right arrows scroll about one tile, arrows disable at the ends,
   tile click goes to the filtered listing
5. Material stories — left vertical list of materials (large name + short
   descriptor, each linking to a material-filtered listing), right one large
   image + call-to-action link
6. Collections — heading + intro + 3 image tiles linking to listings
7. Store services — image left, heading + 4 service links right (free eye
   test, try at home, free repair, book appointment)
8. Member-offers / Gold strip
9. FAQ accordion
10. Stores preview

Frame Finder quiz link stays prominent (hero call-to-action + mega-menu tile).

## Animation inventory

- Instant changes everywhere: tab switches, slide changes, menu open/close.
- No scroll-reveal / fade-in animations anywhere on the homepage.
- No marquee / ticker.
- Only motion: the slow Ken Burns zoom on hero slides (pausable) and the
  existing pointer-tilt on product cards.

## What was copied vs not copied

Copied (pattern only): header behaviour, mega-menu structure, dark search
overlay, hero controls + no auto-advance, the homepage block order above,
category tabs, trending layout, shape scroller, material stories,
collections, services block, black footer with link columns + large tagline.

Not copied: no brand directory (SpexLenz has no brands), no community /
portrait tiles (no real photos of people), no reference copy, names, images
or prices, no login walls, no fake ratings.

## Limits of this walk

- The 360° product viewer showed a blank area on the tested product — not
  reproduced.
- Virtual try-on was blocked at the camera step (camera permission / live
  camera unavailable in the walk) — SpexLenz keeps its photo-upload fallback.
- The lens configurator's step 3 (power entry) was not entered during the
  walk, so its exact behaviour is unrecorded here.
- The tested product page showed no "Similar frames" row — SpexLenz keeps
  its own similar-frames row anyway (v2 feature).
