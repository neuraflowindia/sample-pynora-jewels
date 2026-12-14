/* Pynora store · Frame A over every .pn-pic (outer gold line, inner hairline at the mount, corner sprigs from 170 px)
   and the glints: I1 (pointing at a framed picture) and I5 (the resting glint on one feature picture per view).
   From the Crimson & Sage style sheet's look.js; the glow is a pre-drawn wider stroke, never a filter. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SVGNS = "http://www.w3.org/2000/svg";
  var gradN = 0;
  function $$(sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); }

  function roundedPath(w, h, i, r) {
    var x0 = i, y0 = i, x1 = w - i, y1 = h - i;
    r = Math.max(0, Math.min(r - i, (x1 - x0) / 2, (y1 - y0) / 2));
    return "M" + x0 + " " + (y0 + r) + (r ? " A" + r + " " + r + " 0 0 1 " + (x0 + r) + " " + y0 : "") +
      " L" + (x1 - r) + " " + y0 + (r ? " A" + r + " " + r + " 0 0 1 " + x1 + " " + (y0 + r) : "") +
      " L" + x1 + " " + (y1 - r) + (r ? " A" + r + " " + r + " 0 0 1 " + (x1 - r) + " " + y1 : "") +
      " L" + (x0 + r) + " " + y1 + (r ? " A" + r + " " + r + " 0 0 1 " + x0 + " " + (y1 - r) : "") + " Z";
  }
  var SPRIG_D = "M0 0C4 .6 7.6 1.8 10.6 4.4M0 0C.6 4 1.8 7.6 4.4 10.6M1.4 1.4C4.8 1.9 6.9 3.9 7.4 7.4 3.9 6.9 1.9 4.8 1.4 1.4Z";
  var SPRIG = "<path d=\"" + SPRIG_D + "\" stroke=\"#FFFBF0\" stroke-opacity=\".55\" stroke-width=\"2.6\" vector-effect=\"non-scaling-stroke\"/>" +
    "<path d=\"" + SPRIG_D + "\" vector-effect=\"non-scaling-stroke\"/><circle class=\"fcb\" cx=\"9.4\" cy=\"9.4\" r=\"1.15\" vector-effect=\"non-scaling-stroke\"/>";

  function draw(pic) {
    var w = pic.offsetWidth, h = pic.offsetHeight;
    if (!w || !h) return;
    if (pic._fw === w && pic._fh === h) return;
    pic._fw = w; pic._fh = h;
    var cs = getComputedStyle(pic);
    var r = parseFloat(cs.borderTopLeftRadius) || 0;
    var mount = parseFloat(cs.getPropertyValue("--fm-mount")) || 0;
    var svg = pic.querySelector(":scope > .pn-fsvg");
    if (!svg) {
      svg = document.createElementNS(SVGNS, "svg");
      svg.setAttribute("class", "pn-fsvg"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("focusable", "false");
      var gid = "pg" + (++gradN);
      svg.innerHTML = "<defs><linearGradient id=\"" + gid + "\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#E2C78E\"/>" +
        "<stop offset=\".45\" stop-color=\"#B48E52\"/><stop offset=\"1\" stop-color=\"#8C6A35\"/></linearGradient></defs>" +
        "<path class=\"fo\" pathLength=\"100\" stroke=\"url(#" + gid + ")\"/><path class=\"fi\" stroke=\"url(#" + gid + ")\"/>" +
        "<g class=\"fc\" stroke=\"url(#" + gid + ")\"></g><path class=\"fgh\" pathLength=\"100\"/><path class=\"fg\" pathLength=\"100\"/>";
      pic.appendChild(svg);
    }
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    var outer = roundedPath(w, h, 0.5, r);
    svg.querySelector(".fo").setAttribute("d", outer);
    svg.querySelector(".fg").setAttribute("d", outer);
    svg.querySelector(".fgh").setAttribute("d", outer);
    svg.querySelector(".fi").setAttribute("d", roundedPath(w, h, Math.max(mount - 0.5, 0.5), r));
    var fc = svg.querySelector(".fc");
    if (w >= 170 && !pic.classList.contains("no-sprigs")) {
      var size = pic.classList.contains("is-feature") ? 15 : 12, k = size / 11;
      var o = (mount || 8) + 1 + Math.max(0, r - (mount || 8)) * 0.29 + 0.5, html = "";
      [[o, o, 1, 1], [w - o, o, -1, 1], [w - o, h - o, -1, -1], [o, h - o, 1, -1]].forEach(function (c) {
        html += "<g transform=\"translate(" + c[0] + " " + c[1] + ") scale(" + (c[2] * k) + " " + (c[3] * k) + ")\">" + SPRIG + "</g>";
      });
      fc.innerHTML = html;
    } else { fc.innerHTML = ""; }
  }

  function drawAll(scope) { $$(".pn-pic", scope).forEach(function (p) { p._fw = 0; draw(p); }); }
  var ro = "ResizeObserver" in window ? new ResizeObserver(function (es) { es.forEach(function (e) { draw(e.target); }); }) : null;
  function watch(scope) { $$(".pn-pic", scope).forEach(function (p) { if (p._watched) return; p._watched = true; draw(p); if (ro) ro.observe(p); }); }

  /* The glint: a short highlight travels once along the outer gold line (1100 ms) */
  function glint(pic) {
    if (!pic || reduce) return;
    var g = pic.querySelector(".pn-fsvg .fg"), gh = pic.querySelector(".pn-fsvg .fgh");
    if (!g || !g.animate || g._run) return;
    g._run = true;
    var kf = [{ strokeDashoffset: 11, opacity: 0 }, { strokeDashoffset: -4, opacity: 1, offset: .12 },
      { strokeDashoffset: -78, opacity: 1, offset: .86 }, { strokeDashoffset: -89, opacity: 0 }];
    var opt = { duration: 1100, easing: "cubic-bezier(.45,.05,.55,.95)" };
    var a = g.animate(kf, opt); if (gh) gh.animate(kf, opt);
    a.onfinish = a.oncancel = function () { g._run = false; };
  }

  function wireGlints(scope) {
    $$("[data-glint]", scope).forEach(function (el) {
      if (el._glint) return; el._glint = true;
      var pic = el.classList.contains("pn-pic") ? el : el.querySelector(".pn-pic");
      el.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") glint(pic); });
      el.addEventListener("focusin", function () { glint(pic); });
    });
    $$("[data-rest-glint]", scope).forEach(function (pic) {
      if (reduce || pic._rest) return; pic._rest = true;
      var visible = false, timer = null;
      function tick() { if (visible && !document.hidden) glint(pic); }
      function start() { if (!timer) { timer = setInterval(tick, 6500); setTimeout(tick, 1400); } }
      function stop() { clearInterval(timer); timer = null; }
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) start(); else stop(); }, { threshold: .4 }).observe(pic);
      document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else if (visible) start(); });
    });
  }

  window.PynFrame = { watch: watch, drawAll: drawAll, glint: glint, wire: wireGlints };
  function init() { watch(document); wireGlints(document); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { drawAll(document); });
  window.addEventListener("load", function () { drawAll(document); });
})();
