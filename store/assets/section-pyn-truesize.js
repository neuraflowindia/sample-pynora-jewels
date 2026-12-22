/* Pynora store · the screen's own size (chunk 28): a bank card laid on the screen tells it how many pixels make a
   millimetre, once; every ring, bangle and finger can then be drawn at its true size. Used by the bangle sizer and the
   ring sizer. window.PynScale:
     CARD → 53.98 (the short side of a bank card in mm, ISO/IEC 7810)
     get() → CSS pixels per millimetre on this screen now, or null when no card has been matched yet
     px(mm) → that many millimetres in CSS pixels (a fair guess before a card is matched) · guess() → the guess alone
     fromCard(px) → pixels per millimetre when the card's short side is px wide · set(ppm) · on(fn) → stop function
     ring(mm) and bangle(mm) → the size whose inside is mm wide: { size, mm }
   It is kept per device as screen pixels (CSS pixels × devicePixelRatio), so zooming the page in or out stays right.
   [data-ruler] is the drawn card with its slider; pressing "It matches" sends "pyn:scale". */
(function () {
  "use strict";
  var KEY = "pyn.scale.v1", CARD = 53.98, LONG = 85.6, fns = [], kept = null;
  function dpr() { return window.devicePixelRatio || 1; }
  function read() { try { var v = parseFloat(window.localStorage.getItem(KEY)); return v > 1 ? v : null; } catch (e) { return kept; } }
  function get() { var d = read() || kept; return d ? d / dpr() : null; }
  function guess() { return window.matchMedia("(pointer: coarse)").matches && window.innerWidth < 900 ? 6 : 4; }
  function set(ppm) { kept = ppm * dpr(); try { window.localStorage.setItem(KEY, kept.toFixed(4)); } catch (e) { /* kept for this visit */ } fns.slice().forEach(function (f) { f(ppm); }); document.dispatchEvent(new CustomEvent("pyn:scale", { detail: { ppm: ppm } })); }
  /* Indian ring sizes (Tanishq's and Malabar's charts agree) and bangle sizes, inner width in millimetres */
  var RING = { 6: 14.7, 7: 15.1, 8: 15.3, 9: 15.5, 10: 15.9, 11: 16.3, 12: 16.5, 13: 16.9, 14: 17.3, 15: 17.5, 16: 17.9, 17: 18.1, 18: 18.5, 19: 18.8, 20: 19.2, 21: 19.4, 22: 19.8, 23: 20, 24: 20.4, 25: 20.6, 26: 21 };
  var BANGLE = { "2.2": 54, "2.4": 57.2, "2.6": 60.3, "2.8": 63.5, "2.10": 66.7 }, BO = ["2.2", "2.4", "2.6", "2.8", "2.10"];
  function near(mm, table, order) { var best = null; order.forEach(function (k) { if (!best || Math.abs(table[k] - mm) < Math.abs(best.mm - mm) - 1e-9) best = { size: String(k), mm: table[k] }; }); return best; }
  window.PynScale = { CARD: CARD, RING: RING, BANGLE: BANGLE, get: get, guess: guess, set: set, fromCard: function (px) { return px / CARD; }, px: function (mm) { return mm * (get() || guess()); },
    on: function (f) { fns.push(f); return function () { fns = fns.filter(function (x) { return x !== f; }); }; },
    ring: function (mm) { return near(mm, RING, Object.keys(RING)); }, bangle: function (mm) { return near(mm, BANGLE, BO); } };

  Array.prototype.forEach.call(document.querySelectorAll("[data-ruler]"), function (el) {
    var card = el.querySelector("[data-ruler-card]"), range = el.querySelector("[data-ruler-range]"), ppm = get() || guess();
    function max() { var w = card.parentNode.clientWidth; return w ? Math.min(8.4, (w - 2) / CARD) : 8.4; }
    function draw() { ppm = Math.max(2.6, Math.min(max(), ppm)); card.style.width = (ppm * CARD).toFixed(2) + "px"; card.style.height = (ppm * LONG).toFixed(2) + "px"; range.max = max().toFixed(2); range.value = ppm.toFixed(2); }
    range.addEventListener("input", function () { ppm = parseFloat(range.value); card.style.width = (ppm * CARD).toFixed(2) + "px"; card.style.height = (ppm * LONG).toFixed(2) + "px"; });
    el.addEventListener("click", function (e) {
      var by = e.target.closest("[data-ruler-by]");
      if (by) { ppm += Number(by.getAttribute("data-ruler-by")) * .02; draw(); }
      else if (e.target.closest("[data-ruler-ok]")) set(card.getBoundingClientRect().width / CARD);
    });
    draw();
    if ("ResizeObserver" in window) new ResizeObserver(draw).observe(card.parentNode);
  });
})();
