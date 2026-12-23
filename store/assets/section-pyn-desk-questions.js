/* Section · help-questions.html (chunk 28): finds as she types, the best answer first and open. First the questions that
   hold every word she typed, in the question itself, in its other names (data-words, English and Hindi in English letters:
   "nath, rent, kiraya, kala padega") or in its answer. When no question holds them all, the ones that hold any word that
   means something, the most words first ("The closest answers"). Emptying the field brings everything back to its group.
   Nothing found: her own words go to Divi. A link to one question (#guarantee) opens it. One answer is open at a time in
   each group, and the question she tapped stays under her finger when the one above it closes. */
(function () {
  "use strict";
  var form = document.querySelector("[data-dkq-form]"), box = document.querySelector("[data-dkq]"), U = window.PynUtil; if (!form || !box) return;
  var input = form.querySelector("input"), n = document.querySelector("[data-dkq-n]"), none = box.querySelector("[data-dkq-none]"), wa = box.querySelector("[data-dkq-wa]"), jump = document.querySelector(".dkq-jump");
  var skip = /^(a|an|the|is|are|am|was|do|does|did|i|im|me|my|we|our|us|it|its|this|that|these|you|your|she|her|can|could|will|would|shall|should|to|of|for|in|on|at|by|with|from|and|or|but|so|what|how|when|if|be|been|there|here|have|has|had|get|got|any|some|want|need|know|tell|please|pls|hi|hello|divi|kya|hai|hain|ho|ka|ki|ke|ko|se|main|mein|mai|mujhe|aap|ap|yeh|ye|toh|to|bhi|na)$/;
  /* what she calls the same thing: "shipping" is asked and answered as "delivery" */
  var SAME = { shipping: "delivery", delivry: "delivery", delivary: "delivery" };
  function words(t) { return t.toLowerCase().replace(/[’']/g, "").split(/[^a-z0-9\u0900-\u097f]+/).filter(Boolean); }
  var qs = Array.prototype.map.call(box.querySelectorAll(".dkq-q"), function (d, i) { return { el: d, home: d.parentNode, i: i, ask: words(d.querySelector("summary").textContent), names: words(d.getAttribute("data-words")), far: words(d.querySelector(".dkq-a").textContent) }; });
  var groups = Array.prototype.slice.call(box.querySelectorAll(".dkq-g")), raw = wa ? wa.getAttribute("data-wa") : "", found = box.querySelector("[data-dkq-found]");
  function has(list, w) { return list.some(function (x) { return x.indexOf(w) === 0; }); }
  /* "timings", "returned", "stones": the same word with another ending */
  function like(list, w) { var stem = w.replace(/(ing|ed|es|s)$/, ""); return has(list, w) || stem.length > 2 && list.some(function (x) { return x.indexOf(stem) === 0 && x.length - stem.length < 4; }); }
  /* the first of a question's other names is the one that means it most ("return": Can I exchange it?) */
  function sum(q, ws, is) { return ws.reduce(function (n, w) { return n + (q.names[0] === w ? 5 : is(q.ask, w) ? 4 : is(q.names, w) ? 3 : is(q.far, w) ? 1 : 0); }, 0); }
  function best(list) { return list.sort(function (a, b) { return b.n - a.n || a.q.i - b.q.i; }).map(function (x) { return x.q; }); }
  /* her words exactly as a question or one of its names has them ("how to order") weigh more than the same words apart */
  function said(q, all) { var t = " " + all.join(" "); return all.length > 1 && ((" " + q.ask.join(" ")).indexOf(t) > -1 || (" " + q.names.join(" ")).indexOf(t) > -1) ? 6 : 0; }
  function search(ws, all) {
    var out = { near: false, list: [] };
    [function (q, w) { return has(q.ask, w) || has(q.names, w); }, function (q, w) { return has(q.ask, w) || has(q.names, w) || has(q.far, w); }].some(function (is) {
      out.list = best(qs.filter(function (q) { return ws.every(function (w) { return is(q, w); }); }).map(function (q) { return { q: q, n: sum(q, ws, has) + said(q, all) }; })); return out.list.length;
    });
    if (out.list.length) return out;
    /* "return my necklace": the thing she names says less than what she wants to do with it */
    var long = ws.filter(function (w) { return w.length > 2; }), told = long.filter(function (w) { return !/^(necklaces?|sets?|pieces?|earrings?|jewell?ery)$/.test(w); });
    var some = qs.map(function (q) { return { q: q, n: sum(q, told.length ? told : long, like) }; }), top = Math.max.apply(null, some.map(function (x) { return x.n; }));
    // a word met only inside an answer is a guess: it counts only when nothing better is there
    out.near = true; out.list = best(some.filter(function (x) { return x.n > 0 && (x.n > 2 || top < 3); })).slice(0, 5);
    return out;
  }
  function find() {
    var typed = input.value.trim(), keys = words(typed).filter(function (w) { return !skip.test(w); }).map(function (w) { return SAME[w] || w; }), on = keys.length > 0, got = on ? search(keys, words(typed)) : { list: [] }, hits = got.list;
    qs.forEach(function (q) { q.home.appendChild(q.el); q.el.open = on && q === hits[0]; });
    hits.forEach(function (q) { found.appendChild(q.el); });
    groups.forEach(function (g) { g.hidden = on; }); found.hidden = !hits.length;
    box.classList.toggle("is-finding", on);
    jump.hidden = on; none.hidden = !on || hits.length > 0;
    n.textContent = !hits.length ? "" : got.near ? box.getAttribute("data-near") : hits.length === 1 ? box.getAttribute("data-found1") : box.getAttribute("data-found").replace("{n}", hits.length);
    if (wa && U) wa.href = U.waUrl(raw.replace("{q}", typed));
  }
  input.addEventListener("input", find);
  form.addEventListener("submit", function (e) { e.preventDefault(); var h = box.querySelector("[data-dkq-found]:not([hidden]) summary, [data-dkq-none]:not([hidden]) a"); if (input.value.trim() && h) { input.blur(); h.focus({ preventScroll: true }); h.scrollIntoView({ block: "center" }); } });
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
