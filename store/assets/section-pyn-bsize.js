/* Pynora store · her bangle size (chunk 28, B5): one tap when she knows it; else a bangle of hers laid on the screen (after
   the bank card, section-pyn-truesize.js) or a strip of paper round the closed hand. The answer is remembered
   (PynStore.setSize) and every card in the grid says whether the piece comes in it.
   - A phone is about as wide as a 2.8: the circle is never drawn wider than the tray. At the last stop the line under it says
     what a still wider bangle is (a 2.10), or, on a narrow phone, sends her to the strip of paper.
   - When she comes from a piece (?for=<id>, section-pyn-sizefor.js), the crimson button takes her size back to that piece. */
(function () {
  "use strict";
  /* the scripts load in name order; the ruler (section-pyn-truesize.js) comes after this one */
  if (window.PynScale) init(); else document.addEventListener("DOMContentLoaded", init);
  function init() {
  var sec = document.querySelector("[data-bz]"), Store = window.PynStore, S = window.PynScale, F = window.PynSizeFor;
  if (!sec || !Store || !S) return;
  function $(s) { return sec.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(sec.querySelectorAll(s)); }
  var ORDER = ["2.2", "2.4", "2.6", "2.8", "2.10"], NUM = { "2.2": 2.2, "2.4": 2.4, "2.6": 2.6, "2.8": 2.8, "2.10": 2.95 };
  var pieces = Store.pieces.filter(function (p) { return p.kind === "bangles"; });

  /* does it fit? comes in her size, opens or adjusts, or is not made in it */
  function fit(p, size) {
    var made = Store.sizesOf(p); if (made) return made.indexOf(size) !== -1 ? "Comes in " + size : null;
    var t = (p.spec && p.spec.fit) || "", m = t.match(/fits (2\.\d+) to (2\.\d+)/);
    if (m) return NUM[size] >= NUM[m[1]] && NUM[size] <= NUM[m[2]] ? "Fits " + size : null;
    return !t ? null : /every wrist/.test(t) ? "Fits every wrist" : "Adjusts to your wrist";
  }
  function join(a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }
  function show() {
    var size = Store.size("bangle"), out = [];
    $$("[data-bz-size]").forEach(function (b, i) { var on = b.getAttribute("data-bz-size") === size; b.setAttribute("aria-checked", on ? "true" : "false"); b.tabIndex = on || (!size && i === 0) ? 0 : -1; });
    one(size);
    if (!size) { $("[data-bz-fits]").textContent = ""; mark(); return; }
    if (F) { $("[data-bz-fits]").textContent = ("Your size is " + size + ". " + F.say(size)).trim(); mark(); return; }
    pieces.forEach(function (p) { if (!fit(p, size)) out.push(p.name); });
    $("[data-bz-fits]").textContent = "Your size is " + size + ". " + (out.length ? "All fit you but the " + join(out) + "." : "Every piece here fits you.");
    mark();
  }
  function mark() {
    var size = Store.size("bangle");
    Array.prototype.forEach.call(document.querySelectorAll("[data-grid] [data-id]"), function (c) {
      var p = Store.get(c.getAttribute("data-id")), t = c.querySelector(".pyn-fit"), host = c.querySelector(".pyn-card__link");
      if (!p || !host || p.kind !== "bangles") return;
      if (!size) { if (t) t.remove(); return; }
      var f = fit(p, size), text = f || "Not made in " + size;
      if (!t) { t = document.createElement("span"); t.className = "pyn-fit"; host.appendChild(t); }
      if (t.textContent !== text) t.textContent = text; t.classList.toggle("is-no", !f);
    });
  }
  /* the piece she came from: her size goes back to it, or Divi is asked */
  function one(size) {
    if (!F) return;
    var use = $("[data-bz-use]"), askFor = $("[data-bz-askfor]"), yes = F.can(size);
    use.hidden = !yes; askFor.hidden = !size || yes;
    if (yes) use.textContent = F.label(size); else if (size) askFor.href = F.ask(size);
  }
  if (F) $("[data-bz-use]").addEventListener("click", function () { F.use(Store.size("bangle")); });
  function takeText(size) { return F && F.can(size) ? F.label(size) : sec.getAttribute("data-take"); }
  function take(size, told) {
    if (told && F && F.can(size)) { F.use(size); return; }
    Store.setSize("bangle", size); show();
    var d = $("[data-bz-done]"); d.innerHTML = told ? "<span></span> <a href=\"#pieces\"></a>" : "";
    if (told) { d.firstChild.textContent = d.getAttribute("data-saved").replace("{size}", size); d.lastChild.textContent = d.getAttribute("data-see"); }
  }

  sec.addEventListener("click", function (e) { var b = e.target.closest("[data-bz-size]"); if (b) take(b.getAttribute("data-bz-size")); });
  $(".pyn-bz__sizes").addEventListener("keydown", function (e) {
    var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault();
    var all = $$("[data-bz-size]"), i = all.indexOf(document.activeElement), n = all[(i + d + all.length) % all.length]; n.focus(); take(n.getAttribute("data-bz-size"));
  });

  /* two ways to measure */
  var tabs = $$('[role="tab"]');
  function tab(i, focus) { tabs.forEach(function (t, k) { var on = k === i; t.setAttribute("aria-selected", on ? "true" : "false"); t.tabIndex = on ? 0 : -1; document.getElementById(t.getAttribute("aria-controls")).hidden = !on; if (on && focus) t.focus(); }); if (i === 0) draw(); }
  tabs.forEach(function (t, i) { t.addEventListener("click", function () { tab(i); }); t.addEventListener("keydown", function (e) { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); tab(1 - i, true); } }); });

  var card = $("[data-ruler]"), lay = $("[data-bz-lay]"), range = $("[data-bz-range]"), ring = $("[data-bz-ring]"), wide = $("[data-bz-wide]"), takeB = $("[data-bz-take]"), mm = 60.3;
  /* the widest circle the tray can show, in millimetres; under 70 when the screen is narrower than a big bangle */
  function most() { var w = ring.parentNode.clientWidth; return w ? Math.min(70, Math.floor((w - 6) / S.px(1) * 10) / 10) : 70; }
  function size() { return over() === "ten" ? "2.10" : S.bangle(mm).size; }
  function over() { var m = most(); return m >= S.BANGLE["2.10"] || mm < m - .05 ? "" : m >= S.BANGLE["2.8"] + .4 ? "ten" : "strip"; }
  function stage() { var on = !!S.get(); card.hidden = on; lay.hidden = !on; if (on) draw(); }
  function draw() {
    range.max = most(); mm = Math.min(mm, most()); range.value = mm;
    var d = S.px(mm), end = over(), n = size();
    ring.style.width = ring.style.height = d.toFixed(2) + "px";
    $("[data-bz-now]").textContent = n; $("[data-bz-mm]").textContent = end === "ten" ? "wider than the screen" : mm.toFixed(1) + " mm inside";
    var t = end ? sec.getAttribute("data-wide-" + end) : ""; if (wide.textContent !== t) wide.textContent = t;
    takeB.textContent = takeText(n);
    range.setAttribute("aria-valuetext", mm.toFixed(1) + " millimetres, size " + n);
  }
  range.addEventListener("input", function () { mm = parseFloat(range.value); draw(); });
  $$("[data-bz-by]").forEach(function (b) { b.addEventListener("click", function () { mm = Math.max(50, Math.min(most(), mm + parseFloat(b.getAttribute("data-bz-by")))); range.value = mm.toFixed(1); draw(); }); });
  takeB.addEventListener("click", function () { take(size(), true); });
  $("[data-bz-again]").addEventListener("click", function () { card.hidden = false; lay.hidden = true; card.querySelector("[data-ruler-range]").focus({ preventScroll: true }); });
  document.addEventListener("pyn:scale", function () { stage(); range.focus({ preventScroll: true }); });
  window.addEventListener("resize", function () { if (!lay.hidden) draw(); });

  /* the strip: its length is the way round the inside, so ÷ π; between two sizes, the bigger one goes over the hand */
  var cm = $("[data-bz-cm]"), res = $("[data-bz-res]"), take2 = $("[data-bz-take2]"), strip = null;
  function fromStrip(v) { var d = v * 10 / Math.PI, i; for (i = 0; i < ORDER.length; i++) if (S.BANGLE[ORDER[i]] >= d - .35) return { size: ORDER[i], mm: d }; return { size: null, mm: d }; }
  cm.addEventListener("input", function () {
    var clean = cm.value.replace(",", ".").replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1"); if (clean !== cm.value) cm.value = clean;
    read(/^[12]?$/.test(clean) && cm.getAttribute("aria-invalid") !== "true");
  });
  /* what she typed stays; a length no hand has is told, at once or as she leaves the box. early: "1" or "2" may still become one */
  function read(early) {
    var v = parseFloat(cm.value), bad = !!cm.value && !early && !(v >= 14 && v <= 26); strip = null;
    if (!cm.value || early) res.textContent = "";
    else if (bad) res.textContent = res.getAttribute("data-bad");
    else { strip = fromStrip(v); res.textContent = strip.size ? "Your size is " + strip.size + "." : "Bigger than 2.10. Ask Divi, or choose a piece that opens."; if (v < 16) { res.textContent = "Smaller than 2.2. Ask Divi before you choose."; strip = null; } }
    cm.setAttribute("aria-invalid", String(bad));
    take2.disabled = !(strip && strip.size); take2.textContent = takeText(strip && strip.size);
  }
  cm.addEventListener("blur", function () { read(); });
  cm.addEventListener("keydown", function (e) { if (e.key === "Enter") read(); });
  take2.addEventListener("click", function () { if (strip && strip.size) take(strip.size, true); });

  Store.on("size", show);
  var grid = document.querySelector("[data-grid]");
  if (grid && "MutationObserver" in window) new MutationObserver(mark).observe(grid, { childList: true });
  stage(); show();
}
})();
