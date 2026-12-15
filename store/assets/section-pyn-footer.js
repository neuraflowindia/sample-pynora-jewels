/* Pynora store · the footer's living lattice (chunk 23b §5.9), ported from the pitch site's backgrounds.js.
   - The row of gold flowers along the top rolls in once as the footer arrives (PynMotion.onArrive).
   - The lattice slides sideways (CSS, section-pyn-footer.css) only while the footer owns the view (the arbiter adds
     .is-living); the lamp wanders on its own path at the same times.
   - With a mouse, the lamp follows the pointer (0.18 s) and glides back to its path when the pointer leaves (1.1 s).
     Its gold pattern is kept in register with the sliding lattice every frame; its gold never sits behind the words
     (the clear zone, measured here from [data-footer-words]); its warm light eases down to --lamp-near over the words.
   - Phones (no fine pointer) have no lamp. Under the device's reduced-motion setting the lamp rests at 24 % / 36 %. */
(function () {
  "use strict";
  var foot = document.querySelector(".pyn-footer");
  if (!foot) return;
  var M = window.PynMotion || {}, reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  var pat = foot.querySelector(".pyn-footer__pat"), lamp = foot.querySelector(".pyn-footer__lamp");
  var gold = foot.querySelector(".pyn-footer__gold"), glow = foot.querySelector(".pyn-footer__glow");
  var words = foot.querySelector("[data-footer-words]");

  /* ---------- The flower row rolls in ---------- */
  function roll(o) { if (o && o.instant) foot.classList.add("is-instant"); foot.classList.add("is-rolled"); }
  if (M.onArrive) M.onArrive(foot, roll); else roll({ instant: true });

  if (!lamp || !gold || !glow) return;

  var W = 0, H = 0, size = 760, tile = 112, near = .15, box = null;
  var L = { x: .24, y: .36, fx: .24, fy: .36, w: 0, fade: -1, shown: -1 };
  var mx = .5, my = .5, hover = false, living = false, raf = 0, last = 0, clock = 0, slide = null;
  var PAD = 24, REACH = .25, FOLLOW = .18, BACK = 1.1, GLOW_T = .3;
  function px(n) { return n.toFixed(1) + "px"; }
  function smooth(e) { e = Math.max(0, Math.min(1, e)); return e * e * (3 - 2 * e); }

  function measure() {
    var r = foot.getBoundingClientRect(), cs = getComputedStyle(foot);
    W = r.width; H = r.height;
    size = parseFloat(cs.getPropertyValue("--lamp")) || 760;
    tile = parseFloat(cs.getPropertyValue("--lattice")) || 112;
    var n = parseFloat(cs.getPropertyValue("--lamp-near")); near = n >= 0 && n <= 1 ? n : .15;
    box = null;
    if (words) {
      var q = words.getBoundingClientRect();
      if (q.width) {
        box = { l: q.left - r.left - PAD, r: q.right - r.left + PAD, t: q.top - r.top - PAD, b: q.bottom - r.top + PAD };
        foot.style.setProperty("--clear-l", px(box.l)); foot.style.setProperty("--clear-r", px(box.r));
        foot.style.setProperty("--clear-t", px(box.t)); foot.style.setProperty("--clear-b", px(box.b));
      }
    }
    place();
  }

  /* where the sliding lattice is now (0 or less), read from the slide's own clock */
  function shift() {
    if (!pat || !pat.getAnimations) return 0;
    if (!slide || slide.playState === "idle") {
      slide = null;
      pat.getAnimations().forEach(function (a) { if (a.animationName === "pyn-ft-slide") slide = a; });
    }
    if (!slide) return 0;
    var d = Number(slide.effect && slide.effect.getTiming().duration), t = Number(slide.currentTime);
    return d > 0 && isFinite(t) ? -tile * ((t % d) / d) : 0;
  }

  function place(dt) {
    var dx = (L.x - .24) * W, dy = (L.y - .36) * H;
    var left = .24 * W - size / 2 + dx, top = .36 * H - size / 2 + dy, gx = left - shift();
    var move = px(dx) + " " + px(dy);
    lamp.style.translate = move; glow.style.translate = move;
    gold.style.translate = px(-(((gx % tile) + tile) % tile)) + " " + px(-(((top % tile) + tile) % tile));
    var fade = 1;
    if (box) {
      var cx = L.x * W, cy = L.y * H;
      var ox = Math.max(box.l - cx, 0, cx - box.r), oy = Math.max(box.t - cy, 0, cy - box.b);
      fade = near + (1 - near) * smooth(Math.sqrt(ox * ox + oy * oy) / (size * REACH));
    }
    L.fade = dt && L.fade >= 0 ? L.fade + (fade - L.fade) * (1 - Math.exp(-dt / GLOW_T)) : fade;
    if (Math.abs(L.fade - L.shown) > .002) { L.shown = L.fade; glow.style.opacity = L.fade.toFixed(3); }
  }

  function frame(now) {
    raf = 0;
    if (document.hidden) { last = 0; return; }
    var dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60; last = now;
    if (living) clock += dt;
    var wx = .5 + .34 * Math.sin(2 * Math.PI * clock / 22), wy = .45 + .26 * Math.sin(2 * Math.PI * clock / 15 + 1.3);
    var follow = hover && fine.matches;
    if (follow && L.w < .01) { L.fx = L.x; L.fy = L.y; }
    var kf = 1 - Math.exp(-dt / FOLLOW);
    L.fx += (mx - L.fx) * kf; L.fy += (my - L.fy) * kf;
    L.w += ((follow ? 1 : 0) - L.w) * (1 - Math.exp(-dt / (follow ? FOLLOW * 1.5 : BACK)));
    L.x = wx + (L.fx - wx) * L.w; L.y = wy + (L.fy - wy) * L.w;
    place(dt);
    if (living || follow || L.w > .005) kick(); else last = 0;
  }
  function kick() { if (!raf && !reduce) raf = requestAnimationFrame(frame); }

  foot.addEventListener("pointermove", function (e) {
    if (e.pointerType && e.pointerType !== "mouse") return;
    if (!fine.matches || reduce) return;
    var r = foot.getBoundingClientRect();
    mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height; hover = true; kick();
  }, { passive: true });
  foot.addEventListener("pointerleave", function () { hover = false; kick(); }, { passive: true });

  if (window.PynAmbient && window.PynAmbient.register) {
    window.PynAmbient.register(foot, {
      start: function () { living = true; kick(); },
      stop: function () { living = false; }
    });
  }
  document.addEventListener("visibilitychange", function () { last = 0; if (!document.hidden) kick(); });
  window.addEventListener("resize", measure);
  if ("ResizeObserver" in window) new ResizeObserver(measure).observe(foot);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  window.addEventListener("load", measure);
  measure();
})();
