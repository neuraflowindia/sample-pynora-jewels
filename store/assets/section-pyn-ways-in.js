/* Section 2 · Find your piece (chunk 23b §5.2).
   - The line "Pieces from ₹2,950." keeps true: the lowest price in the pieces' data, in Indian format.
   - The deal, timeline W (about 1.6 s on a laptop, 1.1 s on a phone; the heading block arrives first by A3):
       1. before: the six frames lie in a loose stack at the bento's centre (scale .9, overlapping, turned up to ±4°),
          the first to be dealt on top; their gold lines and names hidden.
       2. as the bento's top passes 80 % of the view: Bridal, Necklaces, Earrings, Bags, Gifts, Vantara are dealt to their
          places one after another (110 ms apart, 700 ms each, travel easing; the outer frames travel about 500 px);
       3. each frame's gold line traces as it lands (760 ms), then its name appears (420 ms).
     Reduced motion, a fast flick, or no script: the finished bento at once. */
(function () {
  "use strict";
  function $$(sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); }
  var TURN = [-4, 3, -2.5, 4, -3.5, 2];          // the stack's loose turns, by dealing order
  var JIT = [[-14, 8], [10, -10], [-6, -4], [16, 6], [-18, -8], [6, 12]];

  function lowestPrice(sec) {
    var line = sec.querySelector("[data-ways-from]"), el = document.getElementById("pyn-data");
    if (!line || !el || !window.PynStore) return;
    try {
      var min = Infinity;
      JSON.parse(el.textContent).pieces.forEach(function (p) { if (p.price > 0 && p.price < min) min = p.price; });
      if (min < Infinity) line.textContent = "Pieces from " + window.PynStore.price(min) + ".";
    } catch (e) {}
  }

  function setup(sec) {
    lowestPrice(sec);
    var bento = sec.querySelector("[data-bento]"), M = window.PynMotion;
    if (!bento || !M || M.reduce) return;
    var cells = $$(".pyn-bento__cell", bento).sort(function (a, b) { return (+a.getAttribute("data-deal")) - (+b.getAttribute("data-deal")); });
    var phone = function () { return window.innerWidth < 900; };
    var done = false;

    function stack() {
      var br = bento.getBoundingClientRect(), cx = br.left + br.width / 2, cy = br.top + br.height / 2;
      cells.forEach(function (c, i) {
        var pic = c.querySelector(".pn-pic"); if (!pic) return;
        var t = pic.style.transform; pic.style.transform = "none";
        var r = pic.getBoundingClientRect(); pic.style.transform = t;
        var k = phone() ? .5 : 1;
        pic.style.setProperty("--sx", Math.round(cx - (r.left + r.width / 2) + JIT[i][0] * k) + "px");
        pic.style.setProperty("--sy", Math.round(cy - (r.top + r.height / 2) + JIT[i][1] * k) + "px");
        pic.style.setProperty("--sr", TURN[i] + "deg");
        c.style.setProperty("--z", String(10 - i));
        c.style.setProperty("--dd", Math.round(i * (phone() ? 70 : 110)) + "ms");
      });
      bento.style.setProperty("--deal-t", phone() ? "520ms" : "700ms");
    }

    bento.classList.add("is-stacked");
    stack();
    var rw = window.innerWidth;
    window.addEventListener("resize", function () { if (!done && window.innerWidth !== rw) { rw = window.innerWidth; stack(); } });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!done) stack(); });

    M.onArrive(bento, function (o) {
      done = true;
      if (o.instant) { bento.classList.remove("is-stacked"); return; }
      bento.classList.add("is-dealing");
      requestAnimationFrame(function () { requestAnimationFrame(function () { bento.classList.remove("is-stacked"); }); });
      var total = (phone() ? 70 : 110) * 5 + (phone() ? 520 : 700) + 1300;
      setTimeout(function () { bento.classList.remove("is-dealing"); }, total);
    });
  }

  function init() { $$(".pyn-ways").forEach(setup); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
