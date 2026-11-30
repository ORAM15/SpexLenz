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
  function lensLabel(c) { return (c || '').replace(/_/g, ' ').replace(/\b\w/g, function (m) { return m.toUpperCase(); }); }
  function deliveryDate() { var d = new Date(); d.setDate(d.getDate() + 3); return d.toLocaleDateString('en-KE', { weekday: 'short', day: 'numeric', month: 'short' }); }
  function toast(msg) { var t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('show'); }, 2600); }

  var LENS_PACKAGES = [
    { name: 'Standard clear lenses', price: 1200, note: 'Everyday single-vision clarity' },
    { name: 'Anti-glare coating', price: 2000, note: 'Less reflection, clearer night vision' },
    { name: 'Blue-light filter', price: 2500, note: 'Easier on the eyes during screen time' },
    { name: 'Photochromic lenses', price: 3500, note: 'Darken outdoors, clear indoors' },
    { name: 'Polarized sun lenses', price: 4500, note: 'Cuts glare for bright days' }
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
  function updateCartCount() { var n = loadCart().reduce(function (a, i) { return a + i.qty; }, 0); document.getElementById('cartCount').textContent = n; }

  function addToCart(sku, opts) {
    opts = opts || {};
    var p = bySku(sku); if (!p) return;
    var variant = p.variants[opts.variant || 0] || p.variants[0];
    var mode = opts.mode || 'frame';
    var lens = mode === 'complete' ? LENS_PACKAGES[opts.lens || 0] : null;
    var key = sku + '|' + variant.name + '|' + mode + '|' + (lens ? lens.name : 'no-lens');
    var cart = loadCart();
    var line = cart.find(function (i) { return i.key === key; });
    if (line) line.qty += 1;
    else cart.push({ key: key, sku: sku, variant: variant.name, mode: mode, lens: lens ? lens.name : null, lensPrice: lens ? lens.price : 0, framePrice: p.price, qty: 1 });
    saveCart(cart);
    toast(p.name + ' added to cart');
    openCart();
  }

  /* ---------- shared bits ---------- */
  function cardHTML(p) {
    var off = offPct(p);
    var chips = '<span>' + esc(p.shape) + '</span><span>' + esc(p.dimensions) + '</span><span>' + esc(p.material.split(' ')[0]) + '</span>';
    return '<article class="card tilt" data-action="open-product" data-sku="' + p.sku + '" tabindex="0" role="link" aria-label="' + esc(p.name) + '">' +
      '<div class="card-img-wrap"><img src="' + esc(p.gallery[0]) + '" alt="' + esc(p.name) + '" loading="lazy">' +
      (off ? '<span class="badge-off">' + off + '% OFF</span>' : '') +
      '<span class="badge-cat">' + esc(p.category) + '</span></div>' +
      '<div class="card-body"><h3>' + esc(p.name) + '</h3>' +
      '<p class="card-meta">' + esc(p.sku) + ' · ' + esc(p.color) + ' · ' + esc(fitLabel(p)) + '</p>' +
      '<div class="price-row"><span class="price">' + fmt(p.price) + '</span>' +
      (p.compareAtPrice ? '<span class="compare">' + fmt(p.compareAtPrice) + '</span>' : '') + '</div>' +
      '<div class="gold-price">Gold price: ' + fmt(goldPrice(p)) + ' <span style="font-weight:400;color:var(--muted)">(members save 25%)</span></div>' +
      '<div class="spec-chips">' + chips + '</div>' +
      '<div class="card-actions"><button class="btn" data-action="add-cart" data-sku="' + p.sku + '">Add to Cart</button>' +
      '<button class="btn ghost" data-action="tryon-product" data-sku="' + p.sku + '">Try On</button></div>' +
      '</div></article>';
  }
  function gridHTML(list) {
    if (!list.length) return '<div class="empty"><h3>No frames match yet</h3><p>Try a different shape, category or search — or <a href="#/shop">clear all filters</a>.</p></div>';
    return '<div class="product-grid tilt-zone">' + list.map(cardHTML).join('') + '</div>';
  }
  function shapeTilesHTML(active) {
    return '<div class="shape-grid">' + SHAPE_TILES.map(function (t) {
      var n = PRODUCTS.filter(function (p) { return SHAPE_MAP[t.key].indexOf(p.shape) !== -1; }).length;
      return '<button class="shape-tile' + (active === t.key ? ' active' : '') + '" data-action="filter-shape" data-shape="' + t.key + '">' +
        '<span class="shape-glyph">' + t.glyph + '</span><strong>' + t.label + '</strong><small>' + n + ' frame' + (n === 1 ? '' : 's') + '</small></button>';
    }).join('') + '</div>';
  }
  function marqueeHTML() {
    var items = ['FREE EYE TEST AT OUR NAIROBI STORE', 'FREE EYEWEAR REPAIR SERVICE', 'GOLD MEMBERSHIP — SAVE 25%', 'EYEGLASSES • SUNGLASSES • SCREEN GLASSES • KIDS', 'QUALITY FRAMES • CLEAR VISION • BETTER STYLE'];
    var half = items.map(function (s) { return '<span>✦ ' + s + '</span>'; }).join('');
    return half + half;
  }

  /* ---------- views ---------- */
  function viewHome() {
    var featured = ['EK-902', 'EK-612', 'EK-915', 'EK-001'].map(bySku).filter(Boolean);
    return '<section class="hero"><div class="wrap">' +
      '<h1>Frames that feel like you.</h1>' +
      '<p>Explore shapes, colours and designs that fit your face and your day — then try them on from home before you decide.</p>' +
      '<div class="hero-cta"><a class="btn" href="#/shop">Shop All Frames</a><a class="btn ghost" href="#/tryon">Try Frames Online</a></div>' +
      '</div></section>' +
      '<section class="wrap"><h2 class="section-title">Shop by shape</h2><p class="section-sub">Pick a shape you love and we will show you every frame in it.</p>' + shapeTilesHTML(null) + '</section>' +
      '<section class="wrap"><h2 class="section-title">Featured frames</h2><p class="section-sub">A few favourites from the collection — honest prices, member prices beside them.</p>' + gridHTML(featured) + '</section>' +
      '<section class="wrap"><div class="tryon-banner"><div><h2>See it. Try it.</h2>' +
      '<p>Upload one photo of yourself, then swipe through the whole collection with the frames on your face. No app, no account — it stays in your browser.</p>' +
      '<div class="tryon-steps"><div><strong>1.</strong> Upload a photo</div><div><strong>2.</strong> Pick a frame</div><div><strong>3.</strong> Move &amp; resize it</div></div></div>' +
      '<div><a class="btn" href="#/tryon">Open Virtual Try-On →</a></div></div></section>' +
      '<section class="wrap"><h2 class="section-title">What customers say <span class="demo-tag">DEMO REVIEWS</span></h2>' +
      '<p class="section-sub">These are sample reviews written for this demo — real customer reviews will replace them.</p>' +
      '<div class="review-grid">' + DEMO_REVIEWS.map(function (r) {
        return '<div class="review"><div class="stars">' + '★'.repeat(r.stars) + '☆'.repeat(5 - r.stars) + '</div><p>“' + esc(r.text) + '”</p><footer>' + esc(r.name) + ' · <span class="demo-tag">DEMO</span></footer></div>';
      }).join('') + '</div></section>' +
      '<section class="wrap"><div class="gold-banner"><div><h2 class="section-title">SpexLenz Gold</h2><p>Member prices on every frame, priority service and free shipping on eligible orders — KSh 500 for 12 months.</p></div><a class="btn gold" href="#/gold">Discover Gold →</a></div></section>' +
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
  function applyShopFilters(q) {
    var list = PRODUCTS.slice();
    if (q.cat && q.cat !== 'all') {
      if (q.cat === 'kids') list = [];
      else list = list.filter(function (p) { return p.category === q.cat; });
    }
    if (q.shape && q.shape !== 'all') {
      var shapes = SHAPE_MAP[q.shape] || [q.shape];
      list = list.filter(function (p) { return shapes.indexOf(p.shape) !== -1; });
    }
    if (q.gender && q.gender !== 'all') list = list.filter(function (p) { return p.gender === q.gender || p.gender === 'unisex'; });
    if (q.q) { var s = q.q.toLowerCase(); list = list.filter(function (p) { return (p.name + ' ' + p.sku + ' ' + p.shape + ' ' + p.material + ' ' + p.collection).toLowerCase().indexOf(s) !== -1; }); }
    if (q.sort === 'price-asc') list.sort(function (a, b) { return a.price - b.price; });
    if (q.sort === 'price-desc') list.sort(function (a, b) { return b.price - a.price; });
    if (q.sort === 'discount') list.sort(function (a, b) { return (offPct(b) || 0) - (offPct(a) || 0); });
    return list;
  }
  function shopUrl(q) {
    var s = [];
    ['cat', 'shape', 'gender', 'sort', 'q'].forEach(function (k) { if (q[k]) s.push(k + '=' + encodeURIComponent(q[k])); });
    return '#/shop' + (s.length ? '?' + s.join('&') : '');
  }
  function viewShop(q) {
    q.cat = q.cat || 'all'; q.shape = q.shape || 'all'; q.gender = q.gender || 'all'; q.sort = q.sort || 'featured'; q.q = q.q || '';
    var list = applyShopFilters(q);
    var cats = [['all', 'All'], ['eyeglasses', 'Eyeglasses'], ['sunglasses', 'Sunglasses'], ['screen', 'Screen Glasses'], ['kids', 'Kids']];
    var shapes = ['all'].concat(Object.keys(SHAPE_MAP));
    return '<section class="wrap"><h1 class="section-title">Shop frames</h1>' +
      '<p class="section-sub">' + list.length + ' of ' + PRODUCTS.length + ' frames · Prices in KSh · Gold members pay 25% less on frames.</p>' +
      '<div class="toolbar">' + cats.map(function (c) {
        return '<a class="chip' + (q.cat === c[0] ? ' active' : '') + '" href="' + shopUrl(Object.assign({}, q, { cat: c[0] })) + '">' + c[1] + '</a>';
      }).join('') + '</div>' +
      '<div class="shop-layout"><aside class="filter-box"><h3>Shape</h3>' +
      shapes.map(function (s) {
        var label = s === 'all' ? 'All shapes' : s.charAt(0).toUpperCase() + s.slice(1);
        return '<label><input type="radio" name="shape" data-shop-link="' + esc(shopUrl(Object.assign({}, q, { shape: s }))) + '"' + (q.shape === s ? ' checked' : '') + '> ' + esc(label) + '</label>';
      }).join('') +
      '<h3>For</h3>' + [['all', 'Everyone'], ['women', 'Women'], ['men', 'Men']].map(function (g) {
        return '<label><input type="radio" name="gender" data-shop-link="' + esc(shopUrl(Object.assign({}, q, { gender: g[0] }))) + '"' + (q.gender === g[0] ? ' checked' : '') + '> ' + g[1] + '</label>';
      }).join('') +
      '<h3>Sort by</h3><select id="sortSelect">' +
      [['featured', 'Featured'], ['price-asc', 'Price: low to high'], ['price-desc', 'Price: high to low'], ['discount', 'Biggest discount']].map(function (o) {
        return '<option value="' + o[0] + '"' + (q.sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select>' +
      '<h3>Search</h3><input id="shopSearch" type="search" placeholder="Search frames…" value="' + esc(q.q) + '" aria-label="Search frames in shop">' +
      (q.cat === 'kids' ? '<p class="demo-note" style="margin-top:1rem">No kids frames in this demo catalog yet — the 13 frames we have are adult sizes. Kids styles will be added later.</p>' : '') +
      '</aside><div><div id="shopGrid">' + gridHTML(list) + '</div></div></div></section>';
  }

  var pdp = { sku: null, variant: 0, mode: 'complete', lens: 0 };
  function viewProduct(sku) {
    var p = bySku(sku);
    if (!p) return '<section class="wrap"><div class="empty"><h3>Frame not found</h3><p><a href="#/shop">Back to the shop</a></p></div></section>';
    if (pdp.sku !== sku) pdp = { sku: sku, variant: 0, mode: 'complete', lens: 0 };
    var v = p.variants[pdp.variant] || p.variants[0];
    var lens = LENS_PACKAGES[pdp.lens];
    var framePrice = p.price;
    var total = pdp.mode === 'complete' ? framePrice + lens.price : framePrice;
    var off = offPct(p);
    var stockHtml = p.stock <= 5
      ? '<p class="stock low">Only ' + p.stock + ' left — low stock</p>'
      : '<p class="stock">In stock (' + p.stock + ' available)</p>';
    return '<section class="wrap"><p><a href="#/shop">← Back to shop</a></p><div class="pdp">' +
      '<div><div class="pdp-img"><img src="' + esc(p.gallery[0]) + '" alt="' + esc(p.name) + '"></div>' +
      '<p class="demo-note">Product photo from the EyeKart catalog. Real SpexLenz photos to be added later.</p></div>' +
      '<div><p class="card-meta">' + esc(p.collection) + ' · ' + esc(p.sku) + '</p><h1>' + esc(p.name) + '</h1>' +
      '<p>' + esc(p.description) + '</p>' +
      '<div class="price-row"><span class="price" style="font-size:1.5rem">' + fmt(total) + '</span>' +
      (pdp.mode === 'complete' && p.compareAtPrice ? '<span class="compare">' + fmt(p.compareAtPrice + lens.price) + '</span>' : (p.compareAtPrice ? '<span class="compare">' + fmt(p.compareAtPrice) + '</span>' : '')) +
      (off ? '<span class="badge-off" style="position:static">' + off + '% OFF</span>' : '') + '</div>' +
      '<p class="gold-price">Gold member price: ' + fmt(Math.round(total * 0.75)) + ' — save ' + fmt(total - Math.round(total * 0.75)) + '</p>' +
      '<p class="demo-note">Frame price only unless Complete Glasses is chosen. Lens prices below are demo prices.</p>' +
      stockHtml + '<p>Expected delivery: <strong>' + deliveryDate() + '</strong> (Nairobi)</p>' +
      '<h3>Colour: ' + esc(v.name) + '</h3><div class="swatches">' + p.variants.map(function (vv, i) {
        return '<button class="swatch' + (i === pdp.variant ? ' active' : '') + '" style="background:' + esc(vv.colorHex) + '" title="' + esc(vv.name) + '" aria-label="' + esc(vv.name) + '" data-action="variant" data-i="' + i + '"></button>';
      }).join('') + '</div>' +
      '<div class="toggle" role="tablist"><button class="' + (pdp.mode === 'complete' ? 'active' : '') + '" data-action="mode" data-mode="complete">Complete Glasses — frame + lenses</button>' +
      '<button class="' + (pdp.mode === 'frame' ? 'active' : '') + '" data-action="mode" data-mode="frame">Frame Only</button></div>' +
      (pdp.mode === 'complete' ? '<h3>Choose your lenses <span class="demo-tag">DEMO PRICES</span></h3>' + LENS_PACKAGES.map(function (l, i) {
        return '<label class="lens-option"><span><input type="radio" name="lens" data-action="lens" data-i="' + i + '"' + (i === pdp.lens ? ' checked' : '') + '> <strong>' + esc(l.name) + '</strong><br><small style="color:var(--muted)">' + esc(l.note) + '</small></span><strong>' + fmt(l.price) + '</strong></label>';
      }).join('') : '<p class="demo-note">Frame only — add lenses later at the store or choose Complete Glasses above.</p>') +
      '<div class="pdp-actions"><button class="btn" data-action="pdp-add-cart">Add to Cart — ' + fmt(total) + '</button>' +
      '<a class="btn ghost" href="#/tryon?sku=' + p.sku + '">Try On This Frame</a></div>' +
      '<div class="gold-box"><strong>Gold member?</strong> ' + (isGold()
        ? 'You are a Gold member — your member price is already shown above.'
        : 'Members pay ' + fmt(Math.round(total * 0.75)) + ' for this pair. <a href="#/gold">Join Gold — KSh 500/year</a>') + '</div>' +
      '<h3 style="margin-top:1.2rem">Product details</h3><table class="spec-table">' +
      '<tr><th>Model Code / SKU</th><td>' + esc(p.sku) + (v.skuSuffix ? v.skuSuffix : '') + '</td></tr>' +
      '<tr><th>Frame Type</th><td>' + esc(p.frameType) + '</td></tr>' +
      '<tr><th>Shape</th><td>' + esc(p.shape) + '</td></tr>' +
      '<tr><th>Frame Size</th><td>' + frontWidth(p) + ' mm front width · ' + fitLabel(p) + '</td></tr>' +
      '<tr><th>Material</th><td>' + esc(p.material) + '</td></tr>' +
      '<tr><th>Frame Size (E-B-T)</th><td>' + esc(p.dimensions) + ' (lens □ bridge – temple)</td></tr>' +
      '<tr><th>Bridge</th><td>' + p.bridge + ' mm</td></tr>' +
      '<tr><th>Temple</th><td>' + p.temple + ' mm</td></tr>' +
      '<tr><th>Weight</th><td>' + esc(p.weight) + '</td></tr>' +
      '<tr><th>Lens Compatibility</th><td>' + p.lensCompatibility.map(lensLabel).join(', ') + '</td></tr>' +
      '<tr><th>Prescription (RXable)</th><td>Yes</td></tr>' +
      '<tr><th>Gender</th><td>' + esc(p.gender) + '</td></tr>' +
      '<tr><th>Collection</th><td>' + esc(p.collection) + '</td></tr></table>' +
      '</div></div></section>';
  }

  function viewGold() {
    var member = isGold();
    return '<section class="wrap"><h1 class="section-title">SpexLenz Gold</h1>' +
      '<p class="section-sub">Membership that pays for itself. One fee, a full year of member prices.</p>' +
      '<div class="benefits">' +
      '<div class="benefit"><div class="big">KSh 500<span style="font-size:.9rem;font-weight:400"> / year</span></div><p>Annual membership — 12-month access from the day you join.</p></div>' +
      '<div class="benefit"><div class="big">25% off</div><p>Member savings on regular-priced frames — the Gold price is shown on every product.</p></div>' +
      '<div class="benefit"><div class="big">Priority service</div><p>Jump the queue for eye tests, fittings and repairs.</p></div>' +
      '<div class="benefit"><div class="big">Free shipping</div><p>Free delivery on eligible orders while your membership is active.</p></div></div>' +
      '<div class="form-card" style="margin-top:1.6rem"><h2>Join Gold</h2>' +
      (member
        ? '<div class="confirm-box"><strong>You are a Gold member.</strong><br>Your member prices are live across the shop. Membership is a demo in this storefront — no payment was taken.</div><button class="btn ghost" data-action="gold-leave">Leave Gold (demo)</button>'
        : '<p>Joining is a demo here — no payment is taken and nothing is charged. In the real store this step would take the KSh 500 payment.</p><button class="btn gold" data-action="gold-join">Join Gold — KSh 500/year (demo)</button>') +
      '<p class="demo-note" style="margin-top:.8rem">Gold terms are demo terms for now. Oram to confirm the real benefits, exclusions and renewal rules.</p></div>' +
      '<h2 style="margin-top:2rem">Gold FAQs</h2>' +
      '<details class="faq"><summary>What is SpexLenz Gold?</summary><p>A yearly membership for people who buy glasses often. Members see a lower Gold price on frames, get priority service and free shipping on eligible orders.</p></details>' +
      '<details class="faq"><summary>How much does it cost?</summary><p>KSh 500 per year in this demo. The real price and payment method are still to be confirmed.</p></details>' +
      '<details class="faq"><summary>Does the 25% apply to everything?</summary><p>It applies to regular-priced frames. Lens packages and already-discounted promotions may be excluded — the final exclusions list is still to be confirmed.</p></details>' +
      '<details class="faq"><summary>How long does membership last?</summary><p>12 months from the day you join. Renewal reminders and renewal terms are still to be confirmed.</p></details>' +
      '<details class="faq"><summary>Can I cancel?</summary><p>In this demo you can leave Gold any time from this page. Real cancellation and refund rules are still to be confirmed.</p></details>' +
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

  var tryon = { photo: null, sku: 'EK-902', x: 50, y: 38, w: 46, rot: 0 };
  try { tryon.photo = sessionStorage.getItem('spexlenz-tryon-photo'); } catch (e) { tryon.photo = null; }
  function viewTryon(q) {
    if (q.sku && bySku(q.sku)) tryon.sku = q.sku;
    var p = bySku(tryon.sku) || PRODUCTS[0];
    var stage = tryon.photo
      ? '<img class="face" src="' + tryon.photo + '" alt="Your uploaded photo">' +
        '<div class="frame-overlay" id="frameOverlay" style="left:' + tryon.x + '%;top:' + tryon.y + '%;width:' + tryon.w + '%;transform:translate(-50%,-50%) rotate(' + tryon.rot + 'deg)">' +
        '<img src="' + esc(p.gallery[0]) + '" alt="' + esc(p.name) + '"></div>'
      : '<div><p style="font-size:2rem">📷</p><p><strong>Upload a straight-on photo of your face</strong></p><p class="demo-note">Your photo never leaves your browser — it is stored only in this tab.</p>' +
        '<p><label class="btn" style="cursor:pointer">Choose a photo<input type="file" id="photoInput" accept="image/*" style="display:none"></label></p></div>';
    return '<section class="wrap"><h1 class="section-title">Virtual Try-On</h1>' +
      '<p class="section-sub">One photo, every frame. Upload once, then swipe through the catalog and move each frame into place.</p>' +
      '<div class="tryon-studio"><div><div class="photo-stage" id="photoStage">' + stage + '</div>' +
      '<p style="margin-top:.7rem;display:flex;gap:.5rem;flex-wrap:wrap"><label class="btn ghost small" style="cursor:pointer">Upload a different photo<input type="file" id="photoInput2" accept="image/*" style="display:none"></label>' +
      (tryon.photo ? '<button class="btn ghost small" data-action="clear-photo">Remove photo</button>' : '') + '</p></div>' +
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
      '<p><a class="btn" href="#/book">Book a Free Eye Test</a> <a class="btn ghost" href="#/shop">Shop Frames</a></p></div></section>';
  }

  /* ---------- cart drawer ---------- */
  function cartTotals() {
    var cart = loadCart();
    var sub = cart.reduce(function (a, i) { return a + (i.framePrice + i.lensPrice) * i.qty; }, 0);
    var goldTotal = cart.reduce(function (a, i) { return a + (Math.round(i.framePrice * 0.75) + i.lensPrice) * i.qty; }, 0);
    return { cart: cart, sub: sub, goldTotal: goldTotal };
  }
  function renderCart() {
    var t = cartTotals();
    var box = document.getElementById('cartItems');
    var foot = document.getElementById('cartFoot');
    if (!t.cart.length) {
      box.innerHTML = '<div class="empty"><h3>Your cart is empty</h3><p><a href="#/shop">Browse frames →</a></p></div>';
      foot.innerHTML = '';
      return;
    }
    box.innerHTML = t.cart.map(function (i) {
      var p = bySku(i.sku);
      return '<div class="cart-item"><img src="' + esc(p ? p.gallery[0] : '') + '" alt="' + esc(i.sku) + '">' +
        '<div style="flex:1"><strong>' + esc(p ? p.name : i.sku) + '</strong><br><small style="color:var(--muted)">' + esc(i.variant) + ' · ' + (i.mode === 'complete' ? 'Complete Glasses' : 'Frame Only') + (i.lens ? ' · ' + esc(i.lens) : '') + '</small>' +
        '<div class="qty"><button data-action="qty" data-key="' + esc(i.key) + '" data-delta="-1" aria-label="Decrease quantity">−</button><span>' + i.qty + '</span><button data-action="qty" data-key="' + esc(i.key) + '" data-delta="1" aria-label="Increase quantity">+</button>' +
        '<button class="btn ghost small" style="margin-left:auto" data-action="remove" data-key="' + esc(i.key) + '">Remove</button></div></div>' +
        '<strong>' + fmt((i.framePrice + i.lensPrice) * i.qty) + '</strong></div>';
    }).join('');
    foot.innerHTML = '<div class="totals"><div><span>Subtotal</span><strong>' + fmt(t.sub) + '</strong></div>' +
      (isGold() ? '<div><span>Gold member total</span><strong style="color:var(--gold)">' + fmt(t.goldTotal) + '</strong></div><div><span>You save</span><span>' + fmt(t.sub - t.goldTotal) + '</span></div>'
        : '<div><span>Gold member price</span><span style="color:var(--gold)">' + fmt(t.goldTotal) + ' — <a href="#/gold">join Gold</a></span></div>') +
      '<div class="grand"><span>Total</span><span>' + fmt(isGold() ? t.goldTotal : t.sub) + '</span></div></div>' +
      '<p style="margin:.8rem 0"><button class="btn block" data-action="checkout">Demo Checkout — No Payment Taken</button></p>' +
      '<p class="demo-note">Demo checkout: no payment is taken, no order is placed. This just shows the confirmation.</p>' +
      '<div id="checkoutMsg"></div>';
  }
  function openCart() { renderCart(); document.getElementById('cartDrawer').classList.add('open'); document.getElementById('drawerOverlay').classList.add('open'); }
  function closeCart() { document.getElementById('cartDrawer').classList.remove('open'); document.getElementById('drawerOverlay').classList.remove('open'); }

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
    var q = parseQuery(hash);
    var html = '';
    if (path === '' || path === '/') html = viewHome();
    else if (path === 'shop') html = viewShop(q);
    else if (path.indexOf('product/') === 0) html = viewProduct(path.slice(8));
    else if (path === 'gold') html = viewGold();
    else if (path === 'book') html = viewBook();
    else if (path === 'tryon') html = viewTryon(q);
    else if (path === 'about') html = viewAbout();
    else html = viewHome();
    view.innerHTML = html;
    document.getElementById('marqueeTrack').innerHTML = marqueeHTML();
    bindTilt();
    bindView();
    window.scrollTo(0, 0);
  }

  function bindView() {
    var sort = document.getElementById('sortSelect');
    if (sort) sort.addEventListener('change', function () { var q = parseQuery(location.hash); q.sort = sort.value; location.hash = shopUrl(q); });
    var ss = document.getElementById('shopSearch');
    if (ss) ss.addEventListener('input', function () {
      var q = parseQuery(location.hash); q.q = ss.value;
      var list = applyShopFilters(q);
      var grid = document.getElementById('shopGrid');
      if (grid) { grid.innerHTML = gridHTML(list); bindTilt(); }
    });
    view.querySelectorAll('[data-shop-link]').forEach(function (el) {
      el.addEventListener('change', function () { location.hash = el.getAttribute('data-shop-link'); });
    });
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
  }

  /* ---------- global clicks ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-action]');
    // Card click (but not on its inner buttons)
    var card = e.target.closest('.card[data-sku]');
    if (card && !t) { location.hash = '#/product/' + card.getAttribute('data-sku'); return; }
    if (!t) return;
    var a = t.getAttribute('data-action'), sku = t.getAttribute('data-sku');
    if (a === 'open-product') { location.hash = '#/product/' + sku; }
    else if (a === 'add-cart') { e.stopPropagation(); addToCart(sku, {}); }
    else if (a === 'tryon-product') { e.stopPropagation(); location.hash = '#/tryon?sku=' + sku; }
    else if (a === 'filter-shape') { location.hash = shopUrl({ cat: 'all', shape: t.getAttribute('data-shape') }); }
    else if (a === 'variant') { pdp.variant = Number(t.getAttribute('data-i')); render(); }
    else if (a === 'mode') { pdp.mode = t.getAttribute('data-mode'); render(); }
    else if (a === 'lens') { pdp.lens = Number(t.getAttribute('data-i')); render(); }
    else if (a === 'pdp-add-cart') { addToCart(pdp.sku, { variant: pdp.variant, mode: pdp.mode, lens: pdp.lens }); }
    else if (a === 'qty') {
      var cart = loadCart(); var line = cart.find(function (i) { return i.key === t.getAttribute('data-key'); });
      if (line) { line.qty += Number(t.getAttribute('data-delta')); if (line.qty <= 0) cart = cart.filter(function (i) { return i !== line; }); saveCart(cart); renderCart(); }
    }
    else if (a === 'remove') { saveCart(loadCart().filter(function (i) { return i.key !== t.getAttribute('data-key'); })); renderCart(); }
    else if (a === 'checkout') {
      var msg = document.getElementById('checkoutMsg');
      var ref = 'SPX-ORD-' + Math.floor(1000 + Math.random() * 9000);
      if (msg) msg.innerHTML = '<div class="confirm-box"><strong>Demo order placed — ' + ref + '.</strong><br>No payment was taken and no real order exists. Thank you for trying SpexLenz!</div>';
      saveCart([]); renderCart();
      var m2 = document.getElementById('checkoutMsg');
      if (m2) m2.innerHTML = '<div class="confirm-box"><strong>Demo order placed — ' + ref + '.</strong><br>No payment was taken and no real order exists. Thank you for trying SpexLenz!</div>';
      toast('Demo order placed — no payment taken');
    }
    else if (a === 'gold-join') { localStorage.setItem('spexlenz-gold', 'yes'); toast('Welcome to SpexLenz Gold (demo)'); render(); }
    else if (a === 'gold-leave') { localStorage.removeItem('spexlenz-gold'); toast('Gold membership removed (demo)'); render(); }
    else if (a === 'tryon-select') { tryon.sku = sku; render(); }
    else if (a === 'tryon-add-cart') { addToCart(tryon.sku, {}); }
    else if (a === 'clear-photo') { try { sessionStorage.removeItem('spexlenz-tryon-photo'); } catch (err) {} tryon.photo = null; render(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('card')) { location.hash = '#/product/' + e.target.getAttribute('data-sku'); }
    if (e.key === 'Escape') closeCart();
  });

  /* ---------- header / footer ---------- */
  document.getElementById('cartBtn').addEventListener('click', openCart);
  document.getElementById('closeCart').addEventListener('click', closeCart);
  document.getElementById('drawerOverlay').addEventListener('click', closeCart);
  document.getElementById('menuBtn').addEventListener('click', function () { document.getElementById('mobileNav').classList.toggle('open'); });
  document.getElementById('mobileNav').addEventListener('click', function (e) { if (e.target.tagName === 'A') document.getElementById('mobileNav').classList.remove('open'); });
  var hs = document.getElementById('headerSearch');
  function doHeaderSearch() {
    var v = hs.value.trim();
    if (location.hash.indexOf('#/shop') === 0) { var q = parseQuery(location.hash); q.q = v; location.hash = shopUrl(q); }
    else location.hash = shopUrl({ q: v });
  }
  hs.addEventListener('keydown', function (e) { if (e.key === 'Enter') doHeaderSearch(); });
  document.getElementById('searchBtn').addEventListener('click', doHeaderSearch);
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
  window.addEventListener('hashchange', render);
  render();
})();
