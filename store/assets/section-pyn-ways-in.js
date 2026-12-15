/* Section 2 · Shop by category (chunk 23c §5.2).
   - The line "Pieces from ₹2,950." keeps true: the lowest price in the pieces' data, in Indian format.
   - Arrival (timeline): 1. the wall is there. 2. as the row's top passes 80 % of the view, the recesses light left to
     right, 70 ms apart, 500 ms each. 3. each piece rises 20 px and fades in as its recess lights. 4. each name
     slides up 8 px, 300 ms after its piece. 5. the glints start once the last recess is lit (about 0.85 s).
     Reduced motion, a fast flick or no script: the lit row at once.
   - Living ground (through the arbiter, so only while this section owns the view and never under reduced motion): gold
     four-point glints on the jaali's mirrors, a few at a time, more within 180 px of the pointer; never on the recesses,
     the names or the heading.
   - The jaali fades to near-plain behind the heading block (its place is measured here and given to the wall's mask).
   - The visitor's light: on laptops a soft warm pool follows the pointer over the wall. */
(function () {
  "use strict";
  function $$(sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); }

  function lowestPrice(sec) {
    var line = sec.querySelector("[data-ways-from]"), el = document.getElementById("pyn-data");
    if (!line || !el || !window.PynStore) return;
    try {
      var min = Infinity;
      JSON.parse(el.textContent).pieces.forEach(function (p) { if (p.price > 0 && p.price < min) min = p.price; });
      if (min < Infinity) line.textContent = "Pieces from " + window.PynStore.price(min) + ".";
    } catch (e) {}
  }

  /* The mirrors of the jaali, as the wall's tile lies (background-position 50% 0: the tiles are centred): every
     half-tile point is a mirror (eight-point stars at the crossings, small diamonds between). Minus everything that
     stands in front of the wall (the recesses, the names, the heading block, where the jaali fades) */
  function mirrors(sec, canvas, w, h) {
    var tile = parseFloat(getComputedStyle(sec).getPropertyValue("--tile")) || 64, half = tile / 2;
    var x0 = (((w - tile) / 2) % half + half) % half;
    var cr = canvas.getBoundingClientRect(), keep = [];
    var avoid = $$(".pyn-niche__frame, .pyn-niche__label, .pyn-head > *", sec).map(function (e) {
      var r = e.getBoundingClientRect(), m = 14;
      return { l: r.left - cr.left - m, t: r.top - cr.top - m, r: r.right - cr.left + m, b: r.bottom - cr.top + m };
    });
    function free(x, y) {
      for (var i = 0; i < avoid.length; i++) { var a = avoid[i]; if (x > a.l && x < a.r && y > a.t && y < a.b) return false; }
      return true;
    }
    for (var y = 0; y <= h; y += half) {
      for (var x = x0; x <= w; x += half) {
        if (x < 4 || x > w - 4 || y < 4 || y > h - 4) continue;
        if (free(x, y)) keep.push({ x: x, y: y });
      }
    }
    return keep;
  }

  /* Where the jaali fades to near-plain: an ellipse round the heading block (the wall's mask reads these) */
  function placeQuiet(sec, wall) {
    var head = sec.querySelector(".pyn-head"); if (!head || !wall) return;
    var hr = head.getBoundingClientRect(), wr = wall.getBoundingClientRect();
    wall.style.setProperty("--hx", Math.round(hr.left + hr.width / 2 - wr.left) + "px");
    wall.style.setProperty("--hy", Math.round(hr.top + hr.height / 2 - wr.top) + "px");
    wall.style.setProperty("--hw", Math.round(hr.width * .62 + 120) + "px");
    wall.style.setProperty("--hh", Math.round(hr.height * .62 + 60) + "px");
  }

  function setup(sec) {
    lowestPrice(sec);
    var row = sec.querySelector("[data-niches]"), canvas = sec.querySelector(".pyn-ways__glints"), lamp = sec.querySelector(".pyn-ways__lamp");
    var M = window.PynMotion, A = window.PynAmbient;
    if (!row || !M) return;
    var lit = false, owned = false, tw = null, wall = sec.querySelector(".pyn-ways__wall");
    placeQuiet(sec, wall);
    window.addEventListener("resize", function () { placeQuiet(sec, wall); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { placeQuiet(sec, wall); });

    /* the glints */
    if (canvas && A && A.twinkle && A.register && !M.reduce) {
      tw = A.twinkle(canvas, {
        points: function (w, h) { return mirrors(sec, canvas, w, h); },
        color: "206, 152, 58", size: 9, rate: 5, near: 180, nearRate: 14, host: sec
      });
      A.register(sec, {
        start: function () { owned = true; if (lit) tw.start(); },
        stop: function () { owned = false; tw.stop(); }
      });
      var rt = 0;
      window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { tw.resize(); }, 200); });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { tw.resize(); });
      window.addEventListener("load", function () { tw.resize(); });
    }

    function lightUp() { lit = true; if (tw) { tw.resize(); if (owned) tw.start(); } }

    /* the arrival */
    if (M.reduce) { lightUp(); }
    else {
      row.classList.add("is-pre");
      M.onArrive(row, function (o) {
        if (o.instant) { row.classList.remove("is-pre"); lightUp(); return; }
        row.classList.add("is-lighting");
        requestAnimationFrame(function () { requestAnimationFrame(function () { row.classList.remove("is-pre"); }); });
        var last = ($$(".pyn-niche", row).length - 1) * 70;
        setTimeout(lightUp, last + 500);
        setTimeout(function () { row.classList.remove("is-lighting"); }, last + 360 + 420 + 100);
      });
    }

    /* the visitor's light over the wall (laptops) */
    if (lamp && !M.reduce && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      var raf = 0, mx = 0, my = 0;
      sec.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") return;
        var r = sec.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top;
        if (!raf) raf = requestAnimationFrame(function () {
          raf = 0; lamp.style.setProperty("--mx", mx + "px"); lamp.style.setProperty("--my", my + "px"); sec.classList.add("is-lamp");
        });
      }, { passive: true });
      sec.addEventListener("pointerleave", function () { sec.classList.remove("is-lamp"); });
    }
  }

  function init() { $$(".pyn-ways").forEach(setup); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
