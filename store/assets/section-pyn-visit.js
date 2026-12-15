/* Section 9 · Visit us in Karnal (chunk 23c §5.9): the painted map assembles, then the card slides in.
   - Starts when about 35 % of the section's height is in view (or the section fills most of the view). T1: the gold
     thread draws across the seam with Kind words (520 ms) and gathers into the route's start on the map (340 ms);
     the map's own timeline runs in CSS (.is-in) and is finished by 1.8 s; the card follows at 1.8 s (500 ms).
   - Reduced motion, or the section already scrolled past: everything finished at once, the card shown. A fast flick or
     a jump waits for the scroll to settle (about 120 ms), then plays here or shows finished if it carried past.
   - The card's "Open now · until 8 pm" / "Opens at 11 am" line is worked out in Karnal time (Asia/Kolkata) whatever
     the visitor's own clock zone, and refreshed every minute while the page is open (hidden without script).
   - The living state (the pin breathes, a glint on the route every 10 s) runs through the arbiter, which only lets it
     run while this section owns the view and the tab is visible. */
(function () {
  "use strict";
  var OPEN_H = 11, CLOSE_H = 20;

  function karnalNow() {
    try {
      var parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date());
      var h = 0, m = 0;
      parts.forEach(function (p) { if (p.type === "hour") h = +p.value; if (p.type === "minute") m = +p.value; });
      return h + m / 60;
    } catch (e) {
      var d = new Date(), u = d.getUTCHours() + d.getUTCMinutes() / 60 + 5.5;
      return u >= 24 ? u - 24 : u;
    }
  }
  function openLine(sec) {
    var line = sec.querySelector("[data-open-now]"), txt = sec.querySelector("[data-open-text]");
    if (!line || !txt) return;
    function update() {
      var t = karnalNow(), open = t >= OPEN_H && t < CLOSE_H;
      txt.textContent = open ? "Open now · until 8 pm" : (t >= CLOSE_H ? "Opens tomorrow at 11 am" : "Opens at 11 am");
      line.classList.toggle("is-open", open);
      line.hidden = false;
    }
    update();
    setInterval(update, 60000);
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
      later(function () { card.classList.add("is-in"); }, 1800);
      later(function () { card.classList.remove("is-in"); card.classList.add("is-done"); }, 2350);
    }
    function instant() { if (started) return; started = true; finishAll(); }

    /* A fast flick or a jump (for example the header's "Visit us") waits until the scroll has settled: if it settles
       in this section the map assembles in front of the visitor; if it has carried past, everything shows finished. */
    var lastScroll = 0, waiting = 0;
    function enough() {
      var r = sec.getBoundingClientRect(), vh = window.innerHeight;
      var vis = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
      return vis >= Math.min(r.height * .35, vh * .6);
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
    var io = new IntersectionObserver(function () { check(); if (started) io.disconnect(); }, { threshold: [0, .1, .2, .3, .35, .4, .5, .6, .8, 1] });
    io.observe(sec);
    window.addEventListener("scroll", function onS() { lastScroll = performance.now(); if (started) { window.removeEventListener("scroll", onS); return; } check(); }, { passive: true });
  }

  function init() { Array.prototype.forEach.call(document.querySelectorAll(".pyn-visit"), setup); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
