/* Section · help-terms.html (chunk 28): the list beside the terms marks the one she is reading. */
(function () {
  "use strict";
  var links = Array.prototype.slice.call(document.querySelectorAll(".dke-index a")); if (!links.length) return;
  var parts = links.map(function (a) { return document.getElementById(a.hash.slice(1)); }), wait = 0;
  function mark() {
    wait = 0; var at = 0;
    parts.forEach(function (p, i) { if (p.getBoundingClientRect().top < 180) at = i; });
    links.forEach(function (a, i) { a.classList.toggle("is-here", i === at); });
  }
  window.addEventListener("scroll", function () { if (!wait) wait = requestAnimationFrame(mark); }, { passive: true }); mark();
})();
