/* Numinae Store — Telegram Mini App demo.
 *
 * A static demo: sample products, a cart, a demo Stars checkout, My Library and
 * an owner view. Nothing is sent to a server and no real Stars are charged; the
 * cart, library and demo orders are kept in this browser only.
 * Opened with ?startapp=owner (start_param "owner") or ?view=owner it starts on
 * the owner view.
 */
(function () {
  "use strict";

  // ---------- sample data (the bot's demo catalogue) ----------
  var CATS = ["AI Creator Assets", "Developer & Design Tools", "Guides & E-books"];
  var CAT_SHORT = { "AI Creator Assets": "AI Creator Assets", "Developer & Design Tools": "Developer & Design", "Guides & E-books": "Guides & E-books" };
  var LINK = "link", KEY = "key";
  var P = [
    { id: 1, cat: 0, name: "Neon Portrait Prompt Pack", d: "60 prompts for neon-lit portraits, sorted by mood and lighting.", ed: [["Personal", 75, LINK], ["Commercial", 250, LINK]], h: 320, m: "face" },
    { id: 2, cat: 0, name: "Cinematic Style Starter Set", d: "Style presets for wide, film-like frames: colour, grain and lens notes.", ed: [["Personal", 120, LINK], ["Commercial", 400, LINK]], h: 20, m: "film" },
    { id: 3, cat: 1, name: "Pixel UI Kit", d: "Retro interface components: buttons, windows, icons and fonts.", ed: [["Personal", 90, LINK], ["Commercial", 300, LINK]], h: 150, m: "pixel" },
    { id: 4, cat: 1, name: "Orbit Icons Pro", d: "An icon library in four weights, unlocked with a licence key.", ed: [["Personal", 50, KEY], ["Commercial", 200, KEY]], h: 210, m: "orbit" },
    { id: 5, cat: 1, name: "Pocket Linter Licence", d: "A code linter licence for one developer.", ed: [["Personal", 150, KEY]], h: 265, m: "lint" },
    { id: 6, cat: 2, name: "The Prompt Craft Handbook", d: "An e-book on writing clear prompts, with worked examples.", ed: [["Personal", 50, LINK], ["Commercial", 150, LINK]], h: 40, m: "book" },
    { id: 7, cat: 2, name: "Shipping Your First Bot", d: "A step-by-step guide to launching a Telegram bot.", ed: [["Personal", 80, LINK], ["Commercial", 220, LINK]], h: 185, m: "plane" }
  ];
  var MAX_KEYS = 5;
  var DAY = 864e5;
  // Sample shop history for the owner view: [order no, days ago, items [pid, edition, qty], status]
  var SAMPLE = [
    [27, 0, [[4, 0, 2]], "delivered"], [26, 0, [[3, 1, 1]], "delivered"], [25, 0, [[1, 0, 1]], "pending"],
    [24, 1, [[2, 0, 1], [6, 0, 1]], "delivered"], [23, 1, [[7, 1, 1]], "delivered"], [22, 2, [[1, 1, 1]], "delivered"],
    [21, 2, [[5, 0, 1]], "refunded"], [20, 3, [[3, 0, 1], [4, 0, 1]], "delivered"], [19, 3, [[2, 1, 1]], "delivered"],
    [18, 4, [[6, 1, 1]], "delivered"], [17, 4, [[1, 0, 2]], "delivered"], [16, 5, [[4, 1, 3]], "delivered"],
    [15, 5, [[7, 0, 1]], "delivered"], [14, 6, [[3, 1, 1]], "delivered"], [13, 6, [[2, 0, 1]], "expired"]
  ];
  var BUYERS = ["Lena", "Arman", "Mira", "Tom", "Sona", "Kai", "Nare", "Ivo"];
  var STATUS = { delivered: ["Delivered", "g"], pending: ["Awaiting payment", "w"], refunded: ["Refunded", "r"], expired: ["Expired", ""] };

  function prod(id) { for (var i = 0; i < P.length; i++) if (P[i].id === id) return P[i]; return null; }
  function from(p) { return Math.min.apply(null, p.ed.map(function (e) { return e[1]; })); }
  function lineTotal(it) { return prod(it.pid).ed[it.ed][1] * it.qty; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function stars(n) { return '<span class="star">★</span>&nbsp;<span class="price">' + n.toLocaleString("en-US") + "</span>"; }
  function $(s) { return document.querySelector(s); }

  // ---------- storage (this browser only) ----------
  var STORE_KEY = "numinae-store-demo-v1";
  var store = { cart: [], library: [], orders: [], next: 28 };
  try {
    var raw = window.localStorage.getItem(STORE_KEY);
    if (raw) { var got = JSON.parse(raw); if (got && Array.isArray(got.cart)) store = got; }
  } catch (e) { /* storage blocked: keep it in memory */ }
  function save() { try { window.localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) { /* in memory only */ } }

  // ---------- Telegram ----------
  var tg = window.Telegram && window.Telegram.WebApp;
  var inTelegram = !!(tg && tg.platform && tg.platform !== "unknown");
  function haptic(kind) {
    if (!inTelegram || !tg.HapticFeedback) return;
    try {
      if (kind === "select") tg.HapticFeedback.selectionChanged();
      else if (kind === "light") tg.HapticFeedback.impactOccurred("light");
      else tg.HapticFeedback.notificationOccurred(kind);
    } catch (e) { /* older clients */ }
  }
  function applyTheme() {
    var dark = inTelegram ? tg.colorScheme === "dark" : !(window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches);
    document.documentElement.className = dark ? "dark" : "light";
    var bg = dark ? "#090611" : "#F7F4FF";
    if (inTelegram) { try { tg.setHeaderColor(bg); tg.setBackgroundColor(bg); if (tg.setBottomBarColor) tg.setBottomBarColor(bg); } catch (e) {} }
  }

  // ---------- cover art, drawn in code ----------
  var uid = 0;
  function pal(h) {
    var dark = document.documentElement.className === "dark";
    return dark ? { a: "#0d0820", b: "hsl(" + h + ",85%,28%)", ink: "hsl(" + h + ",100%,72%)", ink2: "#25D7FF", glow: true }
      : { a: "hsl(" + h + ",90%,96%)", b: "hsl(" + h + ",85%,80%)", ink: "hsl(" + h + ",85%,45%)", ink2: "#14B8E0", glow: false };
  }
  function motif(m, c) {
    var s = 'stroke="' + c.ink + '" fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"';
    var s2 = 'stroke="' + c.ink2 + '" fill="none" stroke-width="3"';
    if (m === "face") return '<circle cx="160" cy="125" r="78" ' + s2 + ' opacity=".6"/><circle cx="160" cy="125" r="56" ' + s + '/><path d="M138 112q8-8 16 0M168 112q8-8 16 0M140 148q20 16 40 0" ' + s + "/>";
    if (m === "film") return '<rect x="70" y="62" width="180" height="120" rx="12" ' + s + '/><path d="M70 90h180M70 154h180" ' + s2 + '/><circle cx="160" cy="122" r="22" ' + s + '/><path d="M92 76h6M118 76h6M144 76h6M170 76h6M196 76h6M222 76h6M92 168h6M118 168h6M144 168h6M170 168h6M196 168h6M222 168h6" ' + s2 + "/>";
    if (m === "pixel") {
      var on = [0, 1, 3, 5, 6, 7, 8, 12, 16, 17, 18, 19, 21, 23, 24], out = "";
      for (var i = 0; i < 25; i++) {
        var lit = on.indexOf(i) >= 0;
        out += '<rect x="' + (95 + (i % 5) * 26) + '" y="' + (58 + Math.floor(i / 5) * 26) + '" width="22" height="22" rx="4" fill="' + (lit ? c.ink : c.ink2) + '" opacity="' + (lit ? 1 : 0.3) + '"/>';
      }
      return out;
    }
    if (m === "orbit") return '<ellipse cx="160" cy="122" rx="100" ry="38" ' + s2 + ' transform="rotate(-18 160 122)"/><ellipse cx="160" cy="122" rx="100" ry="38" ' + s2 + ' opacity=".5" transform="rotate(30 160 122)"/><circle cx="160" cy="122" r="34" ' + s + '/><circle cx="246" cy="92" r="9" fill="' + c.ink + '"/>';
    if (m === "lint") return '<path d="M112 72l-34 50 34 50M208 72l34 50-34 50" ' + s + '/><path d="M136 124l16 16 34-36" ' + s + "/>";
    if (m === "book") return '<path d="M160 82q-36-18-78-10v108q42-8 78 10q36-18 78-10V72q-42-8-78 10zM160 82v108" ' + s + '/><path d="M100 102h40M100 122h40M180 102h40M180 122h40" ' + s2 + "/>";
    return '<path d="M84 128l150-58-36 120-38-34-22 30-6-42z" ' + s + '/><path d="M154 156l80-86" ' + s2 + '/><path d="M70 176q30-6 50-26" ' + s2 + ' stroke-dasharray="4 9"/>';
  }
  function cover(p, wide) {
    var c = pal(p.h), g = "g" + (uid++), f = "f" + (uid++);
    return '<svg viewBox="0 0 320 244" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="' + g + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c.a + '"/><stop offset="1" stop-color="' + c.b + '"/></linearGradient>' +
      '<filter id="' + f + '"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>' +
      '<rect x="-400" y="-200" width="1200" height="700" fill="url(#' + g + ')"/><g' + (wide ? ' transform="translate(72 0)"' : "") + (c.glow ? ' filter="url(#' + f + ')"' : "") + ">" + motif(p.m, c) + "</g></svg>";
  }

  // ---------- state and navigation ----------
  var S = { tab: "shop", stack: [], cat: -1, sel: {}, qty: {}, filter: "all" };
  function current() { return S.stack.length ? S.stack[S.stack.length - 1] : { v: S.tab }; }
  function go(v, extra) { var x = { v: v }; for (var k in extra) x[k] = extra[k]; S.stack.push(x); render(true); }
  function back() { if (S.stack.length) { S.stack.pop(); render(true); } }
  function tab(t) { S.tab = t; S.stack = []; haptic("select"); render(true); }
  function cartCount() { return store.cart.reduce(function (n, it) { return n + it.qty; }, 0); }
  function cartTotal() { return store.cart.reduce(function (n, it) { return n + lineTotal(it); }, 0); }

  var toastTimer;
  function toast(msg) {
    var t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove("show"); }, 1800);
  }

  function addToCart(pid, ed, qty) {
    var p = prod(pid), isKey = p.ed[ed][2] === KEY, found = null;
    store.cart.forEach(function (it) { if (it.pid === pid && it.ed === ed) found = it; });
    if (found) {
      if (!isKey) { toast("Already in your cart"); return false; }
      found.qty = Math.min(MAX_KEYS, found.qty + qty);
    } else store.cart.push({ pid: pid, ed: ed, qty: isKey ? Math.min(qty, MAX_KEYS) : 1 });
    save(); haptic("success"); toast("Added to cart"); return true;
  }

  // ---------- pieces ----------
  var ICON = {
    shop: '<path d="M4 8h16l-1.5 11a2 2 0 0 1-2 1.7H7.5a2 2 0 0 1-2-1.7z M9 8V6a3 3 0 0 1 6 0v2"/>',
    cart: '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2.5 3.5h3l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.2a1.5 1.5 0 0 0 1.5-1.1L21 7.5H6.4"/>',
    library: '<path d="M4 4.5h5v15H4zM10.5 4.5h5v15h-5zM16.8 5.3l4.2 1.4-4.3 13-4.2-1.4"/>',
    owner: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>'
  };
  function icon(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[k] + "</svg>"; }
  function nav() {
    var n = cartCount();
    return '<nav class="nav">' + [["shop", "Shop"], ["cart", "Cart"], ["library", "Library"], ["owner", "Owner"]].map(function (t) {
      return '<button data-tab="' + t[0] + '" class="' + (S.tab === t[0] ? "on" : "") + '"' + (S.tab === t[0] ? ' aria-current="page"' : "") + ">" + icon(t[0]) + t[1] +
        (t[0] === "cart" && n ? '<span class="bd" aria-label="' + n + ' in cart">' + n + "</span>" : "") + "</button>";
    }).join("") + "</nav>";
  }
  function topbar(sub) {
    return '<div class="top"><div class="brand"><div class="mk">N</div><div><b>Numinae Store</b><small>' + (sub || "Digital assets") + '</small></div></div><span class="demo">Demo</span></div>';
  }
  function thumb(p) { return '<div class="th">' + cover(p) + "</div>"; }

  // ---------- screens ----------
  function shop() {
    var list = P.filter(function (p) { return S.cat < 0 || p.cat === S.cat; });
    var chips = '<div class="chips" role="group" aria-label="Categories">' + ['<button class="chip' + (S.cat < 0 ? " on" : "") + '" aria-pressed="' + (S.cat < 0) + '" data-cat="-1">All</button>'].concat(CATS.map(function (c, i) {
      return '<button class="chip' + (S.cat === i ? " on" : "") + '" aria-pressed="' + (S.cat === i) + '" data-cat="' + i + '">' + esc(CAT_SHORT[c]) + "</button>";
    })).join("") + "</div>";
    var feat = S.cat < 0 ? '<button class="feat" data-open="1">' + cover(P[0], true) + '<div class="ov"><small>New this week</small><b>Neon Portrait Prompt Pack</b></div></button>' : "";
    var cards = list.map(function (p) {
      return '<div class="card"><button class="cv" data-open="' + p.id + '" aria-label="' + esc(p.name) + '">' + cover(p) + '</button><div class="in"><button class="nm" data-open="' + p.id + '" tabindex="-1" aria-hidden="true"><b>' + esc(p.name) +
        '</b></button><div class="pr"><span>from ' + stars(from(p)) + '</span><button class="add" data-quick="' + p.id + '" aria-label="Add ' + esc(p.name) + ' to cart">+</button></div></div></div>';
    }).join("");
    return { body: topbar() + chips + feat + '<div class="sec"><h2>' + (S.cat < 0 ? "All products" : esc(CATS[S.cat])) + "</h2><span>" + list.length + " product" + (list.length === 1 ? "" : "s") + '</span></div><div class="grid">' + cards + "</div>", nav: true };
  }

  function product(x) {
    var p = prod(x.pid), ed = S.sel[p.id] || 0, e = p.ed[ed], isKey = e[2] === KEY, q = isKey ? (S.qty[p.id] || 1) : 1;
    var eds = p.ed.map(function (v, i) {
      return '<button class="ed' + (i === ed ? " on" : "") + '" data-ed="' + i + '" role="radio" aria-checked="' + (i === ed) + '"><span class="rd"></span><div><b>' + v[0] + "</b><small>" +
        (v[2] === KEY ? "Licence key" : "Download link") + (v[0] === "Commercial" ? " · client work allowed" : v[0] === "Personal" ? " · for your own use" : "") + '</small></div><span class="pp">' + stars(v[1]) + "</span></button>";
    }).join("");
    var qty = isKey ? '<div class="label">Copies</div><div class="row"><div class="qty"><button data-q="-1" aria-label="One less"' + (q <= 1 ? " disabled" : "") + ">−</button><span>" + q + '</span><button data-q="1" aria-label="One more"' + (q >= MAX_KEYS ? " disabled" : "") + '>+</button></div><span class="price">' + stars(e[1] * q) + "</span></div>" : "";
    var body = '<div class="hero">' + cover(p) + '<button class="back" data-back aria-label="Back">‹</button></div><div class="pbody"><div class="crumb">' + esc(CATS[p.cat]) + "</div><h1>" + esc(p.name) + "</h1><p>" + esc(p.d) + " A sample product for this demo.</p>" +
      '<div class="label">Edition</div><div class="eds" role="radiogroup">' + eds + "</div>" + qty +
      '<div class="info"><i>' + (isKey ? "🔑" : "🔗") + "</i><span>" + (isKey ? "One licence key per copy, sent by the bot in your chat right after payment." : "A download link, sent by the bot in your chat right after payment.") + " It also stays in My Library.</span></div></div>";
    return { body: body, bar: '<button class="mainbtn" data-addcart>Add to cart · ★ ' + (e[1] * q) + "</button>" };
  }

  function cart() {
    if (!store.cart.length) return { body: topbar("Your cart") + '<div class="empty"><div class="big">🛒</div><h2>Your cart is empty</h2><p>Pick something from the shop.</p><button class="mainbtn" data-tab="shop">Browse products</button></div>', nav: true };
    var items = store.cart.map(function (it, i) {
      var p = prod(it.pid), e = p.ed[it.ed], isKey = e[2] === KEY;
      return '<div class="li">' + thumb(p) + '<div class="tx"><b>' + esc(p.name) + "</b><small>" + e[0] + " · " + stars(lineTotal(it)) + "</small>" +
        (isKey ? '<div><div class="qty"><button data-cq="' + i + ':-1" aria-label="One less"' + (it.qty <= 1 ? " disabled" : "") + ">−</button><span>" + it.qty + '</span><button data-cq="' + i + ':1" aria-label="One more"' + (it.qty >= MAX_KEYS ? " disabled" : "") + ">+</button></div></div>" : "") +
        '</div><button class="rm" data-rm="' + i + '" aria-label="Remove ' + esc(p.name) + '">✕</button></div>';
    }).join("");
    var total = cartTotal();
    return {
      body: topbar("Your cart") + '<div class="sec"><h2>Cart</h2><span>' + cartCount() + " item" + (cartCount() === 1 ? "" : "s") + '</span></div><div class="items">' + items + '</div><div class="sum"><div><span>Items</span><span>' + stars(total) + "</span></div><div><span>Total</span><span>" + stars(total) + "</span></div></div>" +
        '<div class="info"><i>🧪</i><span>This is a demo. The checkout shows how paying with Telegram Stars works, but no Stars are charged.</span></div>',
      bar: '<button class="mainbtn" data-checkout>Checkout · ★ ' + total + "</button>", nav: true
    };
  }

  function library() {
    if (!store.library.length) return { body: topbar("My Library") + '<div class="empty"><div class="big">📚</div><h2>Nothing here yet</h2><p>Items you buy appear here, and you can have them sent again at any time.</p><button class="mainbtn" data-tab="shop">Browse products</button></div>', nav: true };
    var items = store.library.slice().reverse().map(function (l, i) {
      var p = prod(l.pid), e = p.ed[l.ed];
      return '<button class="li" data-lib="' + (store.library.length - 1 - i) + '">' + thumb(p) + '<div class="tx"><b>' + esc(p.name) + "</b><small>" + e[0] + " · Order #" + l.order + "</small><br>" +
        (l.key ? '<span class="key">' + esc(l.key) + "</span>" : '<span class="ok">● Delivered</span>') + "</div></button>";
    }).join("");
    return { body: topbar("My Library") + '<div class="sec"><h2>My Library</h2><span>' + store.library.length + " item" + (store.library.length === 1 ? "" : "s") + '</span></div><div class="items">' + items + "</div>", nav: true };
  }

  function allOrders() {
    var now = Date.now();
    var sample = SAMPLE.map(function (o, i) { return { no: o[0], at: now - o[1] * DAY - (i % 3) * 37 * 6e4, items: o[2].map(function (x) { return { pid: x[0], ed: x[1], qty: x[2] }; }), status: o[3], buyer: BUYERS[i % BUYERS.length], demo: false }; });
    return store.orders.slice().reverse().concat(sample);
  }
  function orderTotal(o) { return o.items.reduce(function (n, it) { return n + lineTotal(it); }, 0); }
  function orderName(o) { var p = prod(o.items[0].pid); return p.name + (o.items[0].qty > 1 ? " ×" + o.items[0].qty : "") + (o.items.length > 1 ? " +" + (o.items.length - 1) : ""); }

  function owner() {
    var orders = allOrders(), now = new Date(), days = [];
    for (var d = 6; d >= 0; d--) {
      var day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - d);
      days.push({ start: day.getTime(), label: day.toLocaleDateString("en-US", { weekday: "short" }).slice(0, 2), sum: 0 });
    }
    var week = 0, paid = 0, today = 0;
    orders.forEach(function (o) {
      if (o.status !== "delivered") return;
      var t = orderTotal(o);
      days.forEach(function (dd) { if (o.at >= dd.start && o.at < dd.start + DAY) { dd.sum += t; week += t; } });
      paid++;
      if (o.at >= days[6].start) today++;
    });
    var max = Math.max.apply(null, days.map(function (d) { return d.sum; })) || 1;
    var bars = days.map(function (d) { return '<div><span style="height:' + Math.max(6, Math.round(d.sum / max * 100)) + '%" title="★ ' + d.sum + '"></span><em>' + d.label + "</em></div>"; }).join("");
    var F = [["all", "All"], ["delivered", "Delivered"], ["pending", "Awaiting"], ["refunded", "Refunded"]];
    var shown = orders.filter(function (o) { return S.filter === "all" || o.status === S.filter; }).slice(0, 12);
    var list = shown.map(function (o) {
      var st = STATUS[o.status];
      return '<button class="ord" data-ord="' + o.no + '"><div><b>' + esc(orderName(o)) + "</b><small>#" + o.no + " · " + esc(o.buyer) + " · ★ " + orderTotal(o) + '</small></div><span class="tag ' + st[1] + '">' + st[0] + "</span></button>";
    }).join("") || '<p class="foot">No orders with this status.</p>';
    return {
      body: topbar("Owner view · sample data") +
        '<div class="kpis"><div class="kpi"><small>Sales, 7 days</small><b>★ ' + week.toLocaleString("en-US") + '</b><i>Telegram Stars</i></div><div class="kpi"><small>Paid orders</small><b>' + paid + "</b><i>" + today + ' today</i></div>' +
        '<div class="kpi wide"><small>Stars per day</small><div class="bars">' + bars + "</div></div></div>" +
        '<div class="sec"><h2>Orders</h2><span>' + orders.length + ' total</span></div><div class="chips">' + F.map(function (f) { return '<button class="chip' + (S.filter === f[0] ? " on" : "") + '" data-filter="' + f[0] + '">' + f[1] + "</button>"; }).join("") + "</div>" + list +
        '<div class="foot">Sample orders, plus the ones you place in this demo.<br><button data-reset>Reset the demo</button></div>',
      nav: true
    };
  }

  // ---------- sheets ----------
  function sheet(html) {
    $("#sheet-root").innerHTML = '<div class="dim" data-close></div><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>' + html + "</div>";
    syncBack();
  }
  function closeSheet() { $("#sheet-root").innerHTML = ""; syncBack(); }

  function sumRows(items) {
    return '<div class="sum">' + items.map(function (it) {
      var p = prod(it.pid);
      return "<div><span>" + esc(p.name) + " · " + p.ed[it.ed][0] + (it.qty > 1 ? " ×" + it.qty : "") + "</span><span>★ " + lineTotal(it) + "</span></div>";
    }).join("") + "<div><span>Total</span><span>★ " + items.reduce(function (n, it) { return n + lineTotal(it); }, 0) + "</span></div></div>";
  }

  function checkoutSheet() {
    haptic("light");
    sheet('<div class="coin">★</div><h2>Confirm your purchase</h2><div class="sub">' + cartCount() + " item" + (cartCount() === 1 ? "" : "s") + " from Numinae Store</div>" +
      '<div class="warn">🧪 Demo — no real Stars are charged</div>' + sumRows(store.cart) +
      '<button class="mainbtn" data-pay>Pay ★ ' + cartTotal() + ' (demo)</button><div class="note">In the live bot this step is Telegram\'s own Stars payment.</div>');
  }

  function demoKey() {
    var A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", out = [];
    for (var b = 0; b < 2; b++) { var s = ""; for (var i = 0; i < 4; i++) s += A[Math.floor(Math.random() * A.length)]; out.push(s); }
    return "DEMO-" + out.join("-");
  }

  function pay() {
    var btn = document.querySelector("[data-pay]");
    if (!btn || btn.disabled) return;
    btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    setTimeout(function () {
      var no = store.next++, items = store.cart;
      store.orders.push({ no: no, at: Date.now(), items: items, status: "delivered", buyer: "You (demo)", demo: true });
      items.forEach(function (it) {
        var p = prod(it.pid), isKey = p.ed[it.ed][2] === KEY;
        for (var k = 0; k < (isKey ? it.qty : 1); k++) store.library.push({ pid: it.pid, ed: it.ed, order: no, key: isKey ? demoKey() : null });
      });
      store.cart = []; save(); haptic("success"); render(false);
      sheet('<div class="coin done">✓</div><h2>Paid · Order #' + no + '</h2><div class="sub">Demo payment, no Stars were charged.</div>' + sumRows(items) +
        '<div class="info left"><i>💬</i><span>In the live bot, each item now arrives as a message in your chat. Here they go straight to My Library.</span></div><br>' +
        '<button class="mainbtn" data-golib>Open My Library</button><button class="mainbtn ghost" data-close>Keep shopping</button>');
    }, 900);
  }

  function libSheet(i) {
    var l = store.library[i], p = prod(l.pid);
    sheet('<div class="li left" style="border:0;padding:0;margin-bottom:14px">' + thumb(p) + '<div class="tx"><b>' + esc(p.name) + "</b><small>" + p.ed[l.ed][0] + " · Order #" + l.order + "</small></div></div>" +
      (l.key ? '<div class="sum left"><div><span>Licence key</span><span class="key" style="margin:0">' + esc(l.key) + '</span></div></div><button class="mainbtn" data-copy="' + esc(l.key) + '">Copy key</button>'
        : '<div class="info left" style="margin:0 0 14px"><i>🔗</i><span>Your download link was sent in the chat. In this demo there is no real file.</span></div>') +
      '<button class="mainbtn ghost" data-resend>Send it to my chat again</button><div class="note">The live bot sends it again as a new message.</div>');
  }

  function orderSheet(no) {
    var o = null; allOrders().forEach(function (x) { if (x.no === no) o = x; });
    if (!o) return;
    var st = STATUS[o.status], when = new Date(o.at).toLocaleString("en-US", { weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false });
    var acts = o.status === "delivered" ? '<button class="mainbtn ghost" data-resend>Resend delivery</button>' + (o.demo ? '<button class="mainbtn ghost" data-refund="' + o.no + '">Refund (demo)</button>' : "") : "";
    sheet('<h2 class="left">Order #' + o.no + '</h2><div class="sub left">' + esc(o.buyer) + " · " + when + ' · <span class="tag ' + st[1] + '">' + st[0] + "</span></div>" + sumRows(o.items) + acts +
      '<div class="note">' + (o.demo ? "Placed by you in this demo." : "Sample order.") + " In the live bot, refunds go back to the buyer in Stars.</div>");
  }

  // ---------- render ----------
  function syncBack() {
    if (!inTelegram || !tg.BackButton) return;
    try { if (S.stack.length || $("#sheet-root").innerHTML) tg.BackButton.show(); else tg.BackButton.hide(); } catch (e) {}
  }
  function render(top) {
    var c = current(), out;
    if (c.v === "product") out = product(c);
    else if (S.tab === "cart") out = cart();
    else if (S.tab === "library") out = library();
    else if (S.tab === "owner") out = owner();
    else out = shop();
    var app = $("#app"), oldView = app.querySelector(".view"), y = oldView ? oldView.scrollTop : 0;
    app.className = "app" + (out.nav ? " has-nav" : "");
    app.innerHTML = '<main class="view">' + out.body + "</main>" + (out.bar ? '<div class="bar">' + out.bar + "</div>" : "") + (out.nav ? nav() : "");
    if (!top) app.querySelector(".view").scrollTop = y;
    syncBack();
  }

  // ---------- events ----------
  document.addEventListener("click", function (ev) {
    var t = ev.target.closest("button,[data-close]");
    if (!t) return;
    var d = t.dataset, c = current();
    if ("close" in d) { closeSheet(); return; }
    if (d.tab) { closeSheet(); tab(d.tab); return; }
    if ("back" in d) { back(); return; }
    if (d.cat !== undefined) { S.cat = +d.cat; haptic("select"); render(true); return; }
    if (d.open) { go("product", { pid: +d.open }); return; }
    if (d.quick) { addToCart(+d.quick, 0, 1); render(false); return; }
    if (d.ed !== undefined) { S.sel[c.pid] = +d.ed; S.qty[c.pid] = 1; haptic("select"); render(false); return; }
    if (d.q) { var p0 = prod(c.pid); S.qty[p0.id] = Math.max(1, Math.min(MAX_KEYS, (S.qty[p0.id] || 1) + +d.q)); haptic("select"); render(false); return; }
    if ("addcart" in d) {
      var p = prod(c.pid), ed = S.sel[p.id] || 0;
      if (addToCart(p.id, ed, p.ed[ed][2] === KEY ? (S.qty[p.id] || 1) : 1)) { S.stack = []; S.tab = "cart"; render(true); }
      return;
    }
    if (d.cq) { var a = d.cq.split(":"), it = store.cart[+a[0]]; it.qty = Math.max(1, Math.min(MAX_KEYS, it.qty + +a[1])); save(); haptic("select"); render(false); return; }
    if (d.rm !== undefined) { store.cart.splice(+d.rm, 1); save(); haptic("light"); render(false); return; }
    if ("checkout" in d) { checkoutSheet(); return; }
    if ("pay" in d) { pay(); return; }
    if ("golib" in d) { closeSheet(); tab("library"); return; }
    if (d.lib !== undefined) { libSheet(+d.lib); return; }
    if (d.copy) {
      var done = function () { haptic("success"); toast("Key copied"); };
      try { navigator.clipboard.writeText(d.copy).then(done, done); } catch (e) { done(); }
      return;
    }
    if ("resend" in d) { closeSheet(); haptic("success"); toast("Demo: the bot would send it again"); return; }
    if (d.filter) { S.filter = d.filter; haptic("select"); render(false); return; }
    if (d.ord) { orderSheet(+d.ord); return; }
    if (d.refund) {
      store.orders.forEach(function (o) { if (o.no === +d.refund) o.status = "refunded"; });
      store.library = store.library.filter(function (l) { return l.order !== +d.refund; });
      save(); closeSheet(); haptic("warning"); toast("Refunded (demo)"); render(false); return;
    }
    if ("reset" in d) {
      store = { cart: [], library: [], orders: [], next: 28 };
      try { window.localStorage.removeItem(STORE_KEY); } catch (e) {}
      haptic("warning"); toast("Demo reset"); render(true);
    }
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { if ($("#sheet-root").innerHTML) closeSheet(); else back(); } });

  // ---------- start ----------
  applyTheme();
  var want = "";
  try { want = (tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param) || ""; } catch (e) {}
  var q = new URLSearchParams(window.location.search);
  want = want || q.get("startapp") || q.get("view") || "";
  if (["owner", "cart", "library"].indexOf(want) >= 0) S.tab = want;
  if (inTelegram) {
    try { tg.ready(); tg.expand(); } catch (e) {}
    try { tg.onEvent("themeChanged", function () { applyTheme(); render(false); }); } catch (e) {}
    try { tg.BackButton.onClick(function () { if ($("#sheet-root").innerHTML) closeSheet(); else back(); }); } catch (e) {}
  } else if (window.matchMedia) {
    try { window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", function () { applyTheme(); render(false); }); } catch (e) {}
  }
  render(true);
})();
