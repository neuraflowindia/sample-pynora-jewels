/* Section 7 · Kind words: on phones the swipe row rests on the middle card (equal peeks of the other two), and the
   three dots follow the row and move it. On laptops the three cards stand side by side and none of this runs. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var phone = window.matchMedia("(max-width: 899px)");
  function $$(sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); }

  function setup(sec) {
    var row = sec.querySelector("[data-kw-row]"), items = $$(".pyn-kw__item", sec), dots = $$(".pyn-kw__dot", sec);
    if (!row || !items.length) return;
    function centreOf(i) { var it = items[i]; return it.offsetLeft + it.offsetWidth / 2 - row.clientWidth / 2; }
    function nearest() {
      var best = 0, d = Infinity;
      items.forEach(function (it, i) { var dd = Math.abs(centreOf(i) - row.scrollLeft); if (dd < d) { d = dd; best = i; } });
      return best;
    }
    function mark(i) { dots.forEach(function (b, k) { if (k === i) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); }); }
    function rest() { if (phone.matches) { row.scrollLeft = centreOf(Math.floor(items.length / 2)); mark(Math.floor(items.length / 2)); } }
    var raf = 0;
    row.addEventListener("scroll", function () { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; mark(nearest()); }); }, { passive: true });
    dots.forEach(function (b, i) {
      b.addEventListener("click", function () { row.scrollTo({ left: centreOf(i), behavior: reduce ? "auto" : "smooth" }); mark(i); });
    });
    rest();
    window.addEventListener("load", rest);
    if (phone.addEventListener) phone.addEventListener("change", rest);
  }

  function init() { $$(".pyn-kw").forEach(setup); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
