/* Section 9 · Visit us in Karnal (chunk 23c §5.9): the painted map assembles and the card slides in beside it.
   - Starts when about 20 % of the section's height is in view (or the section fills a third of the view). T1: the gold
     thread draws across the seam with Kind words (520 ms) and gathers into the route's start on the map (340 ms);
     the map's own timeline runs in CSS (.is-in) and is finished by 1.8 s; the card, with her words, is in within 0.6 s (on a phone it stands there from the start).
   - Reduced motion, or the section already scrolled past: everything finished at once, the card shown. A fast flick or
     a jump waits for the scroll to settle (about 120 ms), then plays here or shows finished if it carried past.
   - The card's "Open now · until 8 pm" / "Opens at 11 am" line comes from the shared hours helper (pyn-hours.js,
     chunk 26): Karnal time whatever the visitor's own clock zone, refreshed every minute and when the tab comes back
     (hidden without script). The Directions link follows shop.maps.
   - The living state (the pin breathes, a glint on the route every 10 s) runs through the arbiter, which only lets it
     run while this section owns the view and the tab is visible. */
(function () {
  "use strict";
  /* the open-now line and the Directions link, from the shop's data (pyn-hours.js, shop.maps) */
  function openLine(sec) {
    var line = sec.querySelector("[data-open-now]"), txt = sec.querySelector("[data-open-text]");
    var dir = sec.querySelector(".pyn-visit__dir"), shop = (window.PynStore && window.PynStore.shop) || {};
    if (dir && shop.maps) dir.href = shop.maps;
    if (!line || !txt || !window.PynHours) return;
    window.PynHours.watch(function (st) {
      txt.textContent = st.text;
      line.classList.toggle("is-open", st.open);
      line.hidden = false;
    });
  }

  function setup(sec) {
    openLine(sec);
    var map = sec.querySelector("[data-map]"), card = sec.querySelector("[data-card]"), svg = map && map.querySelector("svg");
    var thread = sec.querySelector(".pyn-visit__thread"), M = window.PynMotion;
    if (window.PynAmbient && window.PynAmbient.register) window.PynAmbient.register(sec, { start: function () {}, stop: function () {} });
    if (!map || !card || !svg) return;

    var reduce = !M || M.reduce || !("IntersectionObserver" in window);
    function finishAll() {
      map.classList.remove("is-in"); map.classList.add("is-done");
      card.classList.remove("is-in"); card.classList.add("is-done");
      if (thread) thread.style.opacity = "0";
    }
    if (reduce) { finishAll(); return; }

    var timers = [];
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

    /* T1: the thread across the seam gathers into the route's start (the map's left edge, the Delhi side) */
    function threadIn() {
      if (!thread || !thread.animate) return;
      var s = sec.getBoundingClientRect(), W = s.width;
      var start = svg.querySelector(".vm-route__start"), r = start ? start.getBoundingClientRect() : null;
      var fx = r ? r.left + r.width / 2 - s.left : W * .2, fy = r ? r.top + r.height / 2 - s.top : 200;
      var line = thread.querySelector("span");
      thread.style.opacity = "1";
      line.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 520, easing: "cubic-bezier(.65,0,.35,1)", fill: "both" });
      var a = thread.animate([
        { transform: "translate(0px, 0px) scaleX(1)", opacity: 1 },
        { transform: "translate(" + fx + "px, " + fy + "px) scaleX(" + (6 / W) + ")", opacity: 1, offset: .85 },
        { transform: "translate(" + fx + "px, " + fy + "px) scaleX(" + (6 / W) + ")", opacity: 0 }
      ], { duration: 340, delay: 520, easing: "cubic-bezier(.65,0,.35,1)", fill: "both" });
      a.onfinish = function () { thread.style.opacity = "0"; };
    }

    var started = false;
    function play() {
      if (started) return; started = true;
      threadIn();
      map.classList.add("is-in");
      later(function () { map.classList.remove("is-in"); map.classList.add("is-done"); }, 1900);
      later(function () { card.classList.add("is-in"); }, 80);
      later(function () { card.classList.remove("is-in"); card.classList.add("is-done"); }, 620);
    }
    function instant() { if (started) return; started = true; finishAll(); }

    /* A fast flick or a jump (for example the header's "Visit us") waits until the scroll has settled: if it settles
       in this section the map assembles in front of the visitor; if it has carried past, everything shows finished. */
    var lastScroll = 0, waiting = 0;
    function enough() {
      var r = sec.getBoundingClientRect(), vh = window.innerHeight;
      var vis = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
      return vis >= Math.min(r.height * .2, vh * .33);
    }
    function settle() {
      waiting = 0;
      if (started) return;
      if (performance.now() - lastScroll < 120) { waiting = setTimeout(settle, 60); return; }
      if (sec.getBoundingClientRect().bottom < 0) instant(); else if (enough()) play();
    }
    function check() {
      if (started) return;
      if (sec.getBoundingClientRect().bottom < 0) { instant(); return; }
      if (!enough()) return;
      if (M.fast && M.fast()) { if (!waiting) waiting = setTimeout(settle, 60); } else play();
    }
    var io = new IntersectionObserver(function () { check(); if (started) io.disconnect(); }, { threshold: [0, .1, .15, .2, .25, .3, .4, .5, .6, .8, 1] });
    io.observe(sec);
    window.addEventListener("scroll", function onS() { lastScroll = performance.now(); if (started) { window.removeEventListener("scroll", onS); return; } check(); }, { passive: true });
  }

  function init() { Array.prototype.forEach.call(document.querySelectorAll(".pyn-visit"), setup); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
