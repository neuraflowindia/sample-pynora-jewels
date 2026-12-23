/* Pynora store · the product page, "In the light" (chunk 28 J), earrings and rings. As the section comes into view the
   picture moves close to the first point and the light stands on it; then to the next, once round, 3.4 s each, and out
   again to the whole piece. A click on a point takes her there and ends the round. On phones the picture stays under the
   header and turns to the words that pass below it. Under reduced motion nothing moves: the picture keeps its numbers. */
(function () {
  "use strict";
  var sec = document.querySelector(".pyn-ppn"); if (!sec) return;
  var win = sec.querySelector("[data-near-window]"), stage = sec.querySelector("[data-near-stage]"), cam = sec.querySelector("[data-near-cam]"), M = window.PynMotion || {};
  var items = Array.prototype.slice.call(sec.querySelectorAll("[data-near]")), HOLD = 3400, now = -1, timer = 0, round = 0;
  var phone = window.matchMedia("(max-width: 899px)"), reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!win || !items.length) return;
  function num(el, a, d) { return parseFloat(el.getAttribute(a)) || d; }
  function whole() {
    now = -1; sec.classList.remove("is-near");
    ["--z", "--tx", "--ty"].forEach(function (k) { cam.style.removeProperty(k); });
    items.forEach(function (it) { it.classList.remove("is-on"); it.querySelector("button").setAttribute("aria-pressed", "false"); });
  }
  function go(i) {
    if (i === now) return;
    now = i;
    items.forEach(function (it, k) { it.classList.toggle("is-on", k === i); it.querySelector("button").setAttribute("aria-pressed", String(k === i)); });
    if (reduce) return;
    // the picture's own box (it fills the window as "cover"): the point goes to the window's middle, never past an edge
    var it = items[i], w = win.offsetWidth, h = win.offsetHeight, ar = sec.classList.contains("pyn-ppn--round") ? 1 : .8;
    var iw = Math.max(w, h * ar), ih = iw / ar, x = (num(it, "data-x", 50) / 100 * iw - (iw - w) / 2) / w, y = (num(it, "data-y", 50) / 100 * ih - (ih - h) / 2) / h;
    var z = num(it, "data-z", w > 600 ? 1.7 : 2);
    var tx = Math.max(1 - z, Math.min(0, .5 - x * z)), ty = Math.max(1 - z, Math.min(0, .5 - y * z));
    cam.style.setProperty("--z", z); cam.style.setProperty("--tx", (tx * 100).toFixed(2) + "%"); cam.style.setProperty("--ty", (ty * 100).toFixed(2) + "%");
    win.style.setProperty("--nlx", ((tx + x * z) * 100).toFixed(2) + "%"); win.style.setProperty("--nly", ((ty + y * z) * 100).toFixed(2) + "%");
    sec.classList.add("is-near");
  }
  function stop() { clearTimeout(timer); timer = 0; round = items.length; sec.classList.remove("is-showing"); }
  function tour() {
    if (document.hidden) { timer = setTimeout(tour, 800); return; }
    if (round >= items.length) { stop(); whole(); return; }
    go(round++); timer = setTimeout(tour, HOLD);
  }
  items.forEach(function (it, i) { it.querySelector("button").addEventListener("click", function () { var touring = !!timer; stop(); if (i === now && !touring && !phone.matches) whole(); else go(i); }); });
  if (reduce) return;
  sec.classList.add("is-moving"); sec.style.setProperty("--hold", HOLD + "ms");
  // laptops: once round by itself, only when most of the section is in view
  if ("IntersectionObserver" in window) {
    var seen = false;
    new IntersectionObserver(function (es, o) {
      es.forEach(function (e) {
        if (e.isIntersecting && !seen && !phone.matches) { seen = true; o.disconnect(); sec.classList.add("is-showing"); if (!round) timer = setTimeout(tour, 500); }
      });
    }, { threshold: .55 }).observe(stage);
  }
  // phones: the words nearest the picture's foot decide
  var tick = false;
  function follow() {
    tick = false; if (!phone.matches) return;
    var foot = stage.getBoundingClientRect().bottom, first = items[0].getBoundingClientRect(), best = -1;
    if (first.top < window.innerHeight * .86) items.forEach(function (it, i) { if (it.getBoundingClientRect().top < foot + 96) best = i; });
    if (best < 0) { if (now >= 0) whole(); } else go(best);
  }
  window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(follow); } }, { passive: true });
  if (window.PynAmbient && window.PynAmbient.register) window.PynAmbient.register(sec, { start: function () {}, stop: function () {} });
})();
