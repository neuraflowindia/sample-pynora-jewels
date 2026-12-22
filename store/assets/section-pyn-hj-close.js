/* High Jewels · the hanging weights drop and settle once, as they come into view (chunk 28, A1). */
(function () {
  "use strict";
  var rail = document.querySelector("[data-hang]"), M = window.PynMotion; if (!rail) return;
  if (!M || !M.onArrive) { rail.classList.add("is-done"); return; }
  M.onArrive(rail, function (o) { rail.classList.add(o.instant ? "is-done" : "is-in"); });
})();
