/* Section 3 · New in: the zari runner and its moving row (chunk 23c §5.3, §17 rows 6, 12, 17, E).
   - Opening (once, as the runner's top passes 80 % of the view; PynMotion.onArrive):
       1. 0–900 ms: the runner unrolls from the centre to both edges; two slim gold rollers ride its edges out of the
          screen (travel easing);
       2. each piece in view rises and fades in as the cloth's edge passes it, from the middle out, so the cloth is never
          empty; the photographs are fetched one screen before the runner comes into view;
       3. then the row starts moving; its speed eases up over 800 ms.
     Reduced motion, a fast flick or arriving from below: the open runner and a still or moving row at once.
   - The row moves left at 80 px/s on laptops, 56 px/s on phones. It slows to a stop while the mouse is anywhere over
     the row (it stays stopped for as long as the mouse is there, moving or still) and starts again the moment the mouse
     leaves it (session 30, the owner's words: "It should only move when the mouse shifts from over it, as soon as the
     mouse goes away"). A finger, keyboard focus inside or an open sheet also stop it; after those it starts again 1.6 s
     later. A finger or the mouse can drag it (direction
     lock after 8 px; a drag of more than 6 px cancels the click). Copies: as many sets as the screen needs, hidden from
     screen readers and the keyboard. Runs only while it is on screen and the tab is shown. Reduced motion, or fewer than
     six pieces: a still row, resting centred, that scrolls sideways by hand.
   - The tissue's sheen shifts a little with the scroll (light on silk; PynMotion.scrub). No timed travelling sheen.
   - The section registers with the arbiter (its living part is the moving row). */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var M = window.PynMotion;

  function setup(strip) {
    var view = strip.querySelector(".pyn-strip__view"), track = strip.querySelector("[data-moving]");
    var runner = strip.closest("[data-runner]"), sec = strip.closest(".pyn-newin");
    var originals = Array.prototype.slice.call(track.children), n = originals.length;
    var sheen = runner && runner.querySelector(".pyn-runner__sheen");

    if (sheen && M && M.scrub && !reduce) M.scrub(runner, function (s) { sheen.style.setProperty("--sx", ((s.through - .5) * -360).toFixed(1) + "px"); });

    if (n < 6) { strip.classList.add("is-still", "is-few"); return; }
    if (reduce) {
      strip.classList.add("is-still");
      requestAnimationFrame(function () { view.scrollLeft = (view.scrollWidth - view.clientWidth) / 2; });
      return;
    }

    var setW = 0, x = 0, speed = 0, glide = 0, last = 0, raf = 0, visible = false, startAt = Infinity;
    var causes = {}, resumeAt = 0, drag = null, suppressClick = false, kept = false;
    function base() { return window.innerWidth < 900 ? 56 : 80; }
    function gap() { return parseFloat(getComputedStyle(track).columnGap) || 0; }
    function measure() { var g = gap(); setW = 0; originals.forEach(function (el) { setW += el.offsetWidth + g; }); }

    function ensureCopies() {
      measure(); if (!setW) return;
      var need = Math.ceil(view.offsetWidth / setW) + 1, have = track.children.length / n - 1;
      while (have < need) {
        originals.forEach(function (el) {
          var c = el.cloneNode(true);
          c.classList.add("is-copy");
          c.setAttribute("aria-hidden", "true");
          c.querySelectorAll("a, button").forEach(function (b) { b.setAttribute("tabindex", "-1"); });
          track.appendChild(c);
        });
        have++;
      }
    }

    /* Start centred on the middle piece */
    function centre() {
      var mid = originals[Math.floor(n / 2) - 1];
      x = view.offsetWidth / 2 - (mid.offsetLeft + mid.offsetWidth / 2);
      norm(); paint();
    }
    /* the piece the keyboard is on stays where it was brought (kept): a jump to its copy would put it off the screen */
    function norm() { if (!setW || kept) return; while (x <= -setW) x += setW; while (x > 0) x -= setW; }
    function paint() { track.style.transform = "translate3d(" + x.toFixed(2) + "px,0,0)"; }

    function paused(now) {
      for (var k in causes) if (causes[k]) return true;
      return now < resumeAt || document.documentElement.classList.contains("is-locked") || now < startAt;
    }
    function cause(name, on, now) {
      if (on) causes[name] = true;
      else if (causes[name]) { causes[name] = false; if (!now) resumeAt = performance.now() + 1600; }
    }

    /* Speed eases towards its target: up over about 800 ms, down over about 300 ms */
    function tick(now) {
      raf = 0;
      var dt = Math.min(64, now - (last || now)) / 1000; last = now;
      var want = paused(now) || drag ? 0 : base();
      var tc = want > speed ? 0.27 : 0.1;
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

    /* The mouse anywhere over the row stops it for as long as it stays there; leaving starts it again at once (no wait,
       and any earlier wait is cancelled, so the row moves the moment the mouse is away) */
    if (finePointer) {
      var overRow = function (e) { if (e.pointerType === "mouse") cause("hover", true); };
      view.addEventListener("pointerenter", overRow);
      view.addEventListener("pointermove", overRow);   // a mouse already over the row when the page settles
      view.addEventListener("pointerleave", function (e) {
        if (e.pointerType !== "mouse") return;
        cause("hover", false, true); resumeAt = 0; run();
      });
    }

    /* Keyboard focus: stop, and bring the focused piece fully into view */
    strip.addEventListener("focusin", function (e) {
      cause("focus", true);
      var card = e.target.closest(".pyn-ni"); if (!card) return;
      var left = card.offsetLeft + x, right = left + card.offsetWidth, w = view.offsetWidth, m = 24;
      if (left < m) x += m - left; else if (right > w - m) x -= right - (w - m);
      kept = !drag; norm(); paint(); view.scrollLeft = 0;
    });
    strip.addEventListener("focusout", function (e) { if (!strip.contains(e.relatedTarget)) { kept = false; cause("focus", false); } });

    /* Dragging (finger or mouse), with a direction lock */
    view.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      kept = false; norm();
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

    /* Runs only while on screen and the tab is shown */
    new IntersectionObserver(function (es) {
      var e = es[es.length - 1]; // the latest, when several crossings arrive together
      visible = e.intersectionRatio >= 0.4 || (e.isIntersecting && e.intersectionRect.height > window.innerHeight * 0.4);
      if (visible) run();
    }, { threshold: [0, 0.4] }).observe(strip);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) run(); });
    document.addEventListener("pyn:sheet", function () { run(); });

    var rw = window.innerWidth;
    window.addEventListener("resize", function () { if (window.innerWidth === rw) return; rw = window.innerWidth; ensureCopies(); norm(); paint(); });
    ensureCopies(); centre();

    /* 1. The unrolling: one eased value moves both rollers outwards and opens the cloth to exactly where they are */
    function unrollCloth(ms) {
      var cloth = runner.querySelector(".pyn-runner__cloth"), rolls = runner.querySelectorAll(".pyn-runner__roller");
      var W = runner.offsetWidth, far = W / 2 + 40, t0 = performance.now();
      runner.classList.add("is-unrolling"); runner.classList.remove("is-rolled");
      function f(now) {
        var t = Math.min(1, (now - t0) / ms), e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        var d = far * e, open = Math.max(0, W / 2 - d);
        cloth.style.clipPath = "inset(-40px " + open.toFixed(1) + "px -40px " + open.toFixed(1) + "px)";
        rolls[0].style.translate = (-d).toFixed(1) + "px 0"; rolls[1].style.translate = d.toFixed(1) + "px 0";
        if (t < 1) requestAnimationFrame(f);
        else { cloth.style.clipPath = ""; rolls[0].style.translate = rolls[1].style.translate = ""; runner.classList.remove("is-unrolling"); }
      }
      requestAnimationFrame(f);
    }

    /* The opening: unroll, the pieces one by one, then the row */
    function open(o) {
      if (!runner || o.instant) {
        if (runner) runner.classList.remove("is-rolled", "is-waiting");
        startAt = performance.now() + 300; run(); return;
      }
      var unroll = 900, w = view.getBoundingClientRect(), half = w.width / 2, inView = [];
      Array.prototype.forEach.call(track.children, function (el) {
        var r = el.getBoundingClientRect();
        if (r.right > w.left && r.left < w.right) inView.push(el);
      });
      /* when the cloth's edge reaches the middle of a piece: the unrolling's easing, read backwards (one --pi is 80 ms) */
      inView.forEach(function (el) {
        var r = el.getBoundingClientRect(), e = Math.min(1, Math.abs(r.left + r.width / 2 - w.left - half) / (half + 40));
        var t = e < .5 ? Math.cbrt(e / 4) : 1 - Math.cbrt(2 * (1 - e)) / 2;
        el.style.setProperty("--pi", (t * unroll / 80).toFixed(2));
      });
      unrollCloth(unroll);
      void runner.offsetWidth;
      runner.classList.add("is-showing"); runner.classList.remove("is-waiting");
      var shown = unroll + 620;
      startAt = performance.now() + shown; run();
      setTimeout(function () {
        runner.classList.remove("is-showing");
        Array.prototype.forEach.call(track.children, function (el) { el.style.removeProperty("--pi"); });
      }, shown + 100);
    }
    if (runner && "IntersectionObserver" in window) {
      var near = new IntersectionObserver(function (es) {
        if (!es.some(function (x) { return x.isIntersecting; })) return;
        near.disconnect(); track.querySelectorAll("img[loading]").forEach(function (im) { im.loading = "eager"; });
      }, { rootMargin: "100% 0px" });
      near.observe(runner);
    }
    if (runner && M && M.onArrive) {
      var top = runner.getBoundingClientRect().top;
      if (top > window.innerHeight * .8) runner.classList.add("is-rolled", "is-waiting");
      M.onArrive(runner, open);
    } else open({ instant: true });
  }

  /* The arbiter: this section's living part is the moving row itself (it runs whenever it is on screen) */
  function register() {
    document.querySelectorAll(".pyn-newin").forEach(function (sec) {
      if (window.PynAmbient && window.PynAmbient.register) window.PynAmbient.register(sec, { start: function () {}, stop: function () {} });
    });
  }
  function init() { document.querySelectorAll(".pyn-newin [data-strip]").forEach(setup); register(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
