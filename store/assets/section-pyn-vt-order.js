/* Vantara · made to order: the picked piece is the one the button puts in the bag; the stem draws and its three blooms open
   as the section comes up. */
(function () {
  "use strict";
  var sec = document.getElementById("made-to-order"); if (!sec) return;
  var M = window.PynMotion || {}, add = sec.querySelector("[data-add]");
  function show(input) {
    if (!input) return;
    add.setAttribute("data-add", input.value); add.setAttribute("aria-label", "Add " + input.getAttribute("data-name") + " to bag");
  }
  sec.addEventListener("change", function (e) { if (e.target.name === "vt-made") show(e.target); });
  show(sec.querySelector('input[name="vt-made"]:checked')); /* a choice the browser kept after going back */
  var row = sec.querySelector("[data-steps]");
  if (!M.onArrive || M.reduce) return;
  sec.classList.add("is-wait");
  M.onArrive(row, function (o) { if (o.instant) sec.classList.remove("is-wait"); else { sec.classList.add("is-grow"); sec.classList.remove("is-wait"); } });
})();
