/* High Jewels · the ray through the three pictures (chunk 28, A1). It comes in from the left under the heading,
   bends at each picture's marked stone and leaves to the right (on a phone it turns back at the screen's sides, so it
   never crosses the words), drawn as the section scrolls through the view; each stone flashes and
   its picture brightens as the ray reaches it. Under reduced motion it is simply there. */
(function () {
  "use strict";
  var sec = document.querySelector("[data-hjs]"), M = window.PynMotion; if (!sec) return;
  var svg = sec.querySelector("[data-ray]"), paths = svg.querySelectorAll("path"), spots = [].slice.call(sec.querySelectorAll("[data-spot]")), at = [];
  function measure() {
    var b = svg.getBoundingClientRect(), side = sec.getBoundingClientRect(), pts = [], phone = window.innerWidth < 900;
    var head = sec.querySelector(".pyn-hjs__head").getBoundingClientRect(), x0 = side.left - b.left - 10, x1 = side.right - b.left + 10, marks = [];
    spots.forEach(function (s, n) {
      var p = s.parentNode.getBoundingClientRect(), x = p.left - b.left + p.width * parseFloat(s.style.left) / 100, y = p.top - b.top + p.height * parseFloat(s.style.top) / 100;
      if (!n) { var under = head.bottom - b.top + 12, hx = p.left - b.left; pts.push([x0, y - (y - under) * (x - x0) / (x - hx)]); }
      else if (phone) {
        var edge = n === 1 ? x1 : x0, out = spots[n - 1].parentNode.getBoundingClientRect().bottom - b.top + 62; pts.push([edge, out]);
        if (n > 1) pts.push([edge, Math.max(out, y + p.height * .14)]);   /* she is in this one: down the side of the screen, then in from below her chin, never across her face */
      }
      marks.push(pts.length); pts.push([x, y]);
    });
    pts.push([x1, pts[pts.length - 1][1] + (phone ? 70 : b.height * .22)]);
    var len = 0, sums = [0]; for (var i = 1; i < pts.length; i++) { len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); sums.push(len); }
    at = marks.map(function (m) { return sums[m] / len; });
    var d = pts.map(function (p, n) { return (n ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("");
    [].forEach.call(paths, function (p) { p.setAttribute("d", d); });
  }
  function show(v) { svg.style.setProperty("--ray", v.toFixed(3)); spots.forEach(function (s, i) { var on = v >= at[i] - .005; s.classList.toggle("is-lit", on); s.closest("[data-ch]").classList.toggle("is-lit", on); }); }
  measure(); window.addEventListener("load", measure); var t = 0; window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(measure, 120); });
  if (!M) { show(1); return; }
  /* laptops: finished by the time the section rests under the header; phones: over the whole tall section */
  var best = 0;
  M.scrub(sec, function (o) { if (M.reduce) { show(1); return; } var h = o.rect.height, vh = window.innerHeight, v = h > vh * 1.3 ? (vh * .62 - o.rect.top) / (h * .92) : (vh * .72 - o.rect.top) / (vh * .66); best = Math.max(best, M.clamp(v)); show(best); });
})();
