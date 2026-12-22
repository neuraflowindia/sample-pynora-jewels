/* Pynora store · the kalira game (chunk 28, fix round). A shake swings both kaliras from the rod and golden leaves come
   down: one on the heading ("Who marries next?"), the rest along the floor, where they stay (at most 36). It plays softly
   once as the section arrives. Under the device's reduced-motion setting the leaves simply lie there. */
(function () {
  "use strict";
  var sec = document.querySelector("[data-bk]"), Store = window.PynStore, M = window.PynMotion || {}, A = window.PynAmbient || {};
  if (!sec || !Store) return;
  var box = sec.querySelector("[data-bk-leaves]"), ks = Array.prototype.slice.call(sec.querySelectorAll(".pyn-bk__k")), head = sec.querySelector("[data-bk-land]"), reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var TONE = [["#F7E3B0", "#B98A3E"], ["#EFD08C", "#A67C40"], ["#FFF1CF", "#C9A265"]], NS = "http://www.w3.org/2000/svg", chosen = null;
  function r(a, b) { return a + Math.random() * (b - a); }
  function leaf(i) {
    var s = document.createElementNS(NS, "svg"), t = TONE[i % 3], id = "bk-l" + i % 3; s.setAttribute("viewBox", "0 0 22 30");
    s.innerHTML = '<defs><linearGradient id="' + id + '" x1="0" x2="1"><stop offset="0" stop-color="' + t[1] + '"/><stop offset=".45" stop-color="' + t[0] + '"/><stop offset="1" stop-color="' + t[1] + '"/></linearGradient></defs><path d="M11 1C17 8 21 14 19 20c-1 4-5 6-8 9-3-3-7-5-8-9C1 14 5 8 11 1Z" fill="url(#' + id + ')"/><path d="M11 5v23M11 12l-5 4M11 12l5 4M11 18l-4 3M11 18l4 3" stroke="' + t[1] + '" stroke-width=".9" fill="none"/>';
    return s;
  }
  function drop(i, k, onHead) {
    var b = sec.getBoundingClientRect(), f = k.getBoundingClientRect(), s = leaf(i), h = head.getBoundingClientRect(), big = r(.75, 1.15);
    var x0 = f.left - b.left + f.width * r(.2, .8), y0 = f.top - b.top + f.height * r(.3, .5), x1 = onHead ? h.left - b.left + h.width * r(.62, .86) : Math.max(8, Math.min(b.width - 30, x0 + r(-150, 150) * (b.width > 900 ? 1.6 : .7))), y1 = onHead ? h.top - b.top - 17 : b.height - r(22, 34), turn = onHead ? r(58, 74) : r(62, 118) * (i % 2 ? 1 : -1);
    if (onHead) { if (chosen) chosen.remove(); chosen = s; big = 1.2; }
    var end = "translate(" + x1.toFixed(1) + "px," + y1.toFixed(1) + "px) rotate(" + turn.toFixed(0) + "deg) scale(" + big.toFixed(2) + ")";
    s.style.transform = end; box.appendChild(s);
    while (box.children.length > 36) box.removeChild(box.firstChild === chosen ? box.children[1] : box.firstChild);
    if (reduce || !s.animate) return;
    var way = x1 > x0 ? 1 : -1, sway = r(26, 58) * way, at = function (p, dx, a) { return "translate(" + (x0 + (x1 - x0) * p + dx).toFixed(1) + "px," + (y0 + (y1 - y0) * p).toFixed(1) + "px) rotate(" + a + "deg) scale(" + big.toFixed(2) + ")"; };
    s.animate([{ transform: at(0, 0, 0), opacity: 0 }, { transform: at(.1, sway * .3, 30 * way), opacity: 1, offset: .1 }, { transform: at(.36, sway, -50 * way), offset: .36 }, { transform: at(.62, -sway * .7, 60 * way), offset: .62 }, { transform: at(.86, sway * .4, turn * .6), offset: .86 }, { transform: end }],
      { duration: r(2100, 3300), delay: r(120, 620), easing: "ease-in-out", fill: "backwards" });
  }
  function shake(many) {
    ks.forEach(function (k, n) {
      if (reduce || !k.animate) return; var d = n ? -1 : 1, a = many > 8 ? 9 : 4;
      k.getAnimations().forEach(function (x) { x.cancel(); });
      k.animate([0, a, -a * .85, a * .62, -a * .42, a * .24, -a * .1, 0].map(function (v) { return { transform: "rotate(" + v * d + "deg)" }; }), { duration: 2100, easing: "ease-in-out" });
    });
    drop(0, ks[1], true); for (var i = 1; i < many; i++) drop(i, ks[i % 2], false);
  }
  sec.addEventListener("click", function (e) {
    var add = e.target.closest("[data-bk-add]");
    if (e.target.closest("[data-bk-shake]")) shake(window.innerWidth < 900 ? 10 : 14);
    else if (add) { var p = Store.add(add.getAttribute("data-bk-add"), { opener: add }); if (p && p.catch) p.catch(function () { /* nothing was added */ }); }
  });
  if (A.register) A.register(sec, {});
  if (M.onArrive) M.onArrive(sec, function (o) { if (!(o && o.instant)) shake(6); else drop(0, ks[1], true); }); else drop(0, ks[1], true);
})();
