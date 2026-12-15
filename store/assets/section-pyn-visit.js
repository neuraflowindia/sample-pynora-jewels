/* Section 8 · Visit us in Karnal (chunk 23b §5.8): T1, the gold thread that becomes the shop's floor line; the shop
   drawing itself (K1–K3, in CSS on .is-in); the card rising (K4); the living ground through the arbiter (the rays, the
   toran and the lamps' light run in CSS while the section has .is-living).
   Finished without script and under the device's reduced-motion setting: the before states exist only under html.js
   and only until this script plays (.is-in) or finishes (.is-done) them. A fast flick shows the finished shop at once. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var M = window.PynMotion, A = window.PynAmbient;
  function isFast() { return M && M.fast ? M.fast() : false; }

  function setup(section) {
    var svg = section.querySelector(".pyn-visit__draw"), shop = section.querySelector(".pyn-visit__shop");
    var card = section.querySelector(".pyn-visit__card"), thread = section.querySelector(".pyn-visit__thread");
    function done(el) { if (el) { el.classList.remove("is-in"); el.classList.add("is-done"); } }
    function finishShop() { done(svg); done(shop); if (thread) thread.classList.add("is-gone"); }
    if (A && A.register) A.register(section, {});
    if (reduce || !("IntersectionObserver" in window)) { finishShop(); done(card); return; }

    /* K4 · the card rises when its top passes 80 % of the view */
    if (card) {
      if (M && M.onArrive) M.onArrive(card, function (o) {
        if (o.instant) { done(card); return; }
        card.classList.add("is-in"); setTimeout(function () { done(card); }, 900);
      }); else done(card);
    }

    if (!svg || !shop) return;
    if (svg.getBoundingClientRect().top < window.innerHeight * .2) { finishShop(); return; }

    function build() {
      svg.classList.add("is-in"); shop.classList.add("is-in");
      setTimeout(function () { done(svg); done(shop); }, 2600);
    }

    /* T1 · the thread across the seam, then onto the floor line */
    function threadThenBuild() {
      if (!thread || !thread.animate) { thread && thread.classList.add("is-gone"); build(); return; }
      var sr = section.getBoundingClientRect(), dr = svg.getBoundingClientRect();
      var W = sr.width, fx = dr.left - sr.left + dr.width * 8 / 900, fw = dr.width * 884 / 900;
      var fy = dr.top - sr.top + dr.height * 560 / 600 - 1;
      var line = thread.firstElementChild;
      thread.style.opacity = "1";
      var a1 = line.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 700, easing: "cubic-bezier(.65,0,.35,1)", fill: "both" });
      a1.onfinish = function () {
        var a2 = thread.animate([
          { transform: "translate(0px, 0px) scaleX(1)", opacity: 1 },
          { transform: "translate(" + fx + "px, " + fy + "px) scaleX(" + (fw / W) + ")", opacity: 1, offset: .88 },
          { transform: "translate(" + fx + "px, " + fy + "px) scaleX(" + (fw / W) + ")", opacity: 0 }
        ], { duration: 740, easing: "cubic-bezier(.65,0,.35,1)", fill: "both" });
        setTimeout(build, 600);
        a2.onfinish = function () { thread.classList.add("is-gone"); };
      };
    }

    var started = false;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (started || !e.isIntersecting) return;
        started = true; io.disconnect();
        if (isFast() || svg.getBoundingClientRect().bottom < 0) { finishShop(); return; }
        threadThenBuild();
      });
    }, { threshold: .7 });
    io.observe(svg);
    window.addEventListener("scroll", function onS() {
      if (started) { window.removeEventListener("scroll", onS); return; }
      if (svg.getBoundingClientRect().bottom < 0) { started = true; io.disconnect(); finishShop(); }
    }, { passive: true });
  }

  function init() { Array.prototype.forEach.call(document.querySelectorAll(".pyn-visit"), setup); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
