/* Match my outfit, the ending: the three lengths of cloth move only while this section owns the view (PynAmbient). A tap
   opens the look in the screen above: section-pyn-match.js listens for [data-mt-open]. */
(function () {
  "use strict";
  var sec = document.querySelector('[data-section="pyn-match-ready"]');
  if (sec && window.PynAmbient && window.PynAmbient.register) window.PynAmbient.register(sec, { start: function () {}, stop: function () {} });
})();
