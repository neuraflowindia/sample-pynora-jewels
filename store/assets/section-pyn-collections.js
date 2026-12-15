/* Section 4 · Our collections (chunk 23c §5.4).
   - Arrival (timeline, about 1.7 s): as the row's top passes 80 % of the view the three panels rise 40 px with a clip
     opening from the bottom (140 ms apart, 800 ms each); each name fades up 300 ms after its panel; each kind draws its
     gold rule (400 ms) and then fades in; "Explore" last. Reduced motion, a fast flick or no script: finished at once.
   - The panels' edge lights breathe (a slow 7 s rise and fall) only while this section owns the view, through the
     arbiter (never off screen, on a hidden tab or under reduced motion).
   - Hover widening, the photograph's ease-in and the others' dimming are plain CSS. */
(function () {
  "use strict";
  function setup(sec) {
    var row = sec.querySelector("[data-coll-row]"), M = window.PynMotion, A = window.PynAmbient;
    if (!row || !M) return;
    if (A && A.register) A.register(sec, {
      start: function () { sec.classList.add("is-breathing"); },
      stop: function () { sec.classList.remove("is-breathing"); }
    });
    if (M.reduce) return;
    row.classList.add("is-pre");
    M.onArrive(row, function (o) {
      if (o.instant) { row.classList.remove("is-pre"); return; }
      row.classList.add("is-rising");
      requestAnimationFrame(function () { requestAnimationFrame(function () { row.classList.remove("is-pre"); }); });
      setTimeout(function () { row.classList.remove("is-rising"); }, 2 * 140 + 1000 + 400 + 100);
    });
  }
  function init() { Array.prototype.forEach.call(document.querySelectorAll(".pyn-coll"), setup); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
