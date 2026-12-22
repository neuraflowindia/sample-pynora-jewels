/* Section · help-repairs.html (chunk 28): tap what broke and its answer shows. On a phone the answer lies in the tray,
   right under the row she tapped, and comes into view with it; on a laptop it stands beside the tray. */
(function () {
  "use strict";
  var s = document.getElementById("repairs"); if (!s) return;
  var items = Array.prototype.slice.call(s.querySelectorAll("[data-mend]")), says = Array.prototype.slice.call(s.querySelectorAll("[data-say]")), box = s.querySelector("[data-dkm-says]"), tray = s.querySelector("[data-dkm-tray]"), side = s.querySelector("[data-dkm-side]"), phone = window.matchMedia("(max-width: 899px)"), at = 0;
  function put() {
    if (!phone.matches) { if (box.parentNode !== side) side.appendChild(box); return; }
    var after = items[at - at % 2 + 1]; if (after.nextElementSibling !== box) tray.insertBefore(box, after.nextElementSibling);
  }
  function pick(i) {
    at = i;
    items.forEach(function (b, n) { b.setAttribute("aria-pressed", String(n === i)); });
    says.forEach(function (d, n) { d.classList.toggle("is-on", n === i); });
  }
  pick(0); put(); phone.addEventListener("change", put);
  items.forEach(function (b, i) { b.addEventListener("click", function () {
    var top = b.getBoundingClientRect().top; pick(i); put();
    if (!phone.matches) return;
    window.scrollBy({ top: b.getBoundingClientRect().top - top, behavior: "instant" });
    var over = box.getBoundingClientRect().bottom + 16 - window.innerHeight;
    if (over > 0) window.scrollBy({ top: Math.min(over, b.getBoundingClientRect().top - 96), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }); });
})();
