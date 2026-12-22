/* Pynora store · red lehenga (chunk 28 G): her red, her necklace, one verdict. */
(function () {
  "use strict";
  var s = document.querySelector("[data-jrl]"); if (!s) return;
  function all(q) { return [].slice.call(s.querySelectorAll(q)); }
  function set() {
    var r = s.getAttribute("data-red"), n = s.getAttribute("data-neck");
    all("[data-set-red]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-set-red") === r)); });
    all("[data-set-neck]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-set-neck") === n)); });
    all("img[data-red]").forEach(function (i) { i.classList.toggle("is-on", i.getAttribute("data-red") === r); });
    all("[data-say]").forEach(function (d) { d.classList.toggle("is-on", d.getAttribute("data-say") === r + "-" + n); });
    all("[data-piece]").forEach(function (d) { d.classList.toggle("is-on", d.getAttribute("data-piece") === n); });
  }
  s.addEventListener("click", function (e) {
    var b = e.target.closest("[data-set-red], [data-set-neck]"); if (!b) return;
    if (b.hasAttribute("data-set-red")) s.setAttribute("data-red", b.getAttribute("data-set-red")); else s.setAttribute("data-neck", b.getAttribute("data-set-neck"));
    set();
  });
  // the other two reds are fetched once the page has settled
  function rest() { all("img[data-red]").forEach(function (i) { i.loading = "eager"; }); }
  if (document.readyState === "complete") rest(); else window.addEventListener("load", rest);
  /* a finger may also draw the cloth along to the next necklace */
  var band = s.querySelector(".pyn-jrl__band"), x0 = null, y0 = 0, order = ["green", "pearl", "pink"];
  band.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  band.addEventListener("touchend", function (e) {
    if (x0 === null || window.innerWidth > 899) return;
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0, i = order.indexOf(s.getAttribute("data-neck")); x0 = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    i = Math.max(0, Math.min(2, i + (dx < 0 ? 1 : -1))); s.setAttribute("data-neck", order[i]); set();
  }, { passive: true });
})();
