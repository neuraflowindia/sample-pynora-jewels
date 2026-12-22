/* Section · Necklaces, "Two lengths, a hand apart": the threads run out once when she comes into view; "Add both" puts the
   choker and the haar in the bag together; the light plays over both necklaces while she is on screen. */
(function () {
  "use strict";
  var sec = document.querySelector("[data-nl]");
  if (!sec) return;
  var M = window.PynMotion, S = window.PynStore, both = sec.querySelector("[data-nl-both]");
  if (both && S) both.addEventListener("click", function () {
    S.addAll(both.getAttribute("data-nl-both").split(","), both).then(function () { if (window.PynSheets) window.PynSheets.open("bag", both); }, function () {});
  });
  if (!M || M.reduce) return;
  var A = window.PynAmbient, light = sec.querySelector(".pyn-nl__light");
  if (A && A.twinkle && light) {                                                             // the stones, in the photograph's own pixels
    var GEMS = [[988, 476], [1010, 488], [1058, 492], [1104, 489], [1135, 477], [1058, 556], [1040, 588], [1060, 596], [1078, 590], [934, 604], [1202, 604], [948, 748], [1194, 748], [980, 844], [1162, 846], [1022, 868], [1070, 878], [1118, 868], [1044, 930], [1100, 930], [1068, 978], [1012, 950], [1130, 944]];
    var tw = A.twinkle(light, { points: function (w, h) { var left = w > h ? 0 : 694, wide = w > h ? 1536 : 820; return GEMS.map(function (g) { return { x: (g[0] - left) / wide * w, y: g[1] / 1024 * h }; }); }, size: 8, rate: 2.4, near: 150, nearRate: 8, host: sec });
    A.register(sec, { start: tw.start, stop: tw.stop }); window.addEventListener("resize", tw.resize);
  }
  M.onArrive(sec, function (o) { if (!o.instant) sec.classList.add("is-in"); });
})();
