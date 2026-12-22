/* Section · help.html (chunk 28): the five niches. One answer is open at a time; on laptops the first is open from the
   start, on phones all five questions show first. help.html#time (order, exchange, care, size) opens that one. Without
   script every answer shows. Arrow keys move along the niches. On a phone the question she taps stays where it is when the
   answer above it closes, and moves up only when its own answer would run off the screen. Her remembered sizes stand on
   their own buttons. */
(function () {
  "use strict";
  var desk = document.querySelector("[data-dkh]"); if (!desk) return;
  var items = Array.prototype.slice.call(desk.children), wide = window.matchMedia("(min-width: 900px)");
  function btn(li) { return li.querySelector(".dkh-niche"); }
  function open(li) {
    items.forEach(function (x) { var on = x === li; x.classList.toggle("is-open", on); btn(x).setAttribute("aria-expanded", String(on)); });
  }
  function start() { var h = location.hash.length > 1 && document.getElementById("dkh-" + location.hash.slice(1)); return h ? h.closest(".dkh-item") : wide.matches ? items[0] : null; }
  function tap(li) {
    if (wide.matches) return open(li);
    var was = li.classList.contains("is-open"), top = li.getBoundingClientRect().top;
    open(was ? null : li);
    window.scrollBy({ top: li.getBoundingClientRect().top - top, behavior: "instant" });
    if (was) return;
    var r = li.getBoundingClientRect(), over = r.bottom + 14 - window.innerHeight;
    if (over > 0) window.scrollBy({ top: Math.min(over, r.top - 76), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  open(start());
  window.addEventListener("hashchange", function () { var s = start(); if (s) { open(s); if (!wide.matches) s.scrollIntoView({ block: "start" }); } });
  wide.addEventListener("change", function () { if (wide.matches && !desk.querySelector(".is-open")) open(items[0]); });
  items.forEach(function (li, i) {
    btn(li).addEventListener("click", function () { tap(li); });
    btn(li).addEventListener("keydown", function (e) {
      var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!step) return;
      e.preventDefault(); btn(items[(i + step + items.length) % items.length]).focus();
    });
  });
  var Store = window.PynStore;
  function mine() { Array.prototype.forEach.call(desk.querySelectorAll("[data-her]"), function (s) { s.textContent = Store.size(s.getAttribute("data-her")) || ""; }); }
  if (Store && Store.size) { mine(); Store.on("size", mine); }
  if (window.PynAmbient) window.PynAmbient.register(document.getElementById("desk"), {});
})();
