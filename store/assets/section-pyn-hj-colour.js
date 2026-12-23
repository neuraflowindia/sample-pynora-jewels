/* High Jewels · Choose by colour (chunk 28, A1).
   - Any [data-suite] (a dish in the photograph, named or not, a chip on phones) brings its suite forward. The colour lives in the
     address (?colour=green), so a link sent on WhatsApp opens on the same suite. On a phone a tap on a dish also brings
     the suite into view under the row of chips.
   - [data-swap]: one lead piece for the other (she wears one necklace, not two); the photograph, the total, the button
     and the message follow.
   - [data-add-set] anywhere on the page: the pieces not yet in the bag go in, asking a ring's size first, then the bag
     opens.
   - The cut in the chosen dish is a small solid, turning; a new colour turns it edge-on and it comes round as the next
     cut. It rests off screen, on a hidden tab, and under reduced motion. */
(function () {
  "use strict";
  var sec = document.querySelector("[data-hjc]"), Store = window.PynStore, U = window.PynUtil, M = window.PynMotion;
  if (!sec || !Store || !U) return;
  var reduce = !M || M.reduce, panels = {}, now = null;
  function $(s, r) { return (r || sec).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || sec).querySelectorAll(s)); }
  $$("[data-panel]").forEach(function (p) { panels[p.getAttribute("data-panel")] = p; });
  var light = $("[data-light]"), beam = $("[data-beam]"), live = $("[data-live]"), chips = $("[data-chips]"), stage = $("[data-stage]");
  var phone = window.matchMedia("(max-width: 899px)"), cuts = JSON.parse($("[data-cuts]").textContent);

  /* the pieces of a suite that are in the shop; one that has sold keeps its line, and the sum and the button wait */
  function ids(p) { return $("[data-add-set]", p).getAttribute("data-add-set").split(",").filter(Store.get); }
  function whole(p) { return ids(p).length === $("[data-add-set]", p).getAttribute("data-add-set").split(",").length && ids(p).every(function (id) { return !Store.get(id).soldOut; }); }
  function open(p) { var on = whole(p); $("[data-add-set]", p).hidden = $("[data-total]", p).parentElement.hidden = !on; return on; }
  /* "From " while a piece of the suite still has a choice to make that changes its price */
  function from_(p) { return ids(p).some(function (id) { return Store.get(id).from; }) ? "From " : ""; }
  function sum(p) { return ids(p).reduce(function (n, id) { return n + Store.get(id).price; }, 0); }
  function link(p) { var u = new URL(location.href); u.search = "?colour=" + p.getAttribute("data-panel"); u.hash = "colour"; return u.href; }
  function words(p) {
    $("[data-send]", p).href = "https://wa.me/?text=" + encodeURIComponent(sec.getAttribute("data-send-text").replace("{name}", p.getAttribute("data-name")) + "\n" +
      ids(p).map(function (id) { var x = Store.get(id); return x.name + " · " + (x.soldOut ? "sold" : Store.said(x)); }).join("\n") + (whole(p) ? "\nTogether " + from_(p).toLowerCase() + Store.price(sum(p)) : "") + "\n" + link(p));
  }
  function count(p, from) {
    var el = $("[data-total]", p), to = sum(p), t0 = 0;
    if (reduce || from == null || from === to) { el.textContent = from_(p) + Store.price(to); return; }
    (function step(t) {
      if (!t0 && t) t0 = t;
      var q = Math.min(1, (t ? t - t0 : 0) / 520), e = 1 - Math.pow(1 - q, 3);
      el.textContent = from_(p) + Store.price(Math.round((from + (to - from) * e) / 50) * 50);
      if (q < 1) requestAnimationFrame(step); else el.textContent = from_(p) + Store.price(sum(p));
    })(0);
  }
  function say(p) { live.textContent = p.getAttribute("data-label") + ": " + ids(p).map(function (id) { return Store.get(id).name; }).join(", ") + (whole(p) ? ". Together " + from_(p).toLowerCase() + Store.price(sum(p)) : "") + "."; }

  function shine(dish) {
    ["left", "top", "width", "height"].forEach(function (k) { light.style[k] = dish.style[k]; });
    if (reduce || phone.matches || !now) return;
    var s = sec.getBoundingClientRect(), d = dish.getBoundingClientRect(), w = $(".pyn-hjc__worn", now).getBoundingClientRect();
    function pt(x, y) { return (x - s.left).toFixed(0) + "px " + (y - s.top).toFixed(0) + "px"; }
    beam.style.clipPath = "polygon(" + [pt(d.left + d.width * .5, d.top + d.height * .3), pt(w.left - 9, w.top), pt(w.left - 9, w.bottom), pt(d.left + d.width * .5, d.top + d.height * .7)].join(",") + ")";
    beam.classList.remove("is-on"); void beam.offsetWidth; beam.classList.add("is-on");
  }
  function choose(key, o) {
    var p = panels[key]; if (!p) return;
    if (p !== now) {
      var old = now, from = old ? sum(old) : null;
      now = p;
      $$("button[data-suite]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-suite") === key)); });
      Object.keys(panels).forEach(function (k) { panels[k].classList.remove("is-on", "is-in", "is-out"); });
      p.classList.add("is-on"); open(p); words(p);
      if (old && !reduce && !o.first) { old.classList.add("is-out"); p.classList.add("is-in"); setTimeout(function () { old.classList.remove("is-out"); }, 640); setTimeout(function () { p.classList.remove("is-in"); }, 1300); }
      count(p, o.first ? null : from);
      shine($('.pyn-hjc__dish[data-suite="' + key + '"]'));
      gem.to(p, o.first);
      var c = chips.querySelector('[data-suite="' + key + '"]');
      if (chips.scrollWidth > chips.clientWidth) chips.scrollTo({ left: c.offsetLeft - (chips.clientWidth - c.offsetWidth) / 2, behavior: reduce || o.first ? "auto" : "smooth" });
      if (!o.first) { say(p); try { history.replaceState(history.state, "", location.pathname + "?colour=" + key + "#colour"); } catch (e) {} }
    }
    if (o.dish && phone.matches) { var top = stage.getBoundingClientRect().top + window.scrollY - 56 - chips.offsetHeight - 18; window.scrollTo({ top: top, behavior: reduce ? "auto" : "smooth" }); }
  }
  function swap(p) {
    var a = p.getAttribute("data-lead"), b = p.getAttribute("data-other"), from = sum(p), set = ids(p), was = set[0], next = was === a ? b : a;
    if (!Store.get(a) || !Store.get(b)) return; /* the other one has left the shop */
    set[0] = next; $("[data-add-set]", p).setAttribute("data-add-set", set.join(",")); open(p);
    $$("[data-row]", p).forEach(function (r) { var id = r.getAttribute("data-row"); if (id !== a && id !== b) return; r.hidden = id !== next; r.classList.toggle("is-new", id === next); });
    $$(".pyn-hjc__img", p).forEach(function (i) { i.hidden = i.classList.contains("is-other") !== (next === b); });
    var x = Store.get(was);
    $("[data-swap-name]", p).textContent = x.name; $("[data-swap-price]", p).innerHTML = Store.cost(x);
    var im = $("[data-swap-img]", p); im.removeAttribute("srcset"); im.src = "assets/pyn-" + x.img + "-400.webp";
    if (!reduce) { p.classList.remove("is-in"); var l = $(".pyn-hjc__look", p); l.style.animation = "none"; void l.offsetWidth; l.style.animation = "hjc-open 560ms var(--ease-travel) both"; setTimeout(function () { l.style.animation = ""; }, 600); }
    count(p, from); words(p); say(p);
  }

  /* ---------- the turning stone ---------- */
  var gem = (function () {
    var cv = document.createElement("canvas"), g = cv.getContext("2d"), cur = null, a = .4, turn = 0, next = null, seen = false, raf = 0, last = 0, clock = 0;
    cv.setAttribute("aria-hidden", "true");
    function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
    function mix(x, y, t) { return x.map(function (v, i) { return v + (y[i] - v) * t; }); }
    function css(c, o) { return "rgba(" + c.map(Math.round).join(",") + "," + o + ")"; }
    function load(p) { var m = cuts[p.getAttribute("data-cut")]; return { pts: m.pts, faces: m.faces, crown: m.crown, c: p.getAttribute("data-gem").split(",").map(rgb), p: p }; }
    function render() {
      var S = cv.clientWidth || 104, dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== S * dpr) { cv.width = cv.height = S * dpr; }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, S, S); g.lineJoin = "round";
      var k = S * .385, ca = Math.cos(a), sa = Math.sin(a), tl = .36 + .08 * Math.sin(clock * .9), ct = Math.cos(tl), st = Math.sin(tl);
      /* the light it throws on the table under it */
      var sh = g.createRadialGradient(S * .5, S * .93, 0, S * .5, S * .93, S * .36); sh.addColorStop(0, css(cur.c[1], .3)); sh.addColorStop(1, css(cur.c[1], 0));
      g.save(); g.translate(0, S * .74); g.scale(1, .2); g.fillStyle = sh; g.fillRect(0, 0, S, S * 1.6); g.restore();
      var v = cur.pts.map(function (p) { var z = p[2] + .12, x = p[0] * ca + z * sa, zz = -p[0] * sa + z * ca, y = p[1] * ct - zz * st; return [x, y, p[1] * st + zz * ct]; });
      function face(f, i, front) {
        var A = v[f[0]], B = v[f[1]], C = v[f[2]], nx = (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), ny = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), nz = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
        var l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
        var lit = Math.max(0, -.45 * nx - .6 * ny + .62 * nz), fire = .5 + .5 * Math.sin(nx * 11 + ny * 8 + i * 1.9 + a * 5), q = front ? lit * .55 + fire * .45 : fire;
        var col = q < .5 ? mix(cur.c[0], cur.c[1], q * 2) : mix(cur.c[1], cur.c[2], (q - .5) * 2), glint = Math.pow(Math.max(0, lit * .5 + fire * .55), 9);
        if (glint > .35) col = mix(col, [255, 255, 255], Math.min(1, glint));
        g.beginPath(); f.forEach(function (n, j) { var X = S / 2 + v[n][0] * k, Y = S * .47 + v[n][1] * k; if (j) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.closePath();
        g.fillStyle = css(col, front ? .5 : 1); g.fill(); g.strokeStyle = front ? css(mix(cur.c[2], [255, 255, 255], .5), .75) : css(cur.c[0], .22); g.lineWidth = front ? .9 : .6; g.stroke();
      }
      cur.faces.forEach(function (f, i) { if (i >= cur.crown) face(f, i, false); });
      cur.faces.forEach(function (f, i) { if (i < cur.crown) face(f, i, true); });
    }
    function place(p) { var s = p.querySelector("[data-gem-slot]"); s.insertBefore(cv, s.firstChild); }
    function step(t) {
      raf = 0; var dt = Math.min(.05, (t - last) / 1000 || .016); last = t; clock += dt;
      if (next) { turn += dt / .3; a = turn * Math.PI / 2; if (turn >= 1) { cur = next; next = null; turn = -1; place(cur.p); } }
      else if (turn < 0) { turn = Math.min(0, turn + dt / .42); a = -Math.pow(-turn, 2) * Math.PI / 2; if (!turn) clock = 0; }
      else a = .62 * Math.sin(clock * .85);
      render(); run();
    }
    function run() { if (!raf && seen && !document.hidden && !reduce && cur) raf = requestAnimationFrame(step); }
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; last = performance.now(); run(); }).observe(cv);
    document.addEventListener("visibilitychange", function () { last = performance.now(); run(); });
    return { to: function (p, first) {
      var m = load(p);
      if (first || reduce || !seen) { cur = m; next = null; turn = 0; a = .35; place(p); render(); run(); return; }
      /* the slot of the panel coming forward holds the stone at once; it turns from the old cut to the new */
      next = m; turn = 0; place(p); run();
    }, again: function () { if (cur) render(); } };
  })();

  sec.addEventListener("click", function (e) {
    var b = e.target.closest("[data-suite]"), s = e.target.closest("[data-swap]");
    if (b) choose(b.getAttribute("data-suite"), { dish: !b.classList.contains("pyn-hjc__chip") });
    else if (s) swap(s.closest("[data-panel]"));
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-add-set]"); if (!b) return;
    e.preventDefault();
    var inBag = Store.bag().map(function (l) { return l.id; });
    Store.addAll(b.getAttribute("data-add-set").split(",").filter(function (id) { return inBag.indexOf(id) === -1; }), b)
      .then(function () { if (window.PynSheets) window.PynSheets.open("bag", b); }, function () {});
  });
  /* the row of chips has reached the phone header's gold swag and the suite is still on screen */
  var due = 0;
  function stuck() { due = 0; var r = chips.getBoundingClientRect(); document.documentElement.classList.toggle("is-hjc-stuck", phone.matches && r.top <= 92 && r.bottom > 40); }
  window.addEventListener("scroll", function () { if (!due) due = requestAnimationFrame(stuck); }, { passive: true });
  window.addEventListener("resize", function () { gem.again(); stuck(); });
  var asked = (/[?&]colou?r=([a-z]+)/.exec(location.search) || [])[1];
  choose(panels[asked] ? asked : Object.keys(panels)[0], { first: true });
  if (M && M.onArrive) M.onArrive($("[data-tray]"), function () { sec.classList.add("is-lit"); }); else sec.classList.add("is-lit");
})();
