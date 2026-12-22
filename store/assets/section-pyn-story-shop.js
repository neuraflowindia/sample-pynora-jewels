/* Pynora store · Our story, the shop: the postcard lands and is stamped, once. */
(function () {
  "use strict";
  var c = document.querySelector("[data-section='pyn-story-shop'] [data-card]"); if (!c) return;
  if (!window.PynMotion) { c.classList.add("is-sent"); return; }
  PynMotion.onArrive(c, function (o) {
    c.classList.add("is-sent"); if (o.instant) return;
    c.classList.add("is-sending"); setTimeout(function () { c.classList.remove("is-sending"); }, 1400);
  });
})();
