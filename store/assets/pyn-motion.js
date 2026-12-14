/* Pynora store · when arrivals and hand-overs play (chunk 23 §10).
   - An element with data-arrive plays once as its top passes 96 % of the screen's height (.is-in), then rests (.is-done).
     Hand-overs (data-entrance t1|t2) start as the section's top reaches 58 % of the screen.
   - Fast scrolling (more than about three screens a second) shows end states at once, so a flick never meets a blank.
   - Reduced motion (the device's own setting): everything is finished at once; no hand-overs.
   - Hand-overs (data-entrance="t1" | "t2") change only the section's ground; words and pictures arrive on their own. */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $$(sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); }

  /* Scroll speed, in screens per second */
  var lastY = window.scrollY, lastT = performance.now(), speed = 0;
  window.addEventListener("scroll", function () {
    var now = performance.now(), dt = now - lastT;
    if (dt > 16) { speed = Math.abs(window.scrollY - lastY) / window.innerHeight / (dt / 1000); lastY = window.scrollY; lastT = now; }
  }, { passive: true });
  function fast() { return speed > 3; }

  function finish(el) { el.classList.remove("is-in"); el.classList.add("is-done"); }
  function play(el) {
    if (el.classList.contains("is-in") || el.classList.contains("is-done")) return;
    if (reduce || fast()) { finish(el); return; }
    el.classList.add("is-in");
    var d = parseFloat(getComputedStyle(el).getPropertyValue("--d")) || 0;
    var hold = el.getAttribute("data-arrive") === "draw" ? 2800 : 2000;
    setTimeout(function () { finish(el); }, d + hold);
  }
  window.PynMotion = { play: play, finish: finish, fast: fast };

  function arrivals(scope) {
    var els = $$("[data-arrive]", scope);
    if (reduce) { els.forEach(finish); return; }
    if (!("IntersectionObserver" in window)) { els.forEach(finish); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { play(e.target); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -4% 0px", threshold: 0 });
    els.forEach(function (el) { io.observe(el); });
    /* Anything already scrolled past (for example after a jump to #visit) is finished */
    window.addEventListener("scroll", function onS() {
      els.forEach(function (el) { if (!el.classList.contains("is-done") && !el.classList.contains("is-in") && el.getBoundingClientRect().bottom < 0) finish(el); });
    }, { passive: true });
  }

  /* ---------- T2 · lattice bloom on one canvas ---------- */
  function flower(ctx, x, y, s, a) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = a; ctx.lineWidth = 1 / s; ctx.strokeStyle = "#45553F";
    for (var i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2); ctx.beginPath();
      ctx.moveTo(0, -4); ctx.bezierCurveTo(-4.5, -9, -4.5, -15, 0, -20); ctx.bezierCurveTo(4.5, -15, 4.5, -9, 0, -4); ctx.stroke();
    }
    ctx.restore();
  }
  function bloom(section, layer) {
    var canvas = layer.querySelector("canvas"), dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = layer.offsetWidth, h = layer.offsetHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    var ctx = canvas.getContext("2d"); ctx.scale(dpr, dpr);
    var cell = w < 900 ? 56 : 96, cols = Math.ceil(w / cell) + 1, rows = Math.ceil(h / cell) + 1;
    var per = 380, step = 40, total = (cols + rows / 2) * step + per, t0 = performance.now(), faded = false;
    function ease(t) { return 1 - Math.pow(1 - t, 3); }
    function frame(now) {
      var t = now - t0; ctx.clearRect(0, 0, w, h); ctx.fillStyle = "#E7ECE0";
      for (var c = 0; c < cols; c++) for (var r = 0; r < rows; r++) {
        var start = (c + r / 2) * step, p = Math.max(0, Math.min(1, (t - start) / per));
        if (!p) continue;
        var cx = c * cell + (r % 2 ? cell / 2 : 0), cy = r * cell, rad = cell * .78 * ease(p);
        ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fill();
        if ((c + r) % 2 === 0) flower(ctx, cx, cy, (cell / 64) * ease(p), .35 * (1 - Math.max(0, p - .6) / .4));
      }
      if (!faded && t > total * .6) { faded = true; layer.classList.add("is-fading"); setTimeout(function () { layer.classList.add("is-gone"); }, 460); }
      if (t < total + 200 && !layer.classList.contains("is-gone")) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function handovers() {
    $$("[data-entrance]").forEach(function (section) {
      var kind = section.getAttribute("data-entrance"), layer = section.querySelector(":scope > .pyn-handover");
      if (!layer) return;
      if (reduce) { layer.classList.add("is-gone"); return; }
      var done = false;
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting || done) return;
          done = true; io.disconnect();
          if (fast() || section.getBoundingClientRect().top < window.innerHeight * .5) { layer.classList.add("is-gone"); return; }
          if (kind === "t2") bloom(section, layer);
          if (kind === "t1") { layer.classList.add("is-playing"); setTimeout(function () { layer.classList.add("is-gone"); }, 1250); }
        });
      }, { rootMargin: "0px 0px -42% 0px" }); // T1 and T2 start as the section's top reaches 58 % of the screen (plan §10)
      io.observe(section);
      window.addEventListener("scroll", function () { if (!done && section.getBoundingClientRect().bottom < 0) { done = true; layer.classList.add("is-gone"); } }, { passive: true });
    });
  }

  function init() { arrivals(document); handovers(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
