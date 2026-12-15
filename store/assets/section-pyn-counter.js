/* Section 1 · The counter, in morning light (chunk 23b §5.1): setting the scene, its living ground, its leaving.
   - Entrance (timeline H, about 2.8 s; 1.8 s on phones): waits until the pieces' pictures have decoded (a 3.2 s limit
     here, and a 3.5 s failsafe in the CSS that shows the finished scene if this script never runs). The words arrive by
     their own A3 at once. The necklace descends 70 px and its shadow sharpens as it lands; the earrings sweep in 170 px
     from either side turning from ±6°; the layers give way to her photograph; a glint crosses the kundan; the price
     chip rises.
   - Round 3 (chunk 23c §5.1): once the set has settled, one gold glint crosses the heading (1.2 s); the Hindi line writes
     itself in (CSS).
   - At rest (through the ambient arbiter only): the window light drifts and breathes over the whole screen (CSS, while
     .is-living), gold dust rises across the whole width (PynAmbient.field, 24 motes on laptops), a glint crosses the
     stones every 9 s and, 4.5 s after each, one crosses the "Shop all" button.
   - Leaving (PynMotion.scrub, reversible): --dis 0 → 1 over the first 60 % of the hero scrolled away; the CSS moves the
     earrings outward, lifts the necklace, raises the chip faster and dims the light by 30 %.
   - Under the device's reduced-motion setting: the finished scene, a still frame of motes, nothing moves. */
(function () {
  "use strict";
  var sec = document.getElementById("counter");
  if (!sec) return;
  var M = window.PynMotion || {}, reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var phone = function () { return window.innerWidth < 900; };
  var glint = sec.querySelector(".pyn-counter__glint"), h1 = sec.querySelector(".pyn-h1"), shop = sec.querySelector(".pyn-counter__shop");

  /* ---------- Motes rising in the light's shaft ---------- */
  var canvas = sec.querySelector(".pyn-counter__motes"), field = null;
  function band(yn) {                                  /* where the dust may be at a height (shares of the hero) */
    return phone() ? [-.05 + .55 * yn, .70 + .55 * yn] : [.01, .99];   /* laptops: the light now fills the whole screen */
  }
  function ymax() { return phone() ? .5 : 1; }
  if (canvas && window.PynAmbient && window.PynAmbient.field) {
    field = window.PynAmbient.field(canvas, {
      count: 24, phoneCount: 16,
      make: function (p, w, h, first) {
        var yn = first ? Math.random() * ymax() : ymax() * (.82 + Math.random() * .18), b = band(yn);
        p.x = (b[0] + Math.random() * (b[1] - b[0])) * w; p.y = yn * h;
        p.r = 1.2 + Math.random() * 1.4; p.vy = -(6 + Math.random() * 9); p.vx = 2 + Math.random() * 5;
        p.a = .4 + Math.random() * .45; p.t = Math.random() * 10; p.f = .4 + Math.random() * .7; p.tw = .8 + Math.random() * 1.6;
      },
      tick: function (p, dt, w, h) {
        p.t += dt; p.y += p.vy * dt; p.x += (p.vx + Math.sin(p.t * p.f) * 6) * dt;
        var yn = p.y / h, b = band(yn);
        return yn > 0 && p.x > b[0] * w - 20 && p.x < b[1] * w + 20;
      },
      paint: function (ctx, p) {
        var a = p.a * (.65 + .35 * Math.sin(p.t * p.tw));
        ctx.fillStyle = "rgba(255, 226, 160, " + (a * .26).toFixed(3) + ")";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, 6.2832); ctx.fill();
        ctx.fillStyle = "rgba(255, 249, 230, " + a.toFixed(3) + ")";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
      }
    });
    if (reduce) field.paintOnce();
    var rw = window.innerWidth;
    window.addEventListener("resize", function () { if (window.innerWidth !== rw) { rw = window.innerWidth; field.resize(); } });
  }

  /* ---------- The glint ---------- */
  function shine() {
    if (!glint) return;
    glint.classList.remove("is-glinting"); void glint.offsetWidth; glint.classList.add("is-glinting");
  }
  function sweep(el, cls, ms) {
    if (!el) return;
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
    setTimeout(function () { el.classList.remove(cls); }, ms + 60);
  }
  var gTimer = 0, bTimer = 0;
  function glintLoop() {
    shine(); clearTimeout(bTimer);
    bTimer = setTimeout(function () { sweep(shop, "is-glinting", 1100); }, 4500);
    gTimer = setTimeout(glintLoop, 9000);
  }

  /* ---------- The living ground, through the arbiter ---------- */
  if (window.PynAmbient && window.PynAmbient.register) {
    window.PynAmbient.register(sec, {
      start: function () { if (field) field.start(); clearTimeout(gTimer); gTimer = setTimeout(glintLoop, sec.classList.contains("is-set") ? 2500 : 4200); },
      stop: function () { if (field) field.stop(); clearTimeout(gTimer); clearTimeout(bTimer); gTimer = bTimer = 0; }
    });
  }

  /* ---------- Leaving: tied to the scroll ---------- */
  var lastDis = -1;
  if (M.scrub) M.scrub(sec, function (s) {
    var d = Math.min(1, s.leave / .6);
    d = Math.round(d * 1000) / 1000;
    if (d !== lastDis) { lastDis = d; sec.style.setProperty("--dis", d); sec.classList.toggle("is-away", d > 0); }
  });

  /* ---------- Setting the scene ---------- */
  function finish() { sec.classList.remove("is-playing"); sec.classList.add("is-set"); }
  var r = sec.getBoundingClientRect();
  if (reduce || r.bottom <= 0 || r.top >= window.innerHeight) { finish(); return; }
  var tm = phone() ? .64 : 1, started = false;
  var imgs = Array.prototype.slice.call(sec.querySelectorAll(".pyn-counter__stage img"))
    .filter(function (im) { return im.offsetParent !== null || getComputedStyle(im).display !== "none"; });
  function decoded(im) {
    if (im.decode) return im.decode().catch(function () {});
    return new Promise(function (res) { if (im.complete) res(); else { im.onload = im.onerror = res; } });
  }
  var limit = setTimeout(function () { if (!started) { started = true; finish(); } }, 3200);
  Promise.all(imgs.map(decoded)).then(function () {
    if (started) return;
    started = true; clearTimeout(limit);
    requestAnimationFrame(function () {
      sec.classList.add("is-playing");
      setTimeout(shine, 1900 * tm);
      setTimeout(function () { sweep(h1, "is-glint", 1200); }, 2000 * Math.max(tm, .9));   /* the heading's glint, 2.0–3.2 s */
      setTimeout(finish, 2900 * tm);
    });
  });
})();
