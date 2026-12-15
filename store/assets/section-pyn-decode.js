/* Section 6 · Decode the piece (chunk 23b §5.6). Pins on the picture and the points beneath it choose a point; the
   guided loupe (1.6×) glides to it, a leader line draws from the loupe down to its point, and its sentence opens.
   Entrance: the jeweller's drawing draws (about 1.2 s), the pins pop on in turn, the first point opens with the loupe.
   On tall laptops it starts as Decode opens through the frame (the "pyn:t3" event from section-pyn-function-edit.js);
   elsewhere when the section arrives. The points advance by themselves every 4 s while Decode owns the view (behind the
   ambient arbiter, so never off screen, on a hidden tab or under reduced motion) until the visitor touches one. */
(function () {
  "use strict";
  var ZOOM = 1.6, EVERY = 4000;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var mq = window.matchMedia("(min-width: 900px) and (min-height: 820px) and (prefers-reduced-motion: no-preference)");
  function $$(sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); }

  function setup(sec) {
    var bench = sec.querySelector("[data-decode]"), over = sec.querySelector(".pyn-dc__over"), pins = $$(".pyn-dc__pin", sec), pts = $$(".pyn-dc__pt", sec);
    var says = $$(".pyn-dc__s", sec), lens = sec.querySelector(".pyn-dc__lens"), lensImg = sec.querySelector(".pyn-dc__lensin img");
    var lensN = sec.querySelector(".pyn-dc__lensn"), lead = sec.querySelector(".pyn-dc__leadp"), dot = sec.querySelector(".pyn-dc__leaddot");
    var say = sec.querySelector(".pyn-dc__say"), caret = sec.querySelector(".pyn-dc__caret"), pic = sec.querySelector(".pyn-dc__pic");
    if (!bench || !pins.length || !pts.length) return;
    var cur = 0, auto = true, started = false, ready = false, gotT3 = false, revealed = !mq.matches, timer = 0, living = false;

    function place(redraw) {
      if (!over || !lens) return;
      var ob = over.getBoundingClientRect(), w = ob.width, h = ob.height;
      if (!w) return;
      var pin = pins[cur], px = parseFloat(pin.style.left) / 100 * w, py = parseFloat(pin.style.top) / 100 * h;
      var lr = lens.offsetWidth / 2;
      lens.style.setProperty("--lx", (px - lr) + "px"); lens.style.setProperty("--ly", (py - lr) + "px");
      lens.style.setProperty("--liw", (w * ZOOM) + "px");
      lens.style.setProperty("--lix", (-(px * ZOOM - lr)) + "px"); lens.style.setProperty("--liy", (-(py * ZOOM - lr)) + "px");
      if (lensN) lensN.textContent = String(cur + 1);
      /* the leader: down from the loupe's foot, across the gap under the picture, to the point's number */
      var bb = bench.getBoundingClientRect(), pr = pic.getBoundingClientRect(), n = pts[cur].querySelector(".pyn-dc__n").getBoundingClientRect();
      var x0 = ob.left - bb.left + px, y0 = ob.top - bb.top + py + lr + 6, ym = pr.bottom - bb.top + 13;
      var x1 = n.left + n.width / 2 - bb.left, y1 = n.top - bb.top - 5;
      if (lead) {
        lead.setAttribute("d", "M" + x0 + " " + y0 + "V" + ym + "H" + x1 + "V" + y1);
        if (redraw && !reduce) { lead.classList.remove("is-drawn"); void lead.getBoundingClientRect(); }
        if (ready) lead.classList.add("is-drawn");
      }
      if (dot) { dot.setAttribute("cx", x1); dot.setAttribute("cy", y1); }
      if (caret && say) { var sr = say.getBoundingClientRect(); caret.style.setProperty("--cx", (n.left + n.width / 2 - sr.left - 7) + "px"); }
    }
    function pick(i, byVisitor) {
      if (byVisitor) { auto = false; clearInterval(timer); }
      if (i === cur && ready) return;
      cur = i;
      pins.forEach(function (p, k) { p.setAttribute("aria-pressed", k === i ? "true" : "false"); });
      pts.forEach(function (p, k) { p.setAttribute("aria-pressed", k === i ? "true" : "false"); });
      says.forEach(function (s, k) { s.classList.toggle("is-on", k === i); });
      place(true);
    }
    pins.forEach(function (p, i) {
      p.addEventListener("click", function () { pick(i, true); });
      if (canHover) p.addEventListener("pointerenter", function () { if (ready) pick(i, true); });
    });
    pts.forEach(function (p, i) {
      p.addEventListener("click", function () { pick(i, true); });
      p.addEventListener("keydown", function (e) {
        var to = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : null;
        if (to === null || to < 0 || to >= pts.length) return;
        e.preventDefault(); pts[to].focus(); pick(to, true);
      });
    });

    /* ---------- Entrance ---------- */
    function start(instant) {
      if (started) return;
      started = true;
      if (instant || reduce) {
        sec.classList.add("is-drawn", "is-pinned", "has-lens"); ready = true; place(false); tick(); return;
      }
      if (!mq.matches) sec.classList.add("is-opening");
      sec.classList.add("is-drawing");
      setTimeout(function () { sec.classList.add("is-pinning", "is-pinned"); }, 1000);
      setTimeout(function () { ready = true; sec.classList.add("has-lens"); place(true); tick(); }, 1000 + 5 * 120 + 260);
      setTimeout(function () { sec.classList.add("is-drawn"); sec.classList.remove("is-drawing", "is-pinning"); }, 2900);
    }
    sec.addEventListener("pyn:t3", function (e) {
      gotT3 = true;
      var t = e.detail ? e.detail.t : 1;
      revealed = t >= .98;
      if (t >= .3) start(window.PynMotion && window.PynMotion.fast && window.PynMotion.fast());
      tick();
    });
    if (window.PynMotion && window.PynMotion.onArrive) window.PynMotion.onArrive(pic || sec, function (o) {
      if (mq.matches && gotT3) return;                      // the hand-over starts it
      start(o && o.instant);
    });
    else start(true);

    /* ---------- The points advance by themselves (only while Decode owns the view) ---------- */
    function tick() {
      clearInterval(timer);
      if (!living || !auto || !ready || !(revealed || !mq.matches)) return;
      timer = setInterval(function () { pick((cur + 1) % pts.length, false); }, EVERY);
    }
    if (window.PynAmbient && window.PynAmbient.register) window.PynAmbient.register(sec, {
      start: function () { living = true; tick(); },
      stop: function () { living = false; clearInterval(timer); }
    });

    window.addEventListener("resize", function () { place(false); });
    if (mq.addEventListener) mq.addEventListener("change", function () { revealed = !mq.matches || revealed; tick(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { place(false); });
    place(false);
  }

  function init() { $$(".pyn-dc").forEach(setup); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
