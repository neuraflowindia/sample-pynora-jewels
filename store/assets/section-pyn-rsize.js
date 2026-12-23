/* Pynora store · her ring size (chunk 28, B5): slide the ring along the stick, step it, or type the inside width of a ring;
   or lay a ring on the screen (after the bank card, section-pyn-truesize.js) and fill it with the circle. The size Pynora
   makes for her (even sizes, 8 to 18; between two, the bigger) is remembered with PynStore.setSize, and every card in the
   grid says whether the ring comes in it, opens to it, or neither. The count of rings that fit her leaves out a sold-out one.
   When she comes from a ring's page (?for=<id>, section-pyn-sizefor.js), that ring slides on the stick and the crimson button
   takes her size back to it. */
(function () {
  "use strict";
  /* the scripts load in name order; the ruler (section-pyn-truesize.js) comes after this one */
  if (window.PynScale) init(); else document.addEventListener("DOMContentLoaded", init);
  function init() {
    var sec = document.querySelector("[data-rz]"), Store = window.PynStore, S = window.PynScale, F = window.PynSizeFor;
    if (!sec || !Store || !S) return;
    function $(s) { return sec.querySelector(s); }
    function $$(s) { return Array.prototype.slice.call(sec.querySelectorAll(s)); }
    var T = JSON.parse($("[data-rz-words]").textContent), stick = $("[data-rz-stick]"), range = $("[data-rz-range]"), box = $("[data-rz-mm]"), says = $("[data-rz-says]"), see = $("[data-rz-see]"), ask = $("[data-rz-ask]");
    var size = 14, told = false, use = $("[data-rz-use]"), takeB = $("[data-rz-take]"), TAKE = takeB.textContent;
    var rings = Store.pieces.filter(function (p) { return p.kind === "rings" && !p.soldOut && (Store.sizesOf(p) || p.spec && p.spec.fit); }), sized = rings.filter(Store.sizesOf).length;
    function word(n, big) { var w = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][n] || String(n); return big ? w.charAt(0).toUpperCase() + w.slice(1) : w; }

    function made(n) { var m = n % 2 ? n + 1 : n; return m >= 8 && m <= 18 && n >= 8 ? m : null; }
    function verdict(n) { var k = n < 8 ? "small" : n > 18 ? "large" : n === 8 ? "eight" : n % 2 ? "odd" : "even"; if (F && made(n)) return ("Your size is " + n + ". " + (n % 2 ? "In ours, take a " + (n + 1) + ". " : "") + F.say(made(n))).trim().replace(/\ba (8|11|18)\b/g, "an $1");
      return T[k].replace(/\{n\}/g, n).replace("{m}", n + 1).replace("{All}", word(rings.length, true)).replace("{Sized}", word(sized, true)).replace("{sized}", word(sized)).replace("{open}", word(rings.length - sized)).replace(/\ba (8|11|18)\b/g, "an $1"); }
    function draw(keepBox) {
      stick.style.setProperty("--k", ((size - 6) / 20).toFixed(3)); range.value = size;
      $("[data-rz-n]").textContent = size; range.setAttribute("aria-valuetext", size + ", " + S.RING[size] + " millimetres inside");
      if (!keepBox) box.value = S.RING[size].toFixed(1);
      box.setAttribute("aria-invalid", "false"); use.disabled = false;
      says.textContent = told ? verdict(size) : F ? F.say(null) : T.start;
      var out = told && !made(size), can = F && F.can(made(size)); ask.hidden = !out && !(F && !can); see.hidden = !!out || !!F;
      use.hidden = !can; if (can) use.textContent = F.label(made(size)); if (F && made(size)) ask.href = F.ask(made(size));
    }
    function to(n, keepBox, quiet) {
      size = Math.max(6, Math.min(26, n)); told = true; draw(keepBox);
      var m = made(size); if (!quiet && m && Store.size("ring") !== String(m)) Store.setSize("ring", String(m));
      mark();
    }

    if (F) { /* her ring on the stick, and its name under the heading */
      var cuts = document.querySelector("[data-rt-data]"), d = cuts && JSON.parse(cuts.textContent)[F.piece.id], line = $("[data-rz-line]"); if (d) $(".pyn-rz__ring img").src = d.cut; line.textContent = line.getAttribute("data-for");
      use.addEventListener("click", function () { F.use(made(size)); });
    }
    range.addEventListener("pointerdown", function () { stick.classList.add("is-drag"); });
    ["pointerup", "pointercancel", "blur"].forEach(function (e) { range.addEventListener(e, function () { stick.classList.remove("is-drag"); }); });
    range.addEventListener("input", function () { to(+range.value, false, true); });
    range.addEventListener("change", function () { to(+range.value); });
    $$("[data-rz-by]").forEach(function (b) { b.addEventListener("click", function () { to(size + Number(b.getAttribute("data-rz-by"))); }); });
    box.addEventListener("input", function () {
      var clean = box.value.replace(",", ".").replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1"); if (clean !== box.value) box.value = clean;
      if (wide()) to(+S.ring(wide()).size, true); else if (/^(\.?|[12]|14\.?)$/.test(clean) && box.getAttribute("aria-invalid") !== "true" || !clean) draw(true); else wrong();
    });
    /* what she typed stays: a width no ring has is told, never changed; the box fills again only when she leaves it empty */
    function wide() { var v = parseFloat(box.value); return v >= 14.2 && v <= 21.4 ? v : 0; }
    function wrong() { box.setAttribute("aria-invalid", "true"); says.textContent = says.getAttribute("data-bad"); use.disabled = true; use.hidden = true; }   /* no button offers the size of the number before */
    function leave() { if (!box.value) draw(); else if (!wide()) wrong(); }
    box.addEventListener("blur", leave);
    box.addEventListener("keydown", function (e) { if (e.key === "Enter") leave(); });

    /* a ring of hers laid on the screen */
    var know = $("[data-rz-know]"), lay = $("[data-rz-lay]"), card = $("[data-ruler]"), fill = $("[data-rz-fill]"), hole = $("[data-rz-hole]"), fr = $("[data-rz-fill-range]"), swap = $("[data-rz-swap]"), mm = 17.3;
    function circle() {
      var d = S.px(mm), f = S.ring(mm); hole.style.width = hole.style.height = d.toFixed(2) + "px";
      $("[data-rz-hn]").textContent = f.size; $("[data-rz-hmm]").textContent = mm.toFixed(1) + " mm inside"; fr.setAttribute("aria-valuetext", mm.toFixed(1) + " millimetres, size " + f.size);
      var m = made(+f.size); takeB.textContent = F && F.can(m) ? F.label(m) : TAKE;
    }
    function stage(again) { var on = !!S.get() && !again; card.hidden = on; fill.hidden = !on; if (on) circle(); }
    function show(on) {
      know.hidden = on; lay.hidden = !on; sec.classList.toggle("is-lay", on); swap.textContent = swap.getAttribute(on ? "data-back" : "data-measure");
      if (on) { mm = S.RING[size]; fr.value = mm; see.hidden = true; ask.hidden = true; use.hidden = true; stage(); } else draw();
    }
    swap.addEventListener("click", function () { show(lay.hidden); });
    fr.addEventListener("input", function () { mm = parseFloat(fr.value); circle(); });
    $$("[data-rz-fine]").forEach(function (b) { b.addEventListener("click", function () { mm = Math.max(14, Math.min(21.5, mm + Number(b.getAttribute("data-rz-fine")))); fr.value = mm.toFixed(2); circle(); }); });
    $("[data-rz-again]").addEventListener("click", function () { stage(true); });
    document.addEventListener("pyn:scale", function () { if (!lay.hidden) stage(); });
    window.addEventListener("resize", function () { if (!lay.hidden) circle(); });
    takeB.addEventListener("click", function () {
      var n = +S.ring(mm).size, v = mm; if (F && F.can(made(n))) { F.use(made(n)); return; } show(false); range.focus({ preventScroll: true });
      if (sec.getBoundingClientRect().top < -40) sec.scrollIntoView({ block: "start" });
      requestAnimationFrame(function () { to(n, true); box.value = v.toFixed(1); });
    });

    /* what fits her, on the cards */
    function fit(p, n) { var all = Store.sizesOf(p); if (all) return all.indexOf(n) !== -1 ? "Comes in " + n : null; return p.spec && p.spec.fit && +n >= 10 && +n <= 18 ? "Opens to " + n : null; } /* a ring that says neither is left alone */
    function mark() {
      var n = told && !made(size) ? null : Store.size("ring");
      Array.prototype.forEach.call(document.querySelectorAll("[data-grid] [data-id]"), function (c) {
        var p = Store.get(c.getAttribute("data-id")), t = c.querySelector(".pyn-fit"), host = c.querySelector(".pyn-card__link");
        if (!p || !host || p.kind !== "rings") return;
        if (!n) { if (t) t.remove(); return; }
        var f = fit(p, n), text = f || "Not in " + n;
        if (!t) { t = document.createElement("span"); t.className = "pyn-fit"; host.appendChild(t); }
        if (t.textContent !== text) t.textContent = text; t.classList.toggle("is-no", !f);
      });
    }
    Store.on("size", function () { var n = Store.size("ring"); if (n && String(made(size)) !== n) { size = +n; told = true; draw(); } else if (n && !told) { told = true; draw(); } mark(); });
    var grid = document.querySelector("[data-grid]");
    if (grid && "MutationObserver" in window) new MutationObserver(mark).observe(grid, { childList: true });
    if (Store.size("ring")) { size = +Store.size("ring"); told = true; }
    draw(); mark(); requestAnimationFrame(function () { sec.classList.add("is-lit"); });
  }
})();
