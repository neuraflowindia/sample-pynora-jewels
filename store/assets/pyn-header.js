/* Pynora store · the header, the sheets, the Ask Divi button and the footer's email field (chunk 23 §8, §10 Sheets).
   window.PynSheets: open(name, opener) / close() / current(); names "menu", "search", "saved", "bag", "tryon", "size".
   - Any element with data-open-sheet="name" opens that sheet; [data-close-sheet], the veil, Escape and Back close it.
   - While a sheet is open: html.is-locked (the page does not scroll), the page around it is inert, keyboard focus stays
     inside it and starts on its heading ([data-sheet-title], tabindex -1, no ring), for mouse, touch and keyboard alike
     (search starts on its field, [data-autofocus]); closing returns focus to the button that opened it.
   - Every open and close sends a "pyn:sheet" event on document with detail { open, name, opener }.
   - The header: 84 px, 64 px once the page scrolls (laptops); 56 px on phones (CSS). Counts follow PynStore.
   - Ask Divi: shown once about two-thirds of the first screen has scrolled away (its sweep of light follows the
     header chain's, session 30); hidden while any [data-hide-askdivi]
     element is at least partly on screen or a sheet is open. On phones it shows its words for 2.8 s the first time,
     then folds into a round button with only the WhatsApp mark (is-folded; CSS) and stays round.
     While the visitor scrolls down it tucks away (is-tucked; CSS) so it never sits over words she is reading, and it
     comes back as soon as she scrolls up, or near the top or the foot of the page (session 35, every page and width).
     A page whose <body> carries data-no-askdivi (the product pages, chunk 25: they have their own Ask Divi) never shows it. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement, Store = window.PynStore;
  function $(sel, scope) { return (scope || doc).querySelector(sel); }
  function $$(sel, scope) { return Array.prototype.slice.call((scope || doc).querySelectorAll(sel)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var laptop = window.matchMedia("(min-width: 900px)");
  var WA = "https://wa.me/" + ((Store && Store.whatsapp) || "919991263699");
  function waUrl(text) { return WA + "?text=" + encodeURIComponent(text); }
  function pageUrl() { return location.href.split("#")[0]; }
  /* a piece's full address: its own page where it has one (chunk 25), else this page with its #piece- anchor */
  function pieceLink(p) {
    var u = p.url || "";
    try { return new URL(u, location.href).href; } catch (e) { return u.charAt(0) === "#" ? pageUrl() + u : u; }
  }
  /* the piece's first picture, or that of the colour she chose where it has one (l: the bag's line) */
  function face(p, l) { var c = l && Store.combo(p, l.size); return c && c.pic ? p.id + "@" + c.id : p.img; }
  function thumb(p, size, l) {
    return '<span class="pyn-thumb"><img src="assets/pyn-' + esc(face(p, l)) + '-120.webp" width="' + size + '" height="' + Math.round(size * 1.25) +
      '" alt="" loading="lazy" decoding="async"></span>';
  }
  /* a bag line's choice in words (chunk 28): "Size 2.6", "₹5,000", the first words of its note */
  function choice(l) {
    var note = (l.note || "").replace(/\s+/g, " ").trim(), cut = note.length > 34 ? note.slice(0, 34).replace(/\s+\S*$/, "") + "…" : note;
    return [l.size ? Store.says(Store.get(l.id), l.size) : "", l.amount ? Store.price(l.amount) : "", note ? "“" + cut + "”" : ""].filter(Boolean).join(" · ");
  }
  window.PynUtil = { esc: esc, waUrl: waUrl, pieceLink: pieceLink, thumb: thumb, face: face, choice: choice };

  /* ---------- Header: scrolled look, the first screen's height for the morning light ---------- */
  var hdr = $(".pyn-hdr"), ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; if (hdr) hdr.classList.toggle("is-scrolled", window.scrollY > 8); updateAsk(); });
  }
  function measure() {
    var first = $("main > section");
    if (first) root.style.setProperty("--pyn-first-h", first.offsetHeight + "px");
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () { measure(); onScroll(); }, { passive: true });
  window.addEventListener("load", measure);
  measure(); onScroll();

  /* ---------- Counts ---------- */
  var counts = { saved: -1, bag: -1 };
  function setCount(name, n) {
    $$('[data-count="' + name + '"]').forEach(function (el) {
      el.textContent = n > 9 ? "9+" : String(n);
      el.hidden = n === 0;
      if (counts[name] >= 0 && n > counts[name] && !reduce.matches) {
        el.classList.remove("is-pop"); void el.offsetWidth; el.classList.add("is-pop");
      }
    });
    counts[name] = n;
  }
  function refreshCounts() { if (!Store) return; setCount("saved", Store.saved().length); setCount("bag", Store.count()); }

  /* ---------- Sheets ---------- */
  var sheets = {}, veil = $("[data-veil]"), current = null, returnTo = null, pushed = false, afterPop = null;
  $$("[data-sheet]").forEach(function (el) { sheets[el.getAttribute("data-sheet")] = el; el.setAttribute("aria-hidden", "true"); });
  $$(".pyn-menu__list li").forEach(function (li, i) { li.style.setProperty("--i", i); });

  function shown(el) {
    if (el.hidden || el.closest("[hidden]")) return false;
    var cs = getComputedStyle(el);
    return cs.visibility !== "hidden" && cs.display !== "none" && el.getClientRects().length > 0;
  }
  function focusables(scope) {
    return $$('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select, [tabindex]:not([tabindex="-1"])', scope)
      .filter(function (el) { return el.getAttribute("tabindex") !== "-1" && shown(el); });
  }
  function pageParts() { return $$("main, [data-page-part]"); }
  function lock(on) {
    if (on) { root.style.setProperty("--pyn-sbw", Math.max(0, window.innerWidth - root.clientWidth) + "px"); root.classList.add("is-locked"); }
    else { root.classList.remove("is-locked"); root.style.removeProperty("--pyn-sbw"); }
    pageParts().forEach(function (el) { if (on) el.setAttribute("inert", ""); else el.removeAttribute("inert"); });
  }
  function emit(open, name, opener) { doc.dispatchEvent(new CustomEvent("pyn:sheet", { detail: { open: open, name: name, opener: opener || null } })); }
  function focusFirst(sheet) {
    var target = $("[data-autofocus]", sheet);
    if (!target || !shown(target)) target = $("[data-sheet-title]", sheet);
    if (!target) { var body = $(".pyn-sheet__body", sheet); target = focusables(body || sheet)[0] || focusables(sheet)[0]; }
    if (target) target.focus({ preventScroll: true });
  }

  function open(name, opener) {
    var sheet = sheets[name];
    if (!sheet || current === name) return;
    if (current) {
      var prev = sheets[current];
      prev.classList.remove("is-open"); prev.setAttribute("aria-hidden", "true");
      emit(false, current, null);
      try { history.replaceState({ pynSheet: name }, ""); } catch (e) { /* fine */ }
    } else {
      returnTo = opener || doc.activeElement;
      lock(true);
      if (veil) veil.classList.add("is-on");
      try { history.pushState({ pynSheet: name }, ""); pushed = true; } catch (e) { pushed = false; }
    }
    current = name;
    sheet.removeAttribute("aria-hidden");
    sheet.classList.add("is-open");
    emit(true, name, opener);
    focusFirst(sheet);
    updateAsk();
  }
  function close(opts) {
    opts = opts || {};
    if (!current) { if (opts.then) opts.then(); return; }
    var sheet = sheets[current], name = current;
    current = null;
    sheet.classList.remove("is-open"); sheet.setAttribute("aria-hidden", "true");
    if (veil) veil.classList.remove("is-on");
    lock(false);
    emit(false, name, null);
    if (opts.restore !== false && returnTo && doc.contains(returnTo)) returnTo.focus({ preventScroll: true });
    returnTo = null;
    if (pushed && !opts.fromPop) {
      pushed = false; afterPop = opts.then || null;
      history.back();
      if (afterPop) setTimeout(function () { if (afterPop) { var f = afterPop; afterPop = null; f(); } }, 450);
    } else {
      pushed = false;
      if (opts.then) opts.then();
    }
    updateAsk();
  }
  window.addEventListener("popstate", function () {
    if (afterPop) { var f = afterPop; afterPop = null; f(); return; }
    if (current) close({ fromPop: true });
  });
  window.PynSheets = { open: open, close: close, current: function () { return current; } };

  doc.addEventListener("click", function (e) {
    var t = e.target;
    var opener = t.closest && t.closest("[data-open-sheet]");
    if (opener) { e.preventDefault(); open(opener.getAttribute("data-open-sheet"), opener); return; }
    if (t.closest && t.closest("[data-close-sheet]")) { e.preventDefault(); close(); return; }
    if (veil && t === veil) { close(); return; }
    /* a link inside a sheet: close it first, then go */
    var a = current && t.closest && t.closest("a[href]");
    if (a && sheets[current].contains(a)) {
      var href = a.getAttribute("href");
      if (href && href.charAt(0) === "#" && !e.defaultPrevented) {
        e.preventDefault();
        close({ restore: false, then: function () { if (location.hash === href) { var el = doc.getElementById(href.slice(1)); if (el) el.scrollIntoView(); } else location.hash = href; } });
      }
    }
  });
  doc.addEventListener("keydown", function (e) {
    if (!current) return;
    if (e.key === "Escape" || e.key === "Esc") { e.preventDefault(); close(); return; }
    if (e.key !== "Tab") return;
    var list = focusables(sheets[current]);
    if (!list.length) { e.preventDefault(); return; }
    var first = list[0], last = list[list.length - 1], active = doc.activeElement;
    if (!sheets[current].contains(active)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && (active === first || active.hasAttribute("data-sheet-title"))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
  });
  doc.addEventListener("focusin", function (e) {
    if (current && !sheets[current].contains(e.target)) focusFirst(sheets[current]);
  });

  /* ---------- Search: what she means, from the pieces (PynCards.search) and the pages below ---------- */
  var sInput = $("[data-search-input]"), sList = $("[data-search-results]"), sSaid = $("[data-search-said]"), sNone = $("[data-search-none]"), sWays = $("[data-search-ways]"), Cards = window.PynCards;
  /* Pages that a search can lead to as well as pieces: address, name, what it answers, its picture (tools/make-menu-images.py),
     and the words people type for it, in English, Hinglish and Hindi */
  var PAGES = [
    ["bridal.html", "Five wedding days", "What to wear, from haldi to reception", "bride", "bridal bride brides wedding haldi mehndi mehendi sangeet reception shaadi shadi dulhan functions set दुल्हन शादी"],
    ["match.html", "Match my outfit", "Pick your lehenga’s colour, see what suits it", "red", "match matching outfit lehenga lehnga saree sari dupatta blouse suit gown colour color neckline wear लहंगा साड़ी"],
    ["made-for-you.html", "Made for you", "Choose your stones, and tell Divi what you want", "mend", "custom customise customize customised customized customisation customization bespoke made order own choose colour color stones design change banwana banwani banwane apne apna अपने अपना बनवाना बनवानी बनवाने ऑर्डर पर"],
    ["help-size-guide.html", "Size guide", "Ring and bangle sizes, measured at home", "size", "size sizes sizing ring rings bangle bangles kada kangan chudi measure measurement fit chart chooda length naap साइज साइज़ नाप"],
    ["help-delivery.html", "Delivery", "When it reaches you, in India and abroad", "delivery", "delivery deliver shipping ship ships shipped courier post parcel time days arrive international abroad charges charge usa canada uk dubai australia डिलीवरी"],
    ["help-returns.html", "Returns and exchange", "What can come back, and how", "returns", "return returns exchange refund cancel cancellation damaged wrong वापसी रिटर्न"],
    ["help-care.html", "Jewellery care", "Keep it bright for years", "storing", "care clean cleaning polish black tarnish store storing perfume water"],
    ["help-repairs.html", "Repairs", "A loose stone, a clasp, a tired dori", "mend", "repair repairs fix fixing stone fell loose broke broken clasp hook dori toot tut"],
    ["help-track.html", "Where is my order?", "Follow it with your order number", "delivery", "track tracking order orders where status parcel mera ऑर्डर"],
    ["help-questions.html#guarantee", "Is there a guarantee?", "What Divi puts right, and how", "mend", "guarantee guaranty garantee gaurantee warranty waranty lifetime गारंटी वारंटी"],
    ["help-questions.html", "Questions", "Is it real gold? Can I pay in cash?", "counter", "questions question faq gold diamond sona asli pure genuine heera चांदी सोना असली हीरा real imitation artificial hallmark 22k 24k 18k 925 carat original nickel allergy skin cod cash payment pay upi emi bill gst"],
    ["help-contact.html", "Contact", "Call or WhatsApp Divi", "counter", "contact phone number call email whatsapp message complaint grievance divi"],
    ["visit.html", "Visit us", "Kalandri Gate, Karnal, every day", "shop", "visit shop store address location karnal kalandri gate map directions hours timing timings open near try on appointment dukan दुकान पता"],
    ["our-story.html", "Our story", "Divi, her counter, and how a ring is made", "notebook", "story about divi founder owner brand who pynora handmade how made making"],
    ["journal.html", "Journal", "Short reads on wearing and keeping jewellery", "notebook", "journal blog read articles tips guide"],
    ["journal-kundan-polki-jadau.html", "Kundan, polki, jadau: what is the difference?", "Told with two rings on Divi’s counter", "kundan", "kundan polki jadau difference meaning farak"],
    ["journal-red-lehenga.html", "What jewellery goes with a red lehenga?", "Three reds, three answers", "red", "red lal laal lehenga lehnga maroon rani goes लाल लहंगा लहंगे"],
    ["journal-necklines.html", "Which necklace suits my blouse?", "Six necklines, and what sits in each", "necklines", "neckline necklines blouse necklace choker long haar suits"],
    ["journal-heavy-earrings.html", "How do I wear heavy earrings all day?", "Small tricks that take the weight", "ears", "heavy earrings earring jhumka jhumki jhumke pain ear support chain sahara bhari"],
    ["journal-storing.html", "How do I keep artificial jewellery from turning black?", "Two minutes, the night you wear it", "storing", "black tarnish storing keep artificial imitation kala"],
    ["collection-gifts.html#gift-card", "Gift card", "She picks, you pay", "gift", "gift gifts card voucher present shagun gifting"],
    ["help-privacy.html", "Privacy", "What we keep, and why", "", "privacy data cookies policy"],
    ["help-terms.html", "Terms", "The rules of the shop", "", "terms conditions policy legal"]
  ];
  /* one of her own: Made for you answers first, whatever piece or colour she names with it ("custom made choker") */
  var OWN = /\b(custom(?!s\b)\w*|bespoke|made (to order|for (me|you))|can (you|u|divi|she) make|my colou?rs?|own (colou?r|design)|banwa\w*|apne rang|order pe)\b|मेड ट[ूु] ऑर्डर|कस्टम|अपने रंग|बनवा|ऑर्डर पर/;
  /* no jewel at all, or not hers to make: only WhatsApp then */
  var ELSE = /\b(watch|mens?|gents|groom|dulha|rent|rental|kiraya)\b|दूल्हा/;
  function asPage(p) { return { href: p[0], name: p[1], line: p[2], img: p[3] }; }
  /* The telling words of the search (PynCards.terms), each beginning a word of the page's name or list. narrow: pieces
     were found too, so a page must hold every word; otherwise the pages holding the most of them. A page is marked lead where it is
     the very answer: its name holds what she typed ("red", "wedding"), or it holds two words or more of hers ("lal lehenga") */
  function findPages(q, narrow) {
    if (!Cards) return [];
    /* a thing the shop does not make ("nose ring", "nath") leads to Divi, not to the ring sizes; "nath return" still has its answer */
    var r = Cards.search(q, []), no = r.none ? Cards.terms(r.none).map(Cards.fold) : [];
    if (r.none && !r.info) return ELSE.test(Cards.flat(q)) ? [] : PAGES.filter(function (p) { return p[0] === "made-for-you.html"; }).map(asPage);
    var ws = Cards.terms(q).filter(function (w) { return w.length > 1; }).map(Cards.fold).filter(function (w) { return no.indexOf(w) === -1; });
    var flat = Cards.flat(q), own = OWN.test(flat) && !/\bmatch/.test(flat) ? PAGES.filter(function (p) { return p[0] === "made-for-you.html"; }) : [];
    if (!own.length && (!ws.length || ws.join("").length < 3)) return [];
    var hits = PAGES.map(function (p, i) {
      var hay = Cards.flat(p[1] + " " + p[4]).split(/[^a-z0-9\u0900-\u097f]+/).map(Cards.fold), n = 0;
      ws.forEach(function (w) { if (hay.some(function (h) { return h === w || (w.length > 2 && h.indexOf(w) === 0); })) n++; });
      return { n: n, i: i, p: p };
    }).filter(function (h) { return (narrow ? h.n === ws.length : h.n * 2 >= ws.length && h.n > 0) && !(r.none && /size-guide/.test(h.p[0])); });
    var kinds = r.groups.length > 0 && r.groups.every(function (g) { return g === "kind"; });   /* "earrings" asks for earrings */
    hits.forEach(function (h) { h.lead = !kinds && h.n === ws.length && (ws.length > 1 || Cards.flat(h.p[1]).split(/[^a-z0-9\u0900-\u097f]+/).map(Cards.fold).indexOf(ws[0]) !== -1); });
    var most = Math.max.apply(null, [0].concat(hits.map(function (h) { return h.n; })));
    return own.map(asPage).concat(hits.filter(function (h) { return h.n === most && h.p !== own[0]; }).sort(function (a, b) { return (b.lead - a.lead) || (a.i - b.i); })
      .map(function (h) { var x = asPage(h.p); x.lead = h.lead; return x; }));
  }
  function pageCard(p) {
    return '<li><a class="pyn-read' + (p.img ? "" : " is-plain") + '" href="' + p.href + '">' + (p.img ? '<span class="pyn-read__pic"><img src="assets/pyn-mn-' + p.img + '-240.webp" width="240" height="240" alt="" loading="lazy" decoding="async"></span>' : "") +
      '<span class="pyn-read__words"><span class="pyn-read__name">' + esc(p.name) + '</span><span class="pyn-read__line">' + esc(p.line) + '</span></span><svg class="pyn-ico" aria-hidden="true"><use href="#i-arrow"/></svg></a></li>';
  }
  /* what it is made of, where she asks for a diamond, for gold, for the real thing (PynCards.truth), with the page that says more */
  function truthLine(r, pages, short) {
    var t = Cards.truth(r); if (!t) return "";
    /* that page leads already, or stands a few rows down in a short list */
    var there = pages.some(function (p, i) { return /^help-questions/.test(p.href) && (short || !i && (r.info || !r.pieces.length)); });
    return esc(t) + (there ? "" : ' <a class="pyn-link" href="help-questions.html#q-1">What our pieces are made of</a>');
  }
  function searchHref(q) { return "search.html?q=" + encodeURIComponent(String(q).trim()); }
  /* her words answered in a short list, for the header's sheet and for the search page's own field:
     { said, html, none }, or null before there is a word */
  function answer(q) {
    var r = Cards.search(q, Store.pieces); if (!r.q) return null;
    var hits = r.pieces, pages = findPages(q, hits.length > 0).slice(0, 3), lead = r.info || !hits.length;
    /* four pieces here, then a row that opens the search page with every result; the page she asked for comes first; where one
       to three fit, or the page only answers, two more of the kind she named follow under its name */
    var row = function (p) {
      return '<li><a class="pyn-prow" href="' + esc(p.url) + '">' + thumb(p, 56) +
        '<span class="pyn-prow__info"><span class="pyn-prow__name">' + esc(p.name) + '</span><span class="pyn-price">' + Store.cost(p) + "</span></span></a></li>";
    }, more = r.more || (hits.length ? null : r.about);
    var also = more ? '<li class="pyn-search__more">' + esc(more.label) + "</li>" + more.pieces.slice(0, 2).map(row).join("") : "";
    var rows = hits.slice(0, 4).map(row).join("") + (hits.length > 4 ? '<li class="pyn-search__allrow"><a class="pyn-link pyn-prow__all" href="' + searchHref(q) + '">See all ' + hits.length +
      ' pieces<svg class="pyn-ico" aria-hidden="true"><use href="#i-arrow"/></svg></a></li>' : "");
    var reads = pages.map(function (p) { return pageCard(p).replace("<li>", '<li class="pyn-search__page">'); }).join(""), true1 = truthLine(r, pages, true);
    return { said: Cards.heading(r, pages.length), html: (true1 ? '<li class="pyn-search__true">' + true1 + "</li>" : "") + (lead ? reads + rows + also : rows + also + reads), none: !hits.length && (!pages.length || !!r.none) };
  }
  window.PynPages = { find: findPages, card: pageCard, truth: truthLine, answer: answer };
  function search() {
    if (!Store || !sInput || !Cards) return;
    var q = sInput.value.trim(), a = answer(q);
    sWays.hidden = !!a; sSaid.hidden = !a; sNone.hidden = true;
    sList.innerHTML = a ? a.html : ""; sSaid.textContent = a ? a.said : "";
    if (a && a.none) {
      sNone.hidden = false;
      $("[data-search-wa]", sNone).href = waUrl("Hi Divi, I'm looking for \u201c" + q + "\u201d.");
      sWays.hidden = false;
    }
  }
  if (sInput) {
    sInput.addEventListener("input", search);
    sInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && sInput.value.trim()) { e.preventDefault(); window.location.href = searchHref(sInput.value); }
    });
  }

  /* The search page's own field answers as she types, as the header's does: the same short list, in a panel under it. The page
     below keeps her last search until she presses Enter; Escape, a tap elsewhere or leaving the field closes the panel */
  var fIn = $("[data-q]"), fPanel = $("[data-q-panel]");
  if (fIn && fPanel && Store && Cards) {
    var fForm = fIn.form, asked = "";
    try { asked = (new URLSearchParams(location.search).get("q") || "").trim(); } catch (e) {}
    var panel = function (on) { fPanel.hidden = !on; };
    var typed = function () {
      var q = fIn.value.trim(), a = q !== asked ? answer(q) : null;
      if (a) { $("[data-q-said]", fPanel).textContent = a.said; $("[data-q-results]", fPanel).innerHTML = a.html; fPanel.scrollTop = 0; }
      panel(!!a);
    };
    fIn.addEventListener("input", typed);
    fIn.addEventListener("focus", typed);
    fForm.addEventListener("keydown", function (e) { if (e.key === "Escape" && !fPanel.hidden) { e.preventDefault(); fIn.focus(); panel(false); } });
    fForm.addEventListener("focusout", function (e) { if (e.relatedTarget && !fForm.contains(e.relatedTarget)) panel(false); });
    doc.addEventListener("pointerdown", function (e) { if (!fPanel.hidden && !fForm.contains(e.target)) panel(false); });
  }

  /* ---------- Saved ---------- */
  var savedList = $("[data-saved-list]"), savedEmpty = $("[data-saved-empty]"), savedFoot = $("[data-saved-foot]");
  var savedWa = $("[data-saved-wa]"), copyBtn = $("[data-saved-copy]"), copyLabel = $("[data-copy-label]");
  function savedLines() {
    return Store.saved().map(Store.get).filter(Boolean).map(function (p) { return p.name + " · " + (p.from ? "from " : "") + Store.price(p.price) + " · " + pieceLink(p); });
  }
  function renderSaved() {
    if (!Store || !savedList) return;
    var pieces = Store.saved().map(Store.get).filter(Boolean);
    savedList.innerHTML = pieces.map(function (p) {
      var her = Store.hers(p), size = p.soldOut ? '<span class="pyn-prow__choice">Sold</span>' : her ? '<span class="pyn-prow__choice">Size ' + esc(her) + "</span>" : "";
      return '<li class="pyn-prow" data-id="' + esc(p.id) + '"><a href="' + esc(p.url) + '" tabindex="-1" aria-hidden="true">' + thumb(p, 64) + '</a>' +
        '<span class="pyn-prow__info"><a class="pyn-prow__name" href="' + esc(p.url) + '">' + esc(p.name) + "</a>" + size + '<span class="pyn-price">' + Store.cost(p) + "</span></span>" +
        '<button class="pyn-iconbtn" type="button" data-unsave="' + esc(p.id) + '" aria-label="Remove ' + esc(p.name) + '"><svg class="pyn-ico" aria-hidden="true"><use href="#i-x"/></svg></button></li>';
    }).join("");
    savedEmpty.hidden = pieces.length > 0;
    savedFoot.hidden = pieces.length === 0;
    if (savedWa) savedWa.href = waUrl("From Pynora:\n" + savedLines().join("\n"));
  }
  if (savedList) savedList.addEventListener("click", function (e) {
    var b = e.target.closest("[data-unsave]"); if (!b) return;
    var rows = $$("[data-unsave]", savedList), i = rows.indexOf(b);
    Store.toggleSave(b.getAttribute("data-unsave"));
    var left = $$("[data-unsave]", savedList);
    var next = left[Math.min(i, left.length - 1)] || $("[data-close-sheet]", sheets.saved);
    if (next) next.focus({ preventScroll: true });
  });
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    return legacyCopy(text);
  }
  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var ta = doc.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none;font-size:16px";
      (sheets.saved || doc.body).appendChild(ta); ta.select();
      var ok = false; try { ok = doc.execCommand("copy"); } catch (e) { ok = false; }
      ta.parentNode.removeChild(ta); copyBtn && copyBtn.focus({ preventScroll: true });
      if (ok) resolve(); else reject(new Error("copy"));
    });
  }
  if (copyBtn) copyBtn.addEventListener("click", function () {
    copyText(savedLines().join("\n")).then(function () {
      copyLabel.textContent = "Copied";
      clearTimeout(copyBtn._t);
      copyBtn._t = setTimeout(function () { copyLabel.textContent = "Copy links"; }, 1600);
    }, function () { /* the links stay in the WhatsApp button */ });
  });

  /* ---------- Bag ---------- */
  var bagList = $("[data-bag-list]"), bagEmpty = $("[data-bag-empty]"), bagFoot = $("[data-bag-foot]"), bagSub = $("[data-bag-subtotal]"), bagOffers = $("[data-bag-offers]"), bagFar = $("[data-bag-far]"), bagHome = $("[data-bag-home]"), bagLate = $("[data-bag-late]"), gift = $("[data-giftnote]"), out = null;
  var ICON_MINUS = '<svg class="pyn-ico" aria-hidden="true"><use href="#i-minus"/></svg>', ICON_PLUS = '<svg class="pyn-ico" aria-hidden="true"><use href="#i-plus"/></svg>';
  function bagRow(l) {
    /* the price stands under the name, so a gift card's amount is not said twice */
    var p = Store.get(l.id), to = p.amounts || /gift-card$/.test(p.id) ? Store.gift(l.note) : {}, words = to.mail ? "To " + (to.who || to.mail) : choice({ note: l.note }), name = esc(p.name + (!l.size ? "" : p.options ? ", " + Store.says(p, l.size) : ", size " + l.size)), said = esc(l.size ? Store.says(p, l.size) : Store.asks(p));
    if (Store.sold(l)) return soldRow(l, p, name);
    return '<li class="pyn-prow" data-id="' + esc(p.id) + '" data-key="' + esc(l.key) + '"><a href="' + esc(p.url) + '" tabindex="-1" aria-hidden="true">' + thumb(p, 64, l) + '</a>' +
      '<span class="pyn-prow__info"><a class="pyn-prow__name" href="' + esc(p.url) + '">' + esc(p.name) + "</a>" +
      (p.sizes ? '<button class="pyn-prow__choice" type="button" data-pick-size aria-label="' + said + (l.size ? ", change it" : "") + '">' + (l.size ? said + '<svg class="pyn-ico" aria-hidden="true"><use href="#i-down"/></svg>' : said) + "</button>" : words ? '<span class="pyn-prow__choice">' + esc(words) + "</span>" : "") +
      '<span class="pyn-price" data-line-price></span>'+
      '<span class="pyn-qty"><button type="button" data-qty="-1" aria-label="One less ' + name + '">' + ICON_MINUS + '</button><output data-qty-n aria-live="polite"></output>' +
      '<button type="button" data-qty="1" aria-label="One more ' + name + '">' + ICON_PLUS + "</button></span></span>" +
      '<button class="pyn-iconbtn" type="button" data-bag-remove="' + esc(l.key) + '" aria-label="Remove ' + name + '"><svg class="pyn-ico" aria-hidden="true"><use href="#i-x"/></svg></button></li>';
  }
  /* a piece that has sold while it lay in the bag: it says so, costs nothing, and comes out with one tap. Where only its
     size has sold, another size can be picked in the same place */
  function soldRow(l, p, name) {
    var other = !p.soldOut && p.sizes && p.sizes.length;
    return '<li class="pyn-prow is-sold" data-id="' + esc(p.id) + '" data-key="' + esc(l.key) + '" data-sold><a href="' + esc(p.url) + '" tabindex="-1" aria-hidden="true">' + thumb(p, 64, l) + '</a>' +
      '<span class="pyn-prow__info"><a class="pyn-prow__name" href="' + esc(p.url) + '">' + esc(p.name) + "</a>" +
      '<span class="pyn-prow__sold"><b>' + (!other ? "Sold" : p.options ? "Sold: " + esc(Store.says(p, l.size)) : "Sold in size " + esc(l.size)) + '.</b> <a href="' + esc(Store.askSold(l)) + '" target="_blank" rel="noopener">Ask Divi</a></span>' +
      (other ? '<button class="pyn-prow__choice" type="button" data-pick-size>' + (p.options ? "Choose another" : "Pick another size") + '<svg class="pyn-ico" aria-hidden="true"><use href="#i-down"/></svg></button>' : "") + "</span>" +
      '<button class="pyn-iconbtn" type="button" data-bag-remove="' + esc(l.key) + '" aria-label="Remove ' + name + '"><svg class="pyn-ico" aria-hidden="true"><use href="#i-x"/></svg></button></li>';
  }
  function renderBag() {
    if (!Store || !bagList) return;
    var lines = Store.bag(), ids = lines.map(function (l) { return l.key; }).join(" ") + (out ? " -" + out.at : "");
    if (bagList.getAttribute("data-ids") !== ids) {
      var rows = lines.map(bagRow);
      if (out) rows.splice(Math.min(out.at, rows.length), 0, '<li class="pyn-prow is-out"><span id="bag-gone">' + esc(Store.get(out.line.id).name) + ' is out of your bag.</span><button type="button" aria-describedby="bag-gone" data-bag-back>Put it back</button></li>');
      bagList.innerHTML = rows.join(""); bagList.setAttribute("data-ids", ids);
    }
    lines.forEach(function (l) {
      var row = bagList.querySelector('[data-key="' + l.key + '"]'); if (!row || row.hasAttribute("data-sold")) return;
      row.querySelector("[data-line-price]").innerHTML = Store.price(l.price * l.qty) + Store.was(Store.get(l.id), l.qty, l.size);
      row.querySelector("[data-qty-n]").textContent = l.qty;
      var minus = row.querySelector('[data-qty="-1"]'), plus = row.querySelector('[data-qty="1"]');
      minus.setAttribute("aria-disabled", l.qty <= 1 ? "true" : "false");
      plus.setAttribute("aria-disabled", l.qty >= 9 ? "true" : "false");
    });
    var empty = lines.length === 0;
    bagEmpty.hidden = !empty; bagFoot.hidden = empty; if (gift) gift.hidden = empty || Store.cards(); /* a gift card carries its own words, and has no box for a note */
    var far = Store.far();
    if (bagSub) bagSub.textContent = Store.price(Store.total());
    if (bagOffers) bagOffers.innerHTML = Store.offerRows("pyn-bag__off");
    [bagFar, bagHome].forEach(function (p) { if (p) $("[data-far]", p).textContent = Store.price(Store.farPrice); });
    if (bagFar) bagFar.hidden = !far;
    if (bagHome) bagHome.hidden = !!far || Store.cards(); /* a gift card goes by email */
    var late = window.PynArrives ? window.PynArrives.late("bag") : ""; /* her day is known, and this bag will miss it */
    if (bagLate) { bagLate.textContent = late; bagLate.hidden = !late || Store.cards(); }
  }
  function rowsAt(row) { return $$("[data-key]", bagList).indexOf(row); }
  doc.addEventListener("pyn:arrives", renderBag);
  if (bagList) bagList.addEventListener("click", function (e) {
    var q = e.target.closest("[data-qty]");
    if (q) {
      if (q.getAttribute("aria-disabled") === "true") return;
      var key = q.closest("[data-key]").getAttribute("data-key"), line = Store.bag().filter(function (l) { return l.key === key; })[0];
      if (line) Store.setQty(key, line.qty + Number(q.getAttribute("data-qty")));
      return;
    }
    var s = e.target.closest("[data-pick-size]");
    if (s && window.PynSize) {
      var row = s.closest("[data-key]"), was = row.getAttribute("data-key"), at = rowsAt(row);
      /* the row is drawn again with its new size: the keyboard stays on it */
      window.PynSize.ask(row.getAttribute("data-id"), s, (Store.bag()[at] || {}).size).then(function (size) {
        if (!size || !Store.change(was, { size: size })) return;
        var b = $$("[data-key]", bagList)[at]; b = b && $("[data-pick-size]", b); if (b) b.focus({ preventScroll: true });
      });
      return;
    }
    var r = e.target.closest("[data-bag-remove]");
    if (r) {
      /* the last one she took out can go back in its place, until the bag is opened again */
      var i = rowsAt(r.closest("[data-key]"));
      out = { line: Store.bag()[i], at: i };
      Store.remove(r.getAttribute("data-bag-remove"));
      $("[data-bag-back]", bagList).focus({ preventScroll: true });
      return;
    }
    if (e.target.closest("[data-bag-back]") && out) {
      var back = out; out = null; Store.put(back.line, back.at);
      var again = $$("[data-key]", bagList)[back.at], x = again && $("[data-bag-remove]", again); if (x) x.focus({ preventScroll: true });
    }
  });

  /* ---------- Ask Divi ---------- */
  var ask = $("[data-askdivi]"), hiding = [], foldTimer = 0, noAsk = doc.body.hasAttribute("data-no-askdivi");
  /* Session 30: its sweep of light follows the header chain's sweep. Both run on 9 s; each time the button shows (or
     the tab comes back) its sweep is set to the chain's own point in time, so the light crosses the chain and then the
     button. Only while it shows and the tab is visible; never under reduced motion (the CSS hides the sweep). */
  var askReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  function syncGleam() {
    if (!ask) return;
    var on = ask.classList.contains("is-shown") && !document.hidden && !askReduce.matches;
    ask.classList.toggle("is-gleaming", on);
    if (!on || !ask.getAnimations) return;
    var foil = doc.querySelector(".pyn-hdr__trim.is-foil"), fa = foil && foil.getAnimations ? foil.getAnimations()[0] : null;
    var sheen = $(".pyn-askdivi__sheen", ask), sa = sheen && sheen.getAnimations ? sheen.getAnimations()[0] : null;
    if (fa && sa && fa.currentTime != null) sa.currentTime = fa.currentTime;
  }
  document.addEventListener("visibilitychange", syncGleam);
  function updateAsk() {
    if (!ask) return;
    var show = !noAsk && window.scrollY > window.innerHeight * 0.66 && hiding.length === 0 && !current;
    var was = ask.classList.contains("is-shown");
    ask.classList.toggle("is-shown", show);
    if (show !== was) syncGleam();
    /* the first time it appears: the words for 2.8 s, then the round button (CSS folds it on phones only) */
    if (show && !foldTimer) foldTimer = setTimeout(function () { ask.classList.add("is-folded"); }, 2800);
  }
  /* the words' own width, so the fold runs on a real width (no dead time at the start) */
  var askWords = ask && $(".pyn-askdivi__words", ask);
  function measureAsk() { if (askWords) ask.style.setProperty("--ad-words", Math.ceil(askWords.scrollWidth) + "px"); }
  measureAsk();
  if (askWords && doc.fonts && doc.fonts.ready) doc.fonts.ready.then(measureAsk);
  if (ask && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var i = hiding.indexOf(en.target);
        if (en.isIntersecting && i === -1) hiding.push(en.target);
        if (!en.isIntersecting && i !== -1) hiding.splice(i, 1);
      });
      updateAsk();
    }, { threshold: 0 });
    var watched = [];
    var watch = function () { $$("[data-hide-askdivi]").forEach(function (el) { if (watched.indexOf(el) === -1) { watched.push(el); io.observe(el); } }); };
    watch(); window.addEventListener("load", watch);
  }
  updateAsk();
  /* Tucked while scrolling down: 24 px of travel one way decides (so a jitter of the trackpad does nothing); back
     within 40 px of the top, within 240 px of the foot, or after 24 px of scrolling up. Moved here from the category
     page's own script in session 35 (the home page's button covered words at 1,210 px and a piece's price at 1,920). */
  if (ask) {
    var tuckY = window.scrollY, tuckRun = 0;
    window.addEventListener("scroll", function () {
      var y = window.scrollY, d = y - tuckY; tuckY = y;
      if ((d > 0) !== (tuckRun > 0)) tuckRun = 0;
      tuckRun += d;
      var nearEnd = y + window.innerHeight > root.scrollHeight - 240;
      if (y < 40 || nearEnd || tuckRun < -24) ask.classList.remove("is-tucked");
      else if (tuckRun > 24) ask.classList.add("is-tucked");
    }, { passive: true });
  }

  /* ---------- Footer: the email field checks the address as it is typed ---------- */
  var form = $("[data-join]");
  if (form) {
    var input = $("[data-join-input]", form), btn = $("[data-join-btn]", form), label = $("[data-join-label]", form);
    var valid = function () { return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[a-z]{2,}$/i.test(input.value.trim()); };
    var touched = false;
    form.setAttribute("novalidate", "");
    var word = $("[data-join-say]", form);
    var say = function (text) { if (word.textContent !== text) word.textContent = text; };
    var wrong = function () { input.setAttribute("aria-invalid", "true"); say("Check the email address"); };
    var check = function () {
      var ok = valid();
      form.classList.toggle("is-valid", ok);
      btn.setAttribute("aria-disabled", ok ? "false" : "true");
      if (ok || !input.value.trim()) { input.removeAttribute("aria-invalid"); say(""); }
      else if (touched) wrong();
    };
    input.addEventListener("input", check);
    input.addEventListener("blur", function () { if (input.value.trim()) { touched = true; check(); } });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (form.classList.contains("is-done")) return;
      if (!valid()) { touched = true; wrong(); input.focus(); return; }
      form.classList.add("is-done");
      input.setAttribute("readonly", "");
      btn.setAttribute("aria-disabled", "true");
      say("You\u2019re on the list");
      label.innerHTML = '<span class="pyn-vh">Join</span><svg class="pyn-ico" aria-hidden="true"><use href="#i-check"/></svg>';
    });
    check();
  }

  /* ---------- Follow the store ---------- */
  if (Store) {
    Store.on("saved", function () { refreshCounts(); renderSaved(); });
    Store.on("bag", function () { refreshCounts(); renderBag(); });
    Store.on("offers", renderBag);
    Store.on("size", renderSaved);
    refreshCounts(); renderSaved(); renderBag();
  }
  doc.addEventListener("pyn:sheet", function (e) {
    if (!e.detail.open) return;
    if (e.detail.name === "search" && sInput) { sInput.value = ""; search(); }
    if (e.detail.name === "saved") renderSaved();
    if (e.detail.name === "bag") { out = null; renderBag(); }
  });
})();
