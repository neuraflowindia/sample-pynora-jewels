/* Pynora store · heavy earrings (chunk 28 G): the pairs drop to their weight as they arrive and sway a little while on
   screen (not under reduced motion); a pair shows its grams, its length and whether it wants the chain. */
(function () {
  "use strict";
  var s = document.querySelector("[data-jrw]"); if (!s) return;
  var hang = s.querySelector("[data-jrw-hang]"), M = window.PynMotion, run = s.querySelector(".pyn-jrw__run");
  if (M && !M.reduce) { hang.classList.add("is-wait"); M.onArrive(hang, function () { hang.classList.remove("is-wait"); setTimeout(function () { if (!run.scrollLeft) centre(s.querySelector('[data-ear][aria-pressed="true"]'), true); }, 900); }); }
  else centre(s.querySelector('[data-ear][aria-pressed="true"]'));
  if (window.PynAmbient && PynAmbient.register) PynAmbient.register(s, { start: function () { hang.classList.add("is-swaying"); }, stop: function () { hang.classList.remove("is-swaying"); } });
  function centre(b, smooth) { if (run.scrollWidth > run.clientWidth + 4) run.scrollTo({ left: b.parentNode.offsetLeft - run.clientWidth / 2 + 53, behavior: smooth && M && !M.reduce ? "smooth" : "auto" }); }
  s.addEventListener("click", function (e) {
    var b = e.target.closest("[data-ear]"); if (!b) return;
    [].forEach.call(s.querySelectorAll("[data-ear]"), function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    [].forEach.call(s.querySelectorAll("[data-say]"), function (d) { d.classList.toggle("is-on", d.getAttribute("data-say") === b.getAttribute("data-ear")); });
    centre(b, true);
  });
})();
