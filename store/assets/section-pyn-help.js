/* Section · the help pages (chunk 26 §16): the title band's slow window light runs only while the band owns the view,
   through the shared arbiter (PynAmbient.register), so it stops off screen, on a hidden tab and never starts under the
   device's reduced-motion setting. The drawing and the words use the shared arrivals; the index needs no script. */
(function () {
  "use strict";
  var band = document.querySelector(".pyn-hband");
  if (!band || !window.PynAmbient || !window.PynAmbient.register) return;
  window.PynAmbient.register(band, {
    start: function () { band.classList.add("is-living"); },
    stop: function () { band.classList.remove("is-living"); }
  });
})();
