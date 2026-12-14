/* Section 4 · Vantara by Pynora: Find the frog (chunk 23 §10, timeline V2).
   The worn view lies under the close-up. A tap on the pill (or on the frog itself) shrinks the close-up into a round
   jeweller's lens that travels to its resting point over the ear (0–700 ms, travel), rests (700–1300 ms) and fades
   (1300–1700 ms); focus moves to the name link at 700 ms. A tap on the picture brings the close-up back (600 ms).
   The frog's point in the close-up and the lens's resting point in the worn view are section settings (data-frog,
   data-lens, in % of the picture). Reduced motion: an instant swap. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function easeTravel(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function pair(s, dx, dy) { var p = (s || "").split(","); return [parseFloat(p[0]) / 100 || dx, parseFloat(p[1]) / 100 || dy]; }
  function tween(ms, ease, step, done) {
    var t0 = performance.now();
    function f(now) { var t = Math.min(1, (now - t0) / ms); step(ease(t)); if (t < 1) requestAnimationFrame(f); else if (done) done(); }
    requestAnimationFrame(f);
  }

  function setup(box) {
    var pic = box.querySelector(".pyn-frog__pic"), close = box.querySelector(".pyn-frog__close"), rim = box.querySelector(".pyn-frog__rim");
    var pill = box.querySelector(".pyn-frog__pill"), spot = box.querySelector(".pyn-frog__spot"), back = box.querySelector(".pyn-frog__back");
    var name = box.querySelector(".pyn-frog__name");
    if (!pic || !close || !rim || !pill) return;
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
    /* e = 0: the full close-up; e = 1: the lens at rest over the ear */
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
        setTimeout(function () {
          tween(400, easeOut, function (e) { paint(geo, 1, 1 - e); }, function () { found(false); });
        }, 600);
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
      tween(600, easeTravel, function (e) { paint(geo, 1 - e, 1); }, function () {
        clear(); busy = false; box.classList.remove("is-busy");
      });
    }

    pill.addEventListener("click", function () { find(null); });
    if (spot) spot.addEventListener("click", function (ev) {
      var r = close.getBoundingClientRect();
      find(ev.detail ? [ev.clientX - r.left, ev.clientY - r.top] : null);
    });
    if (back) back.addEventListener("click", lose);
  }

  function init() { Array.prototype.forEach.call(document.querySelectorAll(".pyn-frog"), setup); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
