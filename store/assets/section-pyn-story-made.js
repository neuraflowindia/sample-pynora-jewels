/* Pynora store · Our story, what it is made of: the thread is pulled through and the tags swing in, once. */
(function () {
  "use strict";
  var s = document.querySelector("[data-section='pyn-story-made']"); if (!s) return;
  var line = s.querySelector("[data-tags]");
  function hung() { line.classList.remove("is-hanging"); line.classList.add("is-hung"); }
  if (!window.PynMotion) { hung(); return; }
  PynMotion.onArrive(line, function (o) {
    if (o.instant) { hung(); return; }
    line.classList.add("is-hanging"); setTimeout(hung, 2450);
  });
  if (window.PynAmbient) PynAmbient.register(s, { start: function () { s.classList.add("is-living"); }, stop: function () { s.classList.remove("is-living"); } });
})();
