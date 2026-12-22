/* Pynora store · the product page, P3 "Wear it three ways" and T1 "the dori" (chunk 25 §9 P3 and T1, as changed by §21).
   - The arch's gold lines are drawn to the arch's own size (round top, concentric outer and inner line, the glint's path).
   - The look tabs are a real tab list: a click, or Left / Right / Home / End, chooses a look. Choosing crossfades the
     picture (400 ms, CSS), dims the parts not worn and lifts the worn ones (300 ms, CSS), and the crest glints once. A tap
     while the section is still arriving ends the arrival at once.
   - The arrival (once, as P3's top passes 80 % of the view): the arch's line traces, the picture rises, the words rise and
     the parts drop into the tray. When H2 runs (window.PynH2.active(), section-pyn-piece-decode.js flies the four parts
     from Decode into this tray on laptops), the arch, the picture and the words arrive as usual and only the tray's
     parts wait for H2's "pyn:h2done" event on #looks (or appear at once once the tray is well up the screen, or after
     a jump).
     A "pyn:h2undo" event (H2 scrolled back) hides the tray's parts again until the next "pyn:h2done".
   - Settled: the crest glints every 12 s, only while P3 is on screen and the tab is shown; never under reduced motion.
   - T1: P4's thread draws across the screen (900 ms) as P4's top arrives, once per visit (session storage); drawn at once
     on later visits, after a jump and under reduced motion. */
(function () {
  "use strict";
  var doc = document, M = window.PynMotion || {};
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var open = doc.getElementById("opening"), id = (open && open.getAttribute("data-piece")) || "piece";

  /* ---------- T1 · the dori ---------- */
  (function () {
    var box = doc.getElementById("box"), dori = box && box.querySelector("[data-dori]");
    if (!dori || reduce || !M.onArrive) return;
    var key = "pyn-pp-dori-" + id, seen = false;
    try { seen = !!sessionStorage.getItem(key); } catch (e) { /* private mode: plays each time */ }
    if (seen) return;
    dori.classList.add("is-waiting");
    M.onArrive(box, function (o) {
      try { sessionStorage.setItem(key, "1"); } catch (e) { /* kept for this visit only */ }
      dori.classList.remove("is-waiting");
      if (o.instant) return;
      dori.classList.add("is-drawing");
      setTimeout(function () { dori.classList.remove("is-drawing"); }, 1300);
    });
  })();

  var sec = doc.querySelector('[data-section="pyn-piece-looks"]');
  if (!sec) return;
  function $(s) { return sec.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(sec.querySelectorAll(s)); }
  var arch = $("[data-look-arch]"), svg = $("[data-arch-line]"), tray = $("[data-tray]");
  var tabs = $$('[role="tab"]'), pics = $$("[data-look-pic]"), cap = $("[data-look-cap]"), parts = $$(".pyn-ppl__part");

  /* ---------- The arch's lines, drawn to its size ---------- */
  function arc(W, H, i, R) {
    var r = R - i;
    return "M" + i + " " + (H - i) + "V" + R + "A" + r + " " + r + " 0 0 1 " + (W - i) + " " + R + "V" + (H - i) + "Z";
  }
  function draw() {
    if (!arch || !svg) return;
    var W = arch.clientWidth, H = arch.clientHeight; if (!W || !H) return;
    var band = parseFloat(getComputedStyle(sec).getPropertyValue("--band")) || 12, R = W / 2, p = svg.querySelectorAll("path");
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    p[0].setAttribute("d", arc(W, H, .75, R));
    p[1].setAttribute("d", arc(W, H, band, R));
    var lo = Math.min(H - 1, R * 1.45);
    p[2].setAttribute("d", "M.75 " + lo + "V" + R + "A" + (R - .75) + " " + (R - .75) + " 0 0 1 " + (W - .75) + " " + R + "V" + lo);
  }
  draw();
  var rz = 0;
  window.addEventListener("resize", function () { cancelAnimationFrame(rz); rz = requestAnimationFrame(draw); });
  if (window.ResizeObserver && arch) new ResizeObserver(draw).observe(arch);

  /* ---------- The glint ---------- */
  var glintT = 0;
  function glint() {
    if (reduce) return;
    sec.classList.remove("is-glint"); void sec.offsetWidth; sec.classList.add("is-glint");
    clearTimeout(glintT); glintT = setTimeout(function () { sec.classList.remove("is-glint"); }, 1300);
  }
  var onScreen = false, loop = 0, settled = false;
  function living() {
    clearInterval(loop); loop = 0;
    if (!reduce && settled && onScreen && !doc.hidden) loop = setInterval(glint, 12000);
  }
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { es.forEach(function (e) { onScreen = e.isIntersecting; }); living(); }).observe(sec);
  doc.addEventListener("visibilitychange", living);

  /* ---------- The tabs ---------- */
  var cur = 0;
  function choose(i, focus) {
    if (i === cur && !focus) return;
    var was = cur; cur = i;
    tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === i ? "true" : "false"); t.tabIndex = k === i ? 0 : -1; });
    pics.forEach(function (l, k) { l.classList.toggle("is-on", k === i); if (k === i) l.removeAttribute("aria-hidden"); else l.setAttribute("aria-hidden", "true"); });
    if (cap) { cap.textContent = tabs[i].getAttribute("data-caption") || ""; cap.setAttribute("aria-labelledby", tabs[i].id); }
    var worn = (tabs[i].getAttribute("data-worn") || "").split(" ");
    parts.forEach(function (li) {
      var on = worn.indexOf(li.getAttribute("data-part")) !== -1;
      li.classList.toggle("is-worn", on); li.classList.toggle("is-off", !on);
    });
    if (focus) tabs[i].focus();
    if (was !== i) glint();
  }
  // a tap before everything has arrived ends the arrival at once: the look she asked for, with its parts in the tray (and
  // the parts H2 may still be flying there are taken away, see .is-tapped in the styles)
  function finish() {
    if (sec.classList.contains("is-done") && !sec.classList.contains("is-h2") && !sec.classList.contains("is-h2away")) return;
    clearTimeout(doneT); landed = true; tapped = true; sec.classList.add("is-tapped"); sec.classList.remove("is-h2away"); settle();
  }
  tabs.forEach(function (t, k) { t.addEventListener("click", function () { finish(); choose(k, false); }); });
  var list = $("[data-look-tabs]");
  if (list) list.addEventListener("keydown", function (e) {
    var n = tabs.length, i = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") i = (cur + 1) % n;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") i = (cur - 1 + n) % n;
    else if (e.key === "Home") i = 0; else if (e.key === "End") i = n - 1;
    if (i === null) return;
    e.preventDefault(); finish(); choose(i, true);
  });

  /* ---------- The arrival, and the hand-over from H2 ---------- */
  var waiting = false, landed = false, doneT = 0, tapped = false;
  function settle() {
    waiting = false;
    sec.classList.remove("ppl-arch", "ppl-words", "ppl-parts", "ppl-h2", "is-waiting");
    sec.classList.add("is-done");
    settled = true; living();
  }
  function land() {
    // the parts are in the tray (H2 landed them, or the visitor is past): the words follow at once
    landed = true;
    sec.classList.remove("is-h2away");
    if (!waiting) return;
    waiting = false;
    sec.classList.add("ppl-parts");
    clearTimeout(doneT); doneT = setTimeout(settle, 900);
  }
  sec.addEventListener("pyn:h2done", land);
  sec.addEventListener("pyn:h2undo", function () { if (tapped) return; landed = false; if (!waiting) sec.classList.add("is-h2away"); });
  function trayUp() {
    if (!waiting || !tray) return;
    var r = tray.getBoundingClientRect(), vh = window.innerHeight;
    if (r.top + r.height / 2 < vh * .55 || sec.getBoundingClientRect().bottom < 0) land();
  }
  window.addEventListener("scroll", trayUp, { passive: true });

  if (reduce || !M.onArrive) { settle(); return; }
  sec.classList.add("is-waiting");
  M.onArrive(sec, function (o) {
    if (o.instant || tapped) { settle(); return; }
    var h2 = false;
    try { h2 = !!(window.PynH2 && typeof window.PynH2.active === "function" && window.PynH2.active()); } catch (e) { h2 = false; }
    // the words always come with the section (readable within about a second); only the tray's parts wait for H2
    sec.classList.add("ppl-arch", "ppl-words");
    if (!h2 || landed) {
      sec.classList.add("ppl-parts");
      doneT = setTimeout(settle, 1400);
      return;
    }
    sec.classList.add("ppl-h2");
    waiting = true;
    requestAnimationFrame(trayUp);
  });
})();
