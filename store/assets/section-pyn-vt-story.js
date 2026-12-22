/* Vantara · the story: the stem draws with the scroll (--draw 0 → 100) and each leaf opens as the line reaches it. */
(function () {
  "use strict";
  var row = document.querySelector("[data-stem]"), M = window.PynMotion; if (!row || !M || M.reduce) return;
  var stem = row.querySelector(".pyn-vts__stem path"), lv = [].slice.call(row.querySelectorAll(".pyn-vts__leaves .lf"));
  if (!stem || !lv.length) return;
  M.scrub(row, function (p) {
    var r = p.rect, vh = window.innerHeight, d = M.clamp((vh * .92 - r.top) / (vh * .56)) * 100;
    stem.style.setProperty("--draw", d.toFixed(1));
    lv.forEach(function (l) { l.classList.toggle("is-shut", d < parseFloat(l.getAttribute("data-at"))); });
  });
})();
