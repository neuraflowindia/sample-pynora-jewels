/* Section · help-delivery.html (chunk 28): the string of pearls that is hers lights up once her PIN code (or "I live
   outside India") is known. The days come from PynArrives, the one place that knows them. */
(function () {
  "use strict";
  var s = document.getElementById("delivery"), A = window.PynArrives; if (!s) return;
  function all(q) { return Array.prototype.slice.call(s.querySelectorAll(q)); }
  var rows = all("[data-dkd-strings] li"), tray = s.querySelector(".dkd-tray");
  all(".dkd-pearls").forEach(function (p) { Array.prototype.forEach.call(p.children, function (i, k) { i.style.setProperty("--k", k); }); });
  function mine() {
    if (!A || !A.place) return "";
    var p = A.place(); if (p.abroad) return "abroad"; if (!p.pin) return "";
    var a = A.by("", p.pin), now = window.PynHours.now().key; if (!a) return "";
    var d = [a.from, a.to].map(function (x) { return Math.round((Date.parse(x) - Date.parse(now)) / 864e5); }), from = d[0] - 1, to = d[1] - 2;
    return from > 4 ? "edge" : from === 4 ? "far" : to === 4 ? "near" : "north";
  }
  function light() { var id = mine(); rows.forEach(function (r) { var on = r.getAttribute("data-row") === id; r.classList.toggle("is-yours", on); r.querySelector(".dkd-yours").hidden = !on; }); }
  document.addEventListener("pyn:arrives", light); light();
  if (window.PynMotion) window.PynMotion.onArrive(tray, function (o) { if (!o.instant) tray.classList.add("is-in"); });
})();
