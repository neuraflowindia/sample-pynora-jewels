/* Pynora store · motion core (chunk 23 §10, reworked for chunk 23b §7 and §13).
   - Arrivals: an element with data-arrive plays once as its top passes 80 % of the view (.is-in), then rests (.is-done).
   - PynMotion.onArrive(el, fn): fn({ instant }) runs once when el's top passes 80 % of the view. instant is true under the
     device's reduced-motion setting and after a fast flick (the section shows its finished state at once).
   - PynMotion.scrub(el, fn): while el is near the view, fn({ enter, leave, through, rect }) runs on every scroll frame:
       enter   0 when el's top is at the view's bottom, 1 when it reaches the view's top;
       leave   0 while el's top is at or below the view's top, 1 when el has scrolled fully above the view;
       through 0 when el's top meets the view's bottom, 1 when its bottom leaves the view's top.
     Under reduced motion fn runs once with { enter: 1, leave: 0, through: .5 } and never again.
   - PynAmbient.register(section, { start, stop }): the ambient arbiter. Only ONE registered living background runs at a
     time: the section that owns the most of the view (at least 35 % of the view's height, or 60 % of itself when it is
     shorter). Everything stops on a hidden tab and never starts under reduced motion.
   - PynMotion.arrivals(scope): wires data-arrive inside content a script added later.
   - Fast scrolling (more than about three views a second) shows end states at once, so a flick never meets a blank.
   - Finished without script: the "before" states exist only under html.js. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $$(sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  /* Scroll speed, in views per second */
  var lastY = window.scrollY, lastT = performance.now(), speed = 0;
  window.addEventListener("scroll", function () {
    var now = performance.now(), dt = now - lastT;
    if (dt > 16) { speed = Math.abs(window.scrollY - lastY) / window.innerHeight / (dt / 1000); lastY = window.scrollY; lastT = now; }
  }, { passive: true });
  function fast() { return speed > 3; }

  /* ---------- Arrivals ---------- */
  function finish(el) { el.classList.remove("is-in"); el.classList.add("is-done"); }
  function play(el) {
    if (el.classList.contains("is-in") || el.classList.contains("is-done")) return;
    if (reduce || fast()) { finish(el); return; }
    el.classList.add("is-in");
    var d = parseFloat(getComputedStyle(el).getPropertyValue("--d")) || 0;
    var hold = el.getAttribute("data-arrive") === "draw" ? 2800 : 2000;
    setTimeout(function () { finish(el); }, d + hold);
  }
  var arriveMargin = "0px 0px -20% 0px"; // the top passes 80 % of the view
  function arrivals(scope) {
    var els = $$("[data-arrive]", scope);
    if (reduce || !("IntersectionObserver" in window)) { els.forEach(finish); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { play(e.target); io.unobserve(e.target); } });
    }, { rootMargin: arriveMargin, threshold: 0 });
    els.forEach(function (el) { io.observe(el); });
    /* Anything already scrolled past (for example after a jump to #visit) is finished */
    window.addEventListener("scroll", function () {
      els.forEach(function (el) { if (!el.classList.contains("is-done") && !el.classList.contains("is-in") && el.getBoundingClientRect().bottom < 0) finish(el); });
    }, { passive: true });
  }

  function onArrive(el, fn) {
    var fired = false;
    function fire(instant) { if (fired) return; fired = true; fn({ instant: !!instant }); }
    if (reduce || !("IntersectionObserver" in window)) { fire(true); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); fire(fast() || el.getBoundingClientRect().bottom < 0); } });
    }, { rootMargin: arriveMargin, threshold: 0 });
    io.observe(el);
    window.addEventListener("scroll", function onS() {
      if (fired) { window.removeEventListener("scroll", onS); return; }
      if (el.getBoundingClientRect().bottom < 0) { io.disconnect(); fire(true); }
    }, { passive: true });
  }

  /* ---------- Scroll-tied movement (disassembly as a section leaves, the scroll story) ---------- */
  var scrubs = [], ticking = false;
  function measure(s) {
    var r = s.el.getBoundingClientRect(), vh = window.innerHeight;
    s.fn({ enter: clamp((vh - r.top) / vh), leave: clamp(-r.top / r.height), through: clamp((vh - r.top) / (r.height + vh)), rect: r });
  }
  function frame() {
    ticking = false;
    scrubs.forEach(function (s) { if (s.near) measure(s); });
  }
  function request() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  function scrub(el, fn) {
    if (reduce) { fn({ enter: 1, leave: 0, through: .5, rect: el.getBoundingClientRect() }); return; }
    var s = { el: el, fn: fn, near: true };
    scrubs.push(s);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { s.near = e.isIntersecting; if (s.near) request(); });
      }, { rootMargin: "50% 0px 50% 0px" }).observe(el);
    }
    measure(s);
  }
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", function () { scrubs.forEach(function (s) { s.near = true; }); request(); });

  /* ---------- The ambient arbiter: one living background at a time ---------- */
  var amb = [], current = null, ambTick = false;
  function owner() {
    var vh = window.innerHeight, best = null, bestH = 0;
    amb.forEach(function (a) {
      var r = a.el.getBoundingClientRect(), vis = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
      var ok = vis >= vh * .35 || (r.height > 0 && vis >= r.height * .6);
      if (ok && vis > bestH) { best = a; bestH = vis; }
    });
    return best;
  }
  function arbitrate() {
    ambTick = false;
    var next = document.hidden ? null : owner();
    if (next === current) return;
    if (current) { try { current.stop(); } catch (e) {} current.el.classList.remove("is-living"); }
    current = next;
    if (current) { current.el.classList.add("is-living"); try { current.start(); } catch (e) {} }
  }
  function requestArb() { if (!ambTick) { ambTick = true; requestAnimationFrame(arbitrate); } }
  function register(el, sys) {
    if (reduce || !el || !sys) return;
    amb.push({ el: el, start: sys.start || function () {}, stop: sys.stop || function () {} });
    requestArb();
  }
  window.addEventListener("scroll", requestArb, { passive: true });
  window.addEventListener("resize", requestArb);
  document.addEventListener("visibilitychange", requestArb);

  window.PynMotion = { play: play, finish: finish, fast: fast, arrivals: arrivals, onArrive: onArrive, scrub: scrub, reduce: reduce, clamp: clamp };
  window.PynAmbient = window.PynAmbient || {};
  window.PynAmbient.register = register;
  window.PynAmbient.current = function () { return current ? current.el : null; };

  function init() { arrivals(document); requestArb(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
