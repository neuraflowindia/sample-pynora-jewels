/* Pynora store · the pieces on a category page (chunk 24 §5, §8): which pieces a list holds, the filters and the sort,
   and Card A as markup. One file for both places that need it: the build (tools/pages.mjs pre-renders the band's
   first cards with it) and the page (section-pyn-collection-grid.js re-renders after a filter, a sort or Show more).
   window.PynCards = {
     inList(list, pieces)  → the pieces of one list (type all · new · kind · gifts · collection · function)
     groups(list)          → the filter groups that make sense on that list (a kind page has no Kind filter …)
     options(pieces, g)    → [{ v, label, gem }] the values of group g that its pieces actually have
     apply(pieces, state)  → filtered and sorted · state: { price:[], stone:[], fn:[], coll:[], kind:[], mto, sort, n }
     active(state)         → how many filter values are chosen
     read(query) · write(state) → the address's query, so a filtered page can be shared on WhatsApp
     match(p, words)       → the header search's rule (every word somewhere in the piece's words)
     card(p, o)            → one Card A <li> (o.deal: the card is dealt in as it arrives; o.i: its place). The category
                             template's rich card (o.rich): one tag (New, else Divi's pick), a short descriptor, Add to
                             bag on the picture (hover), Ask Divi under the price (o.wa makes its WhatsApp link), two dots
                             for the phone's swipe between the piece and the worn picture; o.reveal: it opens from an arch
     price(n)              → "₹24,500" (Indian grouping)
   }
   Shopify (chunk 27): Search & Discovery filters (price, stone, function, made to order, product type) replace
   apply(); the card markup moves into snippets/card-product.liquid unchanged. */
(function (root) {
  "use strict";
  var PAGE = 24;
  var LABELS = {
    price: { u5: "Under ₹5,000", "5-10": "₹5,000–₹10,000", "10-20": "₹10,000–₹20,000", o20: "Over ₹20,000" },
    /* honest words: these are kundan-style glass, polki-style stones, coloured glass and shell pearls on brass */
    stone: { kundan: "Kundan-style", polki: "Polki-style", ruby: "Ruby-red", emerald: "Emerald-green", pearl: "Shell pearl", pink: "Pink",
      amethyst: "Amethyst-purple", aqua: "Aqua-blue", sapphire: "Sapphire-blue", crystal: "Crystal-clear" },
    place: { head: "Head", ears: "Ears", neck: "Neck", wrists: "Wrists", hands: "Hands", carry: "To carry" },
    fn: { haldi: "Haldi", mehndi: "Mehndi", sangeet: "Sangeet", wedding: "Wedding", reception: "Reception" },
    coll: { rangmahal: "Rangmahal", "high-jewels": "High Jewels", vantara: "Vantara" },
    kind: { necklaces: "Necklaces", earrings: "Earrings", bangles: "Bangles", rings: "Rings", bags: "Bags", gifts: "Gifts" }
  };
  /* Each stone's own small dot (gem colours, read as the stone at a glance) */
  var GEMS = { polki: "#E9E1CF", kundan: "#D8B66E", pearl: "#F4EEE2", emerald: "#2E7A55", ruby: "#A51F3B", amethyst: "#7A4E9C",
    aqua: "#86C3CF", sapphire: "#2B4A8A", crystal: "#DCE5EC", pink: "#E7A9B4" };
  var GROUP_NAMES = { price: "Price", stone: "Stone", fn: "Function", coll: "Collection", kind: "Kind", place: "Worn on" };
  var KEYS = ["place", "price", "stone", "fn", "coll", "kind"];
  var SORTS = [["featured", "Featured"], ["new", "Newest"], ["price-asc", "Price: low to high"], ["price-desc", "Price: high to low"]];

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var fmt = (typeof Intl !== "undefined" && Intl.NumberFormat) ? new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }) : null;
  function price(n) { n = Math.round(Number(n) || 0); return "₹" + (fmt ? fmt.format(n) : String(n)); }

  function band(n) { return n < 5000 ? "u5" : n <= 10000 ? "5-10" : n <= 20000 ? "10-20" : "o20"; }
  function valuesOf(p, g) {
    if (g === "price") return [band(p.price)];
    if (g === "stone") return p.stones || [];
    if (g === "fn") return p.functions || [];
    if (g === "coll") return p.collections || [];
    if (g === "kind") return [p.kind];
    if (g === "place") return p.place ? [p.place] : [];
    return [];
  }

  function inList(list, pieces) {
    var t = list.type, h = list.handle;
    return pieces.filter(function (p) {
      if (t === "all") return true;
      if (t === "new") return !!p.isNew;
      if (t === "kind") return p.kind === h;
      if (t === "gifts") return p.kind === "gifts" || !!p.gift;
      if (t === "collection") return (p.collections || []).indexOf(h) !== -1;
      if (t === "function") return (p.functions || []).indexOf(h) !== -1;
      return false;
    });
  }

  function groups(list) {
    var t = list ? list.type : "search";
    return KEYS.filter(function (g) {
      if (g === "fn") return t !== "function";
      if (g === "coll") return t !== "collection";
      if (g === "kind") return t !== "kind" && t !== "collection";
      return true;
    });
  }

  function options(pieces, g) {
    var seen = {};
    pieces.forEach(function (p) { valuesOf(p, g).forEach(function (v) { seen[v] = true; }); });
    return Object.keys(LABELS[g]).filter(function (v) { return seen[v]; }).map(function (v) {
      return { v: v, label: LABELS[g][v], gem: g === "stone" ? GEMS[v] : "" };
    });
  }

  function blank() { return { place: [], price: [], stone: [], fn: [], coll: [], kind: [], mto: false, sort: "featured", n: PAGE }; }
  function active(s) { var k = 0; KEYS.forEach(function (g) { k += s[g].length; }); return k + (s.mto ? 1 : 0); }

  function passes(p, s, skip) {
    for (var i = 0; i < KEYS.length; i++) {
      var g = KEYS[i];
      if (g === skip || !s[g].length) continue;
      var vals = valuesOf(p, g), hit = false;
      for (var j = 0; j < s[g].length; j++) if (vals.indexOf(s[g][j]) !== -1) { hit = true; break; }
      if (!hit) return false;
    }
    return !(s.mto && !p.madeToOrder);
  }
  /* A page can open with its own pieces: shallow copies of the named ones get a rank ahead of the rest (featured order only). */
  function lead(pieces, ids) {
    if (!ids || !ids.length) return pieces;
    return pieces.map(function (p) {
      var i = ids.indexOf(p.id); if (i < 0) return p;
      var c = {}; for (var k in p) c[k] = p[k]; c.rank = -100 + i; return c;
    });
  }
  function apply(pieces, s, skip) {
    var out = pieces.filter(function (p) { return passes(p, s, skip); });
    var by = {
      featured: function (a, b) { return (a.soldOut - b.soldOut) || (a.rank - b.rank); },
      "new": function (a, b) { return (a.soldOut - b.soldOut) || (b.isNew - a.isNew) || (b.rank - a.rank); },
      "price-asc": function (a, b) { return (a.price - b.price) || (a.rank - b.rank); },
      "price-desc": function (a, b) { return (b.price - a.price) || (a.rank - b.rank); }
    };
    return out.sort(by[s.sort] || by.featured);
  }

  /* The address: ?stone=polki,pearl&price=u5&mto=1&sort=price-asc&n=48 (search pages keep their ?q= too) */
  function read(query) {
    var s = blank(), q = {};
    String(query || "").replace(/^\?/, "").split("&").forEach(function (kv) {
      if (!kv) return; var i = kv.indexOf("=");
      try { q[decodeURIComponent(i < 0 ? kv : kv.slice(0, i))] = decodeURIComponent((i < 0 ? "" : kv.slice(i + 1)).replace(/\+/g, " ")); } catch (e) {}
    });
    KEYS.forEach(function (g) { if (q[g]) s[g] = q[g].split(",").filter(function (v) { return LABELS[g][v]; }); });
    s.mto = q.mto === "1";
    if (q.sort && SORTS.some(function (x) { return x[0] === q.sort; })) s.sort = q.sort;
    var n = parseInt(q.n, 10); if (n > PAGE) s.n = Math.min(n, 480);
    s.q = q.q || "";
    return s;
  }
  function write(s) {
    var parts = [];
    if (s.q) parts.push("q=" + encodeURIComponent(s.q));
    KEYS.forEach(function (g) { if (s[g].length) parts.push(g + "=" + s[g].map(encodeURIComponent).join(",")); });
    if (s.mto) parts.push("mto=1");
    if (s.sort && s.sort !== "featured") parts.push("sort=" + s.sort);
    if (s.n > PAGE) parts.push("n=" + s.n);
    return parts.join("&");
  }

  function norm(s) { return String(s || "").toLowerCase().replace(/&/g, " and ").normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function words(q) { q = norm(q).trim(); return q ? q.split(/\s+/) : []; }
  var ALSO = { rangmahal: "bridal bride", "high-jewels": "statement", vantara: "animal" };  /* the words shoppers use for her collections */
  function match(p, ws) {
    var hay = norm([p.name, p.kind, (p.collections || []).map(function (c) { return c.replace(/-/g, " ") + " " + (ALSO[c] || ""); }).join(" "),
      (p.stones || []).join(" "), (p.functions || []).join(" "),
      p.madeToOrder ? "made to order" : "", p.gift ? "gift" : ""].join(" "));
    return ws.every(function (w) { return hay.indexOf(w) !== -1; });
  }

  function src(name, w) { return "assets/pyn-" + name + "-" + w + ".webp"; }
  function pic(name, cls, alt, eager, sizes) {
    return '<img class="' + cls + '" src="' + src(name, 400) + '" srcset="' + src(name, 400) + " 400w, " + src(name, 800) + ' 800w" ' +
      'sizes="' + (sizes || "(max-width: 899px) 46vw, 300px") + '" width="400" height="500" alt="' + esc(alt) + '"' +
      (eager ? "" : ' loading="lazy"') + ' decoding="async">';
  }
  /* A piece's link. A piece with its own page (chunk 25: url "piece-<id>.html") carries the list it was opened from
     (?from=<handle>), so its breadcrumb leads back there; the others keep their #piece- anchor. */
  function link(p, o) {
    var u = p.url || "";
    return o && o.from && u && u.charAt(0) !== "#" ? u + (u.indexOf("?") === -1 ? "?" : "&") + "from=" + encodeURIComponent(o.from) : u;
  }
  /* Card A (README "Card A"), with the page's notes: New, Made to order, Sold out */
  function rich(p, o) {
    var name = esc(p.name), second = !!p.img2, sz = "(max-width: 899px) 46vw, (max-width: 1439px) 22vw, 260px";
    var d = o.reveal ? ' data-arrive="reveal" style="--d:' + (o.d || 0) + 'ms"' : "";
    var tag = p.isNew ? '<span class="pyn-ccard__new">New</span>' : p.pick ? '<span class="pyn-ccard__pick">Divi\u2019s pick</span>' : "";
    var wa = o.wa ? o.wa("Hi Divi, I'm looking at the " + p.name + " (" + price(p.price) + ").") : "";
    return '<li class="pyn-card pyn-ccard is-rich' + (p.soldOut ? " is-sold" : "") + '" data-id="' + esc(p.id) + '"' + (second ? " data-second" : "") + d + ">" +
      '<a class="pyn-card__link" href="' + esc(link(p, o)) + '"><span class="pn-pic">' + pic(p.img, "pn-img", "", o.eager, sz) +
      (second ? pic(p.img2, "pn-img2", "", false, sz) : "") + "</span>" +
      (tag ? '<span class="pyn-ccard__tags">' + tag + "</span>" : "") +
      (second ? '<span class="pyn-ccard__dots" aria-hidden="true"><i></i><i></i></span>' : "") +
      '<span class="pyn-name pyn-card__name">' + name + "</span>" +
      (p.desc ? '<span class="pyn-ccard__desc">' + esc(p.desc) + "</span>" : "") + "</a>" +
      '<button class="pn-heart" type="button" aria-pressed="false" data-save="' + esc(p.id) + '" aria-label="Save ' + name + '">' +
      '<svg class="pyn-ico" aria-hidden="true"><use href="#i-heart"/></svg><svg class="pn-motif pn-bloom" viewBox="0 0 68 68" aria-hidden="true"><use href="#m-lat"/></svg></button>' +
      (p.soldOut ? "" : '<button class="pyn-bagbtn pyn-ccard__add" type="button" data-add="' + esc(p.id) + '" aria-label="Add ' + name + ' to bag"><svg class="pyn-ico" aria-hidden="true"><use href="#i-bag"/></svg><span class="pyn-ccard__addt" aria-hidden="true">Add to bag</span></button>') +
      '<div class="pyn-card__line"><span class="pyn-price">' + price(p.price) + "</span>" +
      (p.soldOut ? '<span class="pyn-ccard__sold">Sold out</span>' : "") +
      (wa ? '<a class="pyn-ccard__ask" href="' + esc(wa) + '" target="_blank" rel="noopener"><svg class="pyn-ico" aria-hidden="true"><use href="#i-wa"/></svg>Ask Divi</a>' : "") +
      "</div></li>";
  }
  function card(p, o) {
    o = o || {};
    if (o.rich) return rich(p, o);
    var name = esc(p.name), second = !!p.img2;
    var d = o.deal ? ' data-arrive="deal" style="--d:' + (o.d || 0) + 'ms"' : "";
    return '<li class="pyn-card pyn-ccard' + (p.soldOut ? " is-sold" : "") + '" data-id="' + esc(p.id) + '"' + (second ? " data-second" : "") + d + ">" +
      '<a class="pyn-card__link" href="' + esc(link(p, o)) + '"><span class="pn-pic">' + pic(p.img, "pn-img", "", o.eager) +
      (second ? pic(p.img2, "pn-img2", "", false) : "") + "</span>" +
      ((p.isNew && !o.hideNew) || p.madeToOrder ? '<span class="pyn-ccard__tags">' +
        (p.isNew && !o.hideNew ? '<span class="pyn-ccard__new">New</span>' : "") +
        (p.madeToOrder ? '<span class="pyn-ccard__mto">Made to order</span>' : "") + "</span>" : "") +
      '<span class="pyn-name pyn-card__name">' + name + "</span></a>" +
      '<button class="pn-heart" type="button" aria-pressed="false" data-save="' + esc(p.id) + '" aria-label="Save ' + name + '">' +
      '<svg class="pyn-ico" aria-hidden="true"><use href="#i-heart"/></svg><svg class="pn-motif pn-bloom" viewBox="0 0 68 68" aria-hidden="true"><use href="#m-lat"/></svg></button>' +
      '<div class="pyn-card__line"><span class="pyn-price">' + price(p.price) + "</span>" +
      (p.soldOut ? '<span class="pyn-ccard__sold">Sold out</span>' :
        '<button class="pyn-bagbtn" type="button" data-add="' + esc(p.id) + '" aria-label="Add ' + name + ' to bag"><svg class="pyn-ico" aria-hidden="true"><use href="#i-bag"/></svg></button>') +
      "</div></li>";
  }

  /* The list's full address, kept as she opens a piece from it (chunk 25 §21): a click on a link carrying ?from=<handle>
     saves { from, href } in sessionStorage "pyn-list"; href is this page's file with its search (the filters the grid
     wrote there) and, from inside the grid, #pieces. The product page's breadcrumb leads back to it when its own
     ?from= is the same handle (section-pyn-piece-opening.js). Shopify's own route later: within: collection. */
  function remember(a) {
    try {
      var u = new URL(a.href, location.href), from = u.searchParams.get("from");
      if (!from || u.pathname === location.pathname) return;
      var file = location.pathname.split("/").pop() || "index.html", inGrid = a.closest && a.closest("#pieces");
      sessionStorage.setItem("pyn-list", JSON.stringify({ from: from, href: file + location.search + (inGrid ? "#pieces" : "") }));
    } catch (e) { /* private mode: the breadcrumb leads to the list's own page */ }
  }
  if (typeof document !== "undefined" && document.addEventListener) {
    document.addEventListener("click", function (e) {
      var a = e.target && e.target.closest && e.target.closest('a[href*="from="]');
      if (a) remember(a);
    }, true);
  }

  var api = { PAGE: PAGE, LABELS: LABELS, GROUP_NAMES: GROUP_NAMES, SORTS: SORTS, KEYS: KEYS, esc: esc, price: price,
    inList: inList, lead: lead, groups: groups, options: options, blank: blank, active: active, apply: apply, read: read, write: write,
    words: words, match: match, card: card, link: link, remember: remember, band: band, valuesOf: valuesOf, passes: passes };
  root.PynCards = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : this);
