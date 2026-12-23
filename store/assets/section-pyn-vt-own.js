/* Vantara · an animal of her own: the stem draws and its three blooms open as the section comes up. */
(function () {
  "use strict";
  var sec = document.getElementById("your-animal"), M = window.PynMotion || {}; if (!sec || !M.onArrive || M.reduce) return;
  sec.classList.add("is-wait");
  M.onArrive(sec.querySelector("[data-steps]"), function (o) { if (o.instant) sec.classList.remove("is-wait"); else { sec.classList.add("is-grow"); sec.classList.remove("is-wait"); } });
})();
