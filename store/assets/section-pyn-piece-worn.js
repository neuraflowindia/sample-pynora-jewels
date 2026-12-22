/* Pynora store · the product page, "On her" (chunk 28, fix round): plays the section's opening once, as it comes into view
   (all of it in CSS: .is-waiting is how it stands before, .is-opening while it plays), and lets it live while it is the
   section she looks at. Nothing moves under the device's setting for less movement. */
(function () {
  "use strict";
  var sec = document.querySelector("[data-worn]"); if (!sec) return;
  var M = window.PynMotion || {}, reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (window.PynAmbient && window.PynAmbient.register) window.PynAmbient.register(sec, { start: function () {}, stop: function () {} });
  if (reduce || !M.onArrive) return;
  sec.classList.add("is-waiting");
  // it begins when the piece itself is in sight: a mark a little above the picture's middle
  M.onArrive(sec.querySelector("[data-worn-at]") || sec, function (o) {
    if (o && o.instant) { sec.classList.remove("is-waiting"); return; }
    sec.classList.add("is-opening"); sec.classList.remove("is-waiting");
    setTimeout(function () { sec.classList.remove("is-opening"); }, 4200);
  });
})();
