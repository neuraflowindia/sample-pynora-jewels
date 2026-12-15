/* Section · the category band (chunk 24 §6): the opening plays through the shared arrivals (the heading A3 by 640 ms,
   the drawing draws itself 200–1600 ms, the framed picture A1 from 700 ms, then its small turn to −2°, all in CSS).
   This script adds the living part: gold glints on the drawing's own lines, more of them near the pointer, from 1.6 s
   after the page opens, and the slow window light (CSS, while .is-living). Both run only while the band owns the view
   (PynAmbient.register: one living ground at a time), stop off screen and on a hidden tab, and never start under the
   device's reduced-motion setting. Phones: no glints (the drawing is faint behind the words there). */
(function () {
  "use strict";
  var band = document.querySelector(".pyn-cband");
  if (!band || !window.PynAmbient) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return;
  var art = band.querySelector(".pyn-band__art"), cv = band.querySelector(".pyn-cband__glints");
  var opened = performance.now(), tw = null, wantGlints = false, timer = 0;
  var dark = band.getAttribute("data-tone") === "dark";

  /* Points along every line of the drawing, in the canvas's own pixels */
  function points() {
    var cr = cv.getBoundingClientRect(), pts = [];
    Array.prototype.forEach.call(art.querySelectorAll("path, circle, ellipse, line, polyline, polygon"), function (el) {
      if (!el.getTotalLength) return;
      var len = 0, m = el.getScreenCTM();
      try { len = el.getTotalLength(); } catch (e) { return; }
      if (!m || !len) return;
      var steps = Math.max(1, Math.round(len / 12));
      for (var i = 0; i <= steps; i++) {
        var p = el.getPointAtLength(len * i / steps);
        pts.push({ x: m.a * p.x + m.c * p.y + m.e - cr.left, y: m.b * p.x + m.d * p.y + m.f - cr.top });
      }
    });
    return pts;
  }

  if (art && cv && cv.offsetWidth && window.PynAmbient.twinkle) {
    tw = window.PynAmbient.twinkle(cv, {
      points: points, color: dark ? "255, 236, 190" : "205, 160, 84", size: dark ? 7 : 6.5,
      rate: 3, near: 180, nearRate: 12, host: band
    });
    window.addEventListener("resize", function () { tw.resize(); });
    window.addEventListener("load", function () { tw.resize(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { tw.resize(); });
  }

  function startGlints() {
    if (!tw || !wantGlints) return;
    var wait = 1600 - (performance.now() - opened);
    if (wait > 0) { clearTimeout(timer); timer = setTimeout(startGlints, wait); return; }
    tw.resize(); tw.start();
  }
  window.PynAmbient.register(band, {
    start: function () { wantGlints = true; startGlints(); },
    stop: function () { wantGlints = false; clearTimeout(timer); if (tw) tw.stop(); }
  });
})();
