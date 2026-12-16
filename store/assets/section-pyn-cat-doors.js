/* S7 · Two more worlds: the room behind each open door. As the doors pass up the screen, the photograph behind each pair
   of leaves moves a little slower than the arch (from 4 % low to 4 % high), so the collection beyond reads as a room
   behind the doorway (fit review 1: a scroll-tied moment in the lower half). Runs only while the section is on screen;
   never under reduced motion, where the photograph stays still. The doors' own arrival is CSS (pyn-motion.js plays it). */
(function () {
  "use strict";
  var sec = document.querySelector('[data-section="pyn-cat-doors"]');
  if (!sec) return;
  var arches = Array.prototype.slice.call(sec.querySelectorAll(".pyn-cd__arch"));
  var reduceQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  var on = false, ticking = false;
  function frame() {
    ticking = false;
    var vh = window.innerHeight;
    arches.forEach(function (a) {
      var r = a.getBoundingClientRect();
      var t = (r.top + r.height / 2) / (vh + r.height); /* about 1 as it enters below, about 0 as it leaves above */
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      a.style.setProperty("--py", ((t - 0.5) * 8).toFixed(2) + "%");
    });
  }
  function onScroll() { if (on && !ticking) { ticking = true; requestAnimationFrame(frame); } }
  function clear() { arches.forEach(function (a) { a.style.removeProperty("--py"); }); }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      on = es[es.length - 1].isIntersecting && !reduceQ.matches;
      if (on) frame(); else if (reduceQ.matches) clear();
    }, { threshold: 0 }).observe(sec);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  if (reduceQ.addEventListener) reduceQ.addEventListener("change", function () { if (reduceQ.matches) { on = false; clear(); } });
})();
