/* Pynora store · Made for you, other pieces: the heading, the stones and the messages follow the colour chosen above. */
(function () {
  "use strict";
  var sec = document.querySelector('[data-section="pyn-mfy-ask"]'), U = window.PynUtil;
  if (!sec || !U) return;
  function paint(s) {
    sec.querySelector("[data-adj]").textContent = s.name.toLowerCase();
    sec.style.setProperty("--mfa-c", s.light);
    sec.querySelectorAll(".pyn-mfa__gem").forEach(function (g) { g.style.backgroundImage = "url(" + s.gem + ")"; });
    sec.querySelectorAll("[data-ask]").forEach(function (a) { a.href = U.waUrl(sec.getAttribute("data-text").replace("{name}", a.getAttribute("data-ask")).replace("{adj}", s.adj)); });
    sec.querySelectorAll("[data-change]").forEach(function (a) { a.href = U.waUrl(a.getAttribute("data-change").replace("{adj}", s.adj)); });
  }
  document.addEventListener("pyn:mfy", function (e) { paint(e.detail); });
  /* the tool above speaks once as it starts, maybe before this script: ask the page for the present stone */
  var tool = document.querySelector("[data-mfy]"), words = document.querySelector("[data-mfy-words]");
  if (tool && words) JSON.parse(words.textContent).stones.forEach(function (s) { if (s.id === tool.getAttribute("data-stone")) paint(s); });
})();
