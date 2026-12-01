/* SpexLenz — plain-JS single-page storefront. No build step, no dependencies.
   Data: window.SPEXLENZ_PRODUCTS (data.js). Cart/bookings/newsletter in localStorage. */
(function () {
  'use strict';
  var PRODUCTS = window.SPEXLENZ_PRODUCTS || [];
  var view = document.getElementById('view');

  /* ---------- helpers ---------- */
  function fmt(n) { return 'KSh ' + Number(n || 0).toLocaleString('en-KE'); }
  function goldPrice(p) { return Math.round(p.price * 0.75); }
  function offPct(p) { return p.compareAtPrice ? Math.round((1 - p.price / p.compareAtPrice) * 100) : null; }
  function bySku(sku) { return PRODUCTS.find(function (p) { return p.sku === sku; }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fitLabel(p) { return p.lensWidth <= 49 ? 'Narrow Fit' : p.lensWidth >= 54 ? 'Wide Fit' : 'Medium Fit'; }
  function frontWidth(p) { return p.lensWidth * 2 + p.bridge; }
  /* Frame-size band from lens width — a rough guide only, not a rule. */
  function sizeBand(p) { var w = p.lensWidth; if (w < 50) return 'S'; if (w <= 51) return 'M'; if (w <= 53) return 'L'; return 'XL'; }
  function sizeBandLabel(b) { return { S: 'S · Small', M: 'M · Medium', L: 'L · Large', XL: 'XL · Extra large' }[b] || b; }
  /* Lens configurator: power types shown on product pages (step 1). */
  /* Lens drawer step 1: 4 cards — Progressive and Bifocals are one combined choice. */
  var POWER_TYPES = [
    { key: 'power', label: 'With Power', sub: 'Single-vision lenses made to your prescription' },
    { key: 'zeropower', label: 'Zero Power (screen)', sub: 'Plain lenses with a blue-cut screen filter — no prescription needed' },
    { key: 'progressive', label: 'Progressive / Bifocals', sub: 'Distance and reading in one lens — progressive, or bifocal with a visible line' },
    { key: 'frame', label: 'Frame Only', sub: 'Just the frame — add lenses later' }
  ];
  function powerTypeLabel(k) { var t = POWER_TYPES.filter(function (x) { return x.key === k; })[0]; return t ? t.label : k; }
  function sphOptions(sel) {
    var out = '';
    for (var v = 6; v >= -6; v -= 0.25) {
      var s = (v > 0 ? '+' : '') + v.toFixed(2);
      out += '<option value="' + s + '"' + (s === sel ? ' selected' : '') + '>' + s + '</option>';
    }
    return out;
  }
  function cylOptions(sel) {
    var out = '';
    for (var v = -0.25; v >= -4; v -= 0.25) {
      var s = v.toFixed(2);
      out += '<option value="' + s + '"' + (s === sel ? ' selected' : '') + '>' + s + '</option>';
    }
    return out;
  }
  function powerSummary() {
    if (pdp.powerType === 'frame') return 'Frame Only — no lenses';
    if (pdp.powerType === 'zeropower') return 'Zero Power · No prescription needed';
    var base = powerTypeLabel(pdp.powerType);
    if (pdp.powerChoice === 'later') return base + ' · Power to be submitted (within 15 days)';
    if (pdp.powerChoice === 'upload') return base + ' · Prescription uploaded' + (pdp.rxFileName ? ' (' + pdp.rxFileName + ')' : '');
    var re = 'RE SPH ' + pdp.reSPH;
    var le = pdp.samePower ? 'LE same as RE' : 'LE SPH ' + pdp.leSPH;
    var s = base + ' · ' + re + ' / ' + le;
    if (pdp.addCyl) s += ' · CYL ' + pdp.reCYL + ' / AXIS ' + pdp.reAXIS + '°';
    return s;
  }
  function lensLabel(c) { return (c || '').replace(/_/g, ' ').replace(/\b\w/g, function (m) { return m.toUpperCase(); }); }
  function deliveryDate() { var d = new Date(); d.setDate(d.getDate() + 3); return d.toLocaleDateString('en-KE', { weekday: 'short', day: 'numeric', month: 'short' }); }
  function toast(msg, kind) { var t = document.getElementById('toast'); t.textContent = msg; t.className = 'toast show' + (kind === 'info' ? ' info' : ''); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('show'); }, 2600); }

  /* Demo lens packages (v3 prices kept). tags drive the step-2 filter pills. */
  var LENS_PACKAGES = [
    { name: 'Standard clear lenses', price: 1200, note: 'Everyday single-vision clarity', tags: ['bestsellers', 'high'], features: ['Single-vision clarity', 'Scratch-resistant coating', 'UV protection'] },
    { name: 'Anti-glare coating', price: 2000, note: 'Less reflection, clearer night vision', tags: ['bestsellers', 'work', 'high'], features: ['Less reflection, clearer night vision', 'Easier on screens', 'Scratch-resistant coating'] },
    { name: 'Blue-light filter', price: 2500, note: 'Easier on the eyes during screen time', tags: ['work', 'high'], features: ['Filters blue light from screens', 'Easier on the eyes during screen time', 'Anti-glare coating included'] },
    { name: 'Photochromic lenses', price: 3500, note: 'Darken outdoors, clear indoors', tags: ['coloured'], features: ['Darken outdoors, clear indoors', 'UV protection', 'Single-vision clarity'] },
    { name: 'Polarized sun lenses', price: 4500, note: 'Cuts glare for bright days', tags: ['coloured'], features: ['Cuts glare for bright days', 'UV protection', 'Great for driving'] }
  ];
  var SLOTS = ['09:00', '10:30', '12:00', '14:00', '15:30', '17:00'];
  var SHAPE_TILES = [
    { key: 'cat-eye', label: 'Cat-Eye', glyph: '😼' },
    { key: 'square', label: 'Square', glyph: '▣' },
    { key: 'rectangle', label: 'Rectangle', glyph: '▭' },
    { key: 'round', label: 'Round', glyph: '◯' },
    { key: 'aviator', label: 'Aviator', glyph: '🕶' },
    { key: 'wayfarer', label: 'Wayfarer', glyph: '▤' }
  ];
  // Wayfarer has no exact shape in this catalog — map it to the closest classics.
  var SHAPE_MAP = { 'cat-eye': ['cat-eye'], 'square': ['square'], 'rectangle': ['rectangle'], 'round': ['round'], 'aviator': ['aviator'], 'wayfarer': ['square', 'rectangle'], 'octagonal': ['octagonal'], 'browline': ['browline'], 'rimless': ['rimless'], 'semi-rimless': ['semi-rimless'] };
  var DEMO_REVIEWS = [
    { stars: 5, text: 'The try-on tool made it so easy to pick a shape. The frames arrived well packed and fit just as they looked on screen.', name: 'Amina K. — Nairobi' },
    { stars: 5, text: 'Booked a free eye test on a Saturday morning and was seen on time. Friendly team, no pressure to buy.', name: 'Brian O. — Westlands' },
    { stars: 4, text: 'Good value for the quality. The Gold price saved me a decent amount on my second pair.', name: 'Wanjiru M. — Karen' },
    { stars: 5, text: 'My screen glasses ended the end-of-day headaches. Light, comfortable, and they look smart at work.', name: 'Kevin M. — Kilimani' },
    { stars: 5, text: 'Ordered sunglasses with prescription lenses. Delivery was quick and the case and cloth were a nice touch.', name: 'Faith N. — Parklands' },
    { stars: 4, text: 'The size details on each product actually helped — I knew the fit before ordering. Would shop again.', name: 'David O. — Lavington' }
  ];

  /* ---------- state: cart + gold ---------- */
  function loadCart() { try { return JSON.parse(localStorage.getItem('spexlenz-cart') || '[]'); } catch (e) { return []; } }
  function saveCart(c) { localStorage.setItem('spexlenz-cart', JSON.stringify(c)); updateCartCount(); }
  function isGold() { return localStorage.getItem('spexlenz-gold') === 'yes'; }
  function updateCartCount() {
    var cart = loadCart();
    var n = cart.reduce(function (a, i) { return a + i.qty; }, 0);
    document.getElementById('cartCount').textContent = n;
    /* Live cart total beside the count (Lens2Cart header pattern): shown only
       when the cart is not empty; an empty cart shows just "Cart". */
    var tot = document.getElementById('cartTotal');
    if (tot) tot.textContent = n ? ' · ' + fmt(cartTotals().sub) : '';
  }

  /* ---------- wishlist (localStorage: spexlenz-wishlist) ---------- */
  function loadWish() { try { return JSON.parse(localStorage.getItem('spexlenz-wishlist') || '[]'); } catch (e) { return []; } }
  function saveWish(w) { localStorage.setItem('spexlenz-wishlist', JSON.stringify(w)); updateWishCount(); }
  function isWished(sku) { return loadWish().indexOf(sku) !== -1; }
  function toggleWish(sku) {
    /* Instant toggle, no toast (v4). */
    var w = loadWish(); var i = w.indexOf(sku);
    if (i === -1) w.push(sku); else w.splice(i, 1);
    saveWish(w);
  }
  function updateWishCount() { var el = document.getElementById('wishCount'); if (el) el.textContent = loadWish().length; }

  /* ---------- home trial list (localStorage: spexlenz-home-trial, max 4) ---------- */
  function loadTrial() { try { return JSON.parse(localStorage.getItem('spexlenz-home-trial') || '[]'); } catch (e) { return []; } }
  function saveTrial(t) { localStorage.setItem('spexlenz-home-trial', JSON.stringify(t)); }
  function addToTrial(sku) {
    var t = loadTrial();
    if (t.indexOf(sku) !== -1) { toast('Already in your home trial list'); return; }
    if (t.length >= 4) { toast('You can try up to 4 frames at home — remove one first'); return; }
    t.push(sku); saveTrial(t);
    toast('Added to your home trial list (' + t.length + ' of 4)');
  }

  /* Gold membership sold as a product (Lens2Cart pattern): a KSh 500 cart line
     for 12 months. No payment is taken — demo only. The line carries kind
     'gold'; frame lines have no kind. */
  var GOLD_PRICE = 500;
  function goldLineInCart() { return loadCart().some(function (i) { return i.kind === 'gold'; }); }
  function addGoldToCart() {
    if (isGold()) { toast('You are already a Gold member'); return; }
    var cart = loadCart();
    if (cart.some(function (i) { return i.kind === 'gold'; })) { toast('Gold membership is already in your cart'); openCart(); return; }
    cart.push({ key: 'gold-membership', sku: 'GOLD', kind: 'gold', name: 'SpexLenz Gold Membership', variant: '12 months · KSh 500/year', mode: 'gold', lens: null, lensPrice: 0, framePrice: GOLD_PRICE, qty: 1, powerType: null, power: null });
    saveCart(cart);
    toast('Gold membership added to cart — KSh 500');
    openCart();
  }
  function removeGoldFromCart() {
    saveCart(loadCart().filter(function (i) { return i.kind !== 'gold'; }));
    toast('Gold membership removed from cart', 'info');
  }

  /* ---------- recent searches (localStorage: spexlenz-recent-searches, max 5) ---------- */
  function loadRecent() { try { return JSON.parse(localStorage.getItem('spexlenz-recent-searches') || '[]'); } catch (e) { return []; } }
  function recordRecent(q) {
    q = (q || '').trim(); if (!q) return;
    var r = loadRecent().filter(function (x) { return x.toLowerCase() !== q.toLowerCase(); });
    r.unshift(q); r = r.slice(0, 5);
    localStorage.setItem('spexlenz-recent-searches', JSON.stringify(r));
  }

  /* ---------- recently viewed (localStorage: spexlenz-recently-viewed, max 6) ----------
     Only real product-page visits are recorded, most recent first, no duplicates. */
  function loadRecentViewed() { try { return JSON.parse(localStorage.getItem('spexlenz-recently-viewed') || '[]'); } catch (e) { return []; } }
  function recordRecentlyViewed(sku) {
    if (!sku || !bySku(sku)) return;
    var r = loadRecentViewed().filter(function (x) { return x !== sku; });
    r.unshift(sku); r = r.slice(0, 6);
    localStorage.setItem('spexlenz-recently-viewed', JSON.stringify(r));
  }

  /* ---------- shop facet families (derived from the catalog's real fields) ---------- */
  function frameFamily(p) { var f = (p.frameType || '').toLowerCase(); if (f.indexOf('semi') !== -1) return 'Semi-Rimless'; if (f.indexOf('rimless') !== -1) return 'Rimless'; if (f.indexOf('browline') !== -1) return 'Browline'; return 'Full Rim'; }
  function materialFamily(p) {
    var m = (p.material || '').toLowerCase();
    if (m.indexOf('titanium') !== -1) return 'Titanium';
    if (m.indexOf('acetate') !== -1) return 'Acetate';
    if (m.indexOf('horn') !== -1) return 'Horn';
    if (m.indexOf('nylon') !== -1) return 'Nylon';
    if (m.indexOf('polymer') !== -1 || m.indexOf('tr90') !== -1) return 'TR90';
    if (m.indexOf('metal') !== -1) return 'Metal';
    return 'Other';
  }
  function colourFamilies(p) {
    var out = [];
    var text = p.variants.map(function (v) { return v.name; }).concat([p.color]).join(' ').toLowerCase();
    var map = [['Gold', ['gold', 'champagne', 'bronze']], ['Black', ['black', 'onyx', 'jet', 'obsidian', 'midnight']], ['Silver', ['silver', 'platinum', 'gunmetal', 'grey', 'gray', 'smoke']], ['Brown', ['brown', 'tortoise', 'havana', 'amber', 'espresso', 'cigar', 'horn', 'blonde']], ['Green', ['green', 'olive']], ['Blue', ['blue', 'navy']], ['Pink', ['pink', 'rose']], ['Clear', ['clear', 'crystal', 'lucent']]];
    map.forEach(function (pair) { if (pair[1].some(function (k) { return text.indexOf(k) !== -1; })) out.push(pair[0]); });
    return out.length ? out : ['Other'];
  }
  var PRICE_MIN = Math.min.apply(null, PRODUCTS.map(function (p) { return p.price; }));
  var PRICE_MAX = Math.max.apply(null, PRODUCTS.map(function (p) { return p.price; }));
  var LENS_NOTES = {
    single_vision: 'One strength across the whole lens — for short sight or long sight.',
    progressive: 'Distance and reading in one lens, with no visible line.',
    office: 'Tuned for desk distance — screens and paperwork.',
    polarized: 'Cuts glare from sun, water and roads. A good pick for driving.',
    anti_fatigue: 'A gentle boost for tired eyes during long screen days.'
  };
  /* Per-card selected variant (shop cards + list rows). Prices are identical across variants, so only the colour name changes. */
  var cardVariant = {};

  function addToCart(sku, opts) {
    opts = opts || {};
    var p = bySku(sku); if (!p) return;
    var variant = p.variants[opts.variant || 0] || p.variants[0];
    var mode = opts.mode || 'frame';
    var lens = mode === 'complete' ? LENS_PACKAGES[opts.lens || 0] : null;
    var powerType = opts.powerType || (mode === 'complete' ? 'power' : 'frame');
    var power = opts.power || (mode === 'complete' ? powerTypeLabel(powerType) + ' · Power to be submitted (within 15 days)' : 'Frame Only — no lenses');
    var key = sku + '|' + variant.name + '|' + mode + '|' + (lens ? lens.name : 'no-lens') + '|' + powerType + '|' + power;
    var qty = opts.qty || 1;
    var cart = loadCart();
    var line = cart.find(function (i) { return i.key === key; });
    if (line) line.qty += qty;
    else cart.push({ key: key, sku: sku, variant: variant.name, mode: mode, lens: lens ? lens.name : null, lensPrice: lens ? lens.price : 0, framePrice: p.price, qty: qty, powerType: powerType, power: power });
    saveCart(cart);
    toast(p.name + ' added to cart');
    openCart();
  }

  /* ---------- shared bits ---------- */
  function swatchesHTML(p) {
    var sel = cardVariant[p.sku] || 0;
    return '<div class="card-swatches" role="group" aria-label="Colours for ' + esc(p.name) + '">' +
      p.variants.map(function (vv, i) {
        return '<button class="card-dot' + (i === sel ? ' active' : '') + '" style="background:' + esc(vv.colorHex) + '" title="' + esc(vv.name) + '" aria-label="' + esc(vv.name) + '" data-action="card-variant" data-sku="' + p.sku + '" data-i="' + i + '"></button>';
      }).join('') +
      '<span class="card-variant-name">' + esc((p.variants[sel] || p.variants[0]).name) + '</span></div>';
  }
  function cardHTML(p) {
    var off = offPct(p);
    var wished = isWished(p.sku);
    var sel = cardVariant[p.sku] || 0;
    return '<article class="card tilt" data-action="open-product" data-sku="' + p.sku + '" tabindex="0" role="link" aria-label="' + esc(p.name) + '">' +
      /* NOTE: p.gallery has exactly 1 image per product, so gallery[sel] is only
         defined for sel 0 and this always shows the same photo. The swatch ring
         and colour name change, the photo does not — real per-variant photos are
         needed for a true image swap (see README "Known issue — product photos"). */
      '<div class="card-img-wrap"><img src="' + esc(p.gallery[sel] || p.gallery[0]) + '" alt="' + esc(p.name) + '" loading="lazy">' +
      (off ? '<span class="badge-off">' + off + '% OFF</span>' : '') +
      '<span class="badge-cat">' + esc(p.category) + '</span>' +
      '<button class="card-cam" data-action="tryon-product" data-sku="' + p.sku + '" aria-label="Try on ' + esc(p.name) + ' with camera" title="Try on with camera">📷</button>' +
      '<button class="wish-strip' + (wished ? ' active' : '') + '" data-action="wish" data-sku="' + p.sku + '" aria-label="' + (wished ? 'Remove from wishlist' : 'Save to wishlist') + '" aria-pressed="' + wished + '"><span class="wish-strip-heart">♥</span> ' + (wished ? 'Saved' : 'Save to wishlist') + '</button></div>' +
      '<div class="card-body"><h3>' + esc(p.name) + '</h3>' +
      '<p class="card-meta">' + esc(p.sku) + ' · ' + esc(p.color) + ' · ' + esc(fitLabel(p)) + '</p>' +
      '<div class="price-row"><span class="price">' + fmt(p.price) + '</span>' +
      (p.compareAtPrice ? '<span class="compare">' + fmt(p.compareAtPrice) + '</span><span class="off-label">' + off + '% OFF</span>' : '') + '</div>' +
      '<div class="gold-price">Gold price: ' + fmt(goldPrice(p)) + '<span style="font-weight:400;color:var(--muted);margin-left:.35rem">(members save 25%)</span></div>' +
      '<div class="card-swatches-row">' + swatchesHTML(p) + '</div>' +
      '<div class="card-actions"><button class="btn" data-action="add-cart" data-sku="' + p.sku + '">Add to Cart</button>' +
      '<button class="btn ghost" data-action="tryon-product" data-sku="' + p.sku + '">Try On</button></div>' +
      '<p style="margin:.55rem 0 0"><button class="link-btn" data-action="try-home" data-sku="' + p.sku + '">🏠 Try at home — add to trial list</button></p>' +
      '</div></article>';
  }
  function listHTML(list) {
    return '<div class="product-list">' + list.map(function (p) {
      var off = offPct(p);
      var wished = isWished(p.sku);
      return '<article class="list-row" data-action="open-product" data-sku="' + p.sku + '" tabindex="0" role="link" aria-label="' + esc(p.name) + '">' +
        '<div class="list-img"><img src="' + esc(p.gallery[0]) + '" alt="' + esc(p.name) + '" loading="lazy">' +
        '<button class="card-cam" data-action="tryon-product" data-sku="' + p.sku + '" aria-label="Try on ' + esc(p.name) + ' with camera" title="Try on with camera">📷</button>' +
        (off ? '<span class="badge-off">' + off + '% OFF</span>' : '') + '</div>' +
        '<div class="list-body"><h3>' + esc(p.name) + '</h3>' +
        '<p class="card-meta">' + esc(p.sku) + ' · ' + esc(p.color) + ' · ' + esc(fitLabel(p)) + ' · ' + esc(p.dimensions) + ' · ' + esc(p.material) + '</p>' +
        swatchesHTML(p) +
        '<div class="price-row"><span class="price">' + fmt(p.price) + '</span>' +
        (p.compareAtPrice ? '<span class="compare">' + fmt(p.compareAtPrice) + '</span>' : '') + '</div>' +
        '<div class="gold-price">Gold price: ' + fmt(goldPrice(p)) + '<span style="font-weight:400;color:var(--muted);margin-left:.35rem">(members save 25%)</span></div>' +
        '<div class="card-actions"><button class="btn" data-action="add-cart" data-sku="' + p.sku + '">Add to Cart</button>' +
        '<button class="btn ghost" data-action="tryon-product" data-sku="' + p.sku + '">Try On</button>' +
        '<button class="btn ghost wish-btn-inline' + (wished ? ' active' : '') + '" data-action="wish" data-sku="' + p.sku + '" aria-label="' + (wished ? 'Remove from wishlist' : 'Save to wishlist') + '" aria-pressed="' + wished + '">♥</button></div></div></article>';
    }).join('') + '</div>';
  }
  function gridHTML(list, viewMode) {
    if (!list.length) return '<div class="empty"><h3>No frames match yet</h3><p>Try a different shape, category or search — or <a href="#/shop">clear all filters</a>.</p></div>';
    if (viewMode === 'list') return listHTML(list);
    return '<div class="product-grid tilt-zone">' + list.map(cardHTML).join('') + '</div>';
  }
  function shapeTilesHTML(active) {
    return '<div class="shape-grid">' + SHAPE_TILES.map(function (t) {
      var n = PRODUCTS.filter(function (p) { return SHAPE_MAP[t.key].indexOf(p.shape) !== -1; }).length;
      return '<button class="shape-tile' + (active === t.key ? ' active' : '') + '" data-action="filter-shape" data-shape="' + t.key + '">' +
        '<span class="shape-glyph">' + t.glyph + '</span><strong>' + t.label + '</strong><small>' + n + ' frame' + (n === 1 ? '' : 's') + '</small></button>';
    }).join('') + '</div>';
  }
  function materialTilesHTML() {
    /* Only materials that actually have frames in this catalog get a tile. */
    var mats = [
      { key: 'Titanium', label: 'Titanium', note: 'Feather-light & strong' },
      { key: 'Acetate', label: 'Acetate', note: 'Warm colours, classic feel' },
      { key: 'TR90', label: 'TR90', note: 'Flexible & light' },
      { key: 'Metal', label: 'Metal', note: 'Slim & sturdy' }
    ];
    var tiles = mats.map(function (m) {
      m.n = PRODUCTS.filter(function (p) { return materialFamily(p) === m.key; }).length;
      return m;
    }).filter(function (m) { return m.n > 0; });
    return '<div class="shape-grid">' + tiles.map(function (m) {
      return '<a class="shape-tile" href="#/shop?material=' + encodeURIComponent(m.key) + '"><span class="shape-glyph">◈</span><strong>' + m.label + '</strong><small>' + m.note + ' · ' + m.n + ' frame' + (m.n === 1 ? '' : 's') + '</small></a>';
    }).join('') + '</div>';
  }
  /* ---------- home v4: hero carousel, category tabs, shape scroller ---------- */
  var heroIdx = 0;
  var heroPaused = false;
  var homeTab = 'eyeglasses';
  var helpPending = false;
  /* Simple line drawings of frame shapes (stroke only, no photos). */
  function shapeSvg(key) {
    var inner = {
      'round': '<circle cx="32" cy="32" r="20" />',
      'square': '<rect x="12" y="14" width="40" height="36" rx="3" />',
      'rectangle': '<rect x="8" y="18" width="48" height="28" rx="3" />',
      'cat-eye': '<path d="M10 38 Q14 16 30 20 Q34 22 38 20 Q54 16 54 38 Q50 48 34 46 Q30 45 26 46 Q14 48 10 38 Z" />',
      'aviator': '<path d="M12 24 Q32 14 52 24 Q52 44 40 50 Q32 52 24 50 Q12 44 12 24 Z" />',
      'wayfarer': '<path d="M12 20 L52 20 L48 48 L16 48 Z" />',
      'octagonal': '<polygon points="24,12 40,12 52,24 52,40 40,52 24,52 12,40 12,24" />',
      'browline': '<path d="M12 22 L52 22 M14 22 Q14 46 32 46 Q50 46 50 22" />',
      'rimless': '<circle cx="20" cy="32" r="12" /><circle cx="44" cy="32" r="12" /><path d="M32 32 L32 32" />',
      'semi-rimless': '<path d="M10 20 Q20 12 32 14 Q44 12 54 20 M14 20 Q14 46 32 46 Q50 46 50 20" />'
    }[key] || '<circle cx="32" cy="32" r="20" />';
    return '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
  }
  var HERO_SLIDES = [
    { sku: 'EK-902', kicker: 'Eyeglasses · Titanium', title: 'Frames that feel like you.', text: 'A feather-light titanium round frame that disappears on your face and goes with everything.', cta: [['Shop All Frames', '#/shop', ''], ['Find My Frames', '#/finder', 'ghost']] },
    { sku: 'EK-915', kicker: 'Sunglasses · Polarized-ready', title: 'Sun-ready, glare-free.', text: 'A clean wire aviator built for bright days — light on the nose, strong on style.', cta: [['Shop Sunglasses', '#/shop?cat=sunglasses', ''], ['Try It On', '#/tryon?sku=EK-915', 'ghost']] },
    { sku: 'EK-001', kicker: 'Bespoke · Small batch', title: 'Our most special frame.', text: 'A hand-finished horn frame with gold joints — made in small numbers, made to be noticed.', cta: [['View This Frame', '#/product/EK-001', ''], ['Shop All Frames', '#/shop', 'ghost']] }
  ];
  function heroHTML() {
    var slides = HERO_SLIDES.map(function (s, i) {
      var p = bySku(s.sku);
      return '<div class="hero-slide' + (i === heroIdx ? ' active' : '') + '" aria-hidden="' + (i !== heroIdx) + '">' +
        '<img src="' + esc(p.gallery[0]) + '" alt="' + esc(p.name) + '">' +
        '<div class="hero-slide-content"><div class="wrap"><p class="hero-kicker">' + esc(s.kicker) + '</p>' +
        '<h1>' + esc(s.title) + '</h1><p>' + esc(s.text) + '</p>' +
        '<div class="hero-cta">' + s.cta.map(function (c) { return '<a class="btn' + (c[2] ? ' ' + c[2] : '') + '" href="' + c[1] + '">' + c[0] + '</a>'; }).join('') + '</div></div></div></div>';
    }).join('');
    return '<section class="hero-carousel' + (heroPaused ? ' kb-paused' : '') + '" id="heroCarousel" aria-label="Featured frames — photo slides">' + slides +
      '<button class="hero-pause" data-action="hero-pause" aria-pressed="' + heroPaused + '">' + (heroPaused ? '▶ Play' : '❚❚ Pause') + '</button>' +
      '<p class="hero-counter">slide ' + (heroIdx + 1) + ' of ' + HERO_SLIDES.length + ' · photo slides</p>' +
      '<div class="hero-controls"><button data-action="hero-prev" aria-label="Previous slide">←</button><button data-action="hero-next" aria-label="Next slide">→</button></div></section>';
  }
  /* Category tabs: one large image + intro left, 3 tiles right. Tab switch is instant. */
  function homeTabContent(tab) {
    var tabs = {
      eyeglasses: {
        img: 'EK-902', title: 'Eyeglasses for every day', intro: 'Light, comfortable frames for reading, work and everything in between — in titanium, acetate and more.',
        tiles: ['EK-804', 'EK-612', 'EK-007'].map(function (sku) { var p = bySku(sku); return '<a class="cat-tile" href="#/product/' + p.sku + '"><img src="' + esc(p.gallery[0]) + '" alt="' + esc(p.name) + '"><span><strong>' + esc(p.name) + '</strong><small>' + fmt(p.price) + ' · Gold ' + fmt(goldPrice(p)) + '</small></span></a>'; }).join('')
      },
      sunglasses: {
        img: 'EK-915', title: 'Sunglasses for bright days', intro: 'Polarized-ready sun frames that cut glare — for driving, the beach, and long afternoons outside.',
        tiles: ['EK-915', 'EK-522'].map(function (sku) { var p = bySku(sku); return '<a class="cat-tile" href="#/product/' + p.sku + '"><img src="' + esc(p.gallery[0]) + '" alt="' + esc(p.name) + '"><span><strong>' + esc(p.name) + '</strong><small>' + fmt(p.price) + ' · Gold ' + fmt(goldPrice(p)) + '</small></span></a>'; }).join('') +
          '<a class="cat-tile cat-tile-link" href="#/shop?cat=sunglasses"><span><strong>Browse all sunglasses →</strong><small>Every sun frame in the collection</small></span></a>'
      },
      tryhome: {
        img: 'EK-308', title: 'Try frames at home first', intro: 'Pick up to 4 frames, try them on at home for a few days, and keep only the ones you love. No payment, no account.',
        tiles: '<a class="cat-tile cat-tile-link" href="#/services"><span><strong>How Try at Home works →</strong><small>Pick, request, try, decide</small></span></a>' +
          '<a class="cat-tile cat-tile-link" href="#/shop"><span><strong>Pick your 4 frames →</strong><small>Tap “Try at home” on any frame</small></span></a>' +
          '<a class="cat-tile cat-tile-link" href="#/services"><span><strong>Request a trial →</strong><small>Name, phone and a date — that is all</small></span></a>'
      },
      gold: {
        img: 'EK-001', title: 'Gold pays for itself', intro: 'Members pay 25% less on every regular-priced frame. One membership — KSh 500 a year — for 12 months of member prices.',
        tiles: '<a class="cat-tile cat-tile-link" href="#/gold"><span><strong>Join Gold — KSh 500/year →</strong><small>Demo join, no payment taken</small></span></a>' +
          '<a class="cat-tile cat-tile-link" href="#/shop"><span><strong>See member prices →</strong><small>The Gold price sits under every frame</small></span></a>' +
          '<a class="cat-tile cat-tile-link" href="#/gold"><span><strong>Gold FAQs →</strong><small>What it covers, how long it lasts</small></span></a>'
      }
    };
    var t = tabs[tab] || tabs.eyeglasses;
    var img = bySku(t.img);
    return '<div class="cat-tab-body"><div class="cat-tab-img"><img src="' + esc(img.gallery[0]) + '" alt="' + esc(img.name) + '"></div>' +
      '<div><h3>' + esc(t.title) + '</h3><p class="section-sub">' + esc(t.intro) + '</p><div class="cat-tab-tiles">' + t.tiles + '</div></div></div>';
  }
  function shapeScrollerHTML() {
    var keys = Object.keys(SHAPE_MAP);
    return '<div class="shape-scroller-wrap"><button class="scroller-arrow" id="shapePrev" data-action="shape-scroll" data-dir="-1" aria-label="Scroll shapes left">←</button>' +
      '<div class="shape-scroller" id="shapeScroller">' + keys.map(function (k) {
        var n = PRODUCTS.filter(function (p) { return SHAPE_MAP[k].indexOf(p.shape) !== -1; }).length;
        var label = k.charAt(0).toUpperCase() + k.slice(1);
        return '<a class="shape-tile shape-tile-line" href="#/shop?shape=' + encodeURIComponent(k) + '"><span class="shape-glyph">' + shapeSvg(k) + '</span><strong>' + esc(label) + '</strong><small>' + n + ' frame' + (n === 1 ? '' : 's') + '</small></a>';
      }).join('') + '</div>' +
      '<button class="scroller-arrow" id="shapeNext" data-action="shape-scroll" data-dir="1" aria-label="Scroll shapes right">→</button></div>';
  }
  /* Frame-type tabs: only types that actually have frames in this catalog.
     "Semi-Rimless" is the catalog's real term for the half-rim style. */
  function frameTypeTabsHTML() {
    var tabs = ['Full Rim', 'Rimless', 'Semi-Rimless', 'Browline'].map(function (t) {
      return { label: t, n: PRODUCTS.filter(function (p) { return frameFamily(p) === t; }).length };
    }).filter(function (x) { return x.n > 0; });
    return '<div class="home-tabs" role="tablist" aria-label="Frame types">' + tabs.map(function (x) {
      return '<a class="home-tab" href="#/shop?type=' + encodeURIComponent(x.label) + '">' + x.label + ' (' + x.n + ')</a>';
    }).join('') + '</div>';
  }
  function viewHome() {
    var featured = ['EK-902', 'EK-612', 'EK-915'].map(bySku).filter(Boolean);
    var rv = loadRecentViewed().map(bySku).filter(Boolean);
    var rvSection = rv.length
      ? '<section class="wrap"><h2 class="section-title">Recently viewed</h2><p class="section-sub">Frames you looked at recently — pick up where you left off.</p>' + gridHTML(rv) + '</section>'
      : '';
    var tabBtn = function (key, label) { return '<button class="home-tab' + (homeTab === key ? ' active' : '') + '" data-action="home-tab" data-tab="' + key + '" role="tab" aria-selected="' + (homeTab === key) + '">' + label + '</button>'; };
    return heroHTML() +
      '<div class="wrap"><div class="hero-benefits"><span>🚚 Free delivery <span class="demo-tag">DEMO</span></span><span>↩ 7-day returns <span class="demo-tag">DEMO</span></span><span>👁 Free eye test</span><span>🔧 Free repair</span></div></div>' +
      '<section class="wrap"><h2 class="section-title">Find your kind of frame</h2>' +
      '<div class="home-tabs" role="tablist" aria-label="Categories">' + tabBtn('eyeglasses', 'Eyeglasses') + tabBtn('sunglasses', 'Sunglasses') + tabBtn('tryhome', 'Try at Home') + tabBtn('gold', 'Gold') + '</div>' +
      '<div id="catTabBody">' + homeTabContent(homeTab) + '</div></section>' +
      '<section class="wrap"><h2 class="section-title">Trending now</h2><p class="section-sub">The frames people keep coming back to.</p>' +
      '<div class="trending-grid">' +
      '<a class="trending-tile trending-main" href="#/product/' + featured[0].sku + '"><img src="' + esc(featured[0].gallery[0]) + '" alt="' + esc(featured[0].name) + '"><span class="trending-cap"><strong>' + esc(featured[0].name) + '</strong><small>' + fmt(featured[0].price) + ' · Gold ' + fmt(goldPrice(featured[0])) + '</small></span></a>' +
      '<a class="trending-tile" href="#/product/' + featured[1].sku + '"><img src="' + esc(featured[1].gallery[0]) + '" alt="' + esc(featured[1].name) + '"><span class="trending-cap"><strong>' + esc(featured[1].name) + '</strong><small>' + fmt(featured[1].price) + '</small></span></a>' +
      '<a class="trending-tile" href="#/product/' + featured[2].sku + '"><img src="' + esc(featured[2].gallery[0]) + '" alt="' + esc(featured[2].name) + '"><span class="trending-cap"><strong>' + esc(featured[2].name) + '</strong><small>' + fmt(featured[2].price) + '</small></span></a>' +
      '</div></section>' +
      '<section class="wrap"><h2 class="section-title">Shop by shape</h2><p class="section-sub">Pick a shape you love and we will show you every frame in it.</p>' + shapeScrollerHTML() + '</section>' +
      rvSection +
      '<section class="wrap"><h2 class="section-title">Shop by frame type</h2><p class="section-sub">Full rim, rimless, semi-rimless or browline — the way the frame holds its lenses.</p>' + frameTypeTabsHTML() + '</section>' +
      '<section class="wrap"><h2 class="section-title">Made of good stuff</h2>' +
      '<div class="material-stories"><div class="material-list">' +
      '<a href="#/shop?material=Titanium"><strong>Titanium</strong><span>Feather-light and strong — barely-there on the nose.</span></a>' +
      '<a href="#/shop?material=Acetate"><strong>Acetate</strong><span>Warm colours and a classic feel, polished by hand.</span></a>' +
      '<a href="#/shop?material=TR90"><strong>TR90</strong><span>Flexible, light and hard to break — built for active days.</span></a>' +
      '</div><div class="material-img"><img src="' + esc(bySku('EK-902').gallery[0]) + '" alt="Kibera Minimalist Titanium frame"><a class="btn" href="#/shop?material=Titanium">Shop titanium frames →</a></div></div></section>' +
      '<section class="wrap"><h2 class="section-title">Collections</h2><p class="section-sub">Small groups of frames that belong together — pick a collection and browse it.</p>' +
      '<div class="collection-grid">' +
      '<a class="collection-tile" href="#/shop?q=' + encodeURIComponent('The Nairobi Precision Series') + '"><img src="' + esc(bySku('EK-902').gallery[0]) + '" alt="The Nairobi Precision Series"><span><strong>The Nairobi Precision Series</strong><small>Sharp lines, titanium builds</small></span></a>' +
      '<a class="collection-tile" href="#/shop?q=' + encodeURIComponent('Savannah Air') + '"><img src="' + esc(bySku('EK-915').gallery[0]) + '" alt="Savannah Air"><span><strong>Savannah Air</strong><small>Light sun frames for bright days</small></span></a>' +
      '<a class="collection-tile" href="#/shop?q=' + encodeURIComponent('Equatorial Sun Rx') + '"><img src="' + esc(bySku('EK-522').gallery[0]) + '" alt="Equatorial Sun Rx"><span><strong>Equatorial Sun Rx</strong><small>Prescription-ready sun frames</small></span></a>' +
      '</div></section>' +
      '<section class="wrap"><div class="services-block"><div class="services-img"><img src="' + esc(bySku('EK-612').gallery[0]) + '" alt="The Lavington Winged Cat-Eye frame"></div>' +
      '<div><h2 class="section-title">Store services</h2><p class="section-sub">More than a shop — help with your eyes, your fit and your frames.</p>' +
      '<div class="services-links">' +
      '<a href="#/book">Free eye test →</a>' +
      '<a href="#/services">Try at Home →</a>' +
      '<a href="#/stores">Free repair check →</a>' +
      '<a href="#/book">Book an appointment →</a>' +
      '</div></div></div></section>' +
      '<section class="wrap"><div class="tryon-banner"><div><h2>See It. Try It.</h2>' +
      '<p>Two ways to see a frame on you before you buy. Use your live camera right on the frame — or upload one photo and swipe through the whole collection with the frames on your face.</p>' +
      '<div class="tryon-steps"><div><strong>1.</strong> Live camera — tap "Try on" on any frame</div><div><strong>2.</strong> Photo upload — one photo, every frame</div><div><strong>3.</strong> Move &amp; resize it until it sits right</div></div>' +
      '<p style="color:#cfd8d4;font-size:.85rem">Your photo never leaves your browser — it is stored only in this tab. No app, no account.</p></div>' +
      '<div><p style="display:flex;gap:.6rem;flex-wrap:wrap"><a class="btn" href="#/tryon">Try on with camera →</a><a class="btn ghost" href="#/tryon">Upload a photo →</a></p></div></div></section>' +
      '<section class="wrap"><div class="member-strip"><div><h2>Member offers</h2><p>Gold members save <strong>25% on every regular-priced frame</strong> — the Gold price sits right under the normal price on every product, so you always see what you would pay. One membership, <strong>KSh 500 a year</strong>, for 12 months of member prices, priority service and free shipping on eligible orders.</p><p class="demo-note">Demo offer: joining Gold is a demo toggle here — no payment is taken. There are no other discounts or coupons in this store yet.</p></div><a class="btn gold" href="#/gold">Join Gold — KSh 500/year →</a></div></section>' +
      '<section class="wrap" id="homeFaq"><h2 class="section-title">Questions, answered</h2>' +
      '<details class="faq"><summary>How long does delivery take?</summary><p>In this demo, orders are not really placed or delivered — delivery is shown as 3 days after ordering in Nairobi, but that is a demo estimate. Real delivery times are still to be confirmed.</p></details>' +
      '<details class="faq"><summary>Can I return a frame?</summary><p>In this demo there are no real orders, so there is no returns process yet. The plan is a 7-day return window on unworn frames — the real policy is still to be confirmed.</p></details>' +
      '<details class="faq"><summary>Is the eye test really free?</summary><p>Yes — the in-store eye test is free, and booking it costs nothing. It takes about 30 minutes and we confirm your slot by phone. The home eye test is a separate demo service — see <a href="#/services">Services</a>.</p></details>' +
      '<details class="faq"><summary>How does Gold save me money?</summary><p>Gold members pay 25% less on regular-priced frames — the Gold price is shown under the normal price on every product. Membership is KSh 500 a year for 12 months. Joining is a demo toggle here; no payment is taken yet.</p></details>' +
      '<details class="faq"><summary>How does virtual try-on work?</summary><p>Upload one straight-on photo of your face (it stays in your browser), then swipe through the collection and drag each frame into place. You can also use your live camera — if it is unavailable, photo upload always works as a fallback.</p></details></section>' +
      '<section class="wrap"><h2 class="section-title">Visit our Nairobi store <span class="demo-tag">DEMO</span></h2>' +
      '<div class="store-grid"><div class="info-card"><h3>Store hours</h3><p>Mon–Fri: 9:00 AM – 6:00 PM<br>Sat: 9:00 AM – 5:00 PM<br>Sun: 9:00 AM – 2:00 PM</p><p class="demo-note">Store address and phone are demo placeholders — to be confirmed by Oram.</p></div>' +
      '<div class="info-card"><h3>Free eye test &amp; free repair</h3><p>Book a free eye test with our team, or bring any frame in for a free repair check — member or not.</p><a class="btn" href="#/book">Book Free Appointment →</a></div></div></section>';
  }

  function parseQuery(hash) {
    var q = {};
    var parts = hash.split('?');
    if (parts[1]) parts[1].split('&').forEach(function (kv) { var p = kv.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); });
    return q;
  }
  function applyShopFilters(q, ignore) {
    var list = PRODUCTS.slice();
    var multi = function (v) { return v ? String(v).split(',').filter(Boolean) : []; };
    if (ignore !== 'cat' && q.cat && q.cat !== 'all') {
      if (q.cat === 'kids') list = [];
      else list = list.filter(function (p) { return p.category === q.cat; });
    }
    if (ignore !== 'shape' && q.shape && q.shape !== 'all') {
      var shapes = SHAPE_MAP[q.shape] || [q.shape];
      list = list.filter(function (p) { return shapes.indexOf(p.shape) !== -1; });
    }
    if (ignore !== 'gender' && q.gender && q.gender !== 'all') list = list.filter(function (p) { return p.gender === q.gender || p.gender === 'unisex'; });
    if (ignore !== 'type' && q.type) { var types = multi(q.type); list = list.filter(function (p) { return types.indexOf(frameFamily(p)) !== -1; }); }
    if (ignore !== 'material' && q.material) { var mats = multi(q.material); list = list.filter(function (p) { return mats.indexOf(materialFamily(p)) !== -1; }); }
    if (ignore !== 'size' && q.size) { var sizes = multi(q.size); list = list.filter(function (p) { return sizes.indexOf(sizeBand(p)) !== -1; }); }
    if (ignore !== 'color' && q.color) { var cols = multi(q.color); list = list.filter(function (p) { return colourFamilies(p).some(function (c) { return cols.indexOf(c) !== -1; }); }); }
    if (ignore !== 'price' && q.maxPrice) list = list.filter(function (p) { return p.price <= Number(q.maxPrice); });
    if (q.onlyWish) { var w = loadWish(); list = list.filter(function (p) { return w.indexOf(p.sku) !== -1; }); }
    if (q.q) { var s = q.q.toLowerCase(); list = list.filter(function (p) { return (p.name + ' ' + p.sku + ' ' + p.shape + ' ' + p.material + ' ' + p.collection).toLowerCase().indexOf(s) !== -1; }); }
    if (q.sort === 'price-asc') list.sort(function (a, b) { return a.price - b.price; });
    if (q.sort === 'price-desc') list.sort(function (a, b) { return b.price - a.price; });
    if (q.sort === 'discount') list.sort(function (a, b) { return (offPct(b) || 0) - (offPct(a) || 0); });
    if (q.sort === 'newest') list.reverse();
    return list;
  }
  /* Counts for one facet, counted against the catalog filtered by every OTHER active filter — so a count means "frames you would get if you picked this". */
  function facetCounts(q, facet) {
    var base = applyShopFilters(q, facet);
    var counts = {};
    base.forEach(function (p) {
      var vals = facet === 'type' ? [frameFamily(p)] : facet === 'material' ? [materialFamily(p)] : facet === 'color' ? colourFamilies(p) : facet === 'size' ? [sizeBand(p)] : [];
      vals.forEach(function (v) { counts[v] = (counts[v] || 0) + 1; });
    });
    return counts;
  }
  function renderShopGrid(q) {
    var grid = document.getElementById('shopGrid');
    if (!grid) return;
    var list = applyShopFilters(q);
    grid.innerHTML = gridHTML(list);
    var label = 'Showing ' + list.length + ' of ' + PRODUCTS.length + ' frames';
    document.querySelectorAll('.shop-count-text').forEach(function (el) { el.textContent = label; });
    var sl = document.querySelector('.showing-line');
    if (sl) sl.textContent = label;
    bindTilt();
  }
  function shopUrl(q) {
    var s = [];
    ['cat', 'shape', 'gender', 'sort', 'q', 'type', 'material', 'color', 'size', 'maxPrice', 'view', 'onlyWish'].forEach(function (k) { if (q[k]) s.push(k + '=' + encodeURIComponent(q[k])); });
    return '#/shop' + (s.length ? '?' + s.join('&') : '');
  }
  /* ---------- v4 shop: right filter drawer + sticky toolbar ---------- */
  var shopDraft = null;
  var filterOpen = {};
  function draftFromQuery(q) {
    var multi = function (v) { return v ? String(v).split(',').filter(Boolean) : []; };
    return {
      cat: q.cat || 'all', shape: q.shape || 'all', gender: q.gender || 'all',
      type: multi(q.type), material: multi(q.material), color: multi(q.color), size: multi(q.size),
      maxPrice: q.maxPrice ? Number(q.maxPrice) : PRICE_MAX
    };
  }
  function appliedFilterCount(q) {
    var n = 0;
    if (q.cat && q.cat !== 'all') n += 1;
    if (q.shape && q.shape !== 'all') n += 1;
    if (q.gender && q.gender !== 'all') n += 1;
    ['type', 'material', 'color', 'size'].forEach(function (f) { if (q[f]) n += String(q[f]).split(',').filter(Boolean).length; });
    if (q.maxPrice) n += 1;
    return n;
  }
  function draftEqualsApplied() {
    return JSON.stringify(shopDraft) === JSON.stringify(draftFromQuery(parseQuery(location.hash)));
  }
  function drawerRows(facet, vals, counts, single) {
    return vals.map(function (v) {
      var sel = single ? shopDraft[facet] === v.key : shopDraft[facet].indexOf(v.key) !== -1;
      var n = counts[v.key] || 0;
      if (!n && !sel) return '';
      return '<button class="frow' + (sel ? ' selected' : '') + '" data-action="' + (single ? 'draft-pick' : 'draft-toggle') + '" data-facet="' + facet + '" data-value="' + esc(v.key) + '">' +
        '<span class="frow-check">' + (sel ? '✓' : '') + '</span><span class="frow-name">' + esc(v.label) + '</span><span class="frow-count">' + n + '</span></button>';
    }).join('');
  }
  function drawerGroup(key, title, inner, selNote) {
    var open = !!filterOpen[key];
    return '<div class="facc' + (open ? ' open' : '') + '"><button class="facc-head" data-action="filter-acc" data-group="' + key + '"><span>' + title + (selNote ? ' <span class="facc-sel">' + esc(selNote) + '</span>' : '') + '</span><span class="facc-icon">' + (open ? '−' : '+') + '</span></button><div class="facc-body">' + inner + '</div></div>';
  }
  function renderFilterDrawer() {
    var body = document.getElementById('filterBody');
    if (!body || !shopDraft) return;
    var q = parseQuery(location.hash);
    var catBase = applyShopFilters(q, 'cat');
    var catCounts = { all: catBase.length };
    catBase.forEach(function (p) { catCounts[p.category] = (catCounts[p.category] || 0) + 1; });
    var shapeBase = applyShopFilters(q, 'shape');
    var shapeCounts = { all: shapeBase.length };
    Object.keys(SHAPE_MAP).forEach(function (sk) {
      var targets = SHAPE_MAP[sk] || [sk];
      shapeCounts[sk] = shapeBase.filter(function (p) { return targets.indexOf(p.shape) !== -1; }).length;
    });
    var genderBase = applyShopFilters(q, 'gender');
    var genderCounts = { all: genderBase.length };
    genderBase.forEach(function (p) { genderCounts[p.gender] = (genderCounts[p.gender] || 0) + 1; });
    var typeCounts = facetCounts(q, 'type');
    var matCounts = facetCounts(q, 'material');
    var colCounts = facetCounts(q, 'color');
    var sizeCounts = facetCounts(q, 'size');
    var catVals = [['all', 'All frames'], ['eyeglasses', 'Eyeglasses'], ['sunglasses', 'Sunglasses'], ['screen', 'Screen Glasses'], ['kids', 'Kids']].map(function (c) { return { key: c[0], label: c[1] }; });
    var shapeVals = [{ key: 'all', label: 'All shapes' }].concat(Object.keys(SHAPE_MAP).map(function (s) { return { key: s, label: s.charAt(0).toUpperCase() + s.slice(1) }; }));
    var genderVals = [{ key: 'all', label: 'Everyone' }, { key: 'women', label: 'Women' }, { key: 'men', label: 'Men' }];
    var typeVals = ['Full Rim', 'Rimless', 'Semi-Rimless', 'Browline'].map(function (v) { return { key: v, label: v }; });
    var matVals = ['Titanium', 'Acetate', 'Horn', 'Nylon', 'TR90', 'Metal', 'Other'].map(function (v) { return { key: v, label: v }; });
    var colVals = ['Gold', 'Black', 'Silver', 'Brown', 'Green', 'Blue', 'Pink', 'Clear'].map(function (v) { return { key: v, label: v }; });
    var sizeVals = ['S', 'M', 'L', 'XL'].map(function (v) { return { key: v, label: sizeBandLabel(v) }; });
    var selNote = function (facet, single) {
      if (single) return shopDraft[facet] !== 'all' ? shopDraft[facet] : '';
      return shopDraft[facet].length ? shopDraft[facet].length + ' selected' : '';
    };
    var groups = '';
    groups += drawerGroup('category', 'Category', drawerRows('cat', catVals, catCounts, true), selNote('cat', true));
    groups += drawerGroup('shape', 'Shape', drawerRows('shape', shapeVals, shapeCounts, true), selNote('shape', true));
    groups += drawerGroup('gender', 'For', drawerRows('gender', genderVals, genderCounts, true), selNote('gender', true));
    groups += drawerGroup('type', 'Frame type', drawerRows('type', typeVals, typeCounts, false), selNote('type'));
    groups += drawerGroup('material', 'Material', drawerRows('material', matVals, matCounts, false), selNote('material'));
    groups += drawerGroup('color', 'Colour', drawerRows('color', colVals, colCounts, false), selNote('color'));
    groups += drawerGroup('size', 'Frame size', drawerRows('size', sizeVals, sizeCounts, false), selNote('size'));
    groups += '<div class="facc' + (filterOpen.price ? ' open' : '') + '"><button class="facc-head" data-action="filter-acc" data-group="price"><span>Price' + (shopDraft.maxPrice < PRICE_MAX ? ' <span class="facc-sel">up to ' + fmt(shopDraft.maxPrice) + '</span>' : '') + '</span><span class="facc-icon">' + (filterOpen.price ? '−' : '+') + '</span></button><div class="facc-body">' +
      '<p class="facet-count" id="filterPriceLabel">Up to ' + fmt(shopDraft.maxPrice) + '</p>' +
      '<input type="range" id="filterPrice" min="' + PRICE_MIN + '" max="' + PRICE_MAX + '" step="100" value="' + shopDraft.maxPrice + '" aria-label="Maximum price">' +
      '<p class="facet-count">' + fmt(PRICE_MIN) + ' – ' + fmt(PRICE_MAX) + '</p></div></div>';
    groups += '<p class="demo-note" style="margin-top:1rem">Sizes are a rough guide from lens width: S under 50 mm, M 50–51, L 52–53, XL 54 mm or more. <a href="#/size-guide">How sizes work →</a></p>';
    body.innerHTML = groups;
    var pr = document.getElementById('filterPrice');
    if (pr) {
      pr.addEventListener('input', function () {
        shopDraft.maxPrice = Number(pr.value);
        var lab = document.getElementById('filterPriceLabel');
        if (lab) lab.textContent = 'Up to ' + fmt(shopDraft.maxPrice);
        updateFilterFooter();
      });
    }
    updateFilterFooter();
  }
  function updateFilterFooter() {
    var apply = document.getElementById('applyFilters');
    var reset = document.getElementById('resetFilters');
    if (apply) apply.disabled = !shopDraft || draftEqualsApplied();
    if (reset) {
      var q = parseQuery(location.hash);
      var draftEmpty = shopDraft.cat === 'all' && shopDraft.shape === 'all' && shopDraft.gender === 'all' && !shopDraft.type.length && !shopDraft.material.length && !shopDraft.color.length && !shopDraft.size.length && shopDraft.maxPrice >= PRICE_MAX;
      reset.disabled = draftEmpty && appliedFilterCount(q) === 0;
    }
    var chip = document.getElementById('filterCountChip');
    var n = appliedFilterCount(parseQuery(location.hash));
    if (chip) { chip.textContent = n; chip.style.display = n ? '' : 'none'; }
  }
  function openFilterDrawer() {
    closeAllDrawers();
    shopDraft = draftFromQuery(parseQuery(location.hash));
    renderFilterDrawer();
    var d = document.getElementById('filterDrawer'); if (d) d.classList.add('open');
    var o = document.getElementById('filterOverlay'); if (o) o.classList.add('open');
    document.body.classList.add('drawer-open');
  }
  function closeFilterDrawer() {
    var d = document.getElementById('filterDrawer'); if (d) d.classList.remove('open');
    var o = document.getElementById('filterOverlay'); if (o) o.classList.remove('open');
    document.body.classList.remove('drawer-open');
  }
  function viewShop(q) {
    q.cat = q.cat || 'all'; q.shape = q.shape || 'all'; q.gender = q.gender || 'all'; q.sort = q.sort || 'featured'; q.q = q.q || '';
    if (!shopDraft) shopDraft = draftFromQuery(q);
    var list = applyShopFilters(q);
    var sortLabels = { featured: 'Featured', 'price-asc': 'Price: low to high', 'price-desc': 'Price: high to low', discount: 'Biggest discount', newest: 'Newest' };
    var n = appliedFilterCount(q);
    var sortMenu = ['featured', 'price-asc', 'price-desc', 'discount', 'newest'].map(function (k) {
      return '<button class="sort-opt' + (q.sort === k ? ' active' : '') + '" data-action="sort-pick" data-sort="' + k + '">' + (q.sort === k ? '✓ ' : '') + sortLabels[k] + '</button>';
    }).join('');
    return '<section class="wrap shop-page"><div class="shop-toolbar">' +
      '<div class="shop-toolbar-left"><h1 class="section-title" style="margin:0">Shop frames</h1>' +
      '<p class="section-sub shop-count-text" style="margin:.15rem 0 0">Showing ' + list.length + ' of ' + PRODUCTS.length + ' frames</p></div>' +
      '<div class="shop-toolbar-right">' +
      '<a class="chip" href="#/tryon" aria-label="Try on frames virtually">📷 Try On</a>' +
      '<button class="chip wish-only' + (q.onlyWish ? ' active' : '') + '" data-action="wish-only" aria-pressed="' + !!q.onlyWish + '">♥ Wishlist only</button>' +
      '<div class="sort-wrap"><button class="chip sort-btn" data-action="sort-toggle" aria-haspopup="true">Sort: ' + sortLabels[q.sort] + ' ▾</button><div class="sort-menu" id="sortMenu">' + sortMenu + '</div></div>' +
      '<button class="chip filter-btn" data-action="open-filters">Filters <span class="filter-chip" id="filterCountChip"' + (n ? '' : ' style="display:none"') + '>' + n + '</span></button>' +
      '</div></div>' +
      '<p class="section-sub">Not sure where to start? <a href="#/finder">Take the 2-minute Frame Finder →</a></p>' +
      (loadTrial().length ? '<p class="trial-banner">🏠 Home trial: ' + loadTrial().length + ' of 4 frames picked — <a href="#/services">review &amp; request →</a></p>' : '') +
      (q.cat === 'kids' ? '<p class="demo-note">No kids frames in this demo catalog yet — the 13 frames we have are adult sizes. Kids styles will be added later.</p>' : '') +
      '<div class="shop-grid-wrap"><div id="shopGrid">' + gridHTML(list) + '</div>' +
      '<p class="showing-line">Showing ' + list.length + ' of ' + PRODUCTS.length + ' frames</p></div>' +
      '<div class="drawer-overlay" id="filterOverlay"></div>' +
      '<aside class="filter-drawer" id="filterDrawer" aria-label="Filters"><div class="drawer-head"><h2>Filters</h2><button class="icon-btn" data-action="close-filters" aria-label="Close filters">✕</button></div>' +
      '<div class="filter-body" id="filterBody"></div>' +
      '<div class="drawer-foot filter-foot"><button class="btn" id="applyFilters" data-action="apply-filters">Apply</button>' +
      '<button class="btn ghost" id="resetFilters" data-action="reset-filters">Reset</button></div></aside>' +
      '</section>';
  }
  var pdp = { sku: null, variant: 0, mode: 'complete', lens: 0, qty: 1, powerType: 'power', powerChoice: 'later', reSPH: '-2.00', leSPH: '-2.00', samePower: true, addCyl: false, reCYL: '-1.00', reAXIS: '90', leCYL: '-1.00', leAXIS: '90', rxFileName: '' };
  function pdpUnitTotal() { var p = bySku(pdp.sku); if (!p) return 0; return pdp.mode === 'complete' ? p.price + LENS_PACKAGES[pdp.lens].price : p.price; }
  /* ---------- v4 lens drawer (right slide-in, 3 steps) ---------- */
  var lensDrawer = { step: 1, filter: 'bestsellers' };
  var LENS_FILTERS = [
    { key: 'bestsellers', label: 'Bestsellers' },
    { key: 'work', label: 'Work Friendly' },
    { key: 'high', label: 'High Power' },
    { key: 'coloured', label: 'Coloured' },
    { key: 'all', label: 'All' }
  ];
  function lensProgressHTML() {
    var steps = ['Power Type', 'Lenses', 'Add Power'];
    return '<div class="lens-progress">' + steps.map(function (s, i) {
      var n = i + 1;
      var state = lensDrawer.step > n ? 'done' : lensDrawer.step === n ? 'active' : '';
      var mark = lensDrawer.step > n ? '✓' : String(n);
      return '<span class="lens-step ' + state + '"><span class="lens-step-dot">' + mark + '</span>' + s + '</span>';
    }).join('<span class="lens-step-sep"></span>') + '</div>';
  }
  function lensStep3HTML(p) {
    if (pdp.powerType === 'zeropower') {
      return '<div class="lens-body"><p class="config-step-label">Step 3 of 3 — Add your power</p><h3>No prescription needed</h3><p>Zero-power lenses with a blue-cut screen filter — no power to enter. Your lenses will be plain (zero power).</p><p class="demo-note">The blue-cut filter helps with screen time. This is not medical advice; a free eye test can confirm what suits your eyes.</p></div>';
    }
    var choice = pdp.powerChoice;
    var out = '<div class="lens-body"><p class="config-step-label">Step 3 of 3 — Add your power</p><h3>Your prescription</h3><div class="config-opts">' +
      '<button class="finder-opt config-opt' + (choice === 'later' ? ' selected' : '') + '" data-action="power-choice" data-value="later"><strong>Submit power later</strong><span>Buy now, send your prescription within 15 days — your order waits for it.</span></button>' +
      '<button class="finder-opt config-opt' + (choice === 'manual' ? ' selected' : '') + '" data-action="power-choice" data-value="manual"><strong>Enter power manually</strong><span>Type in your SPH values from your prescription.</span></button>' +
      '<button class="finder-opt config-opt' + (choice === 'upload' ? ' selected' : '') + '" data-action="power-choice" data-value="upload"><strong>Upload prescription</strong><span>Send us a photo or scan — it stays in your browser in this demo.</span></button></div>';
    if (choice === 'manual') {
      out += '<div class="power-grid"><div><label for="reSPH">Right Eye (RE) — SPH</label><select id="reSPH" data-power-field="reSPH">' + sphOptions(pdp.reSPH) + '</select></div>' +
        '<div><label for="leSPH">Left Eye (LE) — SPH</label><select id="leSPH" data-power-field="leSPH"' + (pdp.samePower ? ' disabled' : '') + '>' + sphOptions(pdp.samePower ? pdp.reSPH : pdp.leSPH) + '</select></div></div>' +
        '<label style="font-weight:400;margin-top:.6rem"><input type="checkbox" id="samePower" data-power-field="samePower" style="width:auto"' + (pdp.samePower ? ' checked' : '') + '> Same power in both eyes</label>' +
        '<label style="font-weight:400"><input type="checkbox" id="addCyl" data-power-field="addCyl" style="width:auto"' + (pdp.addCyl ? ' checked' : '') + '> Add cylindrical power (CYL / AXIS)</label>' +
        '<div id="cylFields" class="power-grid"' + (pdp.addCyl ? '' : ' style="display:none"') + '><div><label for="reCYL">CYL (Right Eye)</label><select id="reCYL" data-power-field="reCYL">' + cylOptions(pdp.reCYL) + '</select></div>' +
        '<div><label for="reAXIS">AXIS (Right Eye, 0–180°)</label><input id="reAXIS" data-power-field="reAXIS" type="number" min="0" max="180" value="' + esc(pdp.reAXIS) + '"></div></div>' +
        '<p class="demo-note">SPH is the main strength on your prescription. If your prescription has CYL and AXIS values, add them too — otherwise leave them off. This is not medical advice; a free eye test can confirm your power.</p>';
    } else if (choice === 'upload') {
      out += '<p style="margin-top:.8rem"><label class="btn ghost" style="cursor:pointer">Choose prescription file<input type="file" id="rxFile" accept="image/*,.pdf" style="display:none"></label>' +
        (pdp.rxFileName ? ' <strong>' + esc(pdp.rxFileName) + '</strong> — saved in this browser only (demo).' : ' <span class="demo-note">Photo or PDF — stored in your browser only, never uploaded.</span>') + '</p>';
    } else {
      out += '<p class="demo-note" style="margin-top:.6rem">No problem — your order is saved with power marked "to be submitted". Send it within 15 days and we will make your lenses then.</p>';
    }
    return out + '</div>';
  }
  function lensDrawerHTML() {
    var p = bySku(pdp.sku);
    if (!p) return '';
    var head = '<div class="drawer-head"><button class="icon-btn" data-action="lens-back" aria-label="Back">←</button><h2>Select Lens Type</h2><button class="icon-btn" data-action="lens-close" aria-label="Close lens selector">✕</button></div>';
    var body = lensProgressHTML();
    if (lensDrawer.step === 1) {
      body += '<div class="lens-body"><p class="card-meta">' + esc(p.name) + ' · Frame ' + fmt(p.price) + '</p>' +
        POWER_TYPES.map(function (t) {
          return '<button class="finder-opt config-opt lens-type-opt" data-action="lens-type" data-value="' + t.key + '"><strong>' + t.label + '</strong><span>' + t.sub + '</span><span class="lens-chevron">›</span></button>';
        }).join('') + '</div>';
    } else if (lensDrawer.step === 2) {
      var pkgs = LENS_PACKAGES.filter(function (l) { return lensDrawer.filter === 'all' || l.tags.indexOf(lensDrawer.filter) !== -1; });
      body += '<div class="lens-body"><p class="card-meta">' + esc(p.name) + ' · ' + esc(powerTypeLabel(pdp.powerType)) + ' · Frame ' + fmt(p.price) + '</p>' +
        '<div class="lens-filters">' + LENS_FILTERS.map(function (f) {
          return '<button class="chip lens-filter' + (lensDrawer.filter === f.key ? ' active' : '') + '" data-action="lens-filter" data-filter="' + f.key + '">' + f.label + '</button>';
        }).join('') + '</div>' +
        pkgs.map(function (l) {
          var i = LENS_PACKAGES.indexOf(l);
          return '<button class="lens-package' + (pdp.lens === i ? ' selected' : '') + '" data-action="lens-pick" data-i="' + i + '">' +
            '<span class="lens-package-main"><strong>' + esc(l.name) + '</strong>' +
            l.features.map(function (f) { return '<span class="lens-feat">✓ ' + esc(f) + '</span>'; }).join('') + '</span>' +
            '<span class="lens-package-price"><strong>Frame + Lens: ' + fmt(p.price + l.price) + '</strong><small>Lens ' + fmt(l.price) + '</small><span class="lens-chevron">›</span></span></button>';
        }).join('') +
        '<p class="demo-note">Lens prices are demo prices. The total updates as you pick.</p></div>';
    } else {
      body += lensStep3HTML(p);
    }
    var foot = '';
    if (lensDrawer.step === 3) {
      foot = '<div class="drawer-foot lens-foot"><div class="qty-stepper"><button data-action="lens-qty" data-delta="-1" aria-label="Decrease quantity">−</button><span id="lensQty">' + pdp.qty + '</span><button data-action="lens-qty" data-delta="1" aria-label="Increase quantity">+</button></div>' +
        '<button class="btn black" data-action="lens-add-cart">Add to Cart — ' + fmt(pdpUnitTotal() * pdp.qty) + '</button></div>';
    }
    return head + body + foot;
  }
  function bindLensPowerFields() {
    var d = document.getElementById('lensDrawer');
    if (!d) return;
    d.querySelectorAll('[data-power-field]').forEach(function (el) {
      el.addEventListener('change', function () {
        var f = el.getAttribute('data-power-field');
        if (f === 'samePower') {
          pdp.samePower = el.checked;
          if (pdp.samePower) pdp.leSPH = pdp.reSPH;
          renderLensDrawer();
        } else if (f === 'addCyl') {
          pdp.addCyl = el.checked;
          var cf = document.getElementById('cylFields');
          if (cf) cf.style.display = pdp.addCyl ? '' : 'none';
        } else if (f === 'reAXIS') {
          pdp.reAXIS = String(Math.max(0, Math.min(180, Number(el.value) || 0)));
        } else {
          pdp[f] = el.value;
          if (f === 'reSPH' && pdp.samePower) pdp.leSPH = el.value;
        }
      });
    });
    var rx = document.getElementById('rxFile');
    if (rx) rx.addEventListener('change', function () {
      var f = rx.files && rx.files[0];
      if (!f) return;
      pdp.rxFileName = f.name;
      renderLensDrawer();
      toast('Prescription attached: ' + f.name + ' (demo — stays in your browser)');
    });
  }
  function updateLensAddBtn() {
    var b = document.querySelector('#lensDrawer [data-action="lens-add-cart"]');
    if (b) b.textContent = 'Add to Cart — ' + fmt(pdpUnitTotal() * pdp.qty);
    var q = document.getElementById('lensQty');
    if (q) q.textContent = pdp.qty;
  }
  function renderLensDrawer() {
    var d = document.getElementById('lensDrawer');
    if (!d) return;
    d.innerHTML = lensDrawerHTML();
    bindLensPowerFields();
  }
  function openLensDrawer() {
    if (!pdp.sku) return;
    closeAllDrawers();
    pdp.qty = 1;
    lensDrawer.step = 1; lensDrawer.filter = 'bestsellers';
    renderLensDrawer();
    document.getElementById('lensDrawer').classList.add('open');
    document.getElementById('lensOverlay').classList.add('open');
    document.body.classList.add('drawer-open');
  }
  function closeLensDrawer() {
    var d = document.getElementById('lensDrawer'); if (d) d.classList.remove('open');
    var o = document.getElementById('lensOverlay'); if (o) o.classList.remove('open');
    document.body.classList.remove('drawer-open');
  }
  /* ---------- remove-from-cart confirmation + 360° placeholder ---------- */
  var pendingRemoveKey = null;
  function openConfirmRemove(key) {
    pendingRemoveKey = key;
    var card = document.getElementById('confirmCard');
    var item = loadCart().find(function (i) { return i.key === key; });
    var p = item ? bySku(item.sku) : null;
    /* A Gold membership line has no product page and cannot go on a wishlist,
       so it gets no "Move to wishlist" button. */
    var name = item ? (item.name || (p ? p.name : 'this item')) : 'this item';
    card.innerHTML = '<h2>Remove from cart?</h2><p>Remove <strong>' + esc(name) + '</strong> from your cart?</p>' +
      '<p class="confirm-actions"><button class="btn" data-action="confirm-remove">Yes, remove</button>' +
      (item && item.kind === 'gold' ? '' : '<button class="btn ghost" data-action="remove-to-wishlist">Move to wishlist</button>') + '</p>' +
      '<p><button class="link-btn" data-action="cancel-remove">Keep it in my cart</button></p>';
    document.getElementById('confirmOverlay').classList.add('open');
  }
  function closeConfirm() {
    var o = document.getElementById('confirmOverlay');
    if (o) o.classList.remove('open');
    pendingRemoveKey = null;
  }
  function open360(sku) {
    var p = bySku(sku); if (!p) return;
    document.getElementById('view360Card').innerHTML = '<button class="icon-btn modal-x" data-action="close-360" aria-label="Close 360 degree view">✕</button>' +
      '<h2>360° View <span class="demo-tag">DEMO</span></h2><img src="' + esc(p.gallery[0]) + '" alt="' + esc(p.name) + '">' +
      '<p>This is a demo placeholder for a 360° view of the <strong>' + esc(p.name) + '</strong>. A full rotating view is not available yet — the photo above is the frame’s catalog photo.</p>' +
      '<p class="demo-note">No drag-to-rotate viewer here yet.</p>';
    document.getElementById('view360Overlay').classList.add('open');
  }
  function close360() {
    var o = document.getElementById('view360Overlay');
    if (o) o.classList.remove('open');
  }
  function similarFrames(p) {
    var others = PRODUCTS.filter(function (x) { return x.sku !== p.sku; });
    var sameShape = others.filter(function (x) { return x.shape === p.shape; });
    var sameCat = others.filter(function (x) { return x.category === p.category && x.shape !== p.shape; });
    var rest = others.filter(function (x) { return x.shape !== p.shape && x.category !== p.category; });
    return sameShape.concat(sameCat, rest).slice(0, 4);
  }
  function similarHTML(p) {
    var sim = similarFrames(p);
    if (!sim.length) return '';
    return '<h3 style="margin-top:1.6rem">Similar frames</h3><p class="section-sub">Same shape first, then the same category.</p>' + gridHTML(sim);
  }
  function pdpAccordion(title, bodyHTML, open) {
    return '<div class="acc' + (open ? ' open' : '') + '"><button class="acc-head" data-action="acc-toggle"><span>' + title + '</span><span class="acc-icon">' + (open ? '−' : '+') + '</span></button><div class="acc-body">' + bodyHTML + '</div></div>';
  }
  function viewProduct(sku) {
    var p = bySku(sku);
    if (!p) return '<section class="wrap"><div class="empty"><h3>Frame not found</h3><p><a href="#/shop">Back to the shop</a></p></div></section>';
    recordRecentlyViewed(sku);
    if (pdp.sku !== sku) pdp = { sku: sku, variant: 0, mode: 'complete', lens: 0, qty: 1, powerType: 'power', powerChoice: 'later', reSPH: '-2.00', leSPH: '-2.00', samePower: true, addCyl: false, reCYL: '-1.00', reAXIS: '90', leCYL: '-1.00', leAXIS: '90', rxFileName: '' };
    var v = p.variants[pdp.variant] || p.variants[0];
    var off = offPct(p);
    var band = sizeBand(p);
    var wished = isWished(p.sku);
    var stockHtml = p.stock <= 5
      ? '<p class="stock low">Only ' + p.stock + ' left — low stock</p>'
      : '<p class="stock">In stock (' + p.stock + ' available)</p>';
    var gallery = p.gallery.map(function (src, i) {
      return '<div class="pdp-gal-img" data-gal-i="' + i + '"><img src="' + esc(src) + '" alt="' + esc(p.name) + ' — photo ' + (i + 1) + '"></div>';
    }).join('');
    var deliveryBody = '<p>Expected delivery: <strong>' + deliveryDate() + '</strong> (Nairobi — about 3 days after ordering).</p>' +
      '<p>Delivery is FREE for Gold members on eligible orders. This is a demo estimate — no real orders are placed in this storefront.</p>' +
      '<p>Prefer to collect? Store pickup in Nairobi is free. Every frame also gets a free repair check in store.</p>' +
      '<p><a href="#/stores">Visit our Nairobi store →</a> · <a href="#/services">Try at Home →</a></p>';
    var detailsBody = '<table class="spec-table">' +
      '<tr><th>Model Code / SKU</th><td>' + esc(p.sku) + (v.skuSuffix ? v.skuSuffix : '') + '</td></tr>' +
      '<tr><th>Frame Type</th><td>' + esc(p.frameType) + '</td></tr>' +
      '<tr><th>Shape</th><td>' + esc(p.shape) + '</td></tr>' +
      '<tr><th>Frame Size</th><td>' + frontWidth(p) + ' mm front width · ' + fitLabel(p) + ' · Size ' + sizeBandLabel(band) + '</td></tr>' +
      '<tr><th>Material</th><td>' + esc(p.material) + '</td></tr>' +
      '<tr><th>Frame Size (E-B-T)</th><td>' + esc(p.dimensions) + ' (lens □ bridge – temple)</td></tr>' +
      '<tr><th>Bridge</th><td>' + p.bridge + ' mm</td></tr>' +
      '<tr><th>Temple</th><td>' + p.temple + ' mm</td></tr>' +
      '<tr><th>Weight</th><td>' + esc(p.weight) + '</td></tr>' +
      '<tr><th>Lens Compatibility</th><td>' + p.lensCompatibility.map(lensLabel).join(', ') + '</td></tr>' +
      '<tr><th>Prescription (RXable)</th><td>Yes</td></tr>' +
      '<tr><th>Gender</th><td>' + esc(p.gender) + '</td></tr>' +
      '<tr><th>Collection</th><td>' + esc(p.collection) + '</td></tr></table>' +
      '<h3 style="margin-top:1rem">Which lenses fit this frame</h3>' +
      '<p class="demo-note">The lens types this frame can take, from the catalog. A free eye test can confirm what suits your eyes — this page is not medical advice.</p>' +
      '<ul class="lens-list">' + p.lensCompatibility.map(function (c) { return '<li><strong>' + esc(lensLabel(c)) + '</strong> — ' + esc(LENS_NOTES[c] || 'Ask our store team about this lens type.') + '</li>'; }).join('') + '</ul>';
    var reviewsBody = '<p><span class="demo-tag">DEMO</span> These are demo example reviews, not real customer reviews.</p><div class="review-grid">' +
      DEMO_REVIEWS.slice(0, 3).map(function (r) {
        return '<div class="review"><div class="stars">' + '★'.repeat(r.stars) + '☆'.repeat(5 - r.stars) + '</div><p>' + esc(r.text) + '</p><footer>' + esc(r.name) + '</footer></div>';
      }).join('') + '</div>';
    var faqBody = '<p><strong>Can I get lenses with this frame?</strong><br>Yes — tap “Select Lenses” above and pick a lens package and your power.</p>' +
      '<p><strong>How do I know the size fits?</strong><br>Check the E-B-T numbers in Product Details above, or see the <a href="#/size-guide">Size Guide</a> — S is a lens under 50 mm, M 50–51, L 52–53, XL 54 mm or more.</p>' +
      '<p><strong>Can I try it on first?</strong><br>Yes — use the “Try on” button on the photos, or add it to a <a href="#/services">Try at Home</a> list.</p>' +
      '<p><strong>What if it does not fit?</strong><br>This is a demo storefront, so there is no real returns process yet. The plan is a 7-day return window on unworn frames.</p>';
    return '<section class="wrap"><p><a href="#/shop">← Back to shop</a></p><div class="pdp-v4">' +
      '<div class="pdp-left"><div class="pdp-gallery"><p class="gal-counter" id="galCounter">image 1 of ' + p.gallery.length + '</p>' + gallery +
      '<div class="gal-pills"><button class="gal-pill" data-action="tryon-product" data-sku="' + p.sku + '">Try on</button>' +
      '<button class="gal-pill" data-action="view-360" data-sku="' + p.sku + '">360° View</button></div>' +
      '<p class="demo-note">Product photo from the EyeKart catalog. Real SpexLenz photos to be added later.</p></div>' +
      '<div class="pdp-accordions">' +
      pdpAccordion('Delivery &amp; Services', deliveryBody, true) +
      pdpAccordion('Product Details', detailsBody, false) +
      pdpAccordion('Rating &amp; Reviews', reviewsBody, false) +
      pdpAccordion('FAQ', faqBody, false) +
      '</div>' +
      '<div class="pdp-similar">' + similarHTML(p) + '</div>' +
      '</div>' +
      '<div class="pdp-info">' +
      '<button class="pdp-wish' + (wished ? ' active' : '') + '" data-action="wish" data-sku="' + p.sku + '" aria-label="' + (wished ? 'Remove from wishlist' : 'Save to wishlist') + '" aria-pressed="' + wished + '">♥</button>' +
      '<p class="card-meta">' + esc(p.category) + ' · ' + esc(p.collection) + ' · ' + esc(p.sku) + '</p><h1>' + esc(p.name) + '</h1>' +
      '<p>' + esc(p.description) + '</p>' +
      '<div class="price-row"><span class="price" style="font-size:1.5rem">' + fmt(p.price) + '</span>' +
      (p.compareAtPrice ? '<span class="compare">' + fmt(p.compareAtPrice) + '</span>' : '') +
      (off ? '<span class="badge-off" style="position:static">' + off + '% OFF</span>' : '') + '</div>' +
      '<p class="gold-price">Gold member price: ' + fmt(goldPrice(p)) + ' — save ' + fmt(p.price - goldPrice(p)) + '</p>' +
      '<p class="demo-note">' + (isGold() ? 'You are a Gold member — your member price is shown above.' : 'Save 25% with Gold on this frame. <a href="#/gold">Join Gold — KSh 500/year</a>') + '</p>' +
      stockHtml + '<p>Expected delivery: <strong>' + deliveryDate() + '</strong> (Nairobi)</p>' +
      '<h3>Colour: ' + esc(v.name) + '</h3><div class="colour-thumbs">' + p.variants.map(function (vv, i) {
        /* Every colour thumb shows the same catalog photo: there are no
           per-variant photos in the data (1 gallery image per product). The
           selected colour name, ring and cart line all update; the photo cannot
           swap until real per-variant SpexLenz photos exist. */
        return '<button class="colour-thumb' + (i === pdp.variant ? ' selected' : '') + '" data-action="variant" data-i="' + i + '" aria-label="' + esc(vv.name) + '"><img src="' + esc(p.gallery[0]) + '" alt="' + esc(vv.name) + '"><small>' + esc(vv.name) + '</small></button>';
      }).join('') + '</div>' +
      '<h3>Frame size <a href="#/size-guide" class="size-guide-link">Size guide →</a></h3>' +
      '<div class="size-pills">' + ['S', 'M', 'L', 'XL'].map(function (b) {
        return '<button class="size-pill' + (b === band ? ' active' : '') + '" data-action="size-pill" data-size="' + b + '" title="' + esc(sizeBandLabel(b)) + '">' + b + '</button>';
      }).join('') + '</div>' +
      '<p class="card-meta">This frame is size ' + sizeBandLabel(band) + ' (' + p.lensWidth + ' mm lens). Tap another size to shop frames in that size.</p>' +
      '<div class="benefits-strip"><span>⌂ Store pickup — free <span class="nowrap">in Nairobi</span></span><span>↩ 7-day return window</span><span>👁 Free eye test</span><span>🔧 Free repair check</span><span>🚚 Free delivery for Gold members</span></div>' +
      '<button class="btn black block" data-action="lens-open">Select Lenses</button>' +
      '<p style="margin-top:.6rem"><button class="link-btn" data-action="try-home" data-sku="' + p.sku + '">🏠 Try at Home — add to trial list</button></p>' +
      '</div></div>' +
      '</section>';
  }
  function viewCart() {
    var t = cartTotals();
    var head = '<section class="wrap"><h1 class="section-title">Your cart</h1>';
    if (lastOrderRef) {
      head += '<div class="confirm-box"><strong>Demo order placed — ' + esc(lastOrderRef) + '.</strong><br>No payment was taken and no real order exists. Thank you for trying SpexLenz!</div>';
      lastOrderRef = null;
    }
    if (!t.cart.length) return head + '<div class="empty"><h3>Your cart is empty</h3><p><a class="btn" href="#/shop">Browse frames →</a></p></div></section>';
    var items = t.cart.map(function (i) {
      var p = bySku(i.sku);
      var isGoldLine = i.kind === 'gold';
      var img = isGoldLine
        ? '<div class="cart-gold-tile" aria-hidden="true">★</div>'
        : '<img src="' + esc(p ? p.gallery[0] : '') + '" alt="' + esc(p ? p.name : i.sku) + '">';
      var qtyHtml = isGoldLine
        ? '<span>Qty 1</span><button class="link-btn" data-action="remove" data-key="' + esc(i.key) + '">Remove</button>'
        : '<div class="qty"><button data-action="qty" data-key="' + esc(i.key) + '" data-delta="-1" aria-label="Decrease quantity">−</button><span>' + i.qty + '</span><button data-action="qty" data-key="' + esc(i.key) + '" data-delta="1" aria-label="Increase quantity">+</button>' +
        '<button class="link-btn" data-action="remove" data-key="' + esc(i.key) + '">Remove</button></div>';
      return '<div class="cart-page-item">' + img +
        '<div class="cart-page-main"><a href="' + (isGoldLine ? '#/gold' : '#/product/' + i.sku) + '"><strong>' + esc(isGoldLine ? i.name : (p ? p.name : i.sku)) + '</strong></a>' +
        '<p class="card-meta">' + esc(i.variant) + (isGoldLine ? ' · Gold membership' : ' · ' + (i.mode === 'complete' ? 'Complete Glasses' : 'Frame Only') + (i.lens ? ' · ' + esc(i.lens) : '')) + '</p>' +
        (i.power ? '<p class="card-meta">👁 ' + esc(i.power) + '</p>' : '') +
        qtyHtml + '</div>' +
        '<strong>' + fmt((i.framePrice + i.lensPrice) * i.qty) + '</strong></div>';
    }).join('');
    var goldSave = t.sub - t.goldTotal;
    var upsell = isGold()
      ? '<div class="info-card gold-upsell"><h3>✓ You are a Gold member</h3><p>Your member prices are already applied — you save <strong>' + fmt(goldSave) + '</strong> on this order.</p></div>'
      : '<div class="info-card gold-upsell"><h3>SpexLenz Gold — save ' + fmt(goldSave) + ' on this order</h3><p>Members pay 25% less on frames. Join Gold for KSh 500 a year and this order drops to <strong>' + fmt(t.goldTotal) + '</strong>.</p><p><button class="btn gold" data-action="gold-join">Join Gold — KSh 500/year (demo)</button></p><p class="demo-note">Demo join — no payment is taken.</p></div>';
    var total = isGold() ? t.goldTotal : t.sub;
    var coupon = '<div class="info-card cart-coupon"><h3>Apply coupon</h3><p class="demo-note">Have a code? Enter it below.</p>' +
      '<p style="display:flex;gap:.5rem;flex-wrap:wrap"><input id="couponInput" placeholder="Coupon code" aria-label="Coupon code" style="flex:1;min-width:140px"><button class="btn" data-action="apply-coupon">Apply</button></p>' +
      '<p id="couponMsg" class="form-msg" role="status"></p></div>';
    var bill = '<div class="info-card cart-bill"><details class="bill-details"><summary>Bill details</summary>' +
      '<div class="totals"><div><span>Subtotal</span><strong>' + fmt(t.sub) + '</strong></div>' +
      '<div><span>Gold savings' + (isGold() ? '' : ' (members)') + '</span><span>' + (isGold() ? '− ' + fmt(goldSave) : 'Join Gold to save ' + fmt(goldSave)) + '</span></div>' +
      '<div><span>Delivery</span><span>FREE <span class="demo-tag">DEMO</span></span></div>' +
      '<div class="grand"><span>Total</span><span>' + fmt(total) + '</span></div></div></details>' +
      '<p style="margin:1rem 0 .5rem"><button class="btn black block" data-action="checkout">Checkout — ' + fmt(total) + '</button></p>' +
      '<p class="demo-note">Demo checkout: no payment is taken, no order is placed.</p></div>';
    return head + '<p class="section-sub">' + t.cart.length + ' item' + (t.cart.length === 1 ? '' : 's') + ' · Prices in KSh</p>' +
      '<div class="cart-page-layout"><div><div class="cart-page-items">' + items + '</div>' + upsell + '</div><div>' + coupon + bill + '</div></div></section>';
  }

  function viewGold() {
    var member = isGold();
    var inCart = goldLineInCart();
    var joinHtml;
    if (member) {
      joinHtml = '<div class="confirm-box"><strong>You are a Gold member.</strong><br>Your member prices are live across the shop. Membership is a demo in this storefront — no payment was taken.</div><button class="btn ghost" data-action="gold-leave">Leave Gold (demo)</button>';
    } else if (inCart) {
      joinHtml = '<div class="confirm-box"><strong>Gold membership is in your cart.</strong><br>Review it at checkout — KSh 500 for 12 months. No payment is taken in this demo.</div><p style="display:flex;gap:.6rem;flex-wrap:wrap"><a class="btn gold" href="#/cart">Review Cart →</a><button class="btn ghost" data-action="gold-remove-cart">Remove from cart</button></p>';
    } else {
      joinHtml = '<p>Two ways to get Gold in this demo — pick either:</p>' +
        '<p><button class="btn gold" data-action="gold-join">Join now — KSh 500/year (demo toggle)</button></p>' +
        '<p>Or buy it like a product:</p>' +
        '<p><button class="btn" data-action="gold-add-cart">Add Gold to cart — KSh 500</button></p>' +
        '<p class="demo-note">Both are demo only — no payment is taken and nothing is charged. In the real store, joining would take the KSh 500 payment.</p>';
    }
    return '<section class="wrap"><h1 class="section-title">SpexLenz Gold</h1>' +
      '<p class="section-sub">Membership that pays for itself. One fee, a full year of member prices.</p>' +
      '<div class="benefits">' +
      '<div class="benefit"><div class="big">KSh 500<span style="font-size:.9rem;font-weight:400"> / year</span></div><p>Annual membership — 12-month access from the day you join.</p></div>' +
      '<div class="benefit"><div class="big">25% off</div><p>Member savings on regular-priced frames — the Gold price is shown on every product.</p></div>' +
      '<div class="benefit"><div class="big">Priority service</div><p>Jump the queue for eye tests, fittings and repairs.</p></div>' +
      '<div class="benefit"><div class="big">Free shipping</div><p>Free delivery on eligible orders while your membership is active.</p></div></div>' +
      '<div class="form-card" style="margin-top:1.6rem"><h2>Join Gold</h2>' + joinHtml +
      '<p class="demo-note" style="margin-top:.8rem">Gold terms are demo terms for now. Oram to confirm the real benefits, exclusions and renewal rules.</p></div>' +
      '<h2 style="margin-top:2rem">Gold FAQs</h2>' +
      '<details class="faq"><summary>What is SpexLenz Gold?</summary><p>A yearly membership for people who buy glasses often. Members see a lower Gold price on frames, get priority service and free delivery on eligible orders.</p></details>' +
      '<details class="faq"><summary>How much does it cost?</summary><p>KSh 500 per year in this demo, for 12 months of membership from the day you join. The real price and payment method are still to be confirmed.</p></details>' +
      '<details class="faq"><summary>What do I get as a member?</summary><p>Three concrete things: 25% off regular-priced frames (the Gold price is shown under the normal price on every product), priority service for eye tests, fittings and repairs, and free delivery on eligible orders while your membership is active.</p></details>' +
      '<details class="faq"><summary>How do I join?</summary><p>Two ways in this demo: tap "Join now" on this page for an instant demo membership, or "Add Gold to cart" and check out with it like a product. Either way no payment is taken — joining is a demo here.</p></details>' +
      '<details class="faq"><summary>What is not covered?</summary><p>The 25% applies to regular-priced frames. Lens packages are charged at their own prices, and already-discounted promotions may be excluded. The final exclusions list is still to be confirmed.</p></details>' +
      '<details class="faq"><summary>Can I cancel?</summary><p>In this demo you can leave Gold any time from this page, or remove it from your cart before checkout. Real cancellation and refund rules are still to be confirmed.</p></details>' +
      '<details class="faq"><summary>Does it renew automatically?</summary><p>No — in this demo nothing renews on its own. Membership lasts 12 months from the day you join, and renewal terms are still to be confirmed.</p></details>' +
      '</section>';
  }

  function viewBook() {
    var bookings = [];
    try { bookings = JSON.parse(localStorage.getItem('spexlenz-bookings') || '[]'); } catch (e) { bookings = []; }
    var today = new Date().toISOString().slice(0, 10);
    return '<section class="wrap"><h1 class="section-title">Book a free eye test</h1>' +
      '<p class="section-sub">Free, friendly and about 30 minutes. Pick a day and a time — we will confirm by phone. <span class="demo-tag">DEMO — SAVED IN YOUR BROWSER ONLY</span></p>' +
      '<div class="form-card"><form id="bookForm">' +
      '<label for="bkName">Full name</label><input id="bkName" required placeholder="e.g. Amina Kamau">' +
      '<label for="bkPhone">Phone (WhatsApp)</label><input id="bkPhone" required type="tel" placeholder="e.g. 07xx xxx xxx">' +
      '<label for="bkDate">Date</label><input id="bkDate" required type="date" min="' + today + '">' +
      '<label>Time slot</label><div style="display:flex;gap:.4rem;flex-wrap:wrap">' + SLOTS.map(function (s, i) {
        return '<label style="font-weight:400;margin:0"><input type="radio" name="slot" value="' + s + '"' + (i === 0 ? ' checked' : '') + ' style="width:auto"> ' + s + '</label>';
      }).join('') + '</div>' +
      '<label for="bkNote">Anything we should know? (optional)</label><textarea id="bkNote" rows="2" placeholder="e.g. First eye test, or I wear contact lenses"></textarea>' +
      '<p style="margin-top:1rem"><button class="btn block" type="submit">Confirm Booking</button></p></form>' +
      '<div id="bookMsg"></div></div>' +
      (bookings.length ? '<div class="form-card" style="margin-top:1.2rem"><h2>Your bookings (this browser)</h2>' + bookings.map(function (b) {
        return '<p><strong>' + esc(b.ref) + '</strong> — ' + esc(b.name) + ' · ' + esc(b.date) + ' at ' + esc(b.slot) + ' · ' + esc(b.phone) + '</p>';
      }).join('') + '</div>' : '') +
      '</section>';
  }

  var tryon = { photo: null, sku: 'EK-902', x: 50, y: 38, w: 46, rot: 0, cam: false, camError: '' };
  var camStream = null;
  function stopCamera() {
    if (camStream) { camStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); camStream = null; }
    tryon.cam = false;
  }
  function startCamera() {
    tryon.camError = '';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      tryon.camError = 'Live camera is not available in this browser — photo upload works instead.';
      render(); return;
    }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } }).then(function (stream) {
      camStream = stream; tryon.cam = true; tryon.camError = ''; render();
    }).catch(function (err) {
      tryon.cam = false;
      tryon.camError = 'Camera was not available (' + (err && err.name ? err.name : 'permission denied') + '). No problem — upload a photo instead, it works the same way.';
      render();
    });
  }
  function captureCamera() {
    var video = document.getElementById('camVideo');
    if (!video || !video.videoWidth) { toast('Camera is still starting — try again in a second'); return; }
    var canvas = document.createElement('canvas');
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    var data = canvas.toDataURL('image/jpeg', 0.85);
    try { sessionStorage.setItem('spexlenz-tryon-photo', data); } catch (e) {}
    tryon.photo = data; stopCamera(); render();
    toast('Photo captured — now swipe through the frames');
  }
  try { tryon.photo = sessionStorage.getItem('spexlenz-tryon-photo'); } catch (e) { tryon.photo = null; }
  function viewTryon(q) {
    if (q.sku && bySku(q.sku)) tryon.sku = q.sku;
    var p = bySku(tryon.sku) || PRODUCTS[0];
    var stage;
    if (tryon.cam) {
      stage = '<video id="camVideo" class="cam-video" autoplay playsinline muted></video>' +
        '<div class="frame-overlay" id="frameOverlay" style="left:' + tryon.x + '%;top:' + tryon.y + '%;width:' + tryon.w + '%;transform:translate(-50%,-50%) rotate(' + tryon.rot + 'deg)">' +
        '<img src="' + esc(p.gallery[0]) + '" alt="' + esc(p.name) + '"></div>';
    } else if (tryon.photo) {
      stage = '<img class="face" src="' + tryon.photo + '" alt="Your uploaded photo">' +
        '<div class="frame-overlay" id="frameOverlay" style="left:' + tryon.x + '%;top:' + tryon.y + '%;width:' + tryon.w + '%;transform:translate(-50%,-50%) rotate(' + tryon.rot + 'deg)">' +
        '<img src="' + esc(p.gallery[0]) + '" alt="' + esc(p.name) + '"></div>';
    } else {
      stage = '<div><p style="font-size:2rem">📷</p><p><strong>Upload a straight-on photo of your face</strong></p><p class="demo-note">Your photo never leaves your browser — it is stored only in this tab.</p>' +
        '<p><label class="btn" style="cursor:pointer">Choose a photo<input type="file" id="photoInput" accept="image/*" style="display:none"></label></p></div>';
    }
    return '<section class="wrap"><h1 class="section-title">Virtual Try-On</h1>' +
      '<p class="section-sub">One photo, every frame. Upload once, then swipe through the catalog and move each frame into place. Or use your live camera — if it does not work, photo upload is always there as a fallback.</p>' +
      '<div class="tryon-studio"><div><div class="photo-stage" id="photoStage">' + stage + '</div>' +
      '<p style="margin-top:.7rem;display:flex;gap:.5rem;flex-wrap:wrap">' +
      (tryon.cam
        ? '<button class="btn small" data-action="cam-capture">📸 Capture photo</button><button class="btn ghost small" data-action="cam-cancel">Stop camera</button>'
        : '<button class="btn small" data-action="cam-start">📷 Use live camera</button>') +
      '<label class="btn ghost small" style="cursor:pointer">Upload a photo<input type="file" id="photoInput2" accept="image/*" style="display:none"></label>' +
      (tryon.photo ? '<button class="btn ghost small" data-action="clear-photo">Remove photo</button>' : '') + '</p>' +
      (tryon.camError ? '<p class="form-msg" style="color:var(--danger)">' + esc(tryon.camError) + '</p>' : '') +
      (tryon.cam ? '<p class="demo-note">Live camera preview — the frame follows the sliders below. Capture freezes this moment as your try-on photo.</p>' : '') +
      '</div>' +
      '<div class="tryon-controls"><h2>' + esc(p.name) + '</h2><p class="card-meta">' + esc(p.sku) + ' · ' + fmt(p.price) + ' · Gold ' + fmt(goldPrice(p)) + '</p>' +
      '<label>Frame size <span id="sizeVal">' + tryon.w + '%</span></label><input type="range" id="sizeRange" min="20" max="80" value="' + tryon.w + '">' +
      '<label>Up / down <span id="yVal">' + tryon.y + '%</span></label><input type="range" id="yRange" min="10" max="80" value="' + tryon.y + '">' +
      '<label>Left / right <span id="xVal">' + tryon.x + '%</span></label><input type="range" id="xRange" min="20" max="80" value="' + tryon.x + '">' +
      '<label>Angle <span id="rotVal">' + tryon.rot + '°</span></label><input type="range" id="rotRange" min="-15" max="15" value="' + tryon.rot + '">' +
      '<p class="demo-note">Tip: drag the frame on the photo to move it. The white photo background blends away — this is a simple 2D demo overlay, not a 3D face track.</p>' +
      '<p style="display:flex;gap:.5rem;flex-wrap:wrap"><button class="btn" data-action="tryon-add-cart">Add This Frame — ' + fmt(p.price) + '</button><a class="btn ghost" href="#/product/' + p.sku + '">View Details</a></p>' +
      '<h3 style="margin-top:1rem">Try another frame</h3><div class="frame-strip">' + PRODUCTS.map(function (fp) {
        return '<button data-action="tryon-select" data-sku="' + fp.sku + '" class="' + (fp.sku === p.sku ? 'active' : '') + '"><img src="' + esc(fp.gallery[0]) + '" alt="' + esc(fp.name) + '"><small>' + esc(fp.sku) + '</small></button>';
      }).join('') + '</div></div></div></section>';
  }

  function viewAbout() {
    return '<section class="wrap"><h1 class="section-title">About SpexLenz</h1>' +
      '<p class="section-sub">SpexLenz is a new eyewear store for Nairobi — good frames, honest prices, and help choosing the right pair, online and in store.</p>' +
      '<div class="store-grid"><div class="info-card"><h3>What we sell</h3><p>Eyeglasses, sunglasses and screen glasses for men, women and kids — from light everyday titanium to bold acetate and small-batch artisan pieces.</p></div>' +
      '<div class="info-card"><h3>How we help you choose</h3><p>Try frames on virtually from home, check the real measurements on every product page, and book a free eye test when you want a professional opinion.</p></div></div>' +
      '<div class="info-card" style="margin-top:1.2rem"><h3>Visit us <span class="demo-tag">DEMO</span></h3><p>Our Nairobi store details — address and phone — are still to be confirmed. Hours: Mon–Fri 9–6, Sat 9–5, Sun 9–2.</p>' +
      '<p><a class="btn" href="#/book">Book a Free Eye Test</a> <a class="btn ghost" href="#/shop">Shop Frames</a> <a class="btn ghost" href="#/stores">Our Stores</a></p></div></section>';
  }

  function viewWishlist() {
    var list = loadWish().map(bySku).filter(Boolean);
    return '<section class="wrap"><h1 class="section-title">Your wishlist ♥</h1>' +
      '<p class="section-sub">Frames you saved for later. Saved in this browser only — tap the ♥ on any frame to add or remove it.</p>' +
      (list.length ? gridHTML(list) : '<div class="empty"><h3>Nothing saved yet</h3><p>Tap the ♥ on any frame to save it here.</p><p><a class="btn" href="#/shop">Browse Frames</a></p></div>') + '</section>';
  }

  /* ---------- Frame Finder quiz ---------- */
  /* No recommendedFaceShapes field exists in data.js, so every face uses the
     shape-based fallback below. It is a fun guide, not face-shape science. */
  var finder = { step: 1, face: null, purpose: null, budget: null, fit: null };
  var FINDER_FACE_SHAPES = {
    oval: ['round', 'square', 'rectangle', 'cat-eye', 'aviator', 'browline', 'rimless', 'semi-rimless', 'octagonal'],
    round: ['square', 'rectangle', 'aviator'],
    square: ['round', 'cat-eye', 'aviator', 'rimless'],
    heart: ['round', 'cat-eye', 'rimless', 'browline']
  };
  var FINDER_FACE_NOTE = {
    oval: 'Oval faces suit most shapes',
    round: 'Angular shapes add definition to a round face',
    square: 'Softer, curved shapes balance a square face',
    heart: 'Round and cat-eye shapes suit a heart-shaped face'
  };
  function finderResults(f) {
    var scored = PRODUCTS.map(function (p) {
      var score = 0, reasons = [];
      if ((FINDER_FACE_SHAPES[f.face] || []).indexOf(p.shape) !== -1) { score += 2; reasons.push(FINDER_FACE_NOTE[f.face] + ' — this ' + p.shape + ' shape is a good match.'); }
      if (f.purpose === 'screen') {
        if (p.category === 'screen') { score += 2; reasons.push('Made for screen time.'); }
        else if (p.lensCompatibility.indexOf('office') !== -1 || p.lensCompatibility.indexOf('anti_fatigue') !== -1) { score += 1; reasons.push('Can take office lenses for screen work.'); }
      } else if (f.purpose === 'sun') {
        if (p.category === 'sunglasses') { score += 2; reasons.push('A sunglasses frame, built for bright days.'); }
        else if (p.lensCompatibility.indexOf('polarized') !== -1) { score += 1; reasons.push('Can take polarized sun lenses.'); }
      } else { score += 1; reasons.push('A good everyday all-rounder.'); }
      if (f.budget === 'under10000' && p.price < 10000) { score += 2; reasons.push(fmt(p.price) + ' — inside your under-KSh 10,000 budget.'); }
      else if (f.budget === 'mid' && p.price >= 10000 && p.price <= 15000) { score += 2; reasons.push(fmt(p.price) + ' — inside your KSh 10,000–15,000 budget.'); }
      else if (f.budget === 'over15000' && p.price >= 15000) { score += 2; reasons.push(fmt(p.price) + ' — in your KSh 15,000+ range.'); }
      if (f.fit === 'narrow' && p.lensWidth <= 49) { score += 2; reasons.push('Narrow fit, as you asked (' + p.lensWidth + ' mm lens).'); }
      else if (f.fit === 'medium' && p.lensWidth >= 50 && p.lensWidth <= 53) { score += 2; reasons.push('Medium fit, as you asked (' + p.lensWidth + ' mm lens).'); }
      else if (f.fit === 'wide' && p.lensWidth >= 54) { score += 2; reasons.push('Wide fit, as you asked (' + p.lensWidth + ' mm lens).'); }
      if (!reasons.length) reasons.push('A solid all-rounder from the collection.');
      return { p: p, score: score, reasons: reasons };
    });
    scored.sort(function (a, b) { return b.score - a.score || a.p.price - b.p.price; });
    return scored.slice(0, 3);
  }
  function viewFinder() {
    var steps = [
      { key: 'face', title: 'What is your face shape?', sub: 'A rough guess is fine — this is a guide, not a measurement.', opts: [['oval', 'Oval', 'Longer than wide, softly rounded'], ['round', 'Round', 'About as wide as it is long'], ['square', 'Square', 'Strong jaw, broad forehead'], ['heart', 'Heart', 'Wider forehead, narrower chin']] },
      { key: 'purpose', title: 'What will you mostly use them for?', sub: 'Pick the one that matters most.', opts: [['everyday', 'Everyday', 'Reading, errands, everything'], ['screen', 'Screen time', 'Long days at a laptop or phone'], ['sun', 'Sun & outdoors', 'Bright days, driving, outside']] },
      { key: 'budget', title: 'What is your budget?', sub: 'Frame price, before lenses.', opts: [['under10000', 'Under KSh 10,000', 'Our most affordable frames'], ['mid', 'KSh 10,000 – 15,000', 'The middle of the collection'], ['over15000', 'KSh 15,000+', 'Premium materials and finishes']] },
      { key: 'fit', title: 'How do you like frames to fit?', sub: 'Lens width is the main clue — narrow is under 50 mm, medium 50–53 mm, wide 54 mm or more.', opts: [['narrow', 'Narrow', 'Lens under 50 mm'], ['medium', 'Medium', 'Lens 50–53 mm'], ['wide', 'Wide', 'Lens 54 mm or more']] }
    ];
    if (finder.step <= 4) {
      var s = steps[finder.step - 1];
      return '<section class="wrap"><h1 class="section-title">Frame Finder</h1>' +
        '<p class="section-sub">Four quick questions, three frames picked for you. No account, no measurements — just a starting point.</p>' +
        '<div class="finder-steps"><span class="' + (finder.step >= 1 ? 'on' : '') + '">1 · Face</span><span class="' + (finder.step >= 2 ? 'on' : '') + '">2 · Use</span><span class="' + (finder.step >= 3 ? 'on' : '') + '">3 · Budget</span><span class="' + (finder.step >= 4 ? 'on' : '') + '">4 · Fit</span></div>' +
        '<div class="form-card"><p class="finder-step-label">Step ' + finder.step + ' of 4</p><h2>' + s.title + '</h2><p class="section-sub">' + s.sub + '</p>' +
        s.opts.map(function (o) {
          return '<button class="finder-opt" data-action="finder-pick" data-key="' + s.key + '" data-value="' + o[0] + '"><strong>' + o[1] + '</strong><span>' + o[2] + '</span></button>';
        }).join('') +
        (finder.step > 1 ? '<p style="margin-top:1rem"><button class="btn ghost small" data-action="finder-back">← Back</button></p>' : '') +
        '</div></section>';
    }
    var results = finderResults(finder);
    return '<section class="wrap"><h1 class="section-title">Your 3 frames</h1>' +
      '<p class="section-sub">Picked from your answers — face shape, use, budget and fit. Try them on, or open one to see the full details.</p>' +
      '<div class="finder-results">' + results.map(function (r) {
        return '<div class="finder-result"><img src="' + esc(r.p.gallery[0]) + '" alt="' + esc(r.p.name) + '"><div><h3>' + esc(r.p.name) + '</h3>' +
          '<p class="card-meta">' + esc(r.p.sku) + ' · ' + fmt(r.p.price) + ' · Gold ' + fmt(goldPrice(r.p)) + '</p>' +
          '<ul>' + r.reasons.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
          '<p><a class="btn small" href="#/product/' + r.p.sku + '">View</a> <a class="btn ghost small" href="#/tryon?sku=' + r.p.sku + '">Try On</a></p></div></div>';
      }).join('') + '</div>' +
      '<p style="display:flex;gap:.6rem;flex-wrap:wrap"><a class="btn" href="#/tryon">Try these on →</a><button class="btn ghost" data-action="finder-reset">Start again</button></p>' +
      '<p class="demo-note">A fun guide, not a prescription — face shape is only one small part of a good fit. Check the mm sizes on each product, try frames on, or book a free eye test.</p></section>';
  }

  function viewSizeGuide() {
    var ex = bySku('EK-902');
    return '<section class="wrap"><h1 class="section-title">How frame sizes work</h1>' +
      '<p class="section-sub">Three numbers tell you almost everything about fit. No jargon — just millimetres.</p>' +
      '<div class="info-card"><h3>E-B-T — the three numbers on every frame</h3>' +
      '<p>On every product page you will see something like <strong>' + esc(ex.dimensions) + '</strong> (the ' + esc(ex.name) + '). It reads:</p>' +
      '<ul><li><strong>50</strong> — lens width in mm: how wide each lens is.</li>' +
      '<li><strong>19</strong> — bridge in mm: the gap between the lenses, over your nose.</li>' +
      '<li><strong>140</strong> — temple in mm: the arm length, from the front to behind your ear.</li></ul>' +
      '<p>The symbol □ between the numbers just means "lens width, bridge, temple".</p></div>' +
      '<div class="info-card" style="margin-top:1rem"><h3>Front width</h3><p>Front width = two lens widths + the bridge. For the same frame: 50 + 50 + 19 = <strong>119 mm</strong>. Compare it with the width of your face, or with a pair you already own.</p></div>' +
      '<div class="info-card" style="margin-top:1rem"><h3>Narrow, Medium or Wide fit</h3><p>We label every frame by its lens width: <strong>Narrow</strong> is a lens under 50 mm, <strong>Medium</strong> is 50–53 mm, and <strong>Wide</strong> is 54 mm or more. It is a guide, not a rule — a wide frame can still suit a narrow face if you like the look.</p>' +
      '<p><strong>Shop sizes:</strong> S is a lens under 50 mm, M is 50–51 mm, L is 52–53 mm, and XL is 54 mm or more. Use the "Frame size" filter in the shop to shop by size.</p></div>' +
      '<div class="info-card" style="margin-top:1rem"><h3>The card test — a quick rough check</h3>' +
      '<p>No tape measure? Take any standard bank or credit card and hold it upright against your face, one edge at the middle of your nose.</p>' +
      '<ul><li><strong>Card wider than your face</strong> — you are probably a small fit (S).</li>' +
      '<li><strong>Card about as wide as your face</strong> — you are probably a medium fit (M or L).</li>' +
      '<li><strong>Card narrower than your face</strong> — you are probably a large fit (XL).</li></ul>' +
      '<p>This is a rough guide, not a measurement — cards vary a little, and fit is also about how the frame feels. Use it to pick a size, then check the real numbers in the <a href="#sizeTable">table below</a>.</p></div>' +
      '<h2 id="sizeTable" style="margin-top:1.6rem">Every frame, measured</h2>' +
      '<table class="spec-table"><tr><th>Frame</th><th>E-B-T</th><th>Front width</th><th>Size</th><th>Fit</th></tr>' +
      PRODUCTS.map(function (p) { return '<tr><td><a href="#/product/' + p.sku + '">' + esc(p.name) + '</a></td><td>' + esc(p.dimensions) + '</td><td>' + frontWidth(p) + ' mm</td><td>' + sizeBand(p) + '</td><td>' + fitLabel(p) + '</td></tr>'; }).join('') + '</table>' +
      '<p style="margin-top:1rem"><a class="btn" href="#/shop">Shop Frames</a> <a class="btn ghost" href="#/book">Book a Free Eye Test</a></p></section>';
  }

  function viewBuyingGuide() {
    return '<section class="wrap"><h1 class="section-title">The Buying Guide</h1>' +
      '<p class="section-sub">Everything you need to pick the right pair — in plain words, no jargon. If you are ever unsure, <a href="#/book">book a free eye test</a> and ask our team.</p>' +
      '<div class="info-card"><h3>Parts of a frame</h3><p>A pair of glasses has four main parts. The <strong>front</strong> is the part you see from the front — it holds the lenses. The <strong>lenses</strong> are the clear (or tinted) pieces you see through. The <strong>bridge</strong> is the bit that sits on your nose and joins the two lenses. The <strong>temples</strong> are the arms that run back to your ears and hold the frame on your face.</p></div>' +
      '<div class="info-card" style="margin-top:1rem"><h3>Frame sizes — and how to measure</h3><p>Every frame lists three numbers, called E-B-T: lens width, bridge width and temple length, all in millimetres. For example, 50 □ 19 – 140 means a 50 mm lens, a 19 mm bridge and 140 mm arms. To find your size, measure a pair you already own (the numbers are often printed inside the arm), or measure across your face at the temples. Our shop sizes are a rough guide: <strong>S</strong> is a lens under 50 mm, <strong>M</strong> is 50–51 mm, <strong>L</strong> is 52–53 mm and <strong>XL</strong> is 54 mm or more. Full measurements for every frame are on the <a href="#/size-guide">Size Guide</a>.</p></div>' +
      '<h2 style="margin-top:1.6rem">Face shape × frame shape</h2>' +
      '<p class="section-sub">A guide, not a rule — the best frame is the one you like wearing.</p>' +
      '<table class="spec-table"><tr><th>Your face</th><th>Shapes that usually suit it</th><th>Why</th></tr>' +
      '<tr><td>Oval</td><td>Most shapes — round, square, rectangle, cat-eye, aviator</td><td>An oval face is balanced, so most shapes work.</td></tr>' +
      '<tr><td>Round</td><td>Square, rectangle, aviator</td><td>Straight lines and angles add definition to a round face.</td></tr>' +
      '<tr><td>Square</td><td>Round, cat-eye, aviator, rimless</td><td>Curves soften a strong jaw and broad forehead.</td></tr>' +
      '<tr><td>Heart</td><td>Round, cat-eye, rimless, browline</td><td>Lighter, rounder shapes balance a wider forehead and narrower chin.</td></tr>' +
      '<tr><td>Long</td><td>Round, square, oversized styles</td><td>Taller lenses balance a longer face.</td></tr></table>' +
      '<h2 style="margin-top:1.6rem">Materials compared</h2>' +
      '<table class="spec-table"><tr><th>Material</th><th>Feels like</th><th>Good for</th></tr>' +
      '<tr><td>Titanium</td><td>Very light, strong, barely-there on the nose</td><td>All-day wear, sensitive skin, thin elegant frames</td></tr>' +
      '<tr><td>Acetate</td><td>Warm, smooth, comes in rich colours and patterns</td><td>Bold colours, classic looks, thicker statement frames</td></tr>' +
      '<tr><td>TR90</td><td>Light, bendy, hard to break</td><td>Active days, kids, anyone who drops their glasses</td></tr>' +
      '<tr><td>Metal</td><td>Slim, sturdy, cool to the touch</td><td>Minimal frames, adjustable nose pads, a tidy look</td></tr></table>' +
      '<h2 style="margin-top:1.6rem">Lens coatings, in one line each</h2>' +
      '<ul class="lens-list"><li><strong>Scratch-resistant</strong> — a hard layer that helps lenses survive everyday knocks.</li>' +
      '<li><strong>Anti-glare</strong> — cuts reflections, so your eyes are easier to see and night driving is clearer.</li>' +
      '<li><strong>UV protection</strong> — blocks the sun\'s ultraviolet rays, like sunscreen for your eyes.</li>' +
      '<li><strong>Blue-cut</strong> — filters some blue light from screens, for long days at a laptop.</li>' +
      '<li><strong>Hydrophobic</strong> — water and smudges slide off more easily, so lenses stay cleaner.</li></ul>' +
      '<h2 style="margin-top:1.6rem">Prescription types</h2>' +
      '<table class="spec-table"><tr><th>Type</th><th>What it is for</th></tr>' +
      '<tr><td>Single vision</td><td>One strength across the whole lens — for short sight (far away is blurry) or long sight (close up is blurry).</td></tr>' +
      '<tr><td>Bifocal</td><td>Two strengths in one lens — distance on top, reading at the bottom, with a visible line between them.</td></tr>' +
      '<tr><td>Progressive</td><td>Distance, middle and reading in one lens, blending smoothly with no visible line — for people who need help at every distance.</td></tr></table>' +
      '<h2 style="margin-top:1.6rem">Looking after your glasses</h2>' +
      '<ul class="lens-list"><li>Clean lenses with the cloth, not your shirt — fabric scratches the coating over time.</li>' +
      '<li>Rinse off dust with water before wiping, so grit does not scratch.</li>' +
      '<li>Keep them in the case when you are not wearing them, lenses facing up.</li>' +
      '<li>Never leave them on a car dashboard in the sun — heat warps frames and coatings.</li>' +
      '<li>Hold frames by the front, not one arm, when you take them off — it keeps them straight.</li></ul>' +
      '<p style="margin-top:1.2rem"><a class="btn" href="#/shop">Shop Frames</a> <a class="btn ghost" href="#/book">Book a Free Eye Test</a></p></section>';
  }

  function storeStatus() {
    /* Open/closed from the stated hours, in Nairobi time. */
    var parts = {};
    try {
      new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Nairobi', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date()).forEach(function (x) { parts[x.type] = x.value; });
    } catch (e) { return { open: null, text: 'Hours: Mon–Fri 9–6 · Sat 9–5 · Sun 9–2' }; }
    var day = parts.weekday || '';
    var h = Number(parts.hour || 0) + Number(parts.minute || 0) / 60;
    var open, close;
    if (day === 'Sun') { open = 9; close = 14; } else if (day === 'Sat') { open = 9; close = 17; } else { open = 9; close = 18; }
    var fmtHour = function (x) { return x === 12 ? '12:00 PM' : x > 12 ? (x - 12) + ':00 PM' : x + ':00 AM'; };
    if (h >= open && h < close) return { open: true, text: 'Open now — closes ' + fmtHour(close) + ' today' };
    if (h < open) return { open: false, text: 'Closed — opens ' + fmtHour(open) + ' today' };
    return { open: false, text: 'Closed — opens 9:00 AM tomorrow' };
  }

  function viewServices() {
    var trial = loadTrial().map(bySku).filter(Boolean);
    var trials = [];
    try { trials = JSON.parse(localStorage.getItem('spexlenz-trials') || '[]'); } catch (e) { trials = []; }
    var today = new Date().toISOString().slice(0, 10);
    return '<section class="wrap"><h1 class="section-title">Services</h1>' +
      '<p class="section-sub">Ways to try before you buy — at home, or with our team. Everything here is a demo: no payment, no account, nothing leaves your browser.</p>' +
      '<div class="info-card"><h3>🏠 Try at Home <span class="demo-tag">DEMO</span></h3>' +
      '<p>Pick up to 4 frames, try them on at home, and keep only the ones you love. Here is how it works:</p>' +
      '<ol><li>Pick frames — tap "Try at home" on any product or shop card (up to 4).</li><li>Request a trial below with your name, phone and a date.</li><li>Try them at home for a few days, then decide.</li></ol>' +
      '<p class="demo-note">Demo service: in this storefront the request is saved in your browser only — no frames are actually sent. A small trial fee may apply in the real service; the amount is still to be confirmed.</p>' +
      (trial.length
        ? '<h3>Your trial list (' + trial.length + ' of 4)</h3>' + trial.map(function (p) {
          return '<p><strong>' + esc(p.name) + '</strong> · ' + esc(p.sku) + ' · ' + fmt(p.price) + ' <button class="link-btn" data-action="trial-remove" data-sku="' + p.sku + '">Remove</button></p>';
        }).join('')
        : '<p class="demo-note">Your trial list is empty. Pick frames from the <a href="#/shop">shop</a> or a product page.</p>') +
      '<div class="form-card" style="margin:1rem 0 0"><form id="trialForm">' +
      '<label for="trName">Full name</label><input id="trName" required placeholder="e.g. Amina Kamau">' +
      '<label for="trPhone">Phone (WhatsApp)</label><input id="trPhone" required type="tel" placeholder="e.g. 07xx xxx xxx">' +
      '<label for="trDate">Preferred date</label><input id="trDate" required type="date" min="' + today + '">' +
      '<p style="margin-top:1rem"><button class="btn block" type="submit" ' + (trial.length ? '' : 'disabled') + '>Request Home Trial' + (trial.length ? ' — ' + trial.length + ' frame' + (trial.length === 1 ? '' : 's') : '') + '</button></p></form>' +
      '<div id="trialMsg"></div>' +
      (trials.length ? '<h3 style="margin-top:1rem">Your trial requests (this browser)</h3>' + trials.map(function (t) {
        return '<p><strong>' + esc(t.ref) + '</strong> — ' + esc(t.name) + ' · ' + esc(t.date) + ' · ' + t.frames.length + ' frame' + (t.frames.length === 1 ? '' : 's') + '</p>';
      }).join('') : '') + '</div></div>' +
      '<div class="info-card" style="margin-top:1.2rem"><h3>👁 Home Eye Test <span class="demo-tag">DEMO</span></h3>' +
      '<p>A simple eye test at your home, done by our team, instead of coming to the store. It covers the basics: a vision check and a look at your current glasses, if you have any.</p>' +
      '<p><strong>Good to know before you book:</strong></p><ul><li>For adults — children\'s eye tests are best done in store.</li><li>You will need a well-lit room.</li><li>You will need a little space to stand back from the test chart.</li><li>It is a basic screening, not a full clinic check — if anything needs a closer look, we will say so and point you to the store.</li></ul>' +
      '<p><a class="btn" href="#/book">Book a Home Eye Test — same booking page →</a></p>' +
      '<p class="demo-note">Demo: booking uses the same free eye-test form. Mention "home eye test" in the notes so we know what you want.</p></div></section>';
  }

  function viewStores() {
    var st = storeStatus();
    return '<section class="wrap"><h1 class="section-title">Our stores</h1>' +
      '<p class="section-sub">Come and try frames on in person — or book a free eye test first.</p>' +
      '<div class="store-grid"><div class="info-card"><h3>Nairobi store <span class="demo-tag">DEMO</span></h3>' +
      '<p><span class="store-status ' + (st.open === true ? 'open' : st.open === false ? 'closed' : '') + '">' + esc(st.text) + '</span></p>' +
      '<p><strong>Address:</strong> to be confirmed.<br><strong>Phone:</strong> to be confirmed.</p>' +
      '<p><strong>Hours</strong><br>Mon–Fri: 9:00 AM – 6:00 PM<br>Sat: 9:00 AM – 5:00 PM<br>Sun: 9:00 AM – 2:00 PM</p>' +
      '<p><strong>Services here:</strong> free eye test, free repair check, frame fitting help, Try at Home pick-up.</p>' +
      '<p class="demo-note">Demo store details — the real SpexLenz address and phone are still to be confirmed.</p>' +
      '<p><a class="btn" href="#/book">Book Free Appointment →</a> <a class="btn ghost" href="#/services">Try at Home</a></p></div>' +
      '<div class="info-card"><h3>What to expect in store</h3><ul><li>Free eye test with our team</li><li>Free repair check on any frame</li><li>Try every frame in the collection</li><li>Help with size, fit and lens choices</li></ul>' +
      '<p>Prefer to browse first? <a href="#/shop">Shop frames online</a> or <a href="#/tryon">try them on virtually</a>.</p></div></div></section>';
  }

  /* ---------- cart drawer ---------- */
  function cartTotals() {
    var cart = loadCart();
    var sub = cart.reduce(function (a, i) { return a + (i.framePrice + i.lensPrice) * i.qty; }, 0);
    /* The Gold membership line itself is never discounted — members pay the
       full KSh 500 for it. Frame lines get the 25% member price. */
    var goldTotal = cart.reduce(function (a, i) {
      if (i.kind === 'gold') return a + i.framePrice * i.qty;
      return a + (Math.round(i.framePrice * 0.75) + i.lensPrice) * i.qty;
    }, 0);
    return { cart: cart, sub: sub, goldTotal: goldTotal };
  }
  var lastOrderRef = null;
  function renderCart() {
    var t = cartTotals();
    var box = document.getElementById('cartItems');
    var foot = document.getElementById('cartFoot');
    var confirmHtml = '';
    if (lastOrderRef) { confirmHtml = '<div class="confirm-box"><strong>Demo order placed — ' + esc(lastOrderRef) + '.</strong><br>No payment was taken and no real order exists. Thank you for trying SpexLenz!</div>'; lastOrderRef = null; }
    if (!t.cart.length) {
      box.innerHTML = confirmHtml + '<div class="empty"><h3>Your cart is empty</h3><p><a href="#/shop">Browse frames →</a></p></div>';
      foot.innerHTML = '';
      return;
    }
    box.innerHTML = confirmHtml + t.cart.map(function (i) {
      var p = bySku(i.sku);
      var isGoldLine = i.kind === 'gold';
      var img = isGoldLine
        ? '<div class="cart-gold-tile cart-gold-tile-sm" aria-hidden="true">★</div>'
        : '<img src="' + esc(p ? p.gallery[0] : '') + '" alt="' + esc(i.sku) + '">';
      var qtyHtml = isGoldLine
        ? '<div class="qty"><span>Qty 1</span>' +
        '<button class="btn ghost small" style="margin-left:auto" data-action="remove" data-key="' + esc(i.key) + '">Remove</button></div>'
        : '<div class="qty"><button data-action="qty" data-key="' + esc(i.key) + '" data-delta="-1" aria-label="Decrease quantity">−</button><span>' + i.qty + '</span><button data-action="qty" data-key="' + esc(i.key) + '" data-delta="1" aria-label="Increase quantity">+</button>' +
        '<button class="btn ghost small" style="margin-left:auto" data-action="remove" data-key="' + esc(i.key) + '">Remove</button></div>';
      return '<div class="cart-item">' + img +
        '<div style="flex:1"><strong>' + esc(isGoldLine ? i.name : (p ? p.name : i.sku)) + '</strong><br><small style="color:var(--muted)">' + esc(i.variant) + (isGoldLine ? ' · Gold membership' : ' · ' + (i.mode === 'complete' ? 'Complete Glasses' : 'Frame Only') + (i.lens ? ' · ' + esc(i.lens) : '')) + '</small>' +
        (i.power ? '<br><small style="color:var(--muted)">👁 ' + esc(i.power) + '</small>' : '') +
        qtyHtml + '</div>' +
        '<strong>' + fmt((i.framePrice + i.lensPrice) * i.qty) + '</strong></div>';
    }).join('');
    foot.innerHTML = '<div class="totals"><div><span>Subtotal</span><strong>' + fmt(t.sub) + '</strong></div>' +
      (isGold() ? '<div><span>Gold member total</span><strong style="color:var(--gold)">' + fmt(t.goldTotal) + '</strong></div><div><span>You save</span><span>' + fmt(t.sub - t.goldTotal) + '</span></div>'
        : '<div><span>Gold member price</span><span style="color:var(--gold)">' + fmt(t.goldTotal) + ' — <a href="#/gold">join Gold</a></span></div>') +
      '<div class="grand"><span>Total</span><span>' + fmt(isGold() ? t.goldTotal : t.sub) + '</span></div></div>' +
      '<p style="margin:.8rem 0"><button class="btn block" data-action="checkout">Demo Checkout — No Payment Taken</button></p>' +
      '<p class="demo-note">Demo checkout: no payment is taken, no order is placed. This just shows the confirmation.</p>' +
      '';
  }
  function openCart() { closeAllDrawers(); renderCart(); document.getElementById('cartDrawer').classList.add('open'); document.getElementById('drawerOverlay').classList.add('open'); }
  function closeCart() { document.getElementById('cartDrawer').classList.remove('open'); document.getElementById('drawerOverlay').classList.remove('open'); }
  /* Drawers are mutually exclusive: opening one closes any other drawer
     instantly (no slide) so the outgoing drawer can never sit open behind
     the incoming one. Used by openCart / openLensDrawer / openFilterDrawer. */
  function closeDrawerInstant(el) { if (!el) return; el.classList.add('no-anim'); el.classList.remove('open'); void el.offsetWidth; el.classList.remove('no-anim'); }
  function closeAllDrawers() {
    ['cartDrawer', 'lensDrawer', 'filterDrawer'].forEach(function (id) { var d = document.getElementById(id); if (d && d.classList.contains('open')) closeDrawerInstant(d); });
    ['drawerOverlay', 'lensOverlay', 'filterOverlay'].forEach(function (id) { var o = document.getElementById(id); if (o) o.classList.remove('open'); });
    document.body.classList.remove('drawer-open');
  }

  /* ---------- tilt (pointer parallax) ---------- */
  function bindTilt() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia('(hover: none)').matches) return;
    view.querySelectorAll('.card.tilt').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty('--ry', (px * 10).toFixed(1) + 'deg');
        card.style.setProperty('--rx', (-py * 8).toFixed(1) + 'deg');
      });
      card.addEventListener('pointerleave', function () { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
    });
  }

  /* ---------- router ---------- */
  function render() {
    var hash = location.hash || '#/';
    var path = hash.slice(2).split('?')[0];
    if (path !== 'tryon' && tryon.cam) stopCamera();
    closeSearchOverlay();
    closeMega();
    closeLensDrawer();
    closeFilterDrawer();
    closeConfirm();
    close360();
    var q = parseQuery(hash);
    var html = '';
    if (path === '' || path === '/') html = viewHome();
    else if (path === 'shop') html = viewShop(q);
    else if (path === 'cart') html = viewCart();
    else if (path.indexOf('product/') === 0) html = viewProduct(path.slice(8));
    else if (path === 'gold') html = viewGold();
    else if (path === 'book') html = viewBook();
    else if (path === 'tryon') html = viewTryon(q);
    else if (path === 'about') html = viewAbout();
    else if (path === 'wishlist') html = viewWishlist();
    else if (path === 'finder') html = viewFinder();
    else if (path === 'size-guide') html = viewSizeGuide();
    else if (path === 'buying-guide') html = viewBuyingGuide();
    else if (path === 'services') html = viewServices();
    else if (path === 'stores') html = viewStores();
    else html = viewHome();
    view.innerHTML = html;
    document.body.classList.toggle('is-home', path === '' || path === '/');
    updateHeader();
    updateWishCount();
    bindTilt();
    bindView();
    window.scrollTo(0, 0);
    if (helpPending) {
      helpPending = false;
      var faq = document.getElementById('homeFaq');
      if (faq) faq.scrollIntoView();
    }
  }

  function bindView() {
    /* Shape scroller arrows: scroll ~1 tile, disable at the ends */
    var sc = document.getElementById('shapeScroller');
    if (sc) {
      var updateArrows = function () {
        var prev = document.getElementById('shapePrev'), next = document.getElementById('shapeNext');
        if (prev) prev.disabled = sc.scrollLeft <= 0;
        if (next) next.disabled = sc.scrollLeft + sc.clientWidth >= sc.scrollWidth - 2;
      };
      sc.addEventListener('scroll', updateArrows);
      updateArrows();
    }
    var fo = document.getElementById('filterOverlay');
    if (fo) fo.addEventListener('click', closeFilterDrawer);
    /* PDP gallery counter: which stacked photo is in view */
    var galImgs = view.querySelectorAll('.pdp-gal-img');
    var galCounter = document.getElementById('galCounter');
    if (galImgs.length && galCounter && 'IntersectionObserver' in window) {
      var galTotal = galImgs.length;
      var gio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            var idx = Number(en.target.getAttribute('data-gal-i')) || 0;
            galCounter.textContent = 'image ' + (idx + 1) + ' of ' + galTotal;
          }
        });
      }, { rootMargin: '-40% 0px -40% 0px' });
      galImgs.forEach(function (el) { gio.observe(el); });
    }
    var bf = document.getElementById('bookForm');
    if (bf) bf.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = document.getElementById('bkName').value.trim();
      var phone = document.getElementById('bkPhone').value.trim();
      var date = document.getElementById('bkDate').value;
      var slot = (bf.querySelector('input[name=slot]:checked') || {}).value || '';
      var note = document.getElementById('bkNote').value.trim();
      if (!name || !phone || !date || !slot) { document.getElementById('bookMsg').innerHTML = '<p class="form-msg" style="color:var(--danger)">Please fill in name, phone, date and a time slot.</p>'; return; }
      var ref = 'SPX-' + Math.floor(1000 + Math.random() * 9000);
      var bookings = [];
      try { bookings = JSON.parse(localStorage.getItem('spexlenz-bookings') || '[]'); } catch (err) { bookings = []; }
      bookings.push({ ref: ref, name: name, phone: phone, date: date, slot: slot, note: note });
      localStorage.setItem('spexlenz-bookings', JSON.stringify(bookings));
      document.getElementById('bookMsg').innerHTML = '<div class="confirm-box"><strong>Booked! Your reference is ' + ref + '.</strong><br>' + esc(name) + ' · ' + esc(date) + ' at ' + esc(slot) + '<br>We will confirm by phone on ' + esc(phone) + '. This booking is saved in your browser only (demo — no real appointment was made).</div>';
      bf.reset();
      toast('Eye test booked — ' + ref);
    });
    // Try-on photo inputs (two labels share the flow)
    ['photoInput', 'photoInput2'].forEach(function (id) {
      var inp = document.getElementById(id);
      if (inp) inp.addEventListener('change', function () {
        var f = inp.files && inp.files[0]; if (!f) return;
        var r = new FileReader();
        r.onload = function () {
          try { sessionStorage.setItem('spexlenz-tryon-photo', r.result); } catch (err) { /* large photo: keep in memory only */ }
          stopCamera();
          tryon.photo = r.result; render();
        };
        r.readAsDataURL(f);
      });
    });
    // Try-on sliders
    var bindRange = function (id, key, labelId, suffix) {
      var el = document.getElementById(id); if (!el) return;
      el.addEventListener('input', function () {
        tryon[key] = Number(el.value);
        var lab = document.getElementById(labelId); if (lab) lab.textContent = el.value + suffix;
        var ov = document.getElementById('frameOverlay');
        if (ov) { ov.style.left = tryon.x + '%'; ov.style.top = tryon.y + '%'; ov.style.width = tryon.w + '%'; ov.style.transform = 'translate(-50%,-50%) rotate(' + tryon.rot + 'deg)'; }
      });
    };
    bindRange('sizeRange', 'w', 'sizeVal', '%');
    bindRange('yRange', 'y', 'yVal', '%');
    bindRange('xRange', 'x', 'xVal', '%');
    bindRange('rotRange', 'rot', 'rotVal', '°');
    // Drag the frame overlay on the photo
    var ov = document.getElementById('frameOverlay');
    var stage = document.getElementById('photoStage');
    if (ov && stage) {
      ov.addEventListener('pointerdown', function (e) {
        e.preventDefault(); ov.setPointerCapture(e.pointerId);
        var startX = e.clientX, startY = e.clientY, ox = tryon.x, oy = tryon.y;
        var move = function (ev) {
          var r = stage.getBoundingClientRect();
          tryon.x = Math.min(90, Math.max(10, ox + (ev.clientX - startX) / r.width * 100));
          tryon.y = Math.min(90, Math.max(10, oy + (ev.clientY - startY) / r.height * 100));
          ov.style.left = tryon.x + '%'; ov.style.top = tryon.y + '%';
        };
        var up = function () { ov.removeEventListener('pointermove', move); ov.removeEventListener('pointerup', up); };
        ov.addEventListener('pointermove', move);
        ov.addEventListener('pointerup', up);
      });
    }
    // Home trial request form (services page)
    var tf = document.getElementById('trialForm');
    if (tf) tf.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = document.getElementById('trName').value.trim();
      var phone = document.getElementById('trPhone').value.trim();
      var date = document.getElementById('trDate').value;
      var frames = loadTrial();
      var msg = document.getElementById('trialMsg');
      if (!frames.length) { if (msg) msg.innerHTML = '<p class="form-msg" style="color:var(--danger)">Pick at least one frame for your trial first — tap "Try at home" on a product or shop card.</p>'; return; }
      if (!name || !phone || !date) { if (msg) msg.innerHTML = '<p class="form-msg" style="color:var(--danger)">Please fill in name, phone and a date.</p>'; return; }
      var ref = 'SPX-TH-' + Math.floor(1000 + Math.random() * 9000);
      var trials = [];
      try { trials = JSON.parse(localStorage.getItem('spexlenz-trials') || '[]'); } catch (err) { trials = []; }
      trials.push({ ref: ref, name: name, phone: phone, date: date, frames: frames.slice() });
      localStorage.setItem('spexlenz-trials', JSON.stringify(trials));
      saveTrial([]);
      toast('Home trial requested — ' + ref);
      render();
    });
    // Live-camera video: attach the stream once the video element exists
    var cv = document.getElementById('camVideo');
    if (cv && camStream) { cv.srcObject = camStream; if (cv.play) cv.play().catch(function () {}); }
  }

  /* ---------- global clicks ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-action]');
    var sm = document.getElementById('sortMenu');
    if (sm && !e.target.closest('.sort-wrap')) sm.classList.remove('open');
    // Card click (but not on its inner buttons)
    var card = e.target.closest('.card[data-sku]');
    if (card && !t) { location.hash = '#/product/' + card.getAttribute('data-sku'); return; }
    if (!t) return;
    var a = t.getAttribute('data-action'), sku = t.getAttribute('data-sku');
    if (a === 'open-product') { location.hash = '#/product/' + sku; }
    else if (a === 'add-cart') { e.stopPropagation(); addToCart(sku, { variant: cardVariant[sku] || 0 }); }
    else if (a === 'tryon-product') { e.stopPropagation(); location.hash = '#/tryon?sku=' + sku; }
    else if (a === 'filter-shape') { location.hash = shopUrl({ cat: 'all', shape: t.getAttribute('data-shape') }); }
    else if (a === 'variant') { pdp.variant = Number(t.getAttribute('data-i')); render(); }
    else if (a === 'power-choice') { pdp.powerChoice = t.getAttribute('data-value'); renderLensDrawer(); }
    else if (a === 'try-home') { e.stopPropagation(); addToTrial(sku); if ((location.hash || '#/').indexOf('#/services') === 0) render(); }
    else if (a === 'trial-remove') { saveTrial(loadTrial().filter(function (s) { return s !== sku; })); toast('Removed from your home trial list'); render(); }
    else if (a === 'cam-start') { startCamera(); }
    else if (a === 'cam-capture') { captureCamera(); }
    else if (a === 'cam-cancel') { stopCamera(); render(); }
    else if (a === 'recent-search') { doOverlaySearch(t.getAttribute('data-q')); }
    else if (a === 'clear-recent') { localStorage.removeItem('spexlenz-recent-searches'); renderSearchRecent(); }
    else if (a === 'wish') {
      e.stopPropagation();
      toggleWish(sku);
      if ((location.hash || '#/').indexOf('#/wishlist') === 0) { render(); }
      else {
        var on = isWished(sku);
        document.querySelectorAll('[data-action="wish"][data-sku="' + sku + '"]').forEach(function (b) {
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', on);
          b.setAttribute('aria-label', on ? 'Remove from wishlist' : 'Save to wishlist');
          if (b.classList.contains('wish-strip')) b.innerHTML = '<span class="wish-strip-heart">♥</span> ' + (on ? 'Saved' : 'Save to wishlist');
        });
      }
    }
    else if (a === 'card-variant') {
      e.stopPropagation();
      cardVariant[sku] = Number(t.getAttribute('data-i'));
      var wrap = t.closest('.card, .list-row');
      if (wrap) {
        wrap.querySelectorAll('.card-dot').forEach(function (d) { d.classList.remove('active'); });
        t.classList.add('active');
        var nm = wrap.querySelector('.card-variant-name');
        var pv = bySku(sku);
        if (nm && pv) nm.textContent = pv.variants[cardVariant[sku]].name;
        /* No per-variant photos exist (each product has exactly 1 gallery image),
           so the photo stays the same — only the ring and the colour name change.
           See README "Known issue — product photos". */
        var cimg = wrap.querySelector('.card-img-wrap img, .list-img img');
        if (cimg && pv && pv.gallery[cardVariant[sku]]) cimg.src = pv.gallery[cardVariant[sku]];
      }
    }
    else if (a === 'shop-view') { var qv = parseQuery(location.hash); qv.view = t.getAttribute('data-view'); location.hash = shopUrl(qv); }
    else if (a === 'finder-pick') { finder[t.getAttribute('data-key')] = t.getAttribute('data-value'); if (finder.step < 4) finder.step += 1; render(); }
    else if (a === 'finder-back') { finder.step = Math.max(1, finder.step - 1); render(); }
    else if (a === 'finder-reset') { finder = { step: 1, face: null, purpose: null, budget: null, fit: null }; render(); }
    else if (a === 'qty') {
      var cart = loadCart(); var line = cart.find(function (i) { return i.key === t.getAttribute('data-key'); });
      if (line) { line.qty += Number(t.getAttribute('data-delta')); if (line.qty <= 0) cart = cart.filter(function (i) { return i !== line; }); saveCart(cart); if ((location.hash || '#/').indexOf('#/cart') === 0) render(); else renderCart(); }
    }
    else if (a === 'remove') { openConfirmRemove(t.getAttribute('data-key')); }
    else if (a === 'checkout') {
      var ref = 'SPX-ORD-' + Math.floor(1000 + Math.random() * 9000);
      lastOrderRef = ref;
      saveCart([]);
      toast('Demo order placed — no payment taken');
      if ((location.hash || '#/').indexOf('#/cart') === 0) render();
      else openCart();
    }
    else if (a === 'gold-join') {
      /* Joining makes the membership itself redundant in the cart. */
      saveCart(loadCart().filter(function (i) { return i.kind !== 'gold'; }));
      localStorage.setItem('spexlenz-gold', 'yes'); toast('Welcome to SpexLenz Gold (demo)'); render();
    }
    else if (a === 'gold-add-cart') { addGoldToCart(); }
    else if (a === 'gold-remove-cart') { removeGoldFromCart(); render(); }
    else if (a === 'apply-coupon') {
      /* Honest demo coupon box (Lenskart pattern): there are no coupons, so
         any code gets the same answer and the total never changes. */
      var ci = document.getElementById('couponInput');
      var cm = document.getElementById('couponMsg');
      var code = ci ? ci.value.trim() : '';
      if (cm) cm.textContent = code ? 'No coupons available at the moment.' : 'Enter a coupon code first.';
    }
    else if (a === 'gold-leave') { localStorage.removeItem('spexlenz-gold'); toast('Gold membership removed (demo)'); render(); }
    else if (a === 'tryon-select') { tryon.sku = sku; render(); }
    else if (a === 'tryon-add-cart') { addToCart(tryon.sku, {}); }
    else if (a === 'clear-photo') { try { sessionStorage.removeItem('spexlenz-tryon-photo'); } catch (err) {} tryon.photo = null; render(); }
    else if (a === 'hero-prev') { heroIdx = (heroIdx + HERO_SLIDES.length - 1) % HERO_SLIDES.length; render(); }
    else if (a === 'hero-next') { heroIdx = (heroIdx + 1) % HERO_SLIDES.length; render(); }
    else if (a === 'hero-pause') {
      /* No auto-advance exists, so pause/play controls the slow Ken Burns zoom. */
      heroPaused = !heroPaused;
      var hc = document.getElementById('heroCarousel');
      if (hc) hc.classList.toggle('kb-paused', heroPaused);
      t.textContent = heroPaused ? '▶ Play' : '❚❚ Pause';
      t.setAttribute('aria-pressed', String(heroPaused));
    }
    else if (a === 'home-tab') {
      /* Instant swap, no full re-render (keeps the scroll position). */
      homeTab = t.getAttribute('data-tab');
      document.querySelectorAll('.home-tab').forEach(function (b) {
        var on = b.getAttribute('data-tab') === homeTab;
        b.classList.toggle('active', on);
        b.setAttribute('aria-selected', String(on));
      });
      var body = document.getElementById('catTabBody');
      if (body) body.innerHTML = homeTabContent(homeTab);
    }
    else if (a === 'shape-scroll') {
      var scEl = document.getElementById('shapeScroller');
      if (scEl) scEl.scrollBy({ left: Number(t.getAttribute('data-dir')) * 170, behavior: 'auto' });
    }
    else if (a === 'mega-tab') { renderMegaLinks(t.getAttribute('data-group')); }
    else if (a === 'open-filters') { openFilterDrawer(); }
    else if (a === 'close-filters') { closeFilterDrawer(); }
    else if (a === 'filter-acc') {
      var grp = t.closest('.facc'); var g = t.getAttribute('data-group');
      filterOpen[g] = !filterOpen[g];
      if (grp) { grp.classList.toggle('open', filterOpen[g]); var fi = grp.querySelector('.facc-icon'); if (fi) fi.textContent = filterOpen[g] ? '−' : '+'; }
    }
    else if (a === 'draft-pick') { shopDraft[t.getAttribute('data-facet')] = t.getAttribute('data-value'); renderFilterDrawer(); }
    else if (a === 'draft-toggle') {
      var df = t.getAttribute('data-facet'), dv = t.getAttribute('data-value');
      var darr = shopDraft[df]; var di = darr.indexOf(dv);
      if (di === -1) darr.push(dv); else darr.splice(di, 1);
      renderFilterDrawer();
    }
    else if (a === 'apply-filters') {
      var aq = parseQuery(location.hash);
      var setOrDel = function (k, v, isAll) { if (v && !isAll) aq[k] = v; else delete aq[k]; };
      setOrDel('cat', shopDraft.cat, shopDraft.cat === 'all');
      setOrDel('shape', shopDraft.shape, shopDraft.shape === 'all');
      setOrDel('gender', shopDraft.gender, shopDraft.gender === 'all');
      [['type'], ['material'], ['color'], ['size']].forEach(function (pair) {
        var fk = pair[0];
        if (shopDraft[fk].length) aq[fk] = shopDraft[fk].join(','); else delete aq[fk];
      });
      if (shopDraft.maxPrice < PRICE_MAX) aq.maxPrice = String(shopDraft.maxPrice); else delete aq.maxPrice;
      closeFilterDrawer();
      location.hash = shopUrl(aq);
    }
    else if (a === 'reset-filters') {
      /* Reset clears the APPLIED filters immediately — grid, URL and count chip —
         not just the draft inside the drawer. Sort and search text are kept. */
      shopDraft = { cat: 'all', shape: 'all', gender: 'all', type: [], material: [], color: [], size: [], maxPrice: PRICE_MAX };
      var rq = parseQuery(location.hash);
      ['cat', 'shape', 'gender', 'type', 'material', 'color', 'size', 'maxPrice'].forEach(function (k) { delete rq[k]; });
      closeFilterDrawer();
      var newHash = shopUrl(rq);
      if (newHash === location.hash) render(); else location.hash = newHash;
    }
    else if (a === 'sort-toggle') {
      var sm2 = document.getElementById('sortMenu');
      if (sm2) sm2.classList.toggle('open');
    }
    else if (a === 'sort-pick') { var sq = parseQuery(location.hash); sq.sort = t.getAttribute('data-sort'); location.hash = shopUrl(sq); }
    else if (a === 'wish-only') { var wq = parseQuery(location.hash); if (wq.onlyWish) delete wq.onlyWish; else wq.onlyWish = '1'; location.hash = shopUrl(wq); }
    else if (a === 'lens-open') { openLensDrawer(); }
    else if (a === 'lens-close') { closeLensDrawer(); }
    else if (a === 'lens-back') { if (lensDrawer.step > 1) { lensDrawer.step -= 1; renderLensDrawer(); } else closeLensDrawer(); }
    else if (a === 'lens-type') {
      var pt = t.getAttribute('data-value');
      pdp.powerType = pt;
      if (pt === 'frame') {
        closeLensDrawer();
        addToCart(pdp.sku, { variant: pdp.variant, mode: 'frame', qty: pdp.qty, powerType: 'frame', power: 'Frame Only — no lenses' });
      } else {
        pdp.mode = 'complete';
        lensDrawer.step = 2;
        renderLensDrawer();
      }
    }
    else if (a === 'lens-filter') { lensDrawer.filter = t.getAttribute('data-filter'); renderLensDrawer(); }
    else if (a === 'lens-pick') { pdp.lens = Number(t.getAttribute('data-i')); lensDrawer.step = 3; renderLensDrawer(); }
    else if (a === 'lens-qty') {
      var lstock = (bySku(pdp.sku) || {}).stock || 99;
      pdp.qty = Math.max(1, Math.min(lstock, pdp.qty + Number(t.getAttribute('data-delta'))));
      updateLensAddBtn();
    }
    else if (a === 'lens-add-cart') {
      closeLensDrawer();
      addToCart(pdp.sku, { variant: pdp.variant, mode: 'complete', lens: pdp.lens, qty: pdp.qty, powerType: pdp.powerType, power: powerSummary() });
    }
    else if (a === 'acc-toggle') {
      var acc = t.closest('.acc');
      if (acc) { acc.classList.toggle('open'); var ai = acc.querySelector('.acc-icon'); if (ai) ai.textContent = acc.classList.contains('open') ? '−' : '+'; }
    }
    else if (a === 'size-pill') { location.hash = '#/shop?size=' + t.getAttribute('data-size'); }
    else if (a === 'view-360') { open360(sku); }
    else if (a === 'close-360') { close360(); }
    else if (a === 'confirm-remove') {
      var rk = pendingRemoveKey;
      closeConfirm();
      if (rk) { saveCart(loadCart().filter(function (i) { return i.key !== rk; })); toast('Removed from cart', 'info'); }
      if ((location.hash || '#/').indexOf('#/cart') === 0) render(); else renderCart();
    }
    else if (a === 'remove-to-wishlist') {
      var wk = pendingRemoveKey;
      var witem = wk ? loadCart().find(function (i) { return i.key === wk; }) : null;
      closeConfirm();
      if (witem) {
        if (witem.kind === 'gold') {
          /* A membership cannot go on the wishlist — just remove it. */
          saveCart(loadCart().filter(function (i) { return i.key !== wk; }));
          toast('Removed from cart', 'info');
        } else {
          var w = loadWish();
          if (w.indexOf(witem.sku) === -1) { w.push(witem.sku); saveWish(w); }
          saveCart(loadCart().filter(function (i) { return i.key !== wk; }));
          toast('Moved to wishlist', 'info');
        }
      }
      if ((location.hash || '#/').indexOf('#/cart') === 0) render(); else renderCart();
    }
    else if (a === 'cancel-remove') { closeConfirm(); }

    else if (a === 'help') {
      if ((location.hash || '#/') === '#/' || location.hash === '') {
        var f = document.getElementById('homeFaq');
        if (f) f.scrollIntoView();
      } else {
        helpPending = true;
        location.hash = '#/';
      }
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.classList && (e.target.classList.contains('card') || e.target.classList.contains('list-row'))) { location.hash = '#/product/' + e.target.getAttribute('data-sku'); }
    if (e.key === 'Escape') { closeCart(); closeSearchOverlay(); closeMega(); closeLensDrawer(); closeFilterDrawer(); closeConfirm(); close360(); }
  });

  /* ---------- full-screen search overlay ---------- */
  function searchSuggestions(q) {
    var s = (q || '').trim().toLowerCase();
    if (!s) return [];
    var out = [];
    PRODUCTS.forEach(function (p) {
      if ((p.name + ' ' + p.sku + ' ' + p.shape + ' ' + p.collection + ' ' + p.material).toLowerCase().indexOf(s) !== -1) out.push({ type: 'product', p: p });
    });
    Object.keys(SHAPE_MAP).forEach(function (sh) {
      if (sh.indexOf(s) !== -1) out.push({ type: 'shape', key: sh });
    });
    var cols = [];
    PRODUCTS.forEach(function (p) { if (cols.indexOf(p.collection) === -1 && p.collection.toLowerCase().indexOf(s) !== -1) cols.push(p.collection); });
    cols.forEach(function (c) { out.push({ type: 'collection', key: c }); });
    return out.slice(0, 8);
  }
  function renderSearchSuggest() {
    var inp = document.getElementById('overlaySearch');
    var box = document.getElementById('searchSuggest');
    if (!inp || !box) return;
    var q = inp.value.trim();
    if (!q) { box.innerHTML = ''; return; }
    var sug = searchSuggestions(q);
    box.innerHTML = (sug.length ? sug.map(function (s) {
      if (s.type === 'product') return '<a class="suggest-row" href="#/product/' + s.p.sku + '"><span><strong>' + esc(s.p.name) + '</strong><br><small>' + esc(s.p.sku) + ' · ' + esc(s.p.shape) + ' · ' + esc(s.p.collection) + '</small></span><strong>' + fmt(s.p.price) + '</strong></a>';
      if (s.type === 'shape') return '<a class="suggest-row" href="#/shop?shape=' + encodeURIComponent(s.key) + '"><span>Shape: <strong>' + esc(s.key) + '</strong></span><span>Shop →</span></a>';
      return '<a class="suggest-row" href="#/shop?q=' + encodeURIComponent(s.key) + '"><span>Collection: <strong>' + esc(s.key) + '</strong></span><span>Shop →</span></a>';
    }).join('') : '<p class="demo-note">No matches — try a shape (round, square), a material (titanium, acetate) or a frame name.</p>') +
      '<a class="suggest-row" href="#/shop?q=' + encodeURIComponent(q) + '"><span>Search for "<strong>' + esc(q) + '</strong>"</span><span>→</span></a>';
  }
  function renderSearchRecent() {
    var box = document.getElementById('searchRecent');
    if (!box) return;
    var r = loadRecent();
    if (!r.length) { box.innerHTML = '<p class="demo-note">No recent searches yet.</p>'; return; }
    box.innerHTML = '<p class="recent-title">Recent searches <button class="link-btn" data-action="clear-recent">Clear</button></p>' +
      r.map(function (x) { return '<button class="chip recent-chip" data-action="recent-search" data-q="' + esc(x) + '">' + esc(x) + '</button>'; }).join('');
  }
  function openSearchOverlay() {
    var ov = document.getElementById('searchOverlay');
    if (!ov) return;
    ov.classList.add('open'); ov.setAttribute('aria-hidden', 'false');
    var inp = document.getElementById('overlaySearch');
    if (inp) { inp.value = ''; inp.focus(); }
    renderSearchSuggest();
    renderSearchRecent();
  }
  function closeSearchOverlay() {
    var ov = document.getElementById('searchOverlay');
    if (!ov) return;
    ov.classList.remove('open'); ov.setAttribute('aria-hidden', 'true');
  }
  function doOverlaySearch(v) {
    v = (v || '').trim();
    if (!v) return;
    recordRecent(v);
    closeSearchOverlay();
    if (location.hash.indexOf('#/shop') === 0) { var q = parseQuery(location.hash); q.q = v; location.hash = shopUrl(q); }
    else location.hash = shopUrl({ q: v });
  }

  /* ---------- header: transparent over hero, solid after any scroll ---------- */
  function updateHeader() {
    var h = document.getElementById('siteHeader');
    if (h) h.classList.toggle('scrolled', window.scrollY > 8);
  }
  window.addEventListener('scroll', updateHeader, { passive: true });

  /* Header search input with a rotating placeholder (Lens2Cart pattern):
     cycles through real prompts every few seconds. Typing + Enter runs the
     search; the ⌕ button still opens the full-screen search overlay. */
  var SEARCH_PROMPTS = ['Search round frames…', 'Search titanium…', 'Search by shape or material…', 'Search sunglasses…'];
  var searchPromptIdx = 0;
  function rotateSearchPlaceholder() {
    var inp = document.getElementById('headerSearch');
    if (!inp) return;
    searchPromptIdx = (searchPromptIdx + 1) % SEARCH_PROMPTS.length;
    inp.placeholder = SEARCH_PROMPTS[searchPromptIdx];
  }
  setInterval(rotateSearchPlaceholder, 3500);
  var headerSearchEl = document.getElementById('headerSearch');
  if (headerSearchEl) headerSearchEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') doOverlaySearch(headerSearchEl.value); });

  /* ---------- mega menu: hover to open, Escape / move away / X to close ---------- */
  var MEGA_GROUPS = {
    shop: [['Eyeglasses', '#/shop?cat=eyeglasses'], ['Sunglasses', '#/shop?cat=sunglasses'], ['Screen Glasses', '#/shop?cat=screen'], ['Kids', '#/shop?cat=kids'], ['All Frames', '#/shop'], ['My Wishlist', '#/wishlist']],
    services: [['Book a Free Eye Test', '#/book'], ['Try at Home', '#/services'], ['Home Eye Test', '#/services'], ['Virtual Try-On', '#/tryon'], ['Our Stores', '#/stores']],
    guides: [['Frame Finder', '#/finder'], ['Buying Guide', '#/buying-guide'], ['Size Guide', '#/size-guide'], ['Gold Membership', '#/gold'], ['About SpexLenz', '#/about']]
  };
  function renderMegaLinks(group) {
    document.querySelectorAll('.mega-tab').forEach(function (b) {
      var on = b.getAttribute('data-group') === group;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });
    var box = document.getElementById('megaLinks');
    if (box) box.innerHTML = (MEGA_GROUPS[group] || MEGA_GROUPS.shop).map(function (l) {
      return '<a href="' + l[1] + '">' + l[0] + '</a>';
    }).join('');
  }
  function openMega(group) {
    renderMegaLinks(group || 'shop');
    var ov = document.getElementById('megaOverlay');
    if (!ov) return;
    ov.classList.add('open'); ov.setAttribute('aria-hidden', 'false');
    var h = document.getElementById('siteHeader');
    if (h) h.classList.add('menu-open');
  }
  function closeMega() {
    var ov = document.getElementById('megaOverlay');
    if (!ov) return;
    ov.classList.remove('open'); ov.setAttribute('aria-hidden', 'true');
    var h = document.getElementById('siteHeader');
    if (h) h.classList.remove('menu-open');
  }
  var megaCloseTimer = null;
  function scheduleMegaClose() {
    clearTimeout(megaCloseTimer);
    megaCloseTimer = setTimeout(function () {
      var ov = document.getElementById('megaOverlay');
      var hovering = ov && ov.matches(':hover');
      var header = document.getElementById('siteHeader');
      if (!hovering && header && !header.matches(':hover')) closeMega();
    }, 250);
  }
  document.getElementById('mainNav').addEventListener('mouseover', function (e) {
    var link = e.target.closest && e.target.closest('a[data-mega]');
    if (link) { clearTimeout(megaCloseTimer); openMega(link.getAttribute('data-mega')); }
  });
  document.getElementById('siteHeader').addEventListener('mouseleave', scheduleMegaClose);
  document.getElementById('megaOverlay').addEventListener('mouseleave', scheduleMegaClose);
  document.getElementById('megaOverlay').addEventListener('mouseover', function () { clearTimeout(megaCloseTimer); });
  document.getElementById('megaOverlay').addEventListener('click', function (e) {
    if (e.target === this) closeMega();
    else if (e.target.closest && e.target.closest('a')) closeMega();
  });
  document.getElementById('closeMega').addEventListener('click', closeMega);

  /* ---------- header / footer ---------- */
  document.getElementById('lensOverlay').addEventListener('click', closeLensDrawer);
  document.getElementById('confirmOverlay').addEventListener('click', function (e) { if (e.target === this) closeConfirm(); });
  document.getElementById('view360Overlay').addEventListener('click', function (e) { if (e.target === this) close360(); });
  document.getElementById('closeCart').addEventListener('click', closeCart);
  document.getElementById('drawerOverlay').addEventListener('click', closeCart);
  document.getElementById('menuBtn').addEventListener('click', function () { document.getElementById('mobileNav').classList.toggle('open'); });
  document.getElementById('mobileNav').addEventListener('click', function (e) { if (e.target.tagName === 'A') document.getElementById('mobileNav').classList.remove('open'); });
  document.getElementById('searchBtn').addEventListener('click', openSearchOverlay);
  document.getElementById('closeSearch').addEventListener('click', closeSearchOverlay);
  document.getElementById('searchOverlay').addEventListener('click', function (e) { if (e.target === this) closeSearchOverlay(); });
  var os = document.getElementById('overlaySearch');
  os.addEventListener('input', renderSearchSuggest);
  os.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') doOverlaySearch(os.value);
    if (e.key === 'Escape') closeSearchOverlay();
  });
  document.getElementById('newsletterForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var em = document.getElementById('newsletterEmail').value.trim();
    if (!em) return;
    var list = [];
    try { list = JSON.parse(localStorage.getItem('spexlenz-newsletter') || '[]'); } catch (err) { list = []; }
    if (list.indexOf(em) === -1) list.push(em);
    localStorage.setItem('spexlenz-newsletter', JSON.stringify(list));
    document.getElementById('newsletterMsg').textContent = 'Thanks — you are on the list (saved in this browser only).';
    document.getElementById('newsletterEmail').value = '';
  });

  updateCartCount();
  updateWishCount();
  window.addEventListener('hashchange', render);
  render();
})();
