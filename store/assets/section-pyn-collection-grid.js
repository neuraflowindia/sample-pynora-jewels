/* Section · the pieces of a category, and the search results (chunk 24 §5.3–5.8, §6, §9).
   - The build writes the first 24 cards into the page; this script takes them over (same markup: PynCards.card).
   - Filters (Price · Stone · Function · Collection or Kind · Made to order; only values the page's pieces have, a group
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
   - Search (search.html?q=): the same grid for the pieces matching every word; filters only above 12 results; none:
     "No pieces found. Try another word." and three loved pieces. */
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

  var state = C.read(window.location.search);
  var base;
  if (isSearch) {
    var qInput = document.querySelector("[data-q]"), ws = C.words(state.q);
    if (qInput) qInput.value = state.q;
    base = ws.length ? Store.pieces.filter(function (p) { return C.match(p, ws); }) : [];
  } else {
    base = C.lead(C.inList({ type: type, handle: handle }, Store.pieces), (sec.getAttribute("data-lead") || "").split(",").filter(Boolean));
  }
  var groups = C.groups(isSearch ? null : { type: type }).filter(function (g) { return C.options(base, g).length > 1; });
  var mtoOn = base.some(function (p) { return p.madeToOrder; }) && !base.every(function (p) { return p.madeToOrder; });
  var canFilter = (!isSearch || base.length > 12) && (groups.length > 0 || mtoOn);
  /* Values in the address that this page cannot show are dropped */
  C.KEYS.forEach(function (g) {
    if (groups.indexOf(g) === -1) { state[g] = []; return; }
    var have = C.options(base, g).map(function (o) { return o.v; });
    state[g] = state[g].filter(function (v) { return have.indexOf(v) !== -1; });
  });
  if (!mtoOn) state.mto = false;
  if (!canFilter) sec.classList.add("is-quiet");

  /* ---------- Cards: the build's own, then made here as needed ---------- */
  var els = {};
  $$(".pyn-card[data-id]", grid).forEach(function (li) { els[li.getAttribute("data-id")] = li; });
  function el(p) {
    if (!els[p.id]) {
      var t = document.createElement("template");
      t.innerHTML = C.card(p, { hideNew: type === "new" });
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
    return C.options(base, g).map(function (o) {
      return '<button class="pyn-chip pyn-opt" type="button" aria-pressed="false" data-g="' + g + '" data-v="' + C.esc(o.v) + '">' +
        (o.gem ? '<i class="pyn-gem" style="--gem:' + o.gem + '" aria-hidden="true"></i>' : "") + C.esc(o.label) +
        ' <span class="pyn-opt__n"></span></button>';
    }).join("");
  }
  function mtoButton(cls) {
    return '<button class="pyn-chip ' + cls + '" type="button" aria-pressed="false" data-mto>Made to order</button>';
  }
  if (canFilter && filtersEl) {
    filtersEl.innerHTML = groups.map(function (g) {
      return '<div class="pyn-fgroup"><button class="pyn-chip pyn-fchip" type="button" aria-expanded="false" aria-controls="pop-' + g + '" data-open="' + g + '">' +
        C.GROUP_NAMES[g] + '<span class="pyn-fchip__n" data-n="' + g + '"></span>' + caret + "</button>" +
        '<div class="pyn-pop" id="pop-' + g + '" role="group" aria-label="' + C.GROUP_NAMES[g] + '" hidden>' + optButtons(g) + "</div></div>";
    }).join("") + (mtoOn ? mtoButton("pyn-fchip") : "");
  }
  if (canFilter && sheetGroups) {
    sheetGroups.innerHTML = groups.map(function (g) {
      return '<div class="pyn-fsheet__group" role="group" aria-labelledby="fs-' + g + '"><h3 id="fs-' + g + '">' + C.GROUP_NAMES[g] + '</h3><div class="pyn-chips">' + optButtons(g) + "</div></div>";
    }).join("") + (mtoOn ? '<div class="pyn-fsheet__group"><div class="pyn-chips">' + mtoButton("") + "</div></div>" : "");
  }
  if (sortSel) sortSel.value = state.sort;
  if (isSearch && base.length < 2 && sortSel) sortSel.closest(".pyn-sort").hidden = true;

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
    $$("[data-mto]", sec).concat(sheet ? $$("[data-mto]", sheet) : []).forEach(function (b) { b.setAttribute("aria-pressed", state.mto ? "true" : "false"); });
    groups.forEach(function (g) {
      var span = $('[data-n="' + g + '"]'), k = state[g].length;
      if (span) { span.textContent = k ? " · " + k : ""; span.parentNode.classList.toggle("is-on", k > 0); }
    });
    var all = C.active(state);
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
      if (state.mto) html += '<button class="pyn-pick" type="button" data-mto-off aria-label="Remove Made to order">Made to order<svg class="pyn-ico" aria-hidden="true"><use href="#i-x"/></svg></button>';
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
    if (interEl && !C.active(state) && n) shown.splice(n >= 12 ? Math.min(8, shown.length) : shown.length, 0, interEl);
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
        shown.forEach(function (c, i) { if (!c.hasAttribute("data-arrive") && c !== interEl) { c.setAttribute("data-arrive", "deal"); c.style.setProperty("--d", ((i % 4) * 60 + (i < 8 ? Math.floor(i / 4) * 240 : 0)) + "ms"); } });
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
    if (how !== "first") {
      var q = C.write(state);
      try { history.replaceState(history.state, "", window.location.pathname + (q ? "?" + q : "") + window.location.hash); } catch (e) {}
    }
  }
  /* A card made here plays no arrival of its own */
  function finished(c) { if (c.hasAttribute("data-arrive")) { c.classList.remove("is-in"); c.classList.add("is-done"); } }

  /* After a filter or a sort, the first results are in view (under the sticky toolbar), never a jump below them */
  function toTop() {
    var top = sec.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(sec).getPropertyValue("--tools-top")) || 64);
    if (window.scrollY > top + 4) window.scrollTo({ top: top, behavior: reduce ? "auto" : "smooth" });
  }
  function changed() { state.n = C.PAGE; update("anim"); toTop(); }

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
  document.addEventListener("pointerdown", function (e) { if (openPop && !e.target.closest(".pyn-fgroup")) closePop(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && openPop) { e.preventDefault(); closePop(true); } });
  window.addEventListener("resize", function () { if (openPop && window.innerWidth < 900) closePop(false); });

  /* ---------- Every control, by delegation (the toolbar, the pills, the sheet) ---------- */
  function onClick(e) {
    var t = e.target;
    var opener = t.closest("[data-open]");
    if (opener) { togglePop(opener); return; }
    var opt = t.closest(".pyn-opt");
    if (opt) {
      if (opt.getAttribute("aria-disabled") === "true") return;
      var g = opt.getAttribute("data-g"), v = opt.getAttribute("data-v"), i = state[g].indexOf(v);
      if (i === -1) state[g].push(v); else state[g].splice(i, 1);
      changed(); return;
    }
    if (t.closest("[data-mto]")) { state.mto = !state.mto; changed(); return; }
    var pick = t.closest(".pyn-pick");
    if (pick) {
      if (pick.hasAttribute("data-mto-off")) state.mto = false;
      else { var pg = pick.getAttribute("data-g"); state[pg] = state[pg].filter(function (x) { return x !== pick.getAttribute("data-v"); }); }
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
      C.KEYS.forEach(function (k) { state[k] = []; }); state.mto = false;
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

  /* ---------- Search: the loved pieces when nothing matches ---------- */
  if (isSearch) {
    var nohit = $("[data-nohit]"), loved = $("[data-loved]");
    if (!base.length && nohit) {
      sec.classList.add("is-nohit");
      nohit.hidden = false;
      var title = $(".pyn-cgrid__nohit-t", nohit);
      if (title && !state.q) title.hidden = true;
      loved.innerHTML = Store.pieces.filter(function (p) { return !p.soldOut; }).sort(function (a, b) { return a.rank - b.rank; }).slice(0, 3)
        .map(function (p) { return C.card(p, {}); }).join("");
      if (F) F.watch(loved);
      $$(".pyn-card", loved).forEach(sync);
      moreWrap.hidden = true;
      countEl.textContent = words(0);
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
    }, { rootMargin: "-" + (tt + 36) + "px 0px 0px 0px" }).observe(mark);
  }

  /* ---------- Start: take over the build's cards, or draw the address's own view ---------- */
  var plain = !C.active(state) && state.sort === "featured" && state.n === C.PAGE && !isSearch;
  if (plain) refreshControls(base.length);
  else update("first");
})();
