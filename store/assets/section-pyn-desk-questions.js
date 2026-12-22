/* Section · help-questions.html (chunk 28): finds as she types. Every word she types must begin a word of the question, of
   its answer or of its other names (data-words: "nath, rent, kiraya"); the first find opens. Emptying the field brings
   everything back. Nothing found: her own words go to Divi. A link to one question (#guarantee) opens it. One answer is
   open at a time in each group, and the question she tapped stays under her finger when the one above it closes. */
(function () {
  "use strict";
  var form = document.querySelector("[data-dkq-form]"), box = document.querySelector("[data-dkq]"), U = window.PynUtil; if (!form || !box) return;
  var input = form.querySelector("input"), n = document.querySelector("[data-dkq-n]"), none = box.querySelector("[data-dkq-none]"), wa = box.querySelector("[data-dkq-wa]"), jump = document.querySelector(".dkq-jump");
  var skip = /^(a|an|the|is|are|do|does|i|my|it|you|your|can|will|to|of|for|in|on|and|what|how|if|me|be|there|have)$/;
  function words(t) { return t.toLowerCase().replace(/[’']/g, "").split(/[^a-z0-9\u0900-\u097f]+/).filter(Boolean); }
  var qs = Array.prototype.map.call(box.querySelectorAll(".dkq-q"), function (d) { return { el: d, near: words(d.querySelector("summary").textContent + " " + d.getAttribute("data-words")), far: words(d.querySelector(".dkq-a").textContent) }; });
  var groups = Array.prototype.slice.call(box.querySelectorAll(".dkq-g")), raw = wa ? wa.getAttribute("data-wa") : "";
  function has(list, w) { return list.some(function (x) { return x.indexOf(w) === 0; }); }
  function find() {
    var typed = input.value.trim(), ask = words(typed), keys = ask.filter(function (w) { return !skip.test(w); }), on = keys.length > 0, hits = [];
    if (on) {
      hits = qs.filter(function (q) { return keys.every(function (w) { return has(q.near, w); }); });
      if (!hits.length) hits = qs.filter(function (q) { return keys.every(function (w) { return has(q.near, w) || has(q.far, w); }); });
    }
    qs.forEach(function (q) { var is = !on || hits.indexOf(q) > -1; q.el.hidden = !is; q.el.open = on && q === hits[0]; });
    groups.forEach(function (g) { g.hidden = !g.querySelector(".dkq-q:not([hidden])"); });
    box.classList.toggle("is-finding", on);
    jump.hidden = on; none.hidden = !on || hits.length > 0;
    n.textContent = !on || !hits.length ? "" : hits.length === 1 ? box.getAttribute("data-found1") : box.getAttribute("data-found").replace("{n}", hits.length);
    if (wa && U) wa.href = U.waUrl(raw.replace("{q}", typed));
  }
  input.addEventListener("input", find);
  form.addEventListener("submit", function (e) { e.preventDefault(); var h = box.querySelector(".dkq-q:not([hidden]) summary, [data-dkq-none]:not([hidden]) a"); if (input.value.trim() && h) { input.blur(); h.focus({ preventScroll: true }); h.scrollIntoView({ block: "center" }); } });
  if (input.value) find();

  box.addEventListener("click", function (e) {
    var sum = e.target.closest("summary"); if (!sum) return;
    var d = sum.parentNode, top = sum.getBoundingClientRect().top; if (d.open) return;
    Array.prototype.forEach.call(d.parentNode.children, function (x) { if (x !== d) x.open = false; });
    window.scrollBy({ top: sum.getBoundingClientRect().top - top, behavior: "instant" });
  });
  function go() {
    var d = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (!d || !d.matches(".dkq-q")) return;
    d.open = true; requestAnimationFrame(function () { d.scrollIntoView({ block: "center" }); });
  }
  window.addEventListener("hashchange", go); go();
})();
