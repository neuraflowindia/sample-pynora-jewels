/* Section 8 · Visit us in Karnal: the resting glint (I5) along the drawn arch, every 6.5 s while the drawing is at
   least 40 % in view and the tab is shown. None under the device's reduced-motion setting. */
(function () {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  function setup(svg) {
    var g = svg.querySelector(".pyn-visit__glint"), gh = svg.querySelector(".pyn-visit__glint-h");
    if (!g || !g.animate || !("IntersectionObserver" in window)) return;
    var visible = false, timer = null, first = null, running = false;
    function glint() {
      if (!visible || document.hidden || running) return;
      if (!svg.classList.contains("is-done") && !svg.classList.contains("is-in")) return;
      running = true;
      var kf = [{ strokeDashoffset: 9, opacity: 0 }, { strokeDashoffset: -4, opacity: 1, offset: .12 },
        { strokeDashoffset: -80, opacity: 1, offset: .86 }, { strokeDashoffset: -91, opacity: 0 }];
      var opt = { duration: 1600, easing: "cubic-bezier(.45,.05,.55,.95)" };
      var a = g.animate(kf, opt); if (gh) gh.animate(kf, opt);
      a.onfinish = a.oncancel = function () { running = false; };
    }
    function start() { if (timer) return; timer = setInterval(glint, 6500); first = setTimeout(glint, 3000); }
    function stop() { clearInterval(timer); clearTimeout(first); timer = null; }
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) start(); else stop(); }, { threshold: .4 }).observe(svg);
    document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else if (visible) start(); });
  }
  function init() { Array.prototype.forEach.call(document.querySelectorAll(".pyn-visit__draw"), setup); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
