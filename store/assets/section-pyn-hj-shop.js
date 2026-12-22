/* High Jewels · the shop's moments (chunk 28, A1). The store's grid script knows its pieces only: under a filter or
   another sort the look and the note step aside with the other cards, and this puts them back once the whole collection
   shows again. The cuts in the head and the note's stone turn only while they are in view. */
(function () {
  "use strict";
  var sec = document.querySelector('.pyn-cgrid[data-list="high-jewels"]'), M = window.PynMotion; if (!sec) return;
  var grid = sec.querySelector("[data-grid]"), moments = [].slice.call(grid.querySelectorAll("[data-hjm]")), sort = sec.querySelector("[data-sort]");
  function whole() { return !sec.querySelector("[data-picked] .pyn-pick") && (!sort || sort.value === "featured"); }
  function back() {
    if (!whole() || moments[0].isConnected) return;
    if (grid.querySelectorAll(".pyn-ccard").length < 12) return;
    moments.forEach(function (m) { grid.insertBefore(m, grid.querySelectorAll(".pyn-ccard")[+m.getAttribute("data-hjm")] || null); });
  }
  if ("MutationObserver" in window) new MutationObserver(back).observe(grid, { childList: true });
  if (!M || M.reduce || !("IntersectionObserver" in window)) return;
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle("is-live", e.isIntersecting && !document.hidden); }); });
  moments.forEach(function (m) { io.observe(m); }); io.observe(sec.querySelector(".pyn-hjg__cuts"));
})();
