/* Pynora store · kundan, polki, jadau (chunk 28 G): a word lights its part of the drawing and moves the loupe to it. */
(function () {
  "use strict";
  var s = document.querySelector("[data-jrk]"); if (!s) return;
  var pan = s.querySelector("[data-jrk-pan]"), tabs = [].slice.call(s.querySelectorAll(".pyn-jrk__tab"));
  function show(b) {
    var w = b.getAttribute("data-word"); s.setAttribute("data-word", w);
    tabs.forEach(function (t) { t.setAttribute("aria-pressed", String(t === b)); });
    [].forEach.call(s.querySelectorAll("[data-line], [data-cap]"), function (l) { l.classList.toggle("is-on", (l.getAttribute("data-line") || l.getAttribute("data-cap")) === w); });
    pan.style.setProperty("--x", b.getAttribute("data-x") + "%"); pan.style.setProperty("--y", b.getAttribute("data-y") + "%"); pan.style.setProperty("--z", b.getAttribute("data-z"));
  }
  tabs.forEach(function (b) { b.addEventListener("click", function () { show(b); }); });
})();
