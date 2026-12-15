/* Pynora store · living grounds: a small, shared particle field on one canvas (chunk 23b §7 and §13).
   Used by the sections' own ambient systems (motes in the hero's light, the days' petals, flecks), always through the
   arbiter in pyn-motion.js, so only one runs at a time and nothing runs off screen, on a hidden tab or under the device's
   reduced-motion setting.

   var field = PynAmbient.field(canvas, {
     count: 30, phoneCount: 16,                 // at most 36 (plan §7); phones (under 900 px) use phoneCount
     make: function (p, w, h, first) {},       // set p.x, p.y, … ; first is true when the field is first filled
     tick: function (p, dt, w, h) {},          // move p (dt in seconds); return false to remake it (make(p, w, h, false))
     paint: function (ctx, p) {}               // draw p (only transform-free 2D drawing; no filters)
   });
   field.start(); field.stop(); field.resize(); field.paintOnce();   // paintOnce draws a still frame (reduced motion)
   The canvas is drawn at no more than 1.5× the screen's pixel density (2× is not needed for soft particles). */
(function () {
  "use strict";
  window.PynAmbient = window.PynAmbient || {};
  function field(canvas, o) {
    var ctx = canvas.getContext("2d"), parts = [], w = 0, h = 0, raf = 0, last = 0, running = false;
    function size() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5), r = canvas.getBoundingClientRect();
      w = Math.max(1, r.width); h = Math.max(1, r.height);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function fill() {
      var n = Math.min(36, window.innerWidth < 900 ? (o.phoneCount || Math.round((o.count || 24) / 2)) : (o.count || 24));
      parts = [];
      for (var i = 0; i < n; i++) { var p = { i: i }; o.make(p, w, h, true); parts.push(p); }
    }
    function paint() {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < parts.length; i++) { ctx.save(); o.paint(ctx, parts[i]); ctx.restore(); }
    }
    function loop(now) {
      if (!running) return;
      var dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
      for (var i = 0; i < parts.length; i++) if (o.tick(parts[i], dt, w, h) === false) o.make(parts[i], w, h, false);
      paint();
      raf = requestAnimationFrame(loop);
    }
    size(); fill();
    return {
      start: function () { if (running) return; running = true; last = 0; raf = requestAnimationFrame(loop); },
      stop: function () { running = false; cancelAnimationFrame(raf); },
      resize: function () { size(); fill(); paint(); },
      paintOnce: paint,
      parts: function () { return parts; }
    };
  }
  window.PynAmbient.field = field;
})();

/* Twinkles (chunk 23c §4.3): small four-point gold glints on a pattern's motif centres, a few lighting at a time, more
   of them near the pointer (laptops). Always started and stopped through the arbiter (PynAmbient.register).
   var tw = PynAmbient.twinkle(canvas, {
     points: function (w, h) { return [{ x, y }, …]; },   // where glints may appear (canvas pixels, CSS units)
     color: "255, 236, 190",                              // the glint's colour as "r, g, b"
     size: 7,                                             // the glint's half-length in px (phones use .8 of it)
     rate: 3,                                             // new glints a second (phones use .6 of it)
     near: 180, nearRate: 10,                             // pointer radius and extra glints a second inside it
     host: section                                        // element that receives the pointer (defaults to the canvas)
   });
   tw.start(); tw.stop(); tw.resize(); */
(function () {
  "use strict";
  function twinkle(canvas, o) {
    var ctx = canvas.getContext("2d"), w = 0, h = 0, pts = [], live = [], raf = 0, last = 0, running = false, acc = 0, accN = 0;
    var phone = window.innerWidth < 900, px = -1e4, py = -1e4, host = o.host || canvas;
    var col = o.color || "255, 236, 190", size = (o.size || 7) * (phone ? .8 : 1), rate = (o.rate || 3) * (phone ? .6 : 1);
    var near = o.near || 180, nearRate = phone ? 0 : (o.nearRate || 10);
    function sz() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5), r = canvas.getBoundingClientRect();
      w = Math.max(1, r.width); h = Math.max(1, r.height);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pts = o.points(w, h) || [];
    }
    function spawn(list) {
      if (!list.length || live.length > 60) return;
      var p = list[(Math.random() * list.length) | 0];
      live.push({ x: p.x, y: p.y, t: 0, d: 1.1 + Math.random() * .5, s: size * (.7 + Math.random() * .6), r: Math.random() * .6 });
    }
    function star(x, y, s, a, rot) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = a;
      var g = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 1.6);
      g.addColorStop(0, "rgba(" + col + ", .55)"); g.addColorStop(1, "rgba(" + col + ", 0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, s * 1.6, 0, 6.2832); ctx.fill();
      ctx.fillStyle = "rgba(" + col + ", 1)"; ctx.beginPath();
      ctx.moveTo(0, -s); ctx.quadraticCurveTo(s * .12, -s * .12, s, 0); ctx.quadraticCurveTo(s * .12, s * .12, 0, s);
      ctx.quadraticCurveTo(-s * .12, s * .12, -s, 0); ctx.quadraticCurveTo(-s * .12, -s * .12, 0, -s); ctx.fill();
      ctx.restore();
    }
    function loop(now) {
      if (!running) return;
      var dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
      acc += rate * dt; while (acc >= 1) { spawn(pts); acc -= 1; }
      if (nearRate && px > -1e3) {
        accN += nearRate * dt;
        if (accN >= 1) {
          var close = pts.filter(function (p) { var dx = p.x - px, dy = p.y - py; return dx * dx + dy * dy < near * near; });
          while (accN >= 1) { spawn(close); accN -= 1; }
        }
      }
      ctx.clearRect(0, 0, w, h);
      live = live.filter(function (g) {
        g.t += dt; var k = g.t / g.d; if (k >= 1) return false;
        var a = Math.sin(k * Math.PI); star(g.x, g.y, g.s * (.6 + .4 * a), a, g.r + k * .5); return true;
      });
      raf = requestAnimationFrame(loop);
    }
    function move(e) { if (e.pointerType !== "mouse") return; var r = canvas.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; }
    function out() { px = py = -1e4; }
    host.addEventListener("pointermove", move, { passive: true }); host.addEventListener("pointerleave", out);
    sz();
    return {
      start: function () { if (running) return; running = true; last = 0; raf = requestAnimationFrame(loop); },
      stop: function () { running = false; cancelAnimationFrame(raf); live = []; ctx.clearRect(0, 0, w, h); },
      resize: sz
    };
  }
  window.PynAmbient = window.PynAmbient || {};
  window.PynAmbient.twinkle = twinkle;
})();
