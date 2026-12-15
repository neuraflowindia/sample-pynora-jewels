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
