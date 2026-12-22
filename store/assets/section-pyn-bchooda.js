/* Pynora store · "Ask Divi" at the chooda counter (chunk 28, fix round): if she has built a stack above, it goes along in
   the message (kept by section-pyn-stack.js in this tab), so Divi knows which pieces to bring out. */
(function () {
  "use strict";
  var ask = document.querySelector("[data-bc-ask]"), Store = window.PynStore, U = window.PynUtil; if (!ask || !Store || !U) return;
  var plain = ask.href;
  function names() { try { return ((JSON.parse(window.sessionStorage.getItem("pyn.stack.v1") || "null") || {}).on || []).map(Store.get).filter(Boolean); } catch (e) { return []; } }
  function write() {
    var on = names();
    ask.href = on.length ? U.waUrl(ask.getAttribute("data-stack") + "\n" + on.map(function (p) { return p.name + " · " + Store.price(p.price); }).join("\n")) : plain;
  }
  ["pointerdown", "focus", "click"].forEach(function (e) { ask.addEventListener(e, write); });
  write();
})();
