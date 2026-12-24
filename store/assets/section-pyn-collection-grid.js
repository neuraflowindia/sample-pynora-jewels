/* Section · the pieces of a category, and the search results (chunk 24 §5.3–5.8, §6, §9).
   - The build writes the first 24 cards into the page; this script takes them over (same markup: PynCards.card).
   - Filters (Price · Stone · Function · Collection or Kind; only values the page's pieces have, a group
     with one value is not shown) apply at once. Each choice shows how many pieces it would leave; a choice that would
     leave none is dimmed. Chosen values show as pills above the grid with Clear all. Filters, sort and how many are
     shown live in the address, so a filtered page can be shared on WhatsApp.
   - Laptops: a group's choices open under its chip (one at a time; Escape or a click outside closes them).
     Phones: the Filter pill opens a bottom sheet (shared sheets, pyn-header.js); its button says "Show N pieces".
   - Motion (one family): leaving cards fade and shrink to .96 (160 ms), the rest glide to their new places (360 ms,
     travel easing), arriving cards land (420 ms); Show more lands the next cards 60 ms apart and the page keeps its
     place. Under the device's reduced-motion setting everything changes at once.
   - The interlude stays after the eighth card (or after the last when a page has fewer than 12), and steps aside while
     any filter is on.
   - Search (search.html?q=): the same grid for what PynCards.search finds, the most fitting first; the title says what was
     found; filters only above 12 results. Under four pieces, the rest of their kind stands beside them (below on phones, where an odd last card lies on its side). A page that answers her
     question stands under the pieces, or above them when it is what she asked for ("ring size"). Nothing at all: "Ask Divi
     on WhatsApp" with her words typed. That page, a page that only answers, and the page before she types end with four pieces
     to start with (of the kind she named, where she named one); an answer also carries "Ask Divi" with her question typed.
   - The category template (data-template, chunk 24b S3): the rich card; the six place tiles above the bar open the
     grid at that place (and close it again); the bar holds the place chips (laptops from 1440 px; below that a "Worn
     on" chip), Stone, Function (only values with three or more pieces) and Price; the three moments (the look, Divi's
     note, the try-on) sit at their places for 5, 4, 3 or 2 columns, are placed again when the columns change, and
     step aside under a filter or another sort; the look's dots open small cards; on phones a sideways swipe on a
     card's picture moves between the piece and the worn picture. */
(function () {
  "use strict";
  var sec = document.querySelector(".pyn-cgrid");
  var C = window.PynCards, Store = window.PynStore;
  if (!sec || !C || !Store) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var F = window.PynFrame, M = window.PynMotion;
  function $(s, r) { return (r || sec).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || sec).querySelectorAll(s)); }
  var EASE = "cubic-bezier(.22, .61, .36, 1)", TRAVEL = "cubic-bezier(.65, 0, .35, 1)";

  var type = sec.getAttribute("data-type"), handle = sec.getAttribute("data-list");
  var isSearch = type === "search";
  var grid = $("[data-grid]"), countEl = $("[data-count]"), filtersEl = $("[data-filters]"), picked = $("[data-picked]");
  var moreWrap = $("[data-more-wrap]"), moreBtn = $("[data-more]"), none = $("[data-none]"), sortSel = $("[data-sort]");
  var sheet = document.querySelector("[data-sheet='filters']"), sheetGroups = sheet && $("[data-fsheet-groups]", sheet);
  var showBtn = sheet && $("[data-show]", sheet), filterN = $("[data-filter-n]");
  var interEl = $("[data-inter]");
  var tpl = sec.hasAttribute("data-template");
  var WA = Store.whatsapp ? function (t) { return "https://wa.me/" + Store.whatsapp + "?text=" + encodeURIComponent(t); } : null;
  var moments = {}, placeTiles = $$("[data-place]");
  if (tpl) $$("[data-moment]", grid).forEach(function (m) { moments[m.getAttribute("data-moment")] = m; });
  /* where the moments sit, by columns: [moment, number of cards before it] (no empty cells; README "The category template") */
  var SPOTS = { 5: [["look", 5], ["note", 13], ["tryon", 18]], 4: [["look", 4], ["note", 10], ["tryon", 10]],
    3: [["look", 3], ["note", 9], ["tryon", 12]], 2: [["look", 2], ["note", 8], ["tryon", 14]] };
  function cols() { return parseInt(getComputedStyle(grid).getPropertyValue("--cols"), 10) || 4; }

  var state = C.read(window.location.search);
  var base, found = null;
  if (isSearch) {
    found = C.search(state.q, Store.pieces);
    if (!found.q) { state.q = ""; document.documentElement.classList.remove("has-query"); }   /* one letter is not a search yet: the ways in stay */
    base = C.lead(found.pieces, found.pieces.map(function (p) { return p.id; }));   /* the most fitting first */
  } else {
    base = C.lead(C.inList({ type: type, handle: handle }, Store.pieces), (sec.getAttribute("data-lead") || "").split(",").filter(Boolean));
  }
  /* the template's Function filter offers only the functions with three pieces or more */
  function opts(g) {
    var o = C.options(base, g);
    if (tpl && g === "fn") o = o.filter(function (x) { return base.filter(function (p) { return C.valuesOf(p, "fn").indexOf(x.v) !== -1; }).length >= 3; });
    return o;
  }
  var few = !tpl && !isSearch && base.length <= 12;   /* a short shelf is read at a glance: only Price and Stone (and what the address asks for) */
  var groups = C.groups(isSearch ? null : { type: type }).filter(function (g) { return opts(g).length > 1 && (!(few || isSearch) || g === "price" || g === "stone" || (isSearch && (g === "kind" || g === "fn")) || state[g].length > 0); });
  if (tpl) groups.sort(function (a, b) { var o = ["place", "stone", "fn", "price"]; return (o.indexOf(a) + 1 || 9) - (o.indexOf(b) + 1 || 9); });
  var canFilter = (!isSearch || base.length > 12) && groups.length > 0;
  /* Values in the address that this page cannot show are dropped */
  C.KEYS.forEach(function (g) {
    if (groups.indexOf(g) === -1) { state[g] = []; return; }
    var have = opts(g).map(function (o) { return o.v; });
    state[g] = state[g].filter(function (v) { return have.indexOf(v) !== -1; });
  });
  if (!canFilter) sec.classList.add("is-quiet");
  if (isSearch && !canFilter && base.length < 4) sec.classList.add("is-bare");

  /* ---------- Cards: the build's own, then made here as needed ---------- */
  var els = {};
  $$(".pyn-card[data-id]", grid).forEach(function (li) { els[li.getAttribute("data-id")] = li; });
  /* One rule for what is found: hers above (C.search). In Shopify the page comes with what Shopify found, which also reads the
     descriptions ("a", "in" and "to" stand in most of them): where nothing is found, those cards leave with the heading's word. */
  if (isSearch && !base.length) grid.textContent = "";
  function el(p) {
    if (!els[p.id]) {
      var t = document.createElement("template");
      t.innerHTML = C.card(p, { wa: WA, hideNew: type === "new", from: isSearch ? "" : handle });
      els[p.id] = t.content.firstElementChild;
    }
    return els[p.id];
  }
  function sync(li) {
    var b = li.querySelector("[data-save]");
    if (b) b.setAttribute("aria-pressed", Store.isSaved(b.getAttribute("data-save")) ? "true" : "false");
  }

  /* ---------- Filter controls ---------- */
  var caret = '<svg class="pyn-ico" aria-hidden="true"><use href="#i-down"/></svg>';
  function optButtons(g) {
    return opts(g).map(function (o) {
      return '<button class="pyn-chip pyn-opt" type="button" aria-pressed="false" data-g="' + g + '" data-v="' + C.esc(o.v) + '">' +
        (o.gem ? '<i class="pyn-gem" style="--gem:' + o.gem + '" aria-hidden="true"></i>' : "") + C.esc(o.label) +
        ' <span class="pyn-opt__n"></span></button>';
    }).join("");
  }
  if (canFilter && filtersEl) {
    filtersEl.innerHTML = (tpl && groups.indexOf("place") !== -1 ? '<div class="pyn-fplaces" role="group" aria-label="' + C.GROUP_NAMES.place + '">' + optButtons("place") + "</div>" : "") +
      groups.map(function (g) {
      return '<div class="pyn-fgroup"><button class="pyn-chip pyn-fchip" type="button" aria-expanded="false" aria-controls="pop-' + g + '" data-open="' + g + '">' +
        C.GROUP_NAMES[g] + '<span class="pyn-fchip__n" data-n="' + g + '"></span>' + caret + "</button>" +
        '<div class="pyn-pop" id="pop-' + g + '" role="group" aria-label="' + C.GROUP_NAMES[g] + '" hidden>' + optButtons(g) + "</div></div>";
    }).join("").replace('<div class="pyn-fgroup"><button class="pyn-chip pyn-fchip" type="button" aria-expanded="false" aria-controls="pop-place"', '<div class="pyn-fgroup pyn-fgroup--place"><button class="pyn-chip pyn-fchip" type="button" aria-expanded="false" aria-controls="pop-place"');
  }
  if (canFilter && sheetGroups) {
    sheetGroups.innerHTML = groups.map(function (g) {
      return '<div class="pyn-fsheet__group" role="group" aria-labelledby="fs-' + g + '"><h3 id="fs-' + g + '">' + C.GROUP_NAMES[g] + '</h3><div class="pyn-chips">' + optButtons(g) + "</div></div>";
    }).join("");
  }
  if (sortSel) sortSel.value = state.sort;
  if (base.length < 4 && sortSel) sortSel.closest(".pyn-sort").hidden = true;   /* three pieces need no sorting */

  function countFor(g, v) {
    var n = 0;
    base.forEach(function (p) { if (C.passes(p, state, g) && C.valuesOf(p, g).indexOf(v) !== -1) n++; });
    return n;
  }
  function words(n) { return n + (n === 1 ? " piece" : " pieces"); }

  function refreshControls(n) {
    $$(".pyn-opt", sec).concat(sheet ? $$(".pyn-opt", sheet) : []).forEach(function (b) {
      var g = b.getAttribute("data-g"), v = b.getAttribute("data-v"), on = state[g].indexOf(v) !== -1, k = countFor(g, v);
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.querySelector(".pyn-opt__n").textContent = k;
      if (!on && !k) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled");
    });
    groups.forEach(function (g) {
      var span = $('[data-n="' + g + '"]'), k = state[g].length;
      if (span) { span.textContent = k || ""; span.parentNode.classList.toggle("is-on", k > 0); }
    });
    placeTiles.forEach(function (b) { b.setAttribute("aria-pressed", state.place.length === 1 && state.place[0] === b.getAttribute("data-place") ? "true" : "false"); });
    var all = C.active(state);
    sec.classList.toggle("is-filtered", all > 0);
    if (filterN) filterN.textContent = all ? String(all) : "";
    if (showBtn) showBtn.textContent = n ? "Show " + words(n) : "No pieces match";
    /* the chosen values, removable */
    if (picked) {
      var html = "";
      C.KEYS.forEach(function (g) {
        state[g].forEach(function (v) {
          var label = C.LABELS[g][v];
          html += '<button class="pyn-pick" type="button" data-g="' + g + '" data-v="' + C.esc(v) + '" aria-label="Remove ' + C.esc(label) + '">' + C.esc(label) +
            '<svg class="pyn-ico" aria-hidden="true"><use href="#i-x"/></svg></button>';
        });
      });
      if (html) html += '<button class="pyn-link pyn-linkbtn" type="button" data-clear>Clear all</button>';
      picked.innerHTML = html;
      picked.hidden = !html;
    }
  }

  /* ---------- Rendering, with the glide ---------- */
  var busy = null;
  function docRect(node) { var r = node.getBoundingClientRect(); return { x: r.left + window.scrollX, y: r.top + window.scrollY }; }
  function update(how) {
    var res = C.apply(base, state), n = res.length;
    var shown = res.slice(0, state.n).map(el);
    if (tpl) {
      var withMoments = !C.active(state) && state.sort === "featured";
      if (withMoments) (SPOTS[cols()] || SPOTS[4]).slice().reverse().forEach(function (m) {
        if (moments[m[0]] && m[1] <= shown.length) shown.splice(m[1], 0, moments[m[0]]);
      });
      grid.classList.toggle("is-plain", !withMoments);
    } else if (interEl && !C.active(state) && n) shown.splice(n >= 12 ? Math.min(8, shown.length) : shown.length, 0, interEl);
    var animate = (how === "anim" || how === "more") && !reduce;

    var before = Array.prototype.slice.call(grid.children), first = new Map();
    if (animate) before.forEach(function (c) { first.set(c, docRect(c)); });
    var leaving = before.filter(function (c) { return shown.indexOf(c) === -1; });

    function place() {
      busy = null;
      var frag = document.createDocumentFragment();
      shown.forEach(function (c) { sync(c); frag.appendChild(c); });
      leaving.forEach(function (c) { c.style.opacity = ""; c.style.scale = ""; });
      grid.textContent = "";
      grid.appendChild(frag);
      if (F) F.watch(grid);
      if (how === "first" && M && M.arrivals) {
        /* a shared, filtered link: deal its cards in like the build's own */
        shown.forEach(function (c, i) {
          if (c.hasAttribute("data-arrive") || c === interEl || c.hasAttribute("data-moment")) return;
          c.setAttribute("data-arrive", "reveal");
          c.style.setProperty("--d", (i % cols()) * 40 + "ms");
        });
        M.arrivals(grid);
      }
      if (!animate) return;
      var k = 0;
      shown.forEach(function (c) {
        var f = first.get(c);
        if (f && leaving.indexOf(c) === -1) {
          var l = docRect(c), dx = f.x - l.x, dy = f.y - l.y;
          if (Math.abs(dx) > 1 || Math.abs(dy) > 1) c.animate([{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "none" }], { duration: 360, easing: TRAVEL });
        } else if (!f) {
          finished(c);
          c.animate([{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }],
            { duration: 420, easing: EASE, delay: Math.min(k++, 12) * (how === "more" ? 60 : 40), fill: "backwards" });
        }
      });
    }
    if (busy) { busy.forEach(function (a) { try { a.cancel(); } catch (e) {} }); busy = null; }
    if (animate && leaving.length && how !== "more") {
      var anims = leaving.map(function (c) { return c.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.96)" }], { duration: 160, easing: "ease-in", fill: "forwards" }); });
      busy = anims;
      var done = false, go = function () { if (done) return; done = true; anims.forEach(function (a) { try { a.cancel(); } catch (e) {} }); place(); };
      Promise.all(anims.map(function (a) { return a.finished; })).then(go, go);
      setTimeout(go, 260);
    } else {
      place();
    }

    countEl.textContent = words(n);
    none.hidden = n > 0 || isSearch && !base.length;
    var left = n - state.n;
    moreWrap.hidden = left <= 0;
    if (left > 0) moreBtn.textContent = "Show " + Math.min(C.PAGE, left) + " more";
    refreshControls(n);
    if (how !== "first" && how !== "cols" && how !== "back") record();
  }
  /* The address follows the filters, the sort and Show more in place. A place tile or a page's own tool (the tray on Shop
     all, the weights on Earrings: they press the filters for her) is a step instead: the first one that narrows the shelf
     adds an entry, so Back returns to the opening shelf, where she was, before it leaves the page. */
  var tool = false, stepped = false, sheetOpen = false;
  function address() { var q = C.write(state); return window.location.pathname + (q ? "?" + q : "") + window.location.hash; }
  function record() {
    if (sheetOpen) return;                                   /* the sheet's own entry goes when it closes; see popstate */
    try {
      if (tool && !stepped && C.active(state)) {
        history.replaceState(Object.assign({}, history.state, { pynY: window.scrollY }), "");
        history.pushState({ pynTool: true }, "", address()); stepped = true;
      } else history.replaceState(history.state, "", address());
    } catch (e) {}
  }
  document.addEventListener("pyn:sheet", function (e) { if (e.detail.open) sheetOpen = true; });
  window.addEventListener("popstate", function (e) {
    if (sheetOpen) {                                          /* a sheet closed: the shelf stays as she left it, and the address says so */
      sheetOpen = false;
      try { history.replaceState(history.state, "", address()); } catch (x) {}
      return;
    }
    var was = C.read(window.location.search), q = C.write(was);
    if (q === C.write(state)) return;                         /* a step to a part of the page */
    C.KEYS.forEach(function (g) { state[g] = was[g].filter(function () { return groups.indexOf(g) !== -1; }); });
    state.sort = was.sort; state.n = was.n;
    if (sortSel) sortSel.value = state.sort;
    stepped = !!(e.state && e.state.pynTool);
    update("back");
    document.dispatchEvent(new CustomEvent("pyn:shelf", { detail: { state: state } }));
    if (e.state && e.state.pynY != null) window.scrollTo(0, e.state.pynY);
  });
  /* A card made here plays no arrival of its own */
  function finished(c) { if (c.hasAttribute("data-arrive")) { c.classList.remove("is-in"); c.classList.add("is-done"); } }

  /* After a filter or a sort, the first results are in view (under the sticky toolbar), never a jump below them */
  function toTop() {
    var top = sec.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(sec).getPropertyValue("--tools-top")) || 64);
    if (window.scrollY > top + 4) window.scrollTo({ top: top, behavior: reduce ? "auto" : "smooth" });
  }
  function changed() { state.n = C.PAGE; update("anim"); toTop(); }
  /* a place tile: the grid opens at that place, with the bar held under the header */
  function toBar() {
    var top = $(".pyn-cgrid__in").getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(sec).getPropertyValue("--tools-top")) || 64) - $(".pyn-tools").offsetHeight;
    window.scrollTo({ top: top, behavior: reduce ? "auto" : "smooth" });
  }

  /* ---------- Popovers (laptops) ---------- */
  var openPop = null;
  function closePop(focus) {
    if (!openPop) return;
    var btn = openPop.btn;
    openPop.pop.hidden = true; openPop.pop.classList.remove("is-opening");
    btn.setAttribute("aria-expanded", "false");
    openPop = null;
    if (focus) btn.focus();
  }
  function togglePop(btn) {
    var pop = document.getElementById(btn.getAttribute("aria-controls"));
    if (openPop && openPop.pop === pop) { closePop(false); return; }
    closePop(false);
    pop.hidden = false; pop.classList.remove("is-end");
    var r = pop.getBoundingClientRect();
    if (r.right > window.innerWidth - 16) pop.classList.add("is-end");
    if (!reduce) { pop.classList.remove("is-opening"); void pop.offsetWidth; pop.classList.add("is-opening"); }
    btn.setAttribute("aria-expanded", "true");
    openPop = { pop: pop, btn: btn };
  }
  document.addEventListener("pointerdown", function (e) {
    if (openPop && !e.target.closest(".pyn-fgroup")) closePop(false);
    if (openSpot && !e.target.closest(".pyn-clook__pic")) closeSpot(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && openPop) { e.preventDefault(); closePop(true); }
    else if (e.key === "Escape" && openSpot) { e.preventDefault(); closeSpot(true); }
  });

  /* ---------- The look's dots (template) ---------- */
  var openSpot = null;
  function closeSpot(focus) {
    if (!openSpot) return;
    openSpot.setAttribute("aria-expanded", "false");
    document.getElementById(openSpot.getAttribute("aria-controls")).hidden = true;
    if (focus) openSpot.focus();
    openSpot = null;
  }
  window.addEventListener("resize", function () { if (openPop && window.innerWidth < 900) closePop(false); });

  /* ---------- Every control, by delegation (the toolbar, the pills, the sheet) ---------- */
  function onClick(e) {
    var t = e.target;
    tool = !e.isTrusted || !!t.closest("[data-place]");
    var tile = t.closest("[data-place]");
    if (tile) {
      var pv = tile.getAttribute("data-place");
      state.place = state.place.length === 1 && state.place[0] === pv ? [] : [pv];
      state.n = C.PAGE; update("anim"); toBar(); return;
    }
    var spot = t.closest("[data-spot]");
    if (spot) {
      var was = openSpot === spot;
      closeSpot(false);
      if (!was) { spot.setAttribute("aria-expanded", "true"); document.getElementById(spot.getAttribute("aria-controls")).hidden = false; openSpot = spot; }
      return;
    }
    var opener = t.closest("[data-open]");
    if (opener) { togglePop(opener); return; }
    var opt = t.closest(".pyn-opt");
    if (opt) {
      if (opt.getAttribute("aria-disabled") === "true") return;
      var g = opt.getAttribute("data-g"), v = opt.getAttribute("data-v"), i = state[g].indexOf(v);
      if (i === -1) state[g].push(v); else state[g].splice(i, 1);
      changed(); return;
    }
    var pick = t.closest(".pyn-pick");
    if (pick) {
      var pg = pick.getAttribute("data-g"); state[pg] = state[pg].filter(function (x) { return x !== pick.getAttribute("data-v"); });
      var next = pick.nextElementSibling && pick.nextElementSibling.classList.contains("pyn-pick") ? pick.nextElementSibling : null;
      var nextKey = next && (next.getAttribute("data-g") + "|" + next.getAttribute("data-v"));
      changed();
      /* keep the keyboard in the row of pills */
      var again = nextKey && picked.querySelector('[data-g="' + nextKey.split("|")[0] + '"][data-v="' + nextKey.split("|")[1] + '"]');
      var target = again || picked.querySelector(".pyn-pick") || (canFilter && filtersEl && filtersEl.querySelector("button"));
      if (target) target.focus();
      return;
    }
    if (t.closest("[data-clear]")) {
      C.KEYS.forEach(function (k) { state[k] = []; });
      var fromSheet = sheet && sheet.contains(t);
      changed();
      if (!fromSheet && canFilter && filtersEl.querySelector("button")) filtersEl.querySelector("button").focus();
      return;
    }
    if (t.closest("[data-more]")) {
      var had = state.n;
      state.n += C.PAGE; update("more");
      if (moreWrap.hidden) { var firstNew = C.apply(base, state)[had]; if (firstNew && els[firstNew.id]) els[firstNew.id].querySelector("a").focus({ preventScroll: true }); }
    }
  }
  sec.addEventListener("click", onClick);
  if (sheet) sheet.addEventListener("click", onClick);
  if (sortSel) sortSel.addEventListener("change", function () { state.sort = sortSel.value; changed(); });

  /* Hearts on cards made here follow the saved list */
  Store.on("saved", function () { Object.keys(els).forEach(function (id) { if (!els[id].isConnected) sync(els[id]); }); });

  /* ---------- Search: the title says what was found; the pieces, then the rest of their kind, then what answers it in words ---------- */
  if (isSearch) {
    var pagesFound = window.PynPages && state.q ? window.PynPages.find(state.q, base.length > 0).slice(0, 4) : [];
    var title = document.querySelector("[data-found]"), qInput = document.querySelector("[data-q]"), ways = document.querySelector("[data-ways]");
    var readEl = $("[data-read]"), restEl = $("[data-rest]"), nohit = $("[data-nohit]");
    if (qInput && state.q) qInput.value = state.q;
    if (state.q) {
      title.textContent = C.heading(found, pagesFound.length);
      document.title = title.textContent + " \u00b7 Pynora Jewels & Decor";
      if (ways) ways.hidden = true;
      /* she asks for a diamond, for gold, for the real thing: what it is made of, before the first card */
      var made = document.querySelector("[data-true]"), madeOf = window.PynPages ? window.PynPages.truth(found, pagesFound) : "";
      if (made && madeOf) { made.innerHTML = madeOf; made.hidden = false; }
    }
    /* a page that is the very answer ("red lehenga") stands above the cards as one short row; the rest is read after them */
    var leads = $("[data-lead-page]");
    if (leads && base.length && !found.info && pagesFound.length && pagesFound[0].lead && !(madeOf && /^help-questions/.test(pagesFound[0].href))) {
      leads.innerHTML = window.PynPages.card(pagesFound.shift()); leads.hidden = false;
    }
    if (pagesFound.length) {
      readEl.hidden = false;
      $("[data-read-list]").innerHTML = pagesFound.map(window.PynPages.card).join("") + (base.length ? "" :
        '<li><a class="pyn-read pyn-read--ask" href="' + C.esc(WA(found.none && !found.info ? "Hi Divi, I'm looking for \u201c" + state.q + "\u201d." : "Hi Divi, a question about \u201c" + state.q + "\u201d: ")) + '" target="_blank" rel="noopener"><span class="pyn-read__seal" aria-hidden="true"><svg class="pyn-ico pyn-ico--fill"><use href="#i-wa"/></svg></span>' +
        '<span class="pyn-read__words"><span class="pyn-read__name">Ask Divi</span><span class="pyn-read__line">On WhatsApp</span></span><svg class="pyn-ico" aria-hidden="true"><use href="#i-arrow"/></svg></a></li>');
      if (found.info || !base.length) { readEl.classList.add("is-first"); sec.insertBefore(readEl, $(".pyn-tools")); }
    }
    if (found.more) {
      restEl.hidden = false; sec.classList.add("has-rest"); sec.style.setProperty("--n", base.length); sec.setAttribute("data-n", base.length);
      $("[data-rest-t]").textContent = found.more.label;
      $("[data-rest-list]").innerHTML = found.more.pieces.map(function (p) { return C.card(p, { wa: WA }); }).join("");
      $$(".pyn-card", restEl).forEach(sync);
      if (F) F.watch(restEl);
    }
    if (!base.length) {
      sec.classList.add("is-nohit");
      var askBtn = $("[data-nohit-wa]");
      askBtn.hidden = !state.q || pagesFound.length > 0;
      if (!askBtn.hidden) askBtn.href = WA("Hi Divi, I'm looking for \u201c" + state.q + "\u201d.");
      if (found.about) $("[data-start-t]").textContent = found.about.label;
      nohit.hidden = false;
      $("[data-loved]").innerHTML = (found.about ? found.about.pieces : C.starters(Store.pieces)).map(function (p) { return C.card(p, { wa: WA }); }).join("");
      if (F) F.watch(nohit);
      $$(".pyn-card", nohit).forEach(sync);
      moreWrap.hidden = true;
      return;
    }
  }

  /* ---------- The filter bar near or held under the header: the header's hanging garland steps aside (CSS),
     from about the garland's own depth (36 px) before the bar reaches the header ---------- */
  var tools = $(".pyn-tools");
  if (tools && "IntersectionObserver" in window) {
    var mark = document.createElement("div"), tt = parseFloat(getComputedStyle(sec).getPropertyValue("--tools-top")) || 64;
    mark.setAttribute("aria-hidden", "true"); mark.style.cssText = "height:1px;margin-bottom:-1px";
    tools.parentNode.insertBefore(mark, tools);
    new IntersectionObserver(function (es) {
      var e = es[es.length - 1];
      document.documentElement.classList.toggle("is-tools-stuck", !e.isIntersecting && e.boundingClientRect.top < tt + 40);
    }, { rootMargin: "-" + (tt + 36) + "px 0px 99999px 0px" }).observe(mark);   /* everything below the line counts as "not yet", so a jump past the bar is noticed too */
  }

  /* ---------- Phones: the swipe on a card ---------- */
  /* phones: a sideways swipe on a card's picture moves between the piece and the worn picture */
  var sx = 0, sy = 0, sCard = null;
  sec.addEventListener("touchstart", function (e) {
    var pic = e.target.closest(".pyn-ccard[data-second] .pn-pic");
    sCard = pic ? pic.closest(".pyn-ccard") : null;
    if (sCard) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }
  }, { passive: true });
  sec.addEventListener("touchend", function (e) {
    if (!sCard) return;
    var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      sCard.classList.toggle("is-second", dx < 0);
      var c = sCard; c.setAttribute("data-swiped", "");
      setTimeout(function () { c.removeAttribute("data-swiped"); }, 400);
    }
    sCard = null;
  }, { passive: true });
  /* a swipe is not a tap: the link does not open */
  sec.addEventListener("click", function (e) {
    var c = e.target.closest(".pyn-ccard[data-swiped]");
    if (c && e.target.closest(".pyn-card__link")) { e.preventDefault(); c.removeAttribute("data-swiped"); }
  }, true);

  /* ---------- The template's living parts ---------- */
  if (tpl) {
    /* the dori draws itself and the six tiles drop onto it */
    var dori = $("[data-dori]");
    if (dori && M && M.onArrive) M.onArrive(dori, function (o) { dori.classList.add(o.instant ? "is-done" : "is-in"); });
    else if (dori) dori.classList.add("is-done");
    /* leaving (fit review 2): as the shop scrolls up, the tiles lift away one after another (scroll-tied, laptops) */
    if (dori && !reduce) {
      var dt = false, topLine = (parseFloat(getComputedStyle(sec).getPropertyValue("--tools-top")) || 64) + 70;
      var lift = function () {
        dt = false;
        if (window.innerWidth < 900) { dori.style.removeProperty("--out"); dori.classList.remove("is-lifted"); return; }
        var r = dori.getBoundingClientRect(), from = window.innerHeight * 0.42;
        var out = Math.max(0, Math.min(1, (from - r.bottom) / Math.max(1, from - topLine)));
        dori.style.setProperty("--out", out.toFixed(3));
        dori.classList.toggle("is-lifted", out > 0.6);
      };
      window.addEventListener("scroll", function () { if (!dt) { dt = true; requestAnimationFrame(lift); } }, { passive: true });
      window.addEventListener("resize", lift);
      lift();
    }
    /* each moment plays once as it arrives; its slow loop (the look's drift, the note's sheen) runs only in view */
    Object.keys(moments).forEach(function (k) {
      var m = moments[k];
      if (M && M.onArrive) M.onArrive(m, function (o) { m.classList.add(o.instant ? "is-done" : "is-in"); });
      else m.classList.add("is-done");
    });
    if ("IntersectionObserver" in window && !reduce) {
      var mio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { e.target.classList.toggle("is-live", e.isIntersecting && !document.hidden); });
      });
      Object.keys(moments).forEach(function (k) { mio.observe(moments[k]); });
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) Object.keys(moments).forEach(function (k) { moments[k].classList.remove("is-live"); });
      });
    }
    /* the moments move when the number of columns changes */
    var lastCols = cols(), rt = 0;
    window.addEventListener("resize", function () {
      clearTimeout(rt);
      rt = setTimeout(function () { var c = cols(); if (c !== lastCols) { lastCols = c; update("cols"); } }, 150);
    });
  }

  /* ---------- Start: take over the build's cards, or draw the address's own view ---------- */
  var plain = !C.active(state) && state.sort === "featured" && state.n === C.PAGE && !isSearch;
  if (plain && tpl && cols() !== 5) { update("cols"); }
  else if (plain) refreshControls(base.length);
  else update("first");
})();
