/* Pynora store · Our story, the opening: the leaf of tissue lifts off the photograph once; the ribbon keeps stirring. */
(function () {
  "use strict";
  var s = document.querySelector("[data-section='pyn-story-open']"); if (!s) return;
  var leaf = s.querySelector("[data-leaf]");
  if (window.PynMotion && !PynMotion.reduce && window.scrollY < 40) {
    leaf.classList.add("is-lifting");
    leaf.addEventListener("animationend", function () { leaf.classList.remove("is-lifting"); });
  }
  if (window.PynAmbient) PynAmbient.register(s, { start: function () { s.classList.add("is-living"); }, stop: function () { s.classList.remove("is-living"); } });
})();
