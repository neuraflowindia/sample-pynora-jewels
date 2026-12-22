/* Pynora store · Our story, how a kundan-style ring is made. On a laptop the section is pinned and the scroll carries the
   ring from paper to box: the next scene opens as a circle from the ring itself, a gold hoop at its edge, and the ring's
   width on the plate eases from one picture's to the next, so it seems to stay put. The next plate waits for its
   picture; the words change at once. On a phone a gold
   hoop opens once from the ring over each picture, which shows through a veil of silk until then. When the device asks for less movement: five still pictures. */
(function () {
  "use strict";
  var s = document.querySelector("[data-ring]"); if (!s || !window.PynMotion) return;
  var steps = [].slice.call(s.querySelectorAll("[data-step]")), scenes = steps.map(function (l) { return l.querySelector("[data-scene]"); }),
    imgs = scenes.map(function (f) { return f.querySelector("img"); }), petals = [].slice.call(s.querySelectorAll("[data-petal]")),
    mount = s.querySelector(".pyn-sr__mount"), halo = s.querySelector("[data-halo]"), wide = window.matchMedia("(min-width: 900px)"),
    W = scenes.map(function (f) { return parseFloat(f.style.getPropertyValue("--w")); }), last = steps.length - 1, target = 0, now = -1, raf = 0, seen = -1, held = 0, then = 0;
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(v) { return v * v * (3 - 2 * v); }

  // every picture of the page is fetched and decoded as soon as the page has settled, so a fast scroll never meets an empty plate
  function ready(i) { return imgs[i].complete && imgs[i].naturalWidth > 0; }
  function fetchAll() {
    [].slice.call(document.querySelectorAll(".pyn-sr__img, .pyn-sw__img")).forEach(function (i) { i.loading = "eager"; if (i.decode) i.decode().catch(function () {}); });
  }
  if (document.readyState === "complete") fetchAll(); else window.addEventListener("load", fetchAll);
  imgs.forEach(function (i) { i.addEventListener("load", function () { if (wide.matches && !raf && !PynMotion.reduce) raf = requestAnimationFrame(tick); }); });

  if (PynMotion.reduce) return;

  function draw(t) {
    // the plate keeps the last picture until the one asked for has arrived; the words never wait
    var say = Math.min(last, Math.floor(t)), su = say < last ? ease(clamp((t - say - .34) / .52)) : 0;
    if (ready(say)) held = su === 0 || ready(say + 1) ? t : say; else held = Math.floor(held);
    var words = say + (su > .3 ? 1 : 0); t = held;
    var k = Math.min(last, Math.floor(t)), u = k < last ? ease(clamp((t - k - .34) / .52)) : 0, w = k < last ? W[k] + (W[k + 1] - W[k]) * u : W[last];
    var pw = mount.clientWidth, ph = mount.clientHeight, r0 = pw * w * .5, r = r0 + (Math.hypot(pw * .5, ph * .56) + 8 - r0) * u, on = u > 0 && u < 1;
    scenes.forEach(function (f, i) {
      var near = i === k || (i === k + 1 && u > 0);
      f.classList.toggle("is-near", near); if (!near) return;
      imgs[i].style.transform = "scale(" + Math.max(1, w / W[i]).toFixed(4) + ")";
      f.style.clipPath = i === k + 1 && on ? "circle(" + (r * Math.min(1, u * 6)).toFixed(1) + "px at 50% 44%)" : "";
    });
    halo.style.setProperty("--r", on ? (r * Math.min(1, u * 6)).toFixed(1) : 0); halo.style.setProperty("--ho", on ? Math.min(1, u * 8, (1 - u) * 5).toFixed(2) : 0);
    var n = words;
    if (n !== seen) {
      s.classList.toggle("is-back", n < seen); s.classList.toggle("is-quick", PynMotion.fast()); seen = n;
      steps.forEach(function (l, i) { l.classList.toggle("is-now", i === n); l.classList.toggle("is-past", i < n); });
      petals.forEach(function (p, i) { p.classList.toggle("is-lit", i <= n); });
    }
  }
  function tick(at) {
    raf = 0; var dt = then ? Math.min(120, at - then) : 16;
    if (now < 0 || PynMotion.fast()) now = target; else now += (target - now) * (1 - Math.exp(-dt / 90));
    if (Math.abs(target - now) < .002) now = target;
    draw(now); if (now !== target) { then = at; raf = requestAnimationFrame(tick); } else then = 0;
  }
  function mode() {
    s.classList.toggle("is-pinned", wide.matches);
    if (!wide.matches) { scenes.forEach(function (f, i) { f.style.clipPath = ""; imgs[i].style.transform = ""; }); return; }
    seen = -1; if (!raf) raf = requestAnimationFrame(tick);
  }
  mode(); if (wide.addEventListener) wide.addEventListener("change", mode);
  window.addEventListener("resize", function () { if (wide.matches) draw(Math.max(0, now)); });
  PynMotion.scrub(s, function (o) {
    if (!wide.matches) return;
    var room = o.rect.height - (window.innerHeight - 64);
    target = clamp((64 - o.rect.top) / Math.max(1, room)) * (last + .5);
    if (!raf) raf = requestAnimationFrame(tick);
  });
  if (!wide.matches) scenes.forEach(function (f) {
    f.classList.add("is-shut");
    PynMotion.onArrive(f, function (o) { if (o && o.instant) f.classList.add("is-quick"); f.classList.remove("is-shut"); });
  });
})();
