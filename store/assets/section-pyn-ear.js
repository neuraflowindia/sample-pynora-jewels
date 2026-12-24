/* Section · "Is it heavy?" (Earrings, chunk 28 B4). Tap a pair on the stand: it swings, the dashed line shows its drop on
   the rule, and the answer beside it changes: grams, verdict, drop, fastening, chain, her worn picture and the balance,
   where ₹10 coins (7.7 g each) fall in one by one until they are as heavy as one earring. Facts: PynStore (spec). */
(function () {
  "use strict";
  var sec = document.querySelector(".pyn-ear"), Store = window.PynStore, M = window.PynMotion || {};
  if (!sec || !Store) return;
  function $(s) { return sec.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(sec.querySelectorAll(s)); }
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches, phone = window.matchMedia("(max-width: 899px)");
  var box = $("[data-ear-answer]"), W = JSON.parse(box.getAttribute("data-words")), COIN = 7.7;
  var taps = $$("[data-ear]"), coins = $$("[data-coin]"), scale = $("[data-ear-scale]"), line = $("[data-ear-line]"), timers = [];

  function verdict(g) { return g < 10 ? "light" : g < 15 ? "hours" : "chain"; }
  function coinWords(g) { var n = g / COIN; return n < .98 ? "0" : n < 1.1 ? "1" : n < 1.25 ? "1.2" : n < 1.62 ? "1.5" : n < 1.9 ? "1.8" : n < 2.5 ? "2" : "3"; }
  function later(fn, ms) { if (reduce || !ms) fn(); else timers.push(setTimeout(fn, ms)); }
  function set(sel, text) { $(sel).textContent = text; }

  function weigh(g) {
    var full = Math.max(1, Math.round(g / COIN)), tilt = function (n) { return Math.max(-9, Math.min(9, (g - n * COIN) * .75)).toFixed(2); };
    timers.forEach(clearTimeout); timers = [];
    coins.forEach(function (c, i) { if (reduce && i < full) c.classList.remove("is-off"); else c.classList.add("is-off"); });
    scale.style.setProperty("--tilt", reduce ? tilt(full) : tilt(0));
    if (reduce) return;
    for (var n = 1; n <= full; n++) (function (n) {
      later(function () { coins[n - 1].classList.remove("is-off"); }, 420 + n * 420);
      later(function () { scale.style.setProperty("--tilt", tilt(n)); }, 760 + n * 420);
    })(n);
  }
  function mark(li) {
    var s = getComputedStyle(li), v = function (n) { return parseFloat(s.getPropertyValue(n)); };
    line.style.setProperty("--lx", (v("--x") + v("--w") * .6).toFixed(3)); line.style.setProperty("--ly", (v("--y") + v("--h")).toFixed(3));
  }
  function swing(li) {
    if (reduce) return;
    li.classList.remove("is-swinging"); void li.offsetWidth; li.classList.add("is-swinging");
    clearTimeout(li._t); li._t = setTimeout(function () { li.classList.remove("is-swinging"); }, 2650);
  }
  function mummy(p) { $("[data-ear-mummy]").href = "https://wa.me/?text=" + encodeURIComponent(W.mummy.replace("{name}", p.name) + "\n" + Store.said(p) + "\n" + window.PynUtil.pieceLink(p)); }
  // a pair that has sold, or that the shop no longer shows, leaves the stand
  taps = taps.filter(function (b) { var p = Store.get(b.getAttribute("data-ear")); if (p && p.spec && !p.soldOut) return true; b.closest("li").remove(); return false; });
  if (!taps.length) { sec.remove(); return; }
  // on a phone the two arrows beside the name go to the lighter and the heavier pair (the stand hangs lightest first)
  var steps = $$("[data-ear-step]"), order = taps.map(function (b) { return b.getAttribute("data-ear"); });
  function ends(id) { var i = order.indexOf(id); steps.forEach(function (s) { var n = i + Number(s.getAttribute("data-ear-step")); s.setAttribute("aria-disabled", String(n < 0 || n >= order.length)); }); }
  function step(s) {
    if (s.getAttribute("aria-disabled") === "true") return;
    var now = taps.filter(function (b) { return b.getAttribute("aria-pressed") === "true"; })[0], b = taps[order.indexOf(now.getAttribute("data-ear")) + Number(s.getAttribute("data-ear-step"))];
    show(b.getAttribute("data-ear")); mark(b.closest("li")); swing(b.closest("li"));
  }
  function show(id) {
    var p = Store.get(id), s = p && p.spec; if (!s) return;
    var v = W.verdicts[verdict(s.weight)];
    taps.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-ear") === id ? "true" : "false"); });
    set("[data-ear-name]", p.name); set("[data-ear-g]", s.weight); set("[data-ear-v]", v.t); set("[data-ear-l]", v.l);
    set("[data-ear-drop]", s.drop + " cm"); set("[data-ear-back]", W.studs.indexOf(id) > -1 ? W.backs.stud : W.backs.long);
    set("[data-ear-chain]", s.chain ? W.chain.yes : W.chain.no); $("[data-ear-price]").innerHTML = Store.cost(p); set("[data-ear-coins]", W.coins[coinWords(s.weight)]);
    ["[data-ear-name]", "[data-ear-see]", "[data-ear-worn]"].forEach(function (q) { $(q).setAttribute("href", p.url); });
    $("[data-ear-add]").setAttribute("data-add", id);
    mummy(p); ends(id);
    $("[data-ear-hang]").setAttribute("href", "assets/pyn-ear-" + id + "-" + W.cuts[id] + ".webp");
    $$("[data-face]").forEach(function (f) { var on = f.getAttribute("data-face") === id; if (on && f.hidden) { f.classList.remove("is-new"); void f.offsetWidth; f.classList.add("is-new"); } f.hidden = !on; });
    weigh(s.weight);
  }
  sec.addEventListener("click", function (e) {
    var s = e.target.closest("[data-ear-step]"), b = e.target.closest("[data-ear]"); if (s) { step(s); return; } if (!b) return;
    var li = b.closest("li"); show(b.getAttribute("data-ear")); mark(li); swing(li);
    if (phone.matches) { // the answer comes into view, the pair stays above it where it fits
      var r = box.getBoundingClientRect(), need = Math.min(r.bottom + 14 - window.innerHeight, r.top - 74);
      if (need > 0) window.scrollTo({ top: window.scrollY + need, behavior: reduce ? "auto" : "smooth" });
    }
  });
  // a heavier earring hangs lower in the balance: each picture keeps its own height there (11.8 units a cm)
  var hang = $("[data-ear-hang]");
  function sizeHang() { var p = Store.get((taps.filter(function (b) { return b.getAttribute("aria-pressed") === "true"; })[0] || taps[0]).getAttribute("data-ear")); hang.setAttribute("height", Math.max(34, p.spec.drop * 11.8).toFixed(0)); }
  new MutationObserver(sizeHang).observe(hang, { attributes: true, attributeFilter: ["href"] });

  var first = taps.filter(function (b) { return b.getAttribute("aria-pressed") === "true"; })[0] || taps[0], fp = Store.get(first.getAttribute("data-ear"));
  if (first.getAttribute("aria-pressed") !== "true") show(fp.id);
  mark(first.closest("li")); sizeHang(); mummy(fp); ends(fp.id);
  // the balance weighs the pair that is chosen when it comes into view (on a phone she may have picked another one by then)
  if (M.onArrive) M.onArrive(scale, function (o) {
    if (o && o.instant) return;
    var b = taps.filter(function (t) { return t.getAttribute("aria-pressed") === "true"; })[0] || first;
    if (b === first) swing(b.closest("li"));
    weigh(Store.get(b.getAttribute("data-ear")).spec.weight);
  });
  if (window.PynAmbient && window.PynAmbient.register) window.PynAmbient.register(sec, {
    start: function () { sec.classList.add("is-living"); }, stop: function () { sec.classList.remove("is-living"); }
  });
})();
