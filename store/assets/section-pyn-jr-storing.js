/* Pynora store · storing (chunk 28 G): the light walks through the arches, inwards for getting ready, outwards for coming
   home, once each time she asks (and once by itself when the arches arrive). */
(function () {
  "use strict";
  var s = document.querySelector("[data-jrs]"); if (!s) return;
  var M = window.PynMotion, timers = [], svg = s.querySelector(".pyn-jrs__svg");
  function all(q) { return [].slice.call(s.querySelectorAll(q)); }
  function lit(a, way) { all(".pyn-jrs__arch").forEach(function (g) { g.classList.toggle("is-lit", a !== null && +g.getAttribute("data-arch") === a); }); all('[data-steps="' + way + '"] li').forEach(function (l) { l.classList.toggle("is-lit", a !== null && +l.getAttribute("data-arch") === a); }); }
  function walk(way) {
    timers.forEach(clearTimeout); timers = [];
    var path = way === "in" ? [0, 1, 2, 3, 4] : [4, 3, 1, 0];
    if (M && M.reduce) { lit(way === "in" ? 4 : 4, way); return; }
    path.forEach(function (a, i) { timers.push(setTimeout(function () { lit(a, way); }, 150 + i * 620)); });
    timers.push(setTimeout(function () { lit(4, way); }, 150 + path.length * 620 + 500));
  }
  function set(way) { all("[data-way]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-way") === way)); }); all("[data-steps]").forEach(function (o) { o.classList.toggle("is-on", o.getAttribute("data-steps") === way); }); walk(way); }
  s.addEventListener("click", function (e) { var b = e.target.closest("[data-way]"); if (b) set(b.getAttribute("data-way")); });
  if (M) M.onArrive(svg, function (o) { timers.push(setTimeout(function () { walk("in"); }, o.instant ? 0 : 1500)); });
})();
