/* Pynora store · the product page, "Under the loupe" (chunk 28 J): draws the fine gold line from every spot on the piece
   to its glass, and, once, as the section comes into view, lets the glasses open out of their spots one after another
   (CSS; laptops from the spot itself, phones from the piece above). Nothing moves under reduced motion. */
(function () {
  "use strict";
  var sec = document.querySelector(".pyn-ppg"); if (!sec) return;
  var table = sec.querySelector("[data-glasses]"), svg = sec.querySelector("[data-glass-lines]"), M = window.PynMotion || {};
  var items = Array.prototype.slice.call(sec.querySelectorAll("[data-glass]")), spots = Array.prototype.slice.call(sec.querySelectorAll("[data-spot]"));
  var laptop = window.matchMedia("(min-width: 900px)"), reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // a box's middle inside the table, from offsets, so a running animation never disturbs it
  function mid(el) { var x = el.offsetWidth / 2, y = el.offsetHeight / 2, e = el; while (e && e !== table) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { x: x, y: y }; }
  function draw() {
    var out = "";
    items.forEach(function (it, i) {
      var glass = it.querySelector(".pyn-ppg__glass"), s = spots[i]; if (!glass || !s) return;
      var g = mid(glass), r = glass.offsetWidth / 2;
      if (!laptop.matches) { glass.style.setProperty("--fx", "0px"); glass.style.setProperty("--fy", "-60px"); return; }
      // the spot is centred on its point by translate: its offsets give the point itself
      var p = { x: mid(s).x - s.offsetWidth / 2, y: mid(s).y - s.offsetHeight / 2 };
      glass.style.setProperty("--fx", (p.x - g.x).toFixed(1) + "px"); glass.style.setProperty("--fy", (p.y - g.y).toFixed(1) + "px");
      var dx = g.x - p.x, dy = g.y - p.y, d = Math.max(1, Math.sqrt(dx * dx + dy * dy)), a = { x: p.x + dx / d * 14, y: p.y + dy / d * 14 }, b = { x: g.x - dx / d * r, y: g.y - dy / d * r };
      var path = "M" + a.x.toFixed(1) + " " + a.y.toFixed(1) + "Q" + ((a.x + b.x) / 2).toFixed(1) + " " + ((a.y + b.y) / 2 - Math.min(26, d * .08)).toFixed(1) + " " + b.x.toFixed(1) + " " + b.y.toFixed(1);
      out += '<path class="is-hi" pathLength="100" style="--i:' + i + '" d="' + path + '"/><path pathLength="100" style="--i:' + i + '" d="' + path + '"/>';
    });
    svg.innerHTML = out;
  }
  draw();
  window.addEventListener("resize", draw);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  if (window.PynAmbient && window.PynAmbient.register) window.PynAmbient.register(sec, { start: function () {}, stop: function () {} });
  if (reduce || !M.onArrive) return;
  sec.classList.add("is-waiting");
  M.onArrive(table, function (o) {
    sec.classList.remove("is-waiting");
    if (o && o.instant) return;
    draw(); sec.classList.add("is-opening");
    setTimeout(function () { sec.classList.remove("is-opening"); }, 2800);
  });
})();
