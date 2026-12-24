/* Pynora store · Made for you, pieces to start from (chunk 29): the settings under the pieces hold the stone she tapped above
   (a pearl until she has), as the note will; a
   tap on a piece puts it in the note on this page (the link itself opens the page with that piece, for a new tab). */
(function () {
  "use strict";
  var sec = document.querySelector('[data-section="pyn-mfy-ask"]'), tool = document.querySelector("[data-mfy]"), words = document.querySelector("[data-mfy-words]");
  if (!sec || !tool) return;
  var stones = words ? JSON.parse(words.textContent).stones : [];
  function paint() {
    var s = stones.filter(function (x) { return x.id === tool.getAttribute("data-hers"); })[0];
    if (s) sec.style.setProperty("--mfa-c", s.light); else sec.style.removeProperty("--mfa-c");
    sec.querySelectorAll(".pyn-mfa__gem").forEach(function (g) { g.classList.toggle("is-set", !!s); g.style.backgroundImage = s ? "url(" + s.gem + ")" : ""; g.style.backgroundColor = s ? s.own : ""; });
  }
  document.addEventListener("pyn:mfy", paint);
  sec.addEventListener("click", function (e) {
    var a = e.target.closest("[data-piece]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || !window.PynStore || !window.PynStore.get(a.getAttribute("data-piece"))) return;
    e.preventDefault(); document.dispatchEvent(new CustomEvent("pyn:mfy-piece", { detail: a.getAttribute("data-piece") }));
  });
  paint();   /* the tool above speaks once as it starts, maybe before this script */
})();
