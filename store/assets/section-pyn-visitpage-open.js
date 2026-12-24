/* Visit us page · V1 Welcome, the hand-over H and V2 How a try-on works (chunk 26 §16; timings in the stylesheet's
   head). This script:
   - V1: the one hours line (pyn-hours.js, refreshed every minute and when the tab comes back): the page says "Open every
     day, 11 am – 8 pm"; the script makes it "Open now · until 8 pm, every day from 11 am" or "Opens at 11 am · every day
     till 8 pm" (the tails come from the page's data-open-tail / data-shut-tail); the painting's opening
     (.is-in once, as it comes into view and its picture is ready; .is-done after 2 s, at once under reduced motion or
     after a fast flick); the toran's sway through the arbiter (only while V1 owns the view, never on a hidden tab).
   - H (laptops): places the thread on the middle medallion's centre x (the page's centre line, under the header's
     pendant), from V2's top edge down to V2's thread, and ties its fall, and then its spread along V2's thread, to the
     scroll: the thread's tip follows a line at 62 % of the view, so it is reversible; a fast flick or reduced motion
     puts everything in its final place. Phone: no fall; V2's own thread runs from the first medallion's centre to the
     last one's and draws with the scroll. Each drawing traces as the thread reaches it.
   - V2: the seven day chips (PynHours.days; a tap opens the try-on sheet with that day chosen, data-tryon-day), and the
     "Your N saved pieces go in the message" line when she has saved pieces (PynStore). */
(function () {
  "use strict";
  var M = window.PynMotion, A = window.PynAmbient, H = window.PynHours, Store = window.PynStore;
  var reduce = !M || M.reduce || !("IntersectionObserver" in window);
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  /* ---------- V1 ---------- */
  function welcome(sec) {
    var line = $("[data-vp-now]", sec), txt = $("[data-vp-now-text]", sec);
    if (line && txt && H) {
      var tail = function (k) { return (line.getAttribute(k) || "").replace("every day", H.everyday).replace("{open}", H.label(H.open)).replace("{close}", H.label(H.close)); };
      H.watch(function (st) { txt.textContent = st.text + tail(st.open ? "data-open-tail" : "data-shut-tail"); line.classList.toggle("is-open", st.open); });
    }

    var art = $("[data-vp-door]", sec);
    if (A && A.register) A.register(sec, {});
    if (!art) return;
    function done() { art.classList.remove("is-in"); art.classList.add("is-done"); }
    if (reduce) { done(); return; }
    var started = false;
    function go() {
      if (started) return; started = true;
      art.classList.add("is-in");
      setTimeout(done, 2000);
    }
    M.onArrive(art, function (o) {
      if (o.instant) { done(); return; }
      /* the light plays over the picture, so it waits for both copies (at most 1.2 s) */
      var imgs = $$("img", art).map(function (im) { return im.decode ? im.decode().catch(function () {}) : Promise.resolve(); });
      var t = setTimeout(go, 1200);
      Promise.all(imgs).then(function () { clearTimeout(t); go(); });
    });
  }

  /* ---------- H and V2 ---------- */
  function tryon(sec) {
    var path = $("[data-vp-path]", sec), thread = $("[data-vp-thread]", sec), drop = $("[data-vp-drop]", sec);
    var steps = $$(".pyn-vp2__step", sec), phone = window.matchMedia("(max-width: 899px)");
    if (A && A.register) A.register(sec, {});

    /* the day chips */
    var box = $("[data-vp-days]", sec);
    if (box && H) {
      var drawn = "";
      var draw = function () {
        var days = H.days(7), first = days.length ? days[0].key : "";
        if (first === drawn) return;
        drawn = first;
        box.innerHTML = days.map(function (d) {
          return '<button class="pyn-chip" type="button" data-open-sheet="tryon" data-tryon-day="' + d.key + '">' + d.label + "</button>";
        }).join("");
      };
      draw(); H.watch(draw);
    }
    /* the saved pieces line */
    var saved = $("[data-vp-saved]", sec);
    if (saved && Store) {
      var upd = function () {
        var n = Store.saved().length;
        saved.hidden = !n;
        saved.querySelector("span").textContent = n === 1 ? saved.getAttribute("data-one") : saved.getAttribute("data-many").replace("{n}", n);
      };
      upd(); Store.on("saved", upd);
    }

    if (!path || !thread || !drop) return;
    var geo = null, locked = reduce;
    function layout() {
      geo = null;
      var pr = path.getBoundingClientRect(), mid = steps[1] && $(".pyn-vp2__mark", steps[1]);
      if (phone.matches) {
        drop.classList.remove("is-set");
        var last = steps.length && steps[steps.length - 1].getBoundingClientRect();
        if (last) path.style.setProperty("--tb", (pr.bottom - last.top - $(".pyn-vp2__mark", steps[steps.length - 1]).offsetHeight / 2).toFixed(1) + "px");
        path.style.removeProperty("--land");
      } else path.style.removeProperty("--tb");
      var tr = thread.getBoundingClientRect(), sr = sec.getBoundingClientRect();
      var land = 0;
      if (!phone.matches) {
        if (!mid) { drop.classList.remove("is-set"); return; }
        var m = mid.getBoundingClientRect(), x = m.left + m.width / 2;
        land = x - tr.left;
        path.style.setProperty("--land", land.toFixed(1) + "px");
        drop.style.setProperty("--dx", (x - sr.left - .75).toFixed(2) + "px");
        drop.style.setProperty("--dy", "0px");
        drop.style.setProperty("--dh", Math.max(0, m.top + 1 - sr.top).toFixed(1) + "px");   /* it meets the medallion's rim */
        drop.classList.add("is-set");
      }
      /* where each step sits along the thread, as a share of its side's length */
      var at = steps.map(function (st) {
        var m = $(".pyn-vp2__mark", st).getBoundingClientRect();
        if (phone.matches) return clamp((m.top + m.height / 2 - tr.top) / tr.height);
        var cx = m.left + m.width / 2 - tr.left;
        return cx <= land ? clamp((land - cx) / Math.max(1, land)) : clamp((cx - land) / Math.max(1, tr.width - land));
      });
      geo = { at: at };
      render();
    }

    var lastA = -1, lastQ = -1;
    function render() {
      if (!geo) return;
      var a = 1, q = 1;
      if (!locked) {
        if (M.fast && M.fast()) locked = true;
        else {
          /* the tip follows a line at 62 % of the view (lower when V2's thread sits low in its section, so the spread
             is complete by the time V2 rests under the 64 px header) */
          var vh = window.innerHeight, d = drop.getBoundingClientRect(), dh = parseFloat(drop.style.getPropertyValue("--dh")) || 1;
          var tr = thread.getBoundingClientRect(), settled = 64 + (tr.top - sec.getBoundingClientRect().top);
          var line = phone.matches ? vh * .62 : Math.min(vh * .9, Math.max(vh * .62, settled + 160));
          a = phone.matches ? 1 : clamp((line - d.top) / dh);
          q = a < 1 ? 0 : phone.matches ? clamp((line - tr.top) / Math.max(1, tr.height)) : clamp((line - tr.top) / Math.max(40, line - settled - 8));
        }
      }
      if (a === lastA && q === lastQ) return;
      lastA = a; lastQ = q;
      drop.style.setProperty("--qd", a.toFixed(4));
      path.style.setProperty("--qa", q.toFixed(4));
      path.style.setProperty("--qb", q.toFixed(4));
      steps.forEach(function (st, i) { st.classList.toggle("is-traced", a >= 1 && q >= geo.at[i] - .001); });
    }

    var ticking = false;
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; render(); }); } }
    window.addEventListener("scroll", onScroll, { passive: true });
    var rt = 0;
    window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(layout, 120); });
    if (phone.addEventListener) phone.addEventListener("change", layout);
    layout();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    window.addEventListener("load", layout);
  }

  function init() {
    var v1 = $(".pyn-vp1"), v2 = $(".pyn-vp2");
    if (v1) welcome(v1);
    if (v2) tryon(v2);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
