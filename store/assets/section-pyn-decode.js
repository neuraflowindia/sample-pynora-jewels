/* Section 6 · Decode the piece (Decode A): pointing at or tapping a pin lights its row; pointing at or tapping a row
   lights its pin (220 ms). Pins are buttons named by their titles; focus on a pin lights its row too. */
(function () {
  "use strict";
  var canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  function $$(sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); }

  function setup(box) {
    var pins = $$(".pyn-dc__pin", box), rows = $$(".pyn-dc__row", box);
    if (!pins.length || !rows.length) return;
    function pick(i) {
      pins.forEach(function (p, k) { p.setAttribute("aria-pressed", k === i ? "true" : "false"); });
      rows.forEach(function (r, k) { r.classList.toggle("is-on", k === i); });
    }
    pins.forEach(function (p, i) {
      p.addEventListener("click", function () { pick(i); });
      p.addEventListener("focus", function () { pick(i); });
      if (canHover) p.addEventListener("pointerenter", function () { pick(i); });
    });
    rows.forEach(function (r, i) {
      r.addEventListener("click", function () { pick(i); });
      if (canHover) r.addEventListener("pointerenter", function () { pick(i); });
    });
    pick(0);
  }

  function init() { $$("[data-decode]").forEach(setup); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
