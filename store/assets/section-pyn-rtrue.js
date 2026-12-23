/* Pynora store · every ring at its true size (chunk 28, B5). --ppm (pixels per millimetre) comes from window.PynScale: once
   a bank card has been matched, a 28 mm face measures 28 mm on the glass; before that a fair guess is used and the line
   says how to make it true. Tapping a ring lifts it out of the tray and slides it over the fingertip on to the finger,
   whose width is her ring's inside width (PynStore.size). On a phone the card under the tray gives way to a bar at the foot of
   the screen (.pyn-tb) with the same words, so the ring, its price and "Add to bag" are seen together. */
(function () {
  "use strict";
  if (window.PynScale) init(); else document.addEventListener("DOMContentLoaded", init);
  function init() {
    var sec = document.querySelector("[data-rt]"), Store = window.PynStore, S = window.PynScale;
    if (!sec || !Store || !S) return;
    function $(s) { return sec.querySelector(s); }
    function all(s, f) { Array.prototype.forEach.call(sec.querySelectorAll(s), f); }
    function write(s, t) { all(s, function (x) { x.textContent = t; }); }
    var DATA = JSON.parse($("[data-rt-data]").textContent), reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    var face = $("[data-rt-face]"), band = $("[data-rt-band]"), hand = $("[data-rt-hand]"), on = (window.PynSizeFor && DATA[window.PynSizeFor.piece.id] ? window.PynSizeFor.piece.id : sec.getAttribute("data-first")), run = null;
    /* a ring the shop no longer shows leaves the tray; with none left there is nothing to try */
    var slots = Array.prototype.slice.call(sec.querySelectorAll("[data-rt-put]")).filter(function (b) { if (Store.get(b.getAttribute("data-rt-put"))) return true; b.parentNode.remove(); return false; });
    if (!slots.length) { sec.remove(); return; }
    if (!Store.get(on)) on = slots[0].getAttribute("data-rt-put");

    function scale() {
      var real = S.get(), ppm = S.px(1), line = $("[data-rt-scale]"), b = $("[data-rt-open]"), k = real ? "data-on" : "data-off";
      sec.style.setProperty("--ppm", ppm.toFixed(4)); line.textContent = line.getAttribute(k); b.textContent = b.getAttribute(k); sec.classList.toggle("is-true", !!real); $("[data-rt-h]").textContent = $("[data-rt-h]").getAttribute(k);
      /* two rows of four where 98 mm of rings fit side by side; else they wrap as they come */
      var tray = $("[data-rt-tray]"); tray.classList.toggle("is-tight", tray.clientWidth - 28 < 98 * ppm + 80);
    }
    function finger() {
      var n = Store.size("ring"), c = $("[data-rt-finger]"), at = n || "14";
      sec.style.setProperty("--in", S.RING[at]); c.textContent = c.getAttribute(n ? "data-yours" : "data-any").replace("{n}", at); fit();
    }
    function fit() {
      var p = Store.get(on), n = Store.size("ring"), f = $("[data-rt-fit]"), all = Store.sizesOf(p), k = all ? "sizes" : "opens";
      if (!n) { write("[data-rt-fit]", f.getAttribute("data-" + k)); return; }
      var ok = all ? all.indexOf(n) !== -1 : !!(p.spec && p.spec.fit) && +n >= 10 && +n <= 18;
      write("[data-rt-fit]", f.getAttribute(ok ? "data-yes-" + k : "data-no").replace("{n}", n));
    }
    function words() {
      var p = Store.get(on), d = DATA[on];
      write("[data-rt-name]", p.name); all("[data-rt-price]", function (x) { x.innerHTML = Store.cost(p); });
      write("[data-rt-mm]", $("[data-rt-mm]").getAttribute("data-t").replace("{n}", d.mm)); write("[data-rt-g]", d.g + " g");
      all("[data-rt-add]", function (b) { b.disabled = !!p.soldOut; }); write("[data-rt-addt]", $("[data-rt-addt]").getAttribute(p.soldOut ? "data-sold" : "data-add")); look(p); fit();
      slots.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-rt-put") === on ? "true" : "false"); });
    }
    function look(p) { all("[data-rt-look]", function (a) { a.setAttribute("href", p.url); }); } /* the ring's own page */
    function put(id, from) {
      var d = DATA[id], start = from ? from.querySelector("img").getBoundingClientRect() : null, p = Store.get(id);
      if (run) run.cancel(); on = id;
      face.src = d.cut; face.alt = p.name; face.style.setProperty("--mm", d.mm); band.style.opacity = 0; band.classList.toggle("is-silver", d.silver); words();
      function done() { band.style.opacity = 1; }
      if (!start || reduce.matches || !face.animate) { done(); return; }
      var end = face.getBoundingClientRect(), len = 330 * S.px(S.RING[Store.size("ring") || "14"]) / 78, stage = $("[data-rt-stage]").getBoundingClientRect();
      var tip = Math.min(len, end.top + end.height / 2 - stage.top + 10), dx = start.left + start.width / 2 - end.left - end.width / 2, dy = start.top + start.height / 2 - end.top - end.height / 2;
      if (window.innerWidth < 900) { dx = 0; dy = -tip; }
      run = face.animate([{ transform: "translate(" + dx + "px," + dy + "px)", easing: "cubic-bezier(.45,0,.3,1)" }, { transform: "translate(0," + -tip + "px)", offset: .52, easing: "cubic-bezier(.3,0,.2,1)" }, { transform: "translate(0,5px)", offset: .9 }, { transform: "none" }], { duration: 1050 });
      run.onfinish = function () { run = null; done(); if (window.PynMotion && window.PynMotion.glint) window.PynMotion.glint(face); };
    }
    sec.addEventListener("click", function (e) { var b = e.target.closest("[data-rt-put]"); if (!b) return;
      if (b.getAttribute("data-rt-put") !== on) put(b.getAttribute("data-rt-put"), b);
      if (window.innerWidth < 900) seen(); });
    /* on a phone the hand comes into view if the tray was scrolled past it */
    function seen() { var r = $("[data-rt-stage]").getBoundingClientRect(), bar = document.querySelector(".pyn-hdr__bar"), top = Math.max(0, bar ? bar.getBoundingClientRect().bottom : 0); if (r.top < top - 60) window.scrollTo({ top: window.scrollY + r.top - top, behavior: reduce.matches ? "auto" : "smooth" }); }
    all("[data-rt-add]", function (b) { b.addEventListener("click", function () { var p = Store.add(on, { opener: b }); if (p && p.catch) p.catch(function () { /* she closed the size sheet */ }); }); });

    /* the bank card, over the hand */
    var match = $("[data-rt-match]"), open = $("[data-rt-open]");
    function toggle(show, back) { match.hidden = !show; open.setAttribute("aria-expanded", show ? "true" : "false"); hand.style.visibility = show ? "hidden" : ""; if (show) { match.querySelector("[data-ruler-range]").focus({ preventScroll: true }); if (match.getBoundingClientRect().bottom > window.innerHeight || match.getBoundingClientRect().top < 64) match.scrollIntoView({ block: "center" }); } else if (back) open.focus({ preventScroll: true }); }
    open.addEventListener("click", function () { toggle(match.hidden, true); });
    $("[data-rt-close]").addEventListener("click", function () { toggle(false, true); });
    match.addEventListener("keydown", function (e) { if (e.key === "Escape") toggle(false, true); });
    document.addEventListener("pyn:scale", function () { if (!match.hidden) toggle(false, true); scale(); });
    window.addEventListener("resize", scale);
    Store.on("size", finger);
    face.style.setProperty("--mm", DATA[on].mm); if (on !== sec.getAttribute("data-first")) { face.src = DATA[on].cut; face.alt = Store.get(on).name; band.classList.toggle("is-silver", DATA[on].silver); } scale(); words(); finger();
  }
})();
