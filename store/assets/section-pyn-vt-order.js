/* Vantara · made to order: the picked piece changes both halves of the price and the WhatsApp message; the stem draws and
   its three blooms open as the section comes up. */
(function () {
  "use strict";
  var sec = document.getElementById("made-to-order"); if (!sec) return;
  var M = window.PynMotion || {}, ask = sec.querySelector("[data-ask].pyn-btn"), money = [].slice.call(sec.querySelectorAll(".pyn-vto__money"));
  function show(input) {
    if (!input) return;
    ask.href = input.getAttribute("data-ask");
    money.forEach(function (m) { if (m.textContent === input.getAttribute("data-half")) return; m.textContent = input.getAttribute("data-half"); m.classList.remove("is-new"); void m.offsetWidth; m.classList.add("is-new"); });
  }
  sec.addEventListener("change", function (e) { if (e.target.name === "vt-made") show(e.target); });
  show(sec.querySelector('input[name="vt-made"]:checked')); /* a choice the browser kept after going back */
  var row = sec.querySelector("[data-steps]");
  if (!M.onArrive || M.reduce) return;
  sec.classList.add("is-wait");
  M.onArrive(row, function (o) { if (o.instant) sec.classList.remove("is-wait"); else { sec.classList.add("is-grow"); sec.classList.remove("is-wait"); } });
})();
