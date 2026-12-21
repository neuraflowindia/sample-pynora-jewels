/* Pynora store · the header, the sheets, the Ask Divi button and the footer's email field (chunk 23 §8, §10 Sheets).
   window.PynSheets: open(name, opener) / close() / current(); names "menu", "search", "saved", "bag", "tryon".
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
  function thumb(p, size) {
    return '<span class="pyn-thumb"><img src="assets/pyn-' + esc(p.img) + '-120.webp" width="' + size + '" height="' + Math.round(size * 1.25) +
      '" alt="" loading="lazy" decoding="async"></span>';
  }
  window.PynUtil = { esc: esc, waUrl: waUrl, pieceLink: pieceLink, thumb: thumb };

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

  /* ---------- Search: live results from the pieces ---------- */
  var sInput = $("[data-search-input]"), sList = $("[data-search-results]"), sNone = $("[data-search-none]");
  function norm(s) { return String(s || "").toLowerCase().replace(/&/g, " and ").normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function searchHref(q) { return "search.html?q=" + encodeURIComponent(String(q).trim()); }
  function search() {
    if (!Store || !sInput) return;
    var q = norm(sInput.value).trim(), words = q ? q.split(/\s+/) : [];
    if (!words.length) { sList.innerHTML = ""; sNone.hidden = true; return; }
    var hits = Store.pieces.filter(function (p) {
      var hay = norm([p.name, p.kind, (p.collections || []).join(" ").replace(/-/g, " "), (p.stones || []).join(" "), (p.functions || []).join(" "),
        p.madeToOrder ? "made to order" : "", p.gift ? "gift" : ""].join(" "));
      return words.every(function (w) { return hay.indexOf(w) !== -1; });
    });
    /* chunk 24: four pieces here, then a row that opens the search page with every result */
    sList.innerHTML = hits.slice(0, 4).map(function (p) {
      return '<li><a class="pyn-prow" href="' + esc(p.url) + '">' + thumb(p, 56) +
        '<span class="pyn-prow__info"><span class="pyn-prow__name">' + esc(p.name) + '</span><span class="pyn-price">' + Store.price(p.price) + "</span></span></a></li>";
    }).join("") + (hits.length > 4 ? '<li><a class="pyn-link pyn-prow__all" href="' + searchHref(sInput.value) + '">See all ' + hits.length +
      ' results<svg class="pyn-ico" aria-hidden="true"><use href="#i-arrow"/></svg></a></li>' : "");
    sNone.hidden = hits.length > 0;
  }
  if (sInput) {
    sInput.addEventListener("input", search);
    sInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && sInput.value.trim()) { e.preventDefault(); window.location.href = searchHref(sInput.value); }
    });
  }

  /* ---------- Saved ---------- */
  var savedList = $("[data-saved-list]"), savedEmpty = $("[data-saved-empty]"), savedFoot = $("[data-saved-foot]");
  var savedWa = $("[data-saved-wa]"), copyBtn = $("[data-saved-copy]"), copyLabel = $("[data-copy-label]");
  function savedLines() {
    return Store.saved().map(Store.get).filter(Boolean).map(function (p) { return p.name + " · " + Store.price(p.price) + " · " + pieceLink(p); });
  }
  function renderSaved() {
    if (!Store || !savedList) return;
    var pieces = Store.saved().map(Store.get).filter(Boolean);
    savedList.innerHTML = pieces.map(function (p) {
      return '<li class="pyn-prow" data-id="' + esc(p.id) + '"><a href="' + esc(p.url) + '" tabindex="-1" aria-hidden="true">' + thumb(p, 64) + '</a>' +
        '<span class="pyn-prow__info"><a class="pyn-prow__name" href="' + esc(p.url) + '">' + esc(p.name) + '</a><span class="pyn-price">' + Store.price(p.price) + "</span></span>" +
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
  var bagList = $("[data-bag-list]"), bagEmpty = $("[data-bag-empty]"), bagFoot = $("[data-bag-foot]"), bagSub = $("[data-bag-subtotal]"), gift = $("[data-giftnote]");
  var ICON_MINUS = '<svg class="pyn-ico" aria-hidden="true"><use href="#i-minus"/></svg>', ICON_PLUS = '<svg class="pyn-ico" aria-hidden="true"><use href="#i-plus"/></svg>';
  function bagRow(l) {
    var p = Store.get(l.id);
    return '<li class="pyn-prow" data-id="' + esc(p.id) + '"><a href="' + esc(p.url) + '" tabindex="-1" aria-hidden="true">' + thumb(p, 64) + '</a>' +
      '<span class="pyn-prow__info"><a class="pyn-prow__name" href="' + esc(p.url) + '">' + esc(p.name) + '</a><span class="pyn-price" data-line-price></span>' +
      '<span class="pyn-qty"><button type="button" data-qty="-1" aria-label="One less ' + esc(p.name) + '">' + ICON_MINUS + '</button><output data-qty-n aria-live="polite"></output>' +
      '<button type="button" data-qty="1" aria-label="One more ' + esc(p.name) + '">' + ICON_PLUS + "</button></span></span>" +
      '<button class="pyn-iconbtn" type="button" data-bag-remove="' + esc(p.id) + '" aria-label="Remove ' + esc(p.name) + '"><svg class="pyn-ico" aria-hidden="true"><use href="#i-x"/></svg></button></li>';
  }
  function renderBag() {
    if (!Store || !bagList) return;
    var lines = Store.bag(), ids = lines.map(function (l) { return l.id; }).join("|");
    if (bagList.getAttribute("data-ids") !== ids) { bagList.innerHTML = lines.map(bagRow).join(""); bagList.setAttribute("data-ids", ids); }
    lines.forEach(function (l) {
      var row = bagList.querySelector('[data-id="' + l.id + '"]'), p = Store.get(l.id); if (!row) return;
      row.querySelector("[data-line-price]").textContent = Store.price(p.price * l.qty);
      row.querySelector("[data-qty-n]").textContent = l.qty;
      var minus = row.querySelector('[data-qty="-1"]'), plus = row.querySelector('[data-qty="1"]');
      minus.setAttribute("aria-disabled", l.qty <= 1 ? "true" : "false");
      plus.setAttribute("aria-disabled", l.qty >= 9 ? "true" : "false");
    });
    var empty = lines.length === 0;
    bagEmpty.hidden = !empty; bagFoot.hidden = empty; if (gift) gift.hidden = empty;
    if (bagSub) bagSub.textContent = Store.price(Store.subtotal());
  }
  if (bagList) bagList.addEventListener("click", function (e) {
    var q = e.target.closest("[data-qty]");
    if (q) {
      if (q.getAttribute("aria-disabled") === "true") return;
      var id = q.closest("[data-id]").getAttribute("data-id"), line = Store.bag().filter(function (l) { return l.id === id; })[0];
      if (line) Store.setQty(id, line.qty + Number(q.getAttribute("data-qty")));
      return;
    }
    var r = e.target.closest("[data-bag-remove]");
    if (r) {
      var rows = $$("[data-bag-remove]", bagList), i = rows.indexOf(r);
      Store.remove(r.getAttribute("data-bag-remove"));
      var left = $$("[data-bag-remove]", bagList);
      var next = left[Math.min(i, left.length - 1)] || $("[data-close-sheet]", sheets.bag);
      if (next) next.focus({ preventScroll: true });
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
    var check = function () {
      var ok = valid();
      form.classList.toggle("is-valid", ok);
      btn.setAttribute("aria-disabled", ok ? "false" : "true");
      if (ok || !input.value.trim()) input.removeAttribute("aria-invalid");
      else if (touched) input.setAttribute("aria-invalid", "true");
    };
    input.addEventListener("input", check);
    input.addEventListener("blur", function () { if (input.value.trim()) { touched = true; check(); } });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (form.classList.contains("is-done")) return;
      if (!valid()) { touched = true; input.setAttribute("aria-invalid", "true"); input.focus(); return; }
      form.classList.add("is-done");
      input.setAttribute("readonly", "");
      btn.setAttribute("aria-disabled", "true");
      label.innerHTML = '<span class="pyn-vh">Join</span><svg class="pyn-ico" aria-hidden="true"><use href="#i-check"/></svg>';
    });
    check();
  }

  /* ---------- Follow the store ---------- */
  if (Store) {
    Store.on("saved", function () { refreshCounts(); renderSaved(); });
    Store.on("bag", function () { refreshCounts(); renderBag(); });
    refreshCounts(); renderSaved(); renderBag();
  }
  doc.addEventListener("pyn:sheet", function (e) {
    if (!e.detail.open) return;
    if (e.detail.name === "search" && sInput) { sInput.value = ""; search(); }
    if (e.detail.name === "saved") renderSaved();
    if (e.detail.name === "bag") renderBag();
  });
})();
