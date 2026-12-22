/* Vantara · the stepping stones: a winding line through the gaps between the cards (measured, so it fits any height), turned
   into flat stones with a flower now and then; each is laid as the walk reaches it. Drawn again after a resize. */
(function () {
  "use strict";
  var walk = document.querySelector("[data-walk]"), svg = walk && walk.querySelector("[data-stones]"); if (!svg) return;
  var M = window.PynMotion || {}, NS = "http://www.w3.org/2000/svg", stones = [], timer = 0;
  function rnd(i) { var x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
  function draw() {
    var W = walk.clientWidth, H = walk.clientHeight, box = walk.getBoundingClientRect(), small = window.innerWidth < 900;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.textContent = ""; stones = [];
    var pts = [];
    if (small) { /* between one piece and the next: across, from side to side */
      var cs = [].slice.call(walk.querySelectorAll(".pyn-vtp__card")).map(function (c) { return { t: c.offsetTop, b: c.offsetTop + c.offsetHeight }; }).sort(function (a, b) { return a.t - b.t; });
      for (var g = 0; g < cs.length - 1; g++) { var y = (cs[g].b + cs[g + 1].t) / 2, dir = g % 2 ? -1 : 1;
        for (var k = 0; k < 6; k++) lay(W / 2 + dir * (k - 2.5) * 36, y + (k % 2 ? 5 : -5), 13, g * 6 + k); }
      update(); return;
    }
    /* laptop: the free gap at each height, between the left cards' right edge and the right cards' left edge */
    var L = rects(".pyn-vtp__col:not(.is-right) .pyn-vtp__card"), R = rects(".pyn-vtp__col.is-right .pyn-vtp__card");
    function rects(s) { return [].slice.call(walk.querySelectorAll(s)).map(function (c) { var r = c.querySelector(".pyn-vtp__pic").getBoundingClientRect(), q = c.getBoundingClientRect(); return { l: r.left - box.left, r: r.right - box.left, t: q.top - box.top, b: q.bottom - box.top }; }); }
    function at(list, y, side) { var pad = 30; var hit = list.filter(function (c) { return y > c.t - pad && y < c.b + pad; }); return hit.length ? (side === "l" ? Math.max.apply(0, hit.map(function (c) { return c.r; })) : Math.min.apply(0, hit.map(function (c) { return c.l; }))) : (side === "l" ? W * .3 : W * .7); }
    for (var y2 = -10; y2 <= H + 60; y2 += 12) { var a = at(L, y2, "l") + 34, b = at(R, y2, "r") - 34; pts.push([(a + b) / 2, y2, Math.max(0, (b - a) / 2)]); }
    /* smooth the middle line, then swing it a little inside the room it has */
    for (var n = 0; n < 14; n++) pts = pts.map(function (p, i) { var q = pts[i - 1] || p, s = pts[i + 1] || p; return [(q[0] + p[0] * 2 + s[0]) / 4, p[1], p[2]]; });
    var last = null, i2 = 0;
    pts.forEach(function (p) {
      var x = p[0] + Math.sin(p[1] / 150) * Math.min(16, p[2] * .4), y = p[1];
      if (last && Math.hypot(x - last[0], y - last[1]) < 58) return;
      last = [x, y]; lay(x + (i2 % 2 ? 11 : -11), y, 21, i2++);
    });
    update();
  }
  function lay(x, y, r, i) {
    var e = document.createElementNS(NS, "path"), n = 7, d = "", p = [];
    for (var k = 0; k < n; k++) { var a = k / n * Math.PI * 2, q = r * (.82 + rnd(i * 9 + k) * .34); p.push([x + Math.cos(a) * q * 1.24, y + Math.sin(a) * q * .74]); }
    for (k = 0; k < n; k++) { var c = p[k], m = p[(k + 1) % n], f = [(c[0] + m[0]) / 2, (c[1] + m[1]) / 2]; if (!k) { var z = p[n - 1]; d = "M" + (z[0] + c[0]) / 2 + " " + (z[1] + c[1]) / 2; } d += "Q" + c[0].toFixed(1) + " " + c[1].toFixed(1) + " " + f[0].toFixed(1) + " " + f[1].toFixed(1); }
    e.setAttribute("d", d + "Z"); e.setAttribute("class", "st is-off"); svg.appendChild(e); stones.push({ el: e, y: y });
    if (i % 5 === 3) { var u = document.createElementNS(NS, "g"), s = r / 21; u.setAttribute("class", "fl is-off");
      var side = i % 2 ? 1 : -1, fx = x + side * r * 1.7;
      u.innerHTML = '<g transform="translate(' + fx + " " + (y + 6) + ") rotate(" + side * 48 + ") scale(" + .17 * s + ')"><use href="#vt-leaf"/></g><g transform="translate(' + fx + " " + (y + 6) + ") rotate(" + side * -14 + ") scale(" + .15 * s + ')"><use href="#vt-leaf" style="--lf:#5A6950"/></g><use href="#vt-flower" transform="translate(' + (fx + side * 3) + " " + (y + 2) + ") scale(" + .52 * s + ')"/>';
      svg.appendChild(u); stones.push({ el: u, y: y }); }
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
