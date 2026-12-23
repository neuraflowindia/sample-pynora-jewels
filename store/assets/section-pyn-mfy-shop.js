/* Pynora store · Made for you, come to the shop (chunk 29): the map swings to rest on its nail once, as it arrives, while its
   route draws (timings in the stylesheet); on a phone it is framed on the gate, the road and the shop (data-frame-phone).
   The hours and the way there come from the shop's data. The living state runs through the arbiter only. */
(function () {
  "use strict";
  var sec = document.querySelector('[data-section="pyn-mfy-shop"]');
  if (!sec) return;
  var M = window.PynMotion, shop = (window.PynStore && window.PynStore.shop) || {}, hung = sec.querySelector("[data-hung]"), svg = hung.querySelector("svg"), phone = window.matchMedia("(max-width: 899px)");
  if (shop.maps) sec.querySelectorAll("[data-dir]").forEach(function (a) { a.href = shop.maps; });
  if (window.PynHours) window.PynHours.tell(sec);
  function frame() { if (svg) svg.setAttribute("viewBox", phone.matches ? hung.getAttribute("data-frame-phone") : "0 0 760 520"); }
  frame(); phone.addEventListener("change", frame);
  function done() { hung.classList.remove("is-in"); hung.classList.add("is-done"); }
  if (!M || M.reduce) done();
  else M.onArrive(hung, function (o) { if (o.instant) { done(); return; } hung.classList.add("is-in"); setTimeout(done, 2100); });
  if (window.PynAmbient && window.PynAmbient.register) window.PynAmbient.register(sec, {});
})();
