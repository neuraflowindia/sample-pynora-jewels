/* Section 5 · Vantara (chunk 23c §5.5): the T2 lattice bloom, the two elephants meeting and parting, the resting glint
   and the gold bee drifting along the taller vine (both through the arbiter), and Find the frog (chunk 23 §10, V2).
   The vines draw themselves through data-arrive="draw" (pyn-motion.js) and sway in CSS while the section is living.
   Everything is finished without script and under the device's reduced-motion setting; the script only adds the
   "before" states (.is-pre on the section, and the collar's state classes, which CSS reads only under html.js). */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var M = window.PynMotion, A = window.PynAmbient;
  function easeTravel(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function isFast() { return M && M.fast ? M.fast() : false; }
  function phone() { return window.innerWidth < 900; }

  /* ---------- T2 · the lattice bloom ---------- */
  var PETAL = new Path2D("M-6-6C-18-10-18-24-6-26-3-26.5-1-28 0-31 1-28 3-26.5 6-26 18-24 18-10 6-6");
  var BUD = new Path2D("M0-4C-4.5-9-4.5-15 0-20 4.5-15 4.5-9 0-4Z");
  function flower(ctx, x, y, s, rot, alpha, colour) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
    ctx.globalAlpha = alpha; ctx.strokeStyle = colour; ctx.lineWidth = 1.3 / s; ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (var k = 0; k < 4; k++) { ctx.stroke(PETAL); ctx.stroke(BUD); ctx.rotate(Math.PI / 2); }
    ctx.beginPath(); ctx.arc(0, 0, 1.8, 0, 6.3); ctx.stroke();
    ctx.restore();
  }
  function bloom(section, done) {
    var wrap = section.querySelector(".pyn-vantara__bloom"), canvas = wrap && wrap.querySelector("canvas");
    if (!canvas || !canvas.getContext) { done(); return; }
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5), r = canvas.getBoundingClientRect(), W = r.width, H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    var ctx = canvas.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    /* The flowers sit where Pattern A's flowers sit (76 px tile, centred on the band, flowers at the corners and centres
       of each tile, scale .42), so the wave settles exactly into the pattern. The pattern starts 2 px down. */
    var T = 76, half = T / 2, x0 = (W / 2) % T - T, list = [], spread = 900, life = 700;
    for (var y = 2 - half; y < H + half; y += half) {
      var odd = Math.round((y - 2) / half) % 2 !== 0;
      for (var x = x0 + (odd ? half : 0); x < W + T; x += T) {
        var k = clamp((x / W) * .68 + (y / H) * .32);
        list.push({ x: x, y: y, d: k * spread, gold: y < 40 });
      }
    }
    var t0 = performance.now(), total = spread + life;
    function frame(now) {
      var t = now - t0;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < list.length; i++) {
        var f = list[i], u = (t - f.d) / life;
        if (u <= 0 || u >= 1) continue;
        var grow = u < .4 ? easeOut(u / .4) : 1, settle = u < .4 ? 0 : easeTravel((u - .4) / .6);
        var s = .42 * (grow * (1.7 - .7 * settle)), a = u < .4 ? grow : 1 - settle * .82;
        flower(ctx, f.x, f.y, s, (1 - grow) * -.6, a * (f.gold ? .9 : 1), f.gold ? "#B48E52" : "#F0DDAE");
      }
      if (t < total) requestAnimationFrame(frame);
      else { ctx.clearRect(0, 0, W, H); wrap.classList.add("is-gone"); done(); }
    }
    requestAnimationFrame(frame);
  }

  function setupBand(section) {
    var collar = section.querySelector(".pyn-vantara__collar");
    var halves = section.querySelectorAll(".pyn-vantara__half");
    var glint = section.querySelector(".pyn-vantara__glint");
    var bloomWrap = section.querySelector(".pyn-vantara__bloom");
    function finishCollar() { if (collar) { collar.classList.remove("is-in"); collar.classList.add("is-done"); } }
    if (reduce || !("IntersectionObserver" in window)) { finishCollar(); if (bloomWrap) bloomWrap.classList.add("is-gone"); return; }

    var vh = window.innerHeight, rect = section.getBoundingClientRect();
    var already = rect.top < vh * .65;

    /* T2: when the seam reaches 65 % of the view */
    if (already) { if (bloomWrap) bloomWrap.classList.add("is-gone"); }
    else {
      section.classList.add("is-pre");
      var seen = false;
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting || seen) return;
          seen = true; io.disconnect();
          if (isFast() || section.getBoundingClientRect().bottom < 0) { section.classList.remove("is-pre"); bloomWrap.classList.add("is-gone"); return; }
          bloom(section, function () {});
          setTimeout(function () { section.classList.remove("is-pre"); }, 250);
        });
      }, { rootMargin: "0px 0px -35% 0px", threshold: 0 });
      io.observe(section);
    }

    /* C1: the elephants meet when the collar is a little over half in view */
    function glintOnce() {
      if (!glint || glint.classList.contains("is-on")) return;
      glint.classList.add("is-on");
      setTimeout(function () { glint.classList.remove("is-on"); }, 1200);
    }
    if (collar) {
      var cr = collar.getBoundingClientRect();
      if (cr.top < vh * .45) finishCollar();
      else {
        var cio = new IntersectionObserver(function (es) {
          es.forEach(function (e) {
            if (!e.isIntersecting) return;
            cio.disconnect();
            if (isFast() || collar.getBoundingClientRect().bottom < 0) { finishCollar(); return; }
            collar.classList.add("is-in");
            setTimeout(glintOnce, 1000);
            setTimeout(finishCollar, 1000);
          });
        }, { threshold: .55 });
        cio.observe(collar);
        window.addEventListener("scroll", function onS() {
          if (collar.classList.contains("is-done") || collar.classList.contains("is-in")) { window.removeEventListener("scroll", onS); return; }
          if (collar.getBoundingClientRect().bottom < 0) { cio.disconnect(); finishCollar(); }
        }, { passive: true });
      }
    }

    /* C2: tied to the scroll */
    var parted = 0;
    if (M && M.scrub) M.scrub(section, function (s) {
      var r = s.rect, H = window.innerHeight;
      if (phone() || halves.length < 2) { parted = 0; halves[0] && (halves[0].style.translate = halves[1].style.translate = ""); return; }
      var p = clamp((-r.top - H * .06) / (r.height * .5));
      var e = easeTravel(p);
      parted = e;
      halves[0].style.translate = (-140 * e).toFixed(1) + "px 0"; halves[0].style.rotate = (-3 * e).toFixed(2) + "deg";
      halves[1].style.translate = (140 * e).toFixed(1) + "px 0"; halves[1].style.rotate = (3 * e).toFixed(2) + "deg";
    });

    /* The living ground (the swaying vines: CSS under .is-living), a resting glint every 7 s and the bee */
    var timer = null, bee = beeFlight(section);
    if (A && A.register) A.register(section, {
      start: function () { if (!timer) timer = setInterval(function () { if (parted < .02 && collar.classList.contains("is-done")) glintOnce(); }, 7000); bee.start(); },
      stop: function () { clearInterval(timer); timer = null; bee.stop(); }
    });
  }

  /* ---------- The bee ----------
     Now and then (first 2.5 s after the section takes the view, then every 12 s) a small gold bee drifts up a stretch of
     the taller vine's stem: it fades in, follows the stem in a soft zig-zag a little to one side of it (5.2 s, its body
     turned along the way, its wings shimmering), and fades out. Only while the arbiter gives this section the view. */
  function beeFlight(section) {
    var bee = section.querySelector(".pyn-vantara__bee"), stem = section.querySelector("[data-bee-path]");
    var none = { start: function () {}, stop: function () {} };
    if (!bee || !stem || !stem.getTotalLength || reduce) return none;
    var wings = bee.querySelectorAll(".wg"), len = stem.getTotalLength(), raf = 0, wait = 0, t0 = 0, on = false, flight = 0;
    var DUR = 5200, EVERY = 12000;
    function place(now) {
      raf = 0; if (!on) return;
      var t = (now - t0) / DUR;
      if (t >= 1) { bee.setAttribute("opacity", "0"); flight++; wait = setTimeout(go, EVERY - DUR); return; }
      var from = flight % 2 ? .22 : .5, to = from + .36;
      var u = easeTravel(t), d = len * (from + (to - from) * u);
      var p = stem.getPointAtLength(d), q = stem.getPointAtLength(Math.max(0, d - 6));
      var side = 14 + Math.sin(t * Math.PI * 3) * 9;
      var ang = Math.atan2(p.y - q.y, p.x - q.x), nx = -Math.sin(ang), ny = Math.cos(ang);
      var x = p.x + nx * side, y = p.y + ny * side + Math.sin(now / 160) * 1.6;
      var deg = ang * 180 / Math.PI + 180 + Math.sin(t * Math.PI * 3) * 14;
      bee.setAttribute("transform", "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ") rotate(" + deg.toFixed(1) + ") scale(1.7)");
      bee.setAttribute("opacity", String(Math.min(1, t * 6, (1 - t) * 6)));
      var w = .55 + .45 * Math.abs(Math.sin(now / 38));
      for (var i = 0; i < wings.length; i++) wings[i].style.opacity = String(w);
      raf = requestAnimationFrame(place);
    }
    function go() { if (!on) return; t0 = performance.now(); raf = requestAnimationFrame(place); }
    return {
      start: function () { if (on) return; on = true; clearTimeout(wait); wait = setTimeout(go, 2500); },
      stop: function () { on = false; clearTimeout(wait); if (raf) cancelAnimationFrame(raf); raf = 0; bee.setAttribute("opacity", "0"); }
    };
  }

  /* ---------- Find the frog (unchanged from chunk 23) ----------
     A tap on the pill (or on the frog itself) shrinks the close-up into a round jeweller's lens that travels to its
     resting point over the ear (0–700 ms, travel), rests (700–1300 ms) and fades (1300–1700 ms); focus moves to the name
     link at 700 ms. A tap on the picture brings the close-up back (600 ms). Reduced motion: an instant swap. */
  function pair(s, dx, dy) { var p = (s || "").split(","); return [parseFloat(p[0]) / 100 || dx, parseFloat(p[1]) / 100 || dy]; }
  function tween(ms, ease, step, done) {
    var t0 = performance.now();
    function f(now) { var t = Math.min(1, (now - t0) / ms); step(ease(t)); if (t < 1) requestAnimationFrame(f); else if (done) done(); }
    requestAnimationFrame(f);
  }
  function setupFrog(box) {
    var close = box.querySelector(".pyn-frog__close"), rim = box.querySelector(".pyn-frog__rim");
    var pill = box.querySelector(".pyn-frog__pill"), spot = box.querySelector(".pyn-frog__spot"), back = box.querySelector(".pyn-frog__back");
    var name = box.querySelector(".pyn-frog__name");
    if (!close || !rim || !pill) return;
    var frog = pair(box.getAttribute("data-frog"), .33, .76), lens = pair(box.getAttribute("data-lens"), .25, .56);
    var busy = false, geo = null;
    function measure(fromPx) {
      var W = close.offsetWidth, H = close.offsetHeight, m = close.offsetLeft;
      var D = Math.min(150, W * .34), s = .6;
      var fx = fromPx ? fromPx[0] : W * frog[0], fy = fromPx ? fromPx[1] : H * frog[1];
      var lx = W * lens[0], ly = H * lens[1];
      var R0 = Math.hypot(Math.max(fx, W - fx), Math.max(fy, H - fy)) + 2;
      rim.style.setProperty("--lens-px", D + "px");
      rim.style.left = (m + lx - D / 2) + "px"; rim.style.top = (close.offsetTop + ly - D / 2) + "px";
      return { D: D, s: s, fx: fx, fy: fy, lx: lx, ly: ly, R0: R0 };
    }
    function paint(g, e, alpha) {
      var sc = 1 + (g.s - 1) * e, rho = g.R0 + (g.D / 2 - g.R0) * e;
      var tx = (g.lx - g.fx * g.s) * e, ty = (g.ly - g.fy * g.s) * e;
      close.style.transform = "translate(" + tx + "px," + ty + "px) scale(" + sc + ")";
      close.style.clipPath = "circle(" + (rho / sc) + "px at " + g.fx + "px " + g.fy + "px)";
      var cx = g.fx + (g.lx - g.fx) * e, cy = g.fy + (g.ly - g.fy) * e;
      rim.style.transform = "translate(" + (cx - g.lx) + "px," + (cy - g.ly) + "px) scale(" + (2 * rho / g.D) + ")";
      var ro = Math.max(0, Math.min(1, (e - .45) / .4));
      rim.style.opacity = String(ro * alpha); close.style.opacity = String(alpha);
    }
    function clear() { ["transform", "clipPath", "opacity"].forEach(function (k) { close.style[k] = ""; rim.style[k] = ""; }); }
    function found(focusName) {
      box.classList.add("is-found"); box.classList.remove("is-busy"); pill.classList.remove("is-press");
      if (back) back.hidden = false;
      clear(); busy = false;
      if (focusName && name) name.focus({ preventScroll: true });
    }
    function find(fromPx) {
      if (busy || box.classList.contains("is-found")) return;
      if (reduce) { found(true); return; }
      busy = true; geo = measure(fromPx);
      pill.classList.add("is-press");
      setTimeout(function () { box.classList.add("is-busy"); }, 120);
      tween(700, easeTravel, function (e) { paint(geo, e, 1); }, function () {
        if (name) name.focus({ preventScroll: true });
        setTimeout(function () { tween(400, easeOut, function (e) { paint(geo, 1, 1 - e); }, function () { found(false); }); }, 600);
      });
    }
    function lose() {
      if (busy || !box.classList.contains("is-found")) return;
      var hadFocus = back && document.activeElement === back;
      if (back) back.hidden = true;
      if (reduce) { box.classList.remove("is-found"); if (hadFocus) pill.focus({ preventScroll: true }); return; }
      busy = true; geo = measure(null);
      paint(geo, 1, 1); box.classList.add("is-busy"); box.classList.remove("is-found");
      if (hadFocus) pill.focus({ preventScroll: true });
      tween(600, easeTravel, function (e) { paint(geo, 1 - e, 1); }, function () { clear(); busy = false; box.classList.remove("is-busy"); });
    }
    pill.addEventListener("click", function () { find(null); });
    if (spot) spot.addEventListener("click", function (ev) {
      var r = close.getBoundingClientRect();
      find(ev.detail ? [ev.clientX - r.left, ev.clientY - r.top] : null);
    });
    if (back) back.addEventListener("click", lose);
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll(".pyn-vantara"), setupBand);
    Array.prototype.forEach.call(document.querySelectorAll(".pyn-frog"), setupFrog);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
