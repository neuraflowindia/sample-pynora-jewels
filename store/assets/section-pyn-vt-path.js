/* Vantara · the stepping stones: a winding line through the gaps between the cards (measured, so it fits any height), laid
   with stones and now and then a clump of flowers, all cut from the garden painting above it (tools/make-vt-path.py; the
   pictures' addresses stand in the walk's <template>). Each is laid as the walk reaches it. Drawn again after a resize. */
(function () {
  "use strict";
  var walk = document.querySelector("[data-walk]"), svg = walk && walk.querySelector("[data-stones]"); if (!svg) return;
  var M = window.PynMotion || {}, NS = "http://www.w3.org/2000/svg", stones = [], timer = 0;
  var art = [].slice.call(walk.querySelector("[data-path-art]").content.querySelectorAll("img")).map(function (i) { return { src: i.getAttribute("src"), r: i.getAttribute("height") / i.getAttribute("width") }; });
  function rnd(i) { var x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
  function draw() {
    var W = walk.clientWidth, H = walk.clientHeight, box = walk.getBoundingClientRect(), small = window.innerWidth < 900;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.textContent = ""; stones = [];
    var pts = [];
    if (small) { /* between one piece and the next: across, from side to side */
      var cs = [].slice.call(walk.querySelectorAll(".pyn-vtp__card")).map(function (c) { return { t: c.offsetTop, b: c.offsetTop + c.offsetHeight }; }).sort(function (a, b) { return a.t - b.t; });
      for (var g = 0; g < cs.length - 1; g++) { var y = (cs[g].b + cs[g + 1].t) / 2, dir = g % 2 ? -1 : 1;
        for (var k = 0; k < 5; k++) lay(W / 2 + dir * (k - 2) * 46, y + 3 + (k % 2 ? 4 : -4), 11.5, g * 5 + k, [0, W]); }
      update(); return;
    }
    /* laptop: the free gap at each height, between the left cards' right edge and the right cards' left edge */
    var L = rects(".pyn-vtp__col:not(.is-right) .pyn-vtp__card"), R = rects(".pyn-vtp__col.is-right .pyn-vtp__card");
    function rects(s) { return [].slice.call(walk.querySelectorAll(s)).map(function (c) { var r = c.querySelector(".pyn-vtp__pic").getBoundingClientRect(), q = c.getBoundingClientRect(); return { l: r.left - box.left, r: r.right - box.left, t: q.top - box.top, b: q.bottom - box.top }; }); }
    function at(list, y, side) { var pad = 30; var hit = list.filter(function (c) { return y > c.t - pad && y < c.b + pad; }); return hit.length ? (side === "l" ? Math.max.apply(0, hit.map(function (c) { return c.r; })) : Math.min.apply(0, hit.map(function (c) { return c.l; }))) : (side === "l" ? W * .3 : W * .7); }
    for (var y2 = -10; y2 <= H + 60; y2 += 12) { var a = at(L, y2, "l") + 34, b = at(R, y2, "r") - 34; pts.push([(a + b) / 2, y2, Math.max(0, (b - a) / 2), a - 22, b + 22]); }
    /* smooth the middle line, then swing it a little inside the room it has */
    for (var n = 0; n < 14; n++) pts = pts.map(function (p, i) { var q = pts[i - 1] || p, s = pts[i + 1] || p; return [(q[0] + p[0] * 2 + s[0]) / 4, p[1], p[2], p[3], p[4]]; });
    var last = null, i2 = 0;
    pts.forEach(function (p) {
      var x = p[0] + Math.sin(p[1] / 150) * Math.min(16, p[2] * .4), y = p[1];
      if (last && Math.hypot(x - last[0], y - last[1]) < 72) return;
      last = [x, y]; lay(x + (i2 % 2 ? 13 : -13), y, 21, i2++, [p[3], p[4]]);
    });
    update();
  }
  function put(kind, x, y, w, turn) {   /* x, y: its middle; w: its width */
    var a = art[kind], h = w * a.r, e = document.createElementNS(NS, "image");
    e.setAttribute("href", a.src); e.setAttribute("x", (x - w / 2).toFixed(1)); e.setAttribute("y", (y - h / 2).toFixed(1)); e.setAttribute("width", w.toFixed(1)); e.setAttribute("height", h.toFixed(1));
    var g = document.createElementNS(NS, "g"); if (turn) g.setAttribute("transform", "rotate(" + turn.toFixed(1) + " " + x.toFixed(1) + " " + y.toFixed(1) + ")");
    e.setAttribute("class", (kind > 3 ? "fl" : "st") + " is-off"); g.appendChild(e); svg.appendChild(g); stones.push({ el: e, y: y });
  }
  function lay(x, y, r, i, room) {   /* room: [left, right] clear of the cards */
    var w = r * (2.5 + rnd(i) * .7), a = room[0] + w / 2 + 4, b = room[1] - w / 2 - 4; x = a > b ? (a + b) / 2 : Math.max(a, Math.min(b, x));   /* a stone never slips under a card */
    put((i * 3 + (i >> 2)) % 4, x, y, w, (rnd(i + 40) - .5) * 14);
    if (i % 5 !== 3) return;
    var red = (i % 2) === 1, fw = r * (red ? 2.3 : 2.9), side = room[1] - x > x - room[0] ? 1 : -1, fx = x + side * (w / 2 + fw * .42);
    if (fx + side * fw / 2 > room[1] || fx + side * fw / 2 < room[0]) return;   /* no room between the stone and the card: the stone stands alone */
    put(red ? 5 : 4, fx, y - r * .55, fw, 0);
  }
  function update() {
    var top = walk.getBoundingClientRect().top, line = window.innerHeight * .84;
    stones.forEach(function (s) { s.el.classList.toggle("is-off", !M.reduce && top + s.y > line); });
  }
  draw();
  if (M.scrub && !M.reduce) M.scrub(walk, update);
  window.addEventListener("load", draw);
  window.addEventListener("resize", function () { clearTimeout(timer); timer = setTimeout(draw, 160); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
})();
