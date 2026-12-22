/* Vantara · the other two collections: each pane's leaves part once, as it arrives. */
(function () {
  "use strict";
  var M = window.PynMotion; if (!M || !M.onArrive || M.reduce) return;
  [].slice.call(document.querySelectorAll(".pyn-vtd__item")).forEach(function (it, i) {
    it.classList.add("is-shut");
    M.onArrive(it, function (o) { setTimeout(function () { it.classList.remove("is-shut"); }, o.instant ? 0 : 350 + i * 220); });
  });
})();
