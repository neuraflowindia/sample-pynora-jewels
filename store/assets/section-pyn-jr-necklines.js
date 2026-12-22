/* Pynora store · necklines (chunk 28 G): a blouse on the rail shows its length, its reason and two pieces. */
(function () {
  "use strict";
  var s = document.querySelector("[data-jrn]"); if (!s) return;
  var scene = s.querySelector("[data-jrn-scene]"), btns = [].slice.call(s.querySelectorAll("[data-neck]")), reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  function centre(b, smooth) { if (scene.scrollWidth > scene.clientWidth + 4) scene.scrollTo({ left: b.offsetLeft - scene.clientWidth / 2, behavior: smooth && !reduce.matches ? "smooth" : "auto" }); }
  function show(b) {
    var n = b.getAttribute("data-neck");
    btns.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    [].forEach.call(s.querySelectorAll("[data-say], [data-line]"), function (d) { d.classList.toggle("is-on", (d.getAttribute("data-say") || d.getAttribute("data-line")) === n); });
  }
  btns.forEach(function (b) { b.addEventListener("click", function () { show(b); centre(b, true); }); });
  centre(btns[3]); window.addEventListener("load", function () { centre(btns.filter(function (b) { return b.getAttribute("aria-pressed") === "true"; })[0]); });
})();
