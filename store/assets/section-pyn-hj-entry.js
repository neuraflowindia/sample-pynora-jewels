/* High Jewels · the entry's cut stone (chunk 28, A1). A canvas over the picture draws the same scene once per facet of a
   large emerald cut centred on her necklace; each facet starts shifted, tilted in brightness, and slides home in 1.5 s
   (once a visit). As the entry leaves the screen the facets part again, tied to the scroll: the light only glances across
   each one, ivory and champagne, so the photograph stays in every facet to the end. When nothing is
   shifted the canvas is off and the picture itself shows. Under reduced motion there is no stone. */
(function () {
  "use strict";
  var sec = document.querySelector("[data-hje]"), root = document.documentElement, M = window.PynMotion;
  if (!sec) return;
  if (window.PynAmbient && window.PynAmbient.register) window.PynAmbient.register(sec, {});
  var media = sec.querySelector("[data-hje-media]"), img = media.querySelector("img"), cv = sec.querySelector("[data-hje-stone]"), g = cv.getContext("2d");
  var wait = root.classList.contains("hje-wait"), reduce = !M || M.reduce;
  function show() { root.classList.remove("hje-wait"); }
  if (reduce || !g) { show(); return; }
  var W = 0, H = 0, scene = document.createElement("canvas"), facets = [], ready = false, arriving = false, leave = 0, phone = false;

  function ring(cx, cy, w, h, c) { return [[cx - w + c, cy - h], [cx + w - c, cy - h], [cx + w, cy - h + c], [cx + w, cy + h - c], [cx + w - c, cy + h], [cx - w + c, cy + h], [cx - w, cy + h - c], [cx - w, cy - h + c]]; }
  function build() {
    var s = sec.getBoundingClientRect(), m = media.getBoundingClientRect();
    phone = window.innerWidth < 900;
    W = Math.round(phone ? m.width : s.width); H = Math.round(phone ? m.height : s.height);
    if (!W || !H || !img.naturalWidth) return false;
    cv.width = scene.width = W; cv.height = scene.height = H; cv.style.height = H + "px";
    var x = m.left - s.left, y = phone ? 0 : m.top - s.top, k = Math.max(m.width / img.naturalWidth, m.height / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k;
    var c = scene.getContext("2d");
    c.clearRect(0, 0, W, H); c.globalCompositeOperation = "source-over";
    c.drawImage(img, x + (m.width - iw) / 2, y + (phone ? 0 : (m.height - ih) / 2), iw, ih);
    if (!phone) { /* the same soft left edge as the picture's mask, then the same ground behind it */
      c.globalCompositeOperation = "destination-in"; var e = c.createLinearGradient(x, 0, x + m.width, 0);
      e.addColorStop(0, "rgba(0,0,0,0)"); e.addColorStop(.12, "rgba(0,0,0,.35)"); e.addColorStop(.3, "#000"); c.fillStyle = e; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = "destination-over"; var b = c.createLinearGradient(0, 0, W, 0);
      b.addColorStop(0, "#EFE9DF"); b.addColorStop(.24, "#E9E1D5"); b.addColorStop(.44, "#E2D7C8"); b.addColorStop(1, "#CDBBA5"); c.fillStyle = b; c.fillRect(0, 0, W, H);
    }
    var u = phone ? W * .72 : H, cx = phone ? W * .5 : x + m.width * .665, cy = phone ? H * .44 : H * .45;
    var r = [ring(cx, cy, u * .27, u * .36, u * .09), ring(cx, cy, u * .47, u * .6, u * .16), ring(cx, cy, W * 1.4, H * 1.6, W * .5)];
    facets = [{ p: r[0], d: [0, 0], ring: 0 }];
    for (var j = 0; j < 2; j++) for (var i = 0; i < 8; i++) {
      var a = r[j][i], a2 = r[j][(i + 1) % 8], b2 = r[j + 1][(i + 1) % 8], b1 = r[j + 1][i], mx = (a[0] + a2[0]) / 2 - cx, my = (a[1] + a2[1]) / 2 - cy, l = Math.hypot(mx, my) || 1;
      facets.push({ p: [a, a2, b2, b1], d: [mx / l, my / l], ring: j + 1, i: i });
    }
    facets.cx = cx; facets.cy = cy;
    return true;
  }
  var TINT = ["255,255,255", "255,240,206", "255,226,220", "255,250,238"];
  var GLANCE = ["255,253,246", "250,238,212", "255,249,236", "244,228,196"];
  /* leaving: light that glances across a facet from its upper edge, never a flat colour over the picture */
  function glance(f, n, v) {
    var xs = f.p.map(function (q) { return q[0]; }), ys = f.p.map(function (q) { return q[1]; }), flip = n % 2;
    var x0 = Math.max(0, Math.min.apply(0, xs)), x1 = Math.min(W, Math.max.apply(0, xs)), y0 = Math.max(0, Math.min.apply(0, ys)), y1 = Math.min(H, Math.max.apply(0, ys));
    var l = g.createLinearGradient(flip ? x1 : x0, y0, flip ? x0 : x1, y1), top = Math.min(.5, v * (.2 + .34 * Math.abs(Math.sin(n * 2.4))));
    l.addColorStop(0, "rgba(" + GLANCE[n % 4] + "," + top.toFixed(3) + ")"); l.addColorStop(.55, "rgba(" + GLANCE[n % 4] + "," + (top * .34).toFixed(3) + ")"); l.addColorStop(1, "rgba(" + GLANCE[n % 4] + "," + (top * .1).toFixed(3) + ")");
    return l;
  }
  /* k(f): how far facet f stands off (0 home, 1 away); light: how much of the whole turns to light (arrival), or null as it leaves */
  function draw(k, light) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    facets.forEach(function (f, n) {
      var v = k(f, n), s = 1 + v * (f.ring ? .16 : .1), off = v * (30 + f.ring * 46) * (phone ? .55 : 1);
      g.save(); g.beginPath();
      f.p.forEach(function (q, i) { if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); });
      g.closePath(); g.clip();
      g.translate(facets.cx - f.d[0] * off, facets.cy - f.d[1] * off); g.scale(s, s); g.translate(-facets.cx, -facets.cy);
      g.drawImage(scene, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
      if (light === null) g.fillStyle = glance(f, n, v);
      else g.fillStyle = "rgba(" + TINT[n % 4] + "," + Math.min(1, v * (.16 + .5 * Math.abs(Math.sin(n * 2.4 + v * 2.2))) + light).toFixed(3) + ")";
      g.fillRect(0, 0, W, H);
      g.restore();
      if (v > .004) { g.strokeStyle = "rgba(255,253,246," + Math.min(light === null ? .8 : .95, v * 1.6).toFixed(3) + ")"; g.lineWidth = 1.25; g.stroke(); }
    });
  }
  function on(yes) { cv.classList.toggle("is-on", yes); }
  function arrive() {
    arriving = true; var t0 = 0, D = 1150;
    function step(t) {
      if (!t0) t0 = t;
      var ran = t - t0, still = false;
      cv.style.opacity = ran > 1500 ? Math.max(0, 1 - (ran - 1500) / 220).toFixed(2) : "1";
      draw(function (f, n) { var p = Math.min(1, Math.max(0, (ran - (2 - f.ring) * 170 - (f.i || 0) * 26) / D)), q = Math.pow(1 - p, 3); if (q > .001) still = true; return q; }, Math.max(0, .35 - ran / 900));
      if (ran < 1740 || still) requestAnimationFrame(step); else { arriving = false; cv.style.opacity = "1"; on(leave > .02); paint(); }
    }
    draw(function () { return 1; }, .35); on(true); show(); requestAnimationFrame(step);
    try { sessionStorage.setItem("pyn-entry-hj", "1"); } catch (e) {}
  }
  function paint() {
    if (arriving || !ready) return;
    var v = M.clamp((leave - .06) / .8); on(v > .004);
    if (v > .004) draw(function (f, n) { return Math.min(1, v * (1 + .35 * ((n * 5) % 3))); }, null);
  }
  function start() { if (ready) return; ready = build(); if (!ready) { show(); return; } if (wait && window.scrollY < 80) arrive(); else show(); M.scrub(sec, function (o) { leave = o.leave; paint(); }); }
  if (img.complete && img.naturalWidth) start(); else { img.addEventListener("load", start); img.addEventListener("error", show); }
  if (wait) setTimeout(function () { if (!ready) { wait = false; show(); } }, 1200);
  var t = 0; window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(function () { if (ready && !arriving) { build(); paint(); } }, 140); });
})();
