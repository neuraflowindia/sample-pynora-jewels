/* Section 7 · Decode the piece (chunk 23c §5.7, §17 row 11). The pins on the tray and the parts in the list choose a part;
   the guided loupe (1.6×) glides to it on the tray and its line opens in the list.
   Arrival (the new T3; the days' stage rises away above it): the class "is-arriving" plays the four stages in CSS
   (drawing 0–1800 ms, tray 200–1000 ms with its glint, pins 900–1500 ms, parts 1000–1600 ms); the loupe settles on the
   first part at about 1.6 s; at 2 s everything rests ("is-arrived"). A fast flick or reduced motion shows it at once.
   While Decode owns the view (the ambient arbiter: never off screen, on a hidden tab or under reduced motion) the
   compass rosette behind the tray turns once in 160 s. The parts advance by themselves every 2.5 s, like the five days
   (session 29, the owner): a pin or a part chosen by the visitor stays 5 s, then the 2.5 s steps go on (PynMotion.cycle:
   only while Decode is in view, never on a hidden tab, never under reduced motion).
   The hand-over from the five days: one crimson-and-gold point travels on a fine gold arc from the day's picture into
   pin 1 as Decode scrolls in (see "The carried point" below and in the CSS). */
(function () {
  "use strict";
  var ZOOM = 1.6, STEP = 2500, HOLD = 5000, TURN = 160000;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  function $$(sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); }

  function setup(sec) {
    var bench = sec.querySelector("[data-decode]"), over = sec.querySelector(".pyn-dc__over"), pins = $$(".pyn-dc__pin", sec), pts = $$(".pyn-dc__pt", sec);
    var parts = $$(".pyn-dc__part", sec), lens = sec.querySelector(".pyn-dc__lens"), lensN = sec.querySelector(".pyn-dc__lensn");
    var pic = sec.querySelector(".pyn-dc__pic"), turn = sec.querySelector(".dc-turn");
    if (!bench || !pins.length || !pts.length) return;
    var cur = 0, started = false, ready = false, living = false, api = null;

    function place() {
      if (!over || !lens) return;
      var ob = over.getBoundingClientRect(), w = ob.width, h = ob.height;
      if (!w) return;
      var pin = pins[cur], px = parseFloat(pin.style.left) / 100 * w, py = parseFloat(pin.style.top) / 100 * h;
      var lr = lens.offsetWidth / 2;
      lens.style.setProperty("--lx", (px - lr) + "px"); lens.style.setProperty("--ly", (py - lr) + "px");
      lens.style.setProperty("--liw", (w * ZOOM) + "px");
      lens.style.setProperty("--lix", (-(px * ZOOM - lr)) + "px"); lens.style.setProperty("--liy", (-(py * ZOOM - lr)) + "px");
      if (lensN) lensN.textContent = String(cur + 1);
    }
    function pick(i, byVisitor) {
      if (byVisitor && api) { api.go(i); return; }
      if (i === cur) return;
      cur = i;
      pins.forEach(function (p, k) { p.setAttribute("aria-pressed", k === i ? "true" : "false"); });
      pts.forEach(function (p, k) { p.setAttribute("aria-expanded", k === i ? "true" : "false"); });
      parts.forEach(function (p, k) { p.classList.toggle("is-on", k === i); });
      place();
    }
    pins.forEach(function (p, i) {
      p.addEventListener("click", function () { pick(i, true); });
      if (canHover) p.addEventListener("pointerenter", function () { if (ready) pick(i, true); });
    });
    pts.forEach(function (p, i) {
      p.addEventListener("click", function () { pick(i, true); });
      p.addEventListener("keydown", function (e) {
        var to = e.key === "ArrowDown" ? i + 1 : e.key === "ArrowUp" ? i - 1 : null;
        if (to === null || to < 0 || to >= pts.length) return;
        e.preventDefault(); pts[to].focus(); pick(to, true);
      });
    });

    /* ---------- Arrival ---------- */
    function rest() { sec.classList.add("is-drawn", "is-arrived", "has-lens"); sec.classList.remove("is-arriving"); ready = true; place(); }
    function start(instant) {
      if (started) return;
      started = true;
      if (instant || reduce) { rest(); return; }
      sec.classList.add("is-arriving");
      setTimeout(function () { ready = true; place(); sec.classList.add("has-lens"); }, 1600);
      setTimeout(rest, 2000);
    }
    /* It plays once the bench is well in view (40 % of it, or half the screen where the bench is taller than the screen: a
       phone on its side), so the stages are seen; a page opened or flicked past it finishes at once */
    if (!reduce && "IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting || (e.intersectionRatio < .4 && e.intersectionRect.height < window.innerHeight * .5)) return;
          io.disconnect();
          start((window.PynMotion && window.PynMotion.fast && window.PynMotion.fast()) || e.boundingClientRect.bottom < 0);
        });
      }, { threshold: [0, .1, .2, .3, .4] });
      io.observe(bench);
      if (window.PynMotion && window.PynMotion.onArrive) window.PynMotion.onArrive(bench, function (o) { if (o && o.instant && bench.getBoundingClientRect().bottom < 0) { io.disconnect(); start(true); } });
      window.addEventListener("scroll", function onS() {
        if (started) { window.removeEventListener("scroll", onS); return; }
        if (bench.getBoundingClientRect().bottom < 0) { io.disconnect(); start(true); }
      }, { passive: true });
    } else start(true);

    /* ---------- The timed steps (the same timer as the five days) ---------- */
    function show(i) {
      if (i === cur) return;
      cur = i;
      pins.forEach(function (p, k) { p.setAttribute("aria-pressed", k === i ? "true" : "false"); });
      pts.forEach(function (p, k) { p.setAttribute("aria-expanded", k === i ? "true" : "false"); });
      parts.forEach(function (p, k) { p.classList.toggle("is-on", k === i); });
      place();
    }
    if (window.PynMotion && window.PynMotion.cycle) {
      api = window.PynMotion.cycle(sec, { count: pts.length, step: STEP, hold: HOLD, start: 0, show: function (i) { show(i); } });
    }

    /* ---------- Living (only while Decode owns the view): the rosette ---------- */
    var raf = 0, angle = 0, last = 0;
    function spin(now) {
      if (!living) { raf = 0; return; }
      var dt = last ? Math.min(100, now - last) : 0; last = now;
      angle = (angle + dt / TURN * 360) % 360;
      if (turn) turn.setAttribute("transform", "rotate(" + angle.toFixed(3) + " 768 272)");
      raf = requestAnimationFrame(spin);
    }
    if (window.PynAmbient && window.PynAmbient.register) window.PynAmbient.register(sec, {
      start: function () { living = true; last = 0; if (!raf && turn) raf = requestAnimationFrame(spin); },
      stop: function () { living = false; if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    });

    /* ---------- The carried point: from the days' picture into pin 1 (tied to the scroll, eased) ---------- */
    (function carry() {
      var fe = document.getElementById("functions"), fig = sec.querySelector(".pyn-dc__figure");
      if (reduce || !fe || !fig || !window.requestAnimationFrame) return;
      var NS = "http://www.w3.org/2000/svg", box = document.createElement("div"), svg = document.createElementNS(NS, "svg"), arc = document.createElementNS(NS, "path");
      var dot = document.createElement("span");
      box.className = "pyn-dc__carry"; box.setAttribute("aria-hidden", "true"); dot.className = "pyn-dc__cpt";
      arc.setAttribute("pathLength", "1"); arc.style.strokeDasharray = "1 1";
      svg.appendChild(arc); box.appendChild(svg); box.appendChild(dot); document.body.appendChild(box);
      var want = 0, shown = -1, raf = 0;
      function target() {
        var vh = window.innerHeight, top = sec.getBoundingClientRect().top;
        return Math.max(0, Math.min(1, (vh - top) / (vh * .55)));
      }
      function draw(t) {
        var img = fe.querySelector(".pyn-fe__day.is-on .pn-img") || fe.querySelector(".pn-img");
        var a = img.getBoundingClientRect(), f = fig.getBoundingClientRect(), pin = pins[0];
        var sx = a.left + a.width / 2, sy = a.bottom - 4;
        var ex = f.left + 5 + parseFloat(pin.style.left) / 100 * (f.width - 10), ey = f.top + 5 + parseFloat(pin.style.top) / 100 * (f.height - 10);
        var c1x = sx, c1y = sy + .45 * (ey - sy), c2x = ex, c2y = ey - .5 * (ey - sy);
        arc.setAttribute("d", "M" + sx + " " + sy + "C" + c1x + " " + c1y + " " + c2x + " " + c2y + " " + ex + " " + ey);
        var u = 1 - t, x = u * u * u * sx + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * ex, y = u * u * u * sy + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * ey;
        dot.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
        var live = t > .002 && t < .995;
        dot.style.opacity = live ? String(Math.min(1, t * 12)) : "0";
        arc.style.strokeDashoffset = String(1 - t);
        arc.style.opacity = live ? String(Math.min(.85, t * 6, (1 - t) * 6)) : "0";
        sec.classList.toggle("is-carry", t < .995);
      }
      function frame() {
        raf = 0;
        var d = want - (shown < 0 ? want : shown);
        shown = Math.abs(d) < .002 ? want : shown + d * .2;
        draw(shown);
        if (shown !== want) raf = requestAnimationFrame(frame);
      }
      /* on a phone the day's words stand between the picture and the bench: the line would run through them, so it stays away */
      var narrow = window.matchMedia("(max-width: 899px)");
      function update() {
        box.hidden = narrow.matches;
        if (narrow.matches) { if (raf) { cancelAnimationFrame(raf); raf = 0; } shown = -1; sec.classList.remove("is-carry"); return; }
        want = target(); if (!raf) raf = requestAnimationFrame(frame);
      }
      window.addEventListener("scroll", update, { passive: true });
      window.addEventListener("resize", update);
      update();
    })();

    window.addEventListener("resize", place);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    if (pic && pic.querySelector("img")) pic.querySelector("img").addEventListener("load", place);
    place();
  }

  function init() { $$(".pyn-dc").forEach(setup); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
