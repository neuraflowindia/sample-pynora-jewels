/* Pynora store · the product page, P4–P6 (chunk 25 §9 P4–P6, as changed by §21 and the page review). See
   section-pyn-piece-rest.css.
   - P4: the box picture's four small numbered markers pop in turn as it arrives (140 ms apart); settled at once after a
     jump, on a fast flick and under reduced motion. On phones "More details" opens Details A's other four rows in place
     (one tap; it then reads "Fewer details"). The silk's sheen drifts only while P4 is the view's one living ground.
   - P5: the ledge draws and the cards drop onto it, once; the slow light along the ledge runs only while P5 is on screen
     and the tab is shown, never under reduced motion; the candle-light haze drifts only while P5 is the living ground.
   - P6: the tray follows the ticks. Each compartment's piece is ticked unless it is sold out (unticked, cannot be ticked,
     "Sold out · Ask Divi") or already in the bag ("In your bag"); the button reads "Add the look · ₹…" for two or more,
     "Add to bag · ₹…" for one, "Add the other three · ₹…" when some of the look is already in the bag, is disabled with
     nothing ticked, and reads "In your bag · View bag" once the whole look is in the bag. Adding puts the ticked pieces in
     the store's bag (pyn-store.js) and opens it, as everywhere in the store. */
(function () {
  "use strict";
  var doc = document, M = window.PynMotion || {}, Store = window.PynStore;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function all(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }

  /* ---------- P4 · the markers, "More details" and the silk's sheen ---------- */
  (function () {
    var sec = doc.getElementById("box"); if (!sec) return;
    var fig = sec.querySelector("[data-box]"), facts = sec.querySelector("[data-facts]"), more = sec.querySelector("[data-more-facts]");
    // phones: Details A shows four rows; the button opens the other four in place, and closes them again
    if (more && facts) more.addEventListener("click", function () {
      var open = !facts.classList.contains("is-open");
      facts.classList.toggle("is-open", open);
      more.setAttribute("aria-expanded", open ? "true" : "false");
      more.textContent = more.getAttribute(open ? "data-less" : "data-more");
    });
    if (window.PynAmbient && window.PynAmbient.register) window.PynAmbient.register(sec, { start: function () {}, stop: function () {} });
    if (!fig || reduce || !M.onArrive) return;
    fig.classList.add("is-waiting");
    M.onArrive(fig, function (o) {
      fig.classList.remove("is-waiting");
      if (o.instant) return;
      fig.classList.add("is-drawing");
      setTimeout(function () { fig.classList.remove("is-drawing"); }, 1400);
    });
  })();

  /* ---------- P5 · the ledge and the cards ---------- */
  (function () {
    var sec = doc.getElementById("cards"), shelf = sec && sec.querySelector("[data-shelf]"); if (!shelf) return;
    if (!reduce && M.onArrive) {
      sec.classList.add("is-waiting");
      M.onArrive(shelf, function (o) {
        if (o.instant) { sec.classList.remove("is-waiting"); return; }
        sec.classList.add("is-in");
        setTimeout(function () { sec.classList.remove("is-in", "is-waiting"); }, 1300);
      });
    }
    if (window.PynAmbient && window.PynAmbient.register) window.PynAmbient.register(sec, { start: function () {}, stop: function () {} });
    if (reduce) return;
    var on = false;
    function live() { sec.classList.toggle("is-live", on && !doc.hidden); }
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { es.forEach(function (e) { on = e.isIntersecting; }); live(); }).observe(sec);
    doc.addEventListener("visibilitychange", live);
  })();

  /* ---------- P6 · the tray ---------- */
  (function () {
    var sec = doc.getElementById("look"), tray = sec && sec.querySelector("[data-look-tray]"); if (!tray) return;
    var comps = all(".pyn-ppk__comp", tray), btn = sec.querySelector("[data-look-add]"), label = btn && btn.querySelector("[data-look-label]");
    var words = btn ? (btn.getAttribute("data-words") || "").split(",") : [];
    var want = {}, mode = "add", busy = false;
    var live = doc.createElement("p"); live.className = "pyn-vh"; live.setAttribute("aria-live", "polite"); sec.appendChild(live);
    function price(n) { return Store ? Store.price(n) : "₹" + n; }
    function inBag(id) { return !!(Store && Store.bag().some(function (l) { return l.id === id; })); }
    function soldOut(c) { var p = Store && Store.get(c.getAttribute("data-id")); return c.classList.contains("is-sold") || !!(p && p.soldOut); }
    comps.forEach(function (c) { var t = c.querySelector("[data-look-id]"); want[c.getAttribute("data-id")] = !!(t && t.checked); });
    function sync(announce) {
      var n = 0, total = 0, bagged = 0, open = 0;
      comps.forEach(function (c) {
        var id = c.getAttribute("data-id"), t = c.querySelector("[data-look-id]"), note = c.querySelector("[data-inbag]");
        var s = soldOut(c), b = !s && inBag(id);
        c.classList.toggle("is-inbag", b);
        if (note) note.hidden = !b;
        if (!t) return;
        if (s) { t.checked = false; t.disabled = true; c.classList.add("is-sold"); return; }
        if (b) { t.checked = false; t.disabled = true; bagged++; return; }
        t.disabled = false; t.checked = !!want[id]; open++;
        if (t.checked) { n++; total += +t.getAttribute("data-price") || 0; }
      });
      if (!btn || !label) return;
      var text;
      if (!open && bagged) { mode = "view"; text = btn.getAttribute("data-view"); btn.disabled = false; }
      else if (!n) { mode = "none"; text = btn.getAttribute("data-all"); btn.disabled = true; }
      else {
        mode = "add"; btn.disabled = false;
        text = (n === 1 ? btn.getAttribute("data-one")
          : bagged ? btn.getAttribute("data-rest").replace("{n}", words[n] || n) : btn.getAttribute("data-all")) + " · " + price(total);
      }
      label.textContent = text;
      if (announce) live.textContent = text;
    }
    tray.addEventListener("change", function (e) {
      var t = e.target.closest && e.target.closest("[data-look-id]"); if (!t) return;
      want[t.getAttribute("data-look-id")] = t.checked; sync(true);
    });
    if (btn) btn.addEventListener("click", function () {
      if (!Store || !window.PynSheets || busy) return;
      if (mode === "view") { window.PynSheets.open("bag", btn); return; }
      if (mode !== "add") return;
      var ids = comps.map(function (c) { var t = c.querySelector("[data-look-id]"); return t && t.checked && !t.disabled ? c.getAttribute("data-id") : null; }).filter(Boolean);
      if (!ids.length) return;
      busy = true;
      ids.reduce(function (p, id) { return p.then(function () { return Store.add(id); }); }, Promise.resolve())
        .then(function () { window.PynSheets.open("bag", btn); }, function () {})
        .then(function () { busy = false; });
    });
    if (Store) Store.on("bag", function () { sync(false); });
    sync(false);
    if (!reduce && M.onArrive) {
      sec.classList.add("is-waiting");
      M.onArrive(tray, function (o) {
        if (o.instant) { sec.classList.remove("is-waiting"); return; }
        sec.classList.add("is-in");
        setTimeout(function () { sec.classList.remove("is-in", "is-waiting"); }, 1000);
      });
    }
  })();
})();
