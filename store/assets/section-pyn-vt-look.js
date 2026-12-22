/* Vantara · how to wear it: the picture drifts in its frame with the scroll (laptops and phones, not under reduced motion);
   "Add both" puts in the pieces that are not in the bag yet, then opens the bag. */
(function () {
  "use strict";
  var fig = document.querySelector(".pyn-vtl [data-fig]"), M = window.PynMotion;
  if (fig && M && M.scrub && !M.reduce) { var shift = fig.querySelector(".pyn-vtl__shift"); M.scrub(fig, function (p) { shift.style.setProperty("--py", (-6.4 * p.through).toFixed(2) + "%"); }); }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-vt-both]"), S = window.PynStore; if (!b || !S || b._busy) return;
    var inBag = S.bag().map(function (l) { return l.id; }), ids = b.getAttribute("data-vt-both").split(",").filter(function (id) { return inBag.indexOf(id) === -1; });
    b._busy = true;
    (ids.length ? S.addAll(ids, b) : Promise.resolve()).then(function () { if (window.PynSheets) window.PynSheets.open("bag", b); }, function () { /* closed the size sheet: nothing went in */ }).then(function () { b._busy = false; });
  });
})();
