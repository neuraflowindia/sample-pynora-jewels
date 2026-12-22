/* Vantara · entry: remembers that the leaves have parted once this visit, and lets the arbiter in pyn-motion.js start and
   stop the sway (.is-living). A link with data-vt-go is answered by the garden's script. */
(function () {
  "use strict";
  var sec = document.querySelector(".pyn-vte"); if (!sec) return;
  var root = document.documentElement;
  function open() { sec.classList.add("is-open"); root.classList.remove("vt-play"); }
  if (root.classList.contains("vt-play")) {
    try { sessionStorage.setItem("pyn-entry-vantara", "1"); } catch (e) { /* private mode: it plays again */ }
    setTimeout(open, 2900);
  } else open();
  if (window.PynAmbient && window.PynAmbient.register) window.PynAmbient.register(sec, {});
})();
