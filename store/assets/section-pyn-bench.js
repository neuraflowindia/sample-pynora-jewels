/* Section · New in's bench (chunk 28, B2; mended after review A). The gold wire: a path worked out from where the pieces really
   are (again after a resize or a late picture). It leaves the coil in the photograph, runs down the gaps between the pieces
   with a small coil in each, carries the pair of jhumkas over the crimson cloth, leaves the bench on the right, comes back on
   the next cloth and curls up over the last place, where the next piece will lie. It is drawn as far as the reader has come,
   a little behind her. Each picture is rubbed once with the cloth as it arrives; the jhumkas drop on to the wire, swing and
   hang still. On phones a tap on the brass pin opens the studs' label. */
(function () {
  "use strict";
  var bench = document.getElementById("bench"), cloth = document.querySelector("[data-bn-cloth]");
  if (!bench || !cloth) return;
  var M = window.PynMotion, A = window.PynAmbient, reduce = !M || M.reduce;
  function all(s, el) { return [].slice.call((el || cloth).querySelectorAll(s)); }
  var svg = cloth.querySelector("[data-bn-wire]"), paths = all("path", svg), items = all("[data-bn-it]"), bands = all("[data-bn-band]"), word = cloth.querySelector("[data-bn-word]"), hangs = all("[data-bn-hang]");
  var next = cloth.querySelector("[data-bn-next]"), scene = bench.querySelector("[data-bn-scene]"), len = 0, table = [], at = 0, goal = 0, raf = 0;

  function coil(x, y, r, side) { // the wire arrives going down, turns round twice, goes on down
    var s = side < 0 ? -1 : 1, sw = s > 0 ? 0 : 1, q = r * .72;
    function ring(k) { return "A" + k + " " + k + " 0 0 " + sw + " " + (x + s * 2 * k) + " " + y + "A" + k + " " + k + " 0 0 " + sw + " " + x + " " + y; }
    return ring(r) + ring(q);
  }
  function bend(x, a, b, s) { // a hand-bent wire is never quite straight
    var m = (a + b) / 2, w = Math.min(16, Math.abs(b - a) / 14) * s, k = (b - a) / 5;
    return "C" + x + " " + (a + k) + " " + (x + w) + " " + (m - k) + " " + (x + w) + " " + m + "S" + x + " " + (b - k) + " " + x + " " + b;
  }
  function build() {
    var o = cloth.getBoundingClientRect(), phone = window.innerWidth < 900, W = o.width;
    if (!W) return;
    function box(el) { var r = el.getBoundingClientRect(); return { l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, b: r.bottom - o.top }; }
    // where a hanging piece is held, wherever it is in its swing: from its place in the layout, not from its turned box
    function hold(im) { var p = box(im.parentNode); return { x: p.l + im.offsetLeft + im.offsetWidth / 2, y: p.t + im.offsetTop + im.offsetHeight * .012 }; }
    var it = items.map(function (li) { var a = box(li), p = box(li.querySelector(".pyn-bn__pic")); return { l: a.l, r: a.r, pl: p.l, pr: p.r, pt: p.t, pb: p.b, t: a.t, b: a.b }; });
    var sc = scene.getBoundingClientRect(), edge = false, px = sc.left - o.left + sc.width * (phone ? .86 : .925), py = -14, d = "M" + px + " " + py;
    function to(x, y) {
      if (edge) { edge = false; d += "C" + (px + (x - px) * .5) + " " + (py + 4) + " " + x + " " + (py - 6) + " " + x + " " + y; px = x; py = y; return; }
      var m = (py + y) / 2; d += "C" + px + " " + m + " " + x + " " + m + " " + x + " " + y; px = x; py = y;
    }
    function run(x, y0, c, y1, r, s) { to(x, y0); d += bend(x, y0, c, -s) + coil(x, c, r, s) + bend(x, c, y1, s); py = y1; }
    function pair(i) {
      var a = it[i], b = it[i + 1]; if (!a || !b) return; /* one of them is not in the shop today: the wire goes on past */
      if (phone) [a, b].forEach(function (p, k) { run(k ? p.pl / 2 : (p.pr + W) / 2, p.pt + 10, p.pt + (p.pb - p.pt) * .5, p.b - 30, 11, k ? 1 : -1); });
      else run((a.r + b.l) / 2, Math.min(a.t, b.t) + 60, (Math.max(a.t, b.t) + Math.min(a.b, b.b)) / 2, Math.max(a.b, b.b) - 50, Math.min(26, (b.l - a.r) / 5), i % 4 ? 1 : -1);
    }
    pair(0); pair(2);
    // over the crimson cloth: down to the first jhumka, up a little, down to the second, and off the bench on the right
    var h = hangs.map(hold), two = h.length > 1, wide = two ? h[1].x - h[0].x : 0, mx = two ? (h[0].x + h[1].x) / 2 : 0, my = two ? Math.min(h[0].y, h[1].y) - (phone ? 7 : 16) : 0, end = box(bands[2]);
    if (two) { d += "C" + px + " " + (py + (h[0].y - py) * .62) + " " + (h[0].x - wide * (phone ? .45 : .62)) + " " + h[0].y + " " + h[0].x + " " + h[0].y;
    d += "C" + (h[0].x + wide * .2) + " " + h[0].y + " " + (mx - wide * .2) + " " + my + " " + mx + " " + my + "S" + (h[1].x - wide * .22) + " " + h[1].y + " " + h[1].x + " " + h[1].y;
    px = W + 40; py = end.t + (phone ? 26 : 34); d += "C" + (h[1].x + wide * .4) + " " + h[1].y + " " + (px - 60) + " " + (h[1].y - 30) + " " + px + " " + (h[1].y + 30) + "L" + px + " " + py; } else to(W + 40, end.t + (phone ? 26 : 34));          // and back on the next cloth, above the first words
    edge = true; pair(4);
    var n = box(next), ex = phone ? W / 2 - 24 : n.l + 30, r = phone ? 20 : 25, ey = n.t - r - (phone ? 26 : 34), last = box(bands[3]);
    if (phone) pair(6);
    to(ex, phone ? ey : Math.min(ey - 60, last.t + 46)); if (!phone) { d += bend(ex, py, ey, 1); py = ey; }
    d += coil(ex, ey, r, 1) + "A" + r * .56 + " " + r * .56 + " 0 0 0 " + (ex + r * 1.12) + " " + ey;
    svg.setAttribute("viewBox", "0 0 " + W + " " + o.height);
    paths.forEach(function (p) { p.setAttribute("d", d); });
    len = paths[0].getTotalLength(); svg.style.setProperty("--len", len + "px");
    table = []; var hi = -1e9;
    for (var i = 0; i <= 320; i++) { hi = Math.max(hi, paths[0].getPointAtLength(len * i / 320).y); table.push(hi); }
    aim(); if (reduce || !at) { at = goal; show(); }
  }
  function show() { svg.style.setProperty("--at", at.toFixed(1) + "px"); }
  function aim() {                                                                           // how far down the reader is, along the wire
    if (!len) return;
    goal = len;
    if (!reduce) {
      var y = window.innerHeight * .76 - cloth.getBoundingClientRect().top, i = 0;
      while (i < table.length && table[i] <= y) i++;
      if (i < table.length) { var a = i ? table[i - 1] : table[0], b = table[i], f = b > a ? Math.max(0, Math.min(1, (y - a) / (b - a))) : 0; goal = len * Math.max(0, i - 1 + f) / 320; }
    }
    if (!raf && Math.abs(goal - at) > .5) raf = requestAnimationFrame(step);
  }
  function step() {                                                                          // the wire is laid a little behind her
    raf = 0; at = Math.abs(goal - at) < .5 ? goal : at + (goal - at) * .16; show();
    if (at !== goal) raf = requestAnimationFrame(step);
  }
  var tick = false, rt = 0;
  function later() { clearTimeout(rt); rt = setTimeout(build, 120); }
  build();
  window.addEventListener("load", build);
  window.addEventListener("resize", later);
  if (window.ResizeObserver) new ResizeObserver(later).observe(cloth);
  if (!reduce) window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(function () { tick = false; aim(); }); } }, { passive: true });

  /* the studs' label */
  var pin = bench.querySelector("[data-bn-pin]");
  if (pin && pin.querySelector("a")) {
    var dot = pin.querySelector("button"), label = pin.querySelector("a");
    var open = function (on) { pin.classList.toggle("is-open", on); dot.setAttribute("aria-expanded", on || window.innerWidth >= 900 ? "true" : "false"); };
    open(false);
    dot.addEventListener("click", function () { if (window.innerWidth >= 900) label.click(); else open(!pin.classList.contains("is-open")); });
    document.addEventListener("click", function (e) { if (!pin.contains(e.target)) open(false); });
    pin.addEventListener("keydown", function (e) { if (e.key === "Escape") { open(false); dot.focus(); } });
  }
  if (reduce) return;

  items.forEach(function (li) { M.onArrive(li, function (o) { if (!o.instant) li.classList.add("is-rubbed"); }); });
  var hung = hangs[0] && hangs[0].parentNode; /* the jhumkas are not always in the shop */
  if (hung) hung.classList.add("is-waiting");
  if (hung) M.onArrive(hung, function (o) {
    hung.classList.remove("is-waiting");
    if (o.instant) hung.classList.add("is-still"); else { hung.classList.add("is-in"); setTimeout(function () { hung.classList.remove("is-in"); hung.classList.add("is-still"); }, 3700); }
  });

  /* what lives while she looks: the leaves' light, the stones */
  if (!A || !A.register) return;
  function still() {}
  bands.forEach(function (b) { if (b.classList.contains("is-wood")) A.register(b, { start: still, stop: still }); });
  function twinkle(cv, host, points, size) {
    if (!cv || !A.twinkle) { A.register(host, { start: still, stop: still }); return; }
    var tw = A.twinkle(cv, { points: points, color: "255, 246, 214", size: size, rate: 2, near: 150, nearRate: 7, host: host });
    window.addEventListener("resize", function () { tw.resize(); });
    A.register(host, { start: function () { tw.resize(); tw.start(); }, stop: function () { tw.stop(); } });
  }
  var WIDE = [[52.5, 35], [57, 33], [59, 46], [64.8, 41], [70, 43], [73.2, 35], [77, 36], [65, 33], [62.5, 60], [65.5, 57], [68, 63], [65.5, 69], [74.3, 60], [77.3, 57], [80, 63], [77, 69]];
  twinkle(bench.querySelector(".pyn-bn__glints"), bench, function (w, h) {
    var ph = window.innerWidth < 900;
    return WIDE.map(function (p) { return { x: (ph ? (p[0] / 100 * 1536 - 716) / 819 : p[0] / 100) * w, y: p[1] / 100 * h }; });
  }, 11);
  var GEMS = [[50, 40], [26, 31], [73, 31], [38, 27], [61, 27], [24, 47], [74, 47], [40, 53], [62, 53], [50, 21], [49, 60], [50, 82], [29, 82], [72, 82], [38, 94], [61, 94]];  // % of one jhumka
  if (hung) twinkle(hung.querySelector("canvas"), word, function () {
    return hangs.reduce(function (l, im) { return l.concat(GEMS.map(function (g) { return { x: im.offsetLeft + g[0] / 100 * im.offsetWidth, y: im.offsetTop + g[1] / 100 * im.offsetHeight }; })); }, []);
  }, 9);
})();
