/* Section 3 · New in: her lit vitrine (chunk 23b §5.3), around the travelling strip (chunk 23 §7 section 3, timeline S).
   - The line "8 pieces added this month." counts the pieces in this rail, so it stays true.
   - Entrance, timeline V (once, as the strip's top passes 80 % of the view):
       1. 0–600 ms: the lamp switches on (a short flicker to full light; linear);
       2. from 600 ms: the cards in view slide along the rail from the right into the case, one after another
          (90 ms apart, 760 ms each, about 600 px of travel, soft deceleration), each with its reflection;
       3. then the drift starts. Reduced motion or a fast flick: the finished case at once.
   - The lamp's light breathes (10 s) only while this section owns the view (PynAmbient.register).
   - The strip drifts left (22 px/s laptop, 16 px/s phone); stops (300 ms) only for real pointer movement over a card, a
     finger, keyboard focus inside, or an open sheet, and starts again 1.6 s after; a pointer resting still for 2 s lets
     it go on. A finger or the mouse can drag it (direction lock after 8 px; a drag of more than 6 px cancels the click).
     Copies: as many sets as the screen needs, hidden from screen readers and the keyboard. Runs only while it is on
     screen and the tab is shown. Reduced motion, or fewer than six pieces: a still row, resting centred. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  function setup(strip) {
    var view = strip.querySelector(".pyn-strip__view"), track = strip.querySelector(".pyn-strip__track");
    var originals = Array.prototype.slice.call(track.children), n = originals.length;
    var sec = strip.closest(".pyn-newin"), vit = strip.closest("[data-vitrine]");
    if (sec) sec.querySelectorAll("[data-newin-count]").forEach(function (c) { c.textContent = String(n); });

    if (n < 6) { strip.classList.add("is-still", "is-few"); return; }
    if (reduce) {
      strip.classList.add("is-still");
      requestAnimationFrame(function () { view.scrollLeft = (view.scrollWidth - view.clientWidth) / 2; });
      return;
    }

    var setW = 0, x = 0, speed = 0, glide = 0, last = 0, raf = 0, visible = false, startAt = Infinity;
    var causes = {}, resumeAt = 0, drag = null, suppressClick = false, lastMouse = { x: -1, y: -1 }, restTimer = 0;
    function base() { return window.innerWidth < 900 ? 16 : 22; }
    function gap() { return parseFloat(getComputedStyle(track).columnGap) || 0; }
    function measure() { var g = gap(); setW = 0; originals.forEach(function (el) { setW += el.offsetWidth + g; }); }

    function ensureCopies() {
      measure(); if (!setW) return;
      var need = Math.ceil(view.offsetWidth / setW) + 1, have = track.children.length / n - 1;
      while (have < need) {
        originals.forEach(function (el) {
          var c = el.cloneNode(true);
          c.classList.add("is-copy"); c.classList.remove("is-sliding");
          c.setAttribute("aria-hidden", "true");
          c.querySelectorAll("a, button").forEach(function (b) { b.setAttribute("tabindex", "-1"); });
          track.appendChild(c);
        });
        have++;
      }
      if (window.PynFrame) window.PynFrame.watch(track);
    }

    /* Start centred on the middle card; arrivals spread out from the centre */
    function centre() {
      var mid = originals[Math.floor(n / 2) - 1];
      x = view.offsetWidth / 2 - (mid.offsetLeft + mid.offsetWidth / 2);
      norm(); paint();
    }
    function norm() { if (!setW) return; while (x <= -setW) x += setW; while (x > 0) x -= setW; }
    function paint() { track.style.transform = "translate3d(" + x.toFixed(2) + "px,0,0)"; }

    function paused(now) {
      for (var k in causes) if (causes[k]) return true;
      return now < resumeAt || document.documentElement.classList.contains("is-locked") || now < startAt;
    }
    function cause(name, on) {
      if (on) causes[name] = true;
      else if (causes[name]) { causes[name] = false; resumeAt = performance.now() + 1600; }
    }

    function tick(now) {
      raf = 0;
      var dt = Math.min(64, now - (last || now)) / 1000; last = now;
      var want = paused(now) || drag ? 0 : base();
      var tc = want > speed ? 0.4 : 0.1;
      speed += (want - speed) * Math.min(1, dt / tc);
      if (!want && speed < 0.05) speed = 0;
      if (!drag) {
        x -= speed * dt;
        if (glide) { x += glide * dt; glide *= Math.pow(0.004, dt); if (Math.abs(glide) < 4) glide = 0; }
      }
      norm(); paint();
      if (visible && !document.hidden) raf = requestAnimationFrame(tick);
    }
    function run() { if (!raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); } }

    /* Real pointer movement over a card stops it; scroll-made events (same coordinates) are ignored */
    if (finePointer) {
      view.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse" || drag) return;
        if (e.clientX === lastMouse.x && e.clientY === lastMouse.y) return;
        lastMouse = { x: e.clientX, y: e.clientY };
        var onCard = e.target.closest && e.target.closest(".pyn-strip__card");
        cause("hover", !!onCard);
        clearTimeout(restTimer);
        if (onCard) restTimer = setTimeout(function () { cause("hover", false); }, 2000);
      });
      view.addEventListener("pointerleave", function () { clearTimeout(restTimer); cause("hover", false); });
    }

    /* Keyboard focus: stop, and slide the focused card fully into view, clear of the fade */
    strip.addEventListener("focusin", function (e) {
      cause("focus", true);
      var card = e.target.closest(".pyn-strip__card"); if (!card) return;
      var fade = parseFloat(getComputedStyle(strip).getPropertyValue("--fade")) || 0;
      var left = card.offsetLeft + x, right = left + card.offsetWidth, w = view.offsetWidth;
      if (left < fade + 8) x += fade + 8 - left; else if (right > w - fade - 8) x -= right - (w - fade - 8);
      norm(); paint(); view.scrollLeft = 0;
    });
    strip.addEventListener("focusout", function (e) { if (!strip.contains(e.relatedTarget)) cause("focus", false); });

    /* Dragging (finger or mouse), with a direction lock */
    view.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, sx: x, lock: null, moved: 0, t: performance.now(), lx: e.clientX, v: 0, type: e.pointerType };
      if (e.pointerType !== "mouse") cause("touch", true);
    });
    view.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (!drag.lock && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
        drag.lock = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        if (drag.lock === "x") { try { view.setPointerCapture(e.pointerId); } catch (err) {} strip.classList.add("is-dragging"); }
      }
      if (drag.lock !== "x") return;
      var now = performance.now(), dt = Math.max(1, now - drag.t);
      drag.v = (e.clientX - drag.lx) / dt * 1000; drag.t = now; drag.lx = e.clientX;
      drag.moved = Math.max(drag.moved, Math.abs(dx));
      x = drag.sx + dx; norm(); paint();
    });
    function endDrag(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      if (drag.lock === "x") { glide = Math.max(-1600, Math.min(1600, drag.v)); if (drag.moved > 6) suppressClick = true; }
      if (drag.type !== "mouse") cause("touch", false);
      strip.classList.remove("is-dragging"); drag = null; run();
    }
    view.addEventListener("pointerup", endDrag);
    view.addEventListener("pointercancel", endDrag);
    view.addEventListener("click", function (e) { if (suppressClick) { e.preventDefault(); e.stopPropagation(); suppressClick = false; } }, true);
    view.addEventListener("dragstart", function (e) { e.preventDefault(); });

    /* Runs only while on screen and the tab is shown; starts 900 ms after it first arrives */
    new IntersectionObserver(function (es) {
      visible = es[0].intersectionRatio >= 0.4 || (es[0].isIntersecting && es[0].intersectionRect.height > window.innerHeight * 0.4);
      if (visible) run();
    }, { threshold: [0, 0.4] }).observe(strip);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) run(); });
    document.addEventListener("pyn:sheet", function () { run(); });

    var rw = window.innerWidth;
    window.addEventListener("resize", function () { if (window.innerWidth === rw) return; rw = window.innerWidth; ensureCopies(); norm(); paint(); });
    ensureCopies(); centre();

    /* The vitrine's entrance: the lamp, then the cards in view slide in from the right, then the drift */
    function place(o) {
      if (!vit || o.instant) { if (vit) vit.classList.remove("is-waiting"); startAt = performance.now() + 300; run(); return; }
      var w = view.getBoundingClientRect(), inView = [];
      Array.prototype.forEach.call(track.children, function (el) {
        var r = el.getBoundingClientRect();
        if (r.right > w.left && r.left < w.right) inView.push(el);
      });
      inView.sort(function (a, b) { return a.getBoundingClientRect().left - b.getBoundingClientRect().left; });
      var slide = window.innerWidth < 900 ? 320 : 600;
      inView.forEach(function (el, i) {
        el.classList.add("is-sliding");
        el.style.setProperty("--pd", (600 + i * 90) + "ms");
        el.style.setProperty("--slide", slide + "px");
      });
      vit.classList.add("is-placing"); vit.classList.remove("is-waiting");
      var total = 600 + inView.length * 90 + 760;
      startAt = performance.now() + total + 200; run();
      setTimeout(function () {
        vit.classList.remove("is-placing");
        inView.forEach(function (el) { el.classList.remove("is-sliding"); });
      }, total + 100);
    }
    if (vit) vit.classList.add("is-waiting");
    if (window.PynMotion) window.PynMotion.onArrive(view, place); else place({ instant: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); norm(); paint(); });
  }

  /* The lamp's slow breath, only while this section owns the view (the arbiter adds .is-living) */
  function lamp() {
    document.querySelectorAll(".pyn-newin").forEach(function (sec) {
      if (window.PynAmbient && window.PynAmbient.register) window.PynAmbient.register(sec, { start: function () {}, stop: function () {} });
    });
  }
  function init() { document.querySelectorAll("[data-strip]").forEach(setup); lamp(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
