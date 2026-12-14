/* Section 1 · the counter's living state: once the first screen has settled, a soft band of light crosses the centre
   set's stones every 8.5 s (1.5 s each). Only while the counter is on screen and the tab is shown; never under the
   device's reduced-motion setting. */
(function () {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  function init() {
    var sweep = document.querySelector(".pyn-counter__sweep"); if (!sweep) return;
    var visible = false, timer = 0;
    function play() {
      timer = 0;
      if (!visible || document.hidden) return;
      sweep.classList.remove("is-sweeping"); void sweep.offsetWidth; sweep.classList.add("is-sweeping");
      timer = setTimeout(play, 8500);
    }
    function sync() {
      if (visible && !document.hidden) { if (!timer) timer = setTimeout(play, 3200); }
      else { clearTimeout(timer); timer = 0; sweep.classList.remove("is-sweeping"); }
    }
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; sync(); }, { threshold: 0.35 }).observe(sweep);
    document.addEventListener("visibilitychange", sync);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
