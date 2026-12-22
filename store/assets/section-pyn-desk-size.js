/* Section · help-size-guide.html (chunk 28): a size she taps is the size the whole store remembers (PynStore, the same
   one the size sheet keeps); its row lights up, and a bangle's own circle with the measure across its inside. Tapping it
   again lets it go. A necklace row lights its strand on her neck. "Print" opens the printer with the sheet of true circles. */
(function () {
  "use strict";
  var Store = window.PynStore;
  function all(q, el) { return Array.prototype.slice.call((el || document).querySelectorAll(q)); }
  function show(size) { // the bangle lit on the drawing, and how wide it is inside
    var tr = document.querySelector('[data-row="bangle-' + (size || "2.4") + '"]'), mm = document.querySelector("[data-dks-mm]"), rule = document.querySelector(".dks-rule path");
    all(".dks-rings [data-c]").forEach(function (c) {
      var on = c.getAttribute("data-c") === size; c.classList.toggle("is-on", on);
      if (c.getAttribute("data-c") !== (size || "2.4")) return;
      var r = +c.getAttribute("r"), y = +c.getAttribute("cy"), x = 36;
      rule.setAttribute("d", "M" + (x - r + 1.5) + " " + y + "h" + (2 * r - 3) + "M" + (x - r + 1.5) + " " + (y - 2) + "v4M" + (x + r - 1.5) + " " + (y - 2) + "v4"); mm.setAttribute("y", y - 3);
    });
    mm.textContent = tr.getAttribute("data-mm");
  }
  function draw(kind) {
    var mine = Store ? Store.size(kind) : null, root = document.getElementById(kind + "s"), kept = document.querySelector('[data-kept="' + kind + '"]'), on = false;
    all("[data-pick]", root).forEach(function (b) { var is = b.getAttribute("data-size") === mine; on = on || is; b.setAttribute("aria-pressed", String(is)); b.closest("tr").classList.toggle("is-on", is); });
    if (kind === "bangle") show(on ? mine : null);
    kept.textContent = on ? "Size " + mine + ". " + kept.getAttribute("data-say") : "";
  }
  ["bangle", "ring"].forEach(draw);
  if (Store) Store.on("size", function () { draw("bangle"); draw("ring"); });
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-pick]");
    if (b && Store) { var k = b.getAttribute("data-pick"), s = b.getAttribute("data-size"); Store.setSize(k, Store.size(k) === s ? null : s); draw(k); }
    if (e.target.closest("[data-print]")) window.print();
  });
  all('[data-pick="bangle"]').forEach(function (b) {
    var tr = b.closest("tr");
    tr.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") show(b.getAttribute("data-size")); });
    tr.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") draw("bangle"); });
  });
  var rows = all("tr[data-len]"), lines = all(".dks-len");
  function len(i) {
    rows.forEach(function (r) { var on = r.getAttribute("data-len") === i; r.classList.toggle("is-on", on); r.querySelector("[data-at]").setAttribute("aria-pressed", String(on)); });
    lines.forEach(function (l) { l.classList.toggle("is-on", l.getAttribute("data-len") === i); });
  }
  rows.forEach(function (r) { r.addEventListener("click", function () { len(r.getAttribute("data-len")); }); r.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") len(r.getAttribute("data-len")); }); });
  if (rows.length) len("0");
})();
