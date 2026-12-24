/* High Jewels · the shop's moments (chunk 28, A1). The store's grid script knows its pieces only: under a filter or
   another sort the look and the note step aside with the other cards, and this puts them back once the whole collection
   shows again. The cuts in the head press the grid's own stone filter, one colour at a time (so the pills, the counts, the
   address and Back all stay right), then the page glides until the cuts rest under the header with her pieces below. The cuts
   and the note's stone move only while they are in view. */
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
  var cuts = sec.querySelector("[data-gems]"), gems = [].slice.call(cuts.querySelectorAll("[data-gem]")), filters = sec.querySelector("[data-filters]");
  function opt(g) { return filters && filters.querySelector('.pyn-opt[data-g="stone"][data-v="' + g.getAttribute("data-gem") + '"]'); }
  function sync() { gems.forEach(function (g) { var o = opt(g); g.hidden = !o; if (o) g.setAttribute("aria-pressed", o.getAttribute("aria-pressed")); }); }
  gems.forEach(function (g) {
    g.addEventListener("click", function () {
      var b = opt(g); if (!b) return;
      var was = b.getAttribute("aria-pressed") === "true";
      if (!was) b.click();   /* hers first, then the others off, so the list never opens up in between */
      [].forEach.call(filters.querySelectorAll('.pyn-opt[data-g="stone"][aria-pressed="true"]'), function (o) { if (o !== b || was) o.click(); });
      sync();
      if (!was) { var top = cuts.getBoundingClientRect().top - 84; if (top > 4) window.scrollBy({ top: top, behavior: !M || M.reduce ? "auto" : "smooth" }); }
    });
  });
  if (filters && "MutationObserver" in window) new MutationObserver(sync).observe(filters, { attributes: true, subtree: true, attributeFilter: ["aria-pressed"] });
  sync();
  if (!M || M.reduce || !("IntersectionObserver" in window)) return;
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle("is-live", e.isIntersecting && !document.hidden); }); });
  moments.forEach(function (m) { io.observe(m); }); io.observe(cuts);
})();
