/* S6 · Divi's counter: its faint living ground. The warm light drifts across the fresco only while this section owns
   the view (the shared arbiter adds .is-living; nothing runs off screen, on a hidden tab or under reduced motion).
   The answers are native <details> (one open at a time through their shared name) and need no script. */
(function () {
  "use strict";
  function start() {
    if (!window.PynAmbient || !window.PynAmbient.register) return;
    Array.prototype.forEach.call(document.querySelectorAll('[data-section="pyn-cat-counter"]'), function (sec) {
      window.PynAmbient.register(sec, { start: function () {}, stop: function () {} });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
