/* Section · Shop all's tray (chunk 28, B1). A compartment works the grid's own filter buttons (section-pyn-collection-grid.js:
   .pyn-opt[data-g][data-v]), so pills, counts, the address and Back all stay right; then the page glides to the grid. One
   kind at a time; pressing the chosen one again shows everything. The compartments, and the grid's heading with its link to
   that kind's own page, follow the filters whoever changed them. The bridal moment returns to its row when no filter is on
   (the grid itself only looks after one). */
(function () {
  "use strict";
  var sec = document.getElementById("tray"), grid = document.querySelector(".pyn-cgrid");
  if (!sec) return;
  var M = window.PynMotion, A = window.PynAmbient, reduce = !M || M.reduce;
  var tray = sec.querySelector("[data-tr-tray]"), wells = [].slice.call(sec.querySelectorAll("[data-tr]"));
  function fin() { tray.classList.remove("is-in"); tray.classList.add("is-done"); }
  if (reduce) fin(); else { tray.classList.add("is-in"); setTimeout(fin, 2300); }

  /* ---------- the filters ---------- */
  function opt(key) { var k = key.split(":"); return grid && grid.querySelector('.pyn-opt[data-g="' + k[0] + '"][data-v="' + k[1] + '"]'); }
  function on(key) { var b = opt(key); return !!b && b.getAttribute("aria-pressed") === "true"; }
  var head = document.querySelector("[data-tr-head]"), title = head && head.querySelector("[data-tr-title]"), link = head && head.querySelector("[data-tr-link]"), up = head && head.querySelector("[data-tr-up]");
  function say(name, more, href) {
    if (title.textContent !== name) title.textContent = name;
    link.firstElementChild.textContent = more; link.setAttribute("href", href);
  }
  function sync() {
    var lit = wells.filter(function (w) { var is = on(w.getAttribute("data-tr")); w.setAttribute("aria-pressed", is ? "true" : "false"); return is; });
    var ask = document.querySelector("[data-tr-ask]"), what = (lit.length === 1 ? lit[0] : ask);
    if (ask) ask.href = ask.href.split("?text=")[0] + "?text=" + encodeURIComponent(ask.getAttribute("data-text").replace("{what}", what.getAttribute("data-say")));
    if (!head) return;
    var one = lit.length === 1 ? lit[0] : null, src = one || head;
    say(one ? one.getAttribute("data-name") : head.getAttribute("data-all"), src.getAttribute("data-tr-more"), src.getAttribute("data-href"));
    up.hidden = !lit.length;
  }
  /* the page glides to a place, looked up again on every frame (the cards change and pictures arrive while it moves, which
     cuts the browser's own smooth scroll short); her finger, wheel or key ends it at once */
  function glide(where, ms) {
    var run = true, t0 = 0, from = window.scrollY;
    function end() { run = false; ["wheel", "touchstart", "keydown", "pointerdown"].forEach(function (t) { window.removeEventListener(t, end); }); }
    if (reduce) { window.scrollTo({ top: where(), behavior: "auto" }); return; }
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach(function (t) { window.addEventListener(t, end, { passive: true }); });
    requestAnimationFrame(function step(now) {
      if (!run) return;
      if (!t0) t0 = now;
      var p = Math.min(1, (now - t0) / ms), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      window.scrollTo({ top: from + (where() - from) * e, behavior: "instant" });
      if (p < 1) requestAnimationFrame(step); else end();
    });
  }
  function to(el) { glide(function () { return Math.max(0, el.getBoundingClientRect().top + window.scrollY - 64); }, 720); }
  wells.forEach(function (w) {
    w.addEventListener("click", function () {
      var key = w.getAttribute("data-tr"), was = on(key), b = opt(key);
      if (!b) return;
      var shut = b.getAttribute("aria-disabled") === "true";                 // a kind that shares no piece with the one that is on
      if (!was && !shut) b.click();                                          // the new kind first, then the old ones off
      grid.querySelectorAll('.pyn-opt[data-g="kind"][aria-pressed="true"], .pyn-opt[data-g="place"][aria-pressed="true"]').forEach(function (o) { if (o !== b || was) o.click(); });
      if (!was && shut) b.click();
      sync();
      if (!was) setTimeout(function () { to(grid); }, reduce ? 0 : 160);
    });
  });
  if (up) up.addEventListener("click", function (e) { e.preventDefault(); to(sec); var lit = sec.querySelector('[aria-pressed="true"]'); if (lit) lit.focus({ preventScroll: true }); });
  if (grid && window.MutationObserver) {
    var filters = grid.querySelector("[data-filters]"), list = grid.querySelector("[data-grid]"), picked = grid.querySelector("[data-picked]"), moment = grid.querySelector("[data-tr-moment]");
    if (filters) new MutationObserver(sync).observe(filters, { attributes: true, subtree: true, attributeFilter: ["aria-pressed"] });
    if (moment && list) {
      var back = function () { if (!moment.isConnected && picked.hidden && list.children.length > 18) list.insertBefore(moment, list.children[17]); };
      new MutationObserver(back).observe(list, { childList: true });
      back();
    }
    sync();
  }

  /* ---------- the living tray: the light and the stones ---------- */
  var cv = sec.querySelector(".pyn-tr__glints"), tw = null;
  if (cv && A && A.twinkle && !reduce) {
    tw = A.twinkle(cv, {
      points: function () {
        var o = cv.getBoundingClientRect(), pts = [];
        sec.querySelectorAll(".pyn-tr__piece").forEach(function (p) {
          var r = p.getBoundingClientRect(); if (!r.width) return;
          for (var i = 0; i < 9; i++) { var a = i * 2.4, k = .12 + .3 * (i / 9); pts.push({ x: r.left - o.left + r.width * (.5 + Math.cos(a) * k), y: r.top - o.top + r.height * (.58 + Math.sin(a) * k) }); }
        });
        return pts;
      }, color: "255, 240, 205", size: 9, rate: 2.2, near: 130, nearRate: 6, host: sec
    });
    window.addEventListener("resize", function () { tw.resize(); });
    A.register(sec, { start: function () { tw.resize(); tw.start(); }, stop: function () { tw.stop(); } });
  } else if (A && A.register) A.register(sec, {});
})();
