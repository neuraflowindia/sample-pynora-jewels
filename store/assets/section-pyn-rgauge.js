/* Pynora store · the sizing hoops (chunk 28, fix round): they swing once as the section arrives and again when her size
   changes; the hoop of the size she found carries her tag, and "Ask Divi" says that size. */
(function () {
  "use strict";
  if (window.PynScale) init(); else document.addEventListener("DOMContentLoaded", init);
  function init() {
    var sec = document.querySelector("[data-rg]"), Store = window.PynStore, S = window.PynScale, U = window.PynUtil, M = window.PynMotion || {};
    if (!sec || !Store || !S || !U) return;
    var ask = sec.querySelector("[data-rg-ask]"), plain = ask.href, hoops = Array.prototype.slice.call(sec.querySelectorAll("[data-rg-hoop]"));
    function swing() { sec.classList.remove("is-swing"); void sec.offsetWidth; sec.classList.add("is-swing"); }
    function mine() {
      var n = Store.size("ring");
      hoops.forEach(function (o) { o.classList.toggle("is-mine", o.getAttribute("data-rg-hoop") === n); });
      ask.href = n ? U.waUrl(ask.getAttribute("data-size").replace("{n}", n)) : plain;
    }
    function scale() { sec.style.setProperty("--ppm", S.px(1).toFixed(4)); }
    Store.on("size", mine); S.on(scale); window.addEventListener("resize", scale); scale(); mine();
    if (M.onArrive) M.onArrive(sec, function (o) { if (!(o && o.instant)) swing(); });
  }
})();
