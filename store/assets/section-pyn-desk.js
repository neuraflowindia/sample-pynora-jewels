/* Section · the help desk's shared parts (chunk 28).
   - The rail of pages on a phone rests with the present page in the middle, and fades only where more pages wait.
   - [data-dk-order]: her order number goes to Divi on WhatsApp in one tap; an empty field says so in a few words.
   - [data-dk-any] round a "Will it reach me in time?" form: the message to Divi speaks of "a piece", not of the piece the
     days were counted with.
   - [data-dk-hours]: the live "Open now · until 8 pm". */
(function () {
  "use strict";
  var U = window.PynUtil;
  function each(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }

  each("[data-dk-rail] [aria-current]", function (a) {
    var l = a.closest("ul"), r = l.parentNode; l.scrollLeft = a.offsetLeft - (l.clientWidth - a.offsetWidth) / 2;
    function edge() { r.classList.toggle("is-on", l.scrollLeft > 4); r.classList.toggle("is-end", l.scrollLeft + l.clientWidth > l.scrollWidth - 4); }
    l.addEventListener("scroll", edge, { passive: true }); window.addEventListener("resize", edge); edge();
  });

  each("[data-dk-order]", function (f) {
    var input = f.querySelector("input"), msg = f.querySelector("[data-empty]");
    function clean() { input.removeAttribute("aria-invalid"); msg.textContent = ""; }
    input.addEventListener("input", clean);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var n = input.value.trim().replace(/\s+/g, " ");
      if (!n) { input.setAttribute("aria-invalid", "true"); msg.textContent = msg.getAttribute("data-empty"); input.focus(); return; }
      clean();
      window.open(U.waUrl(f.getAttribute("data-wa").replace("{n}", n)), "_blank", "noopener");
    });
  });

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('[data-dk-any] a[href*="wa.me"]'); if (!a) return;
    var u = new URL(a.href), t = (u.searchParams.get("text") || "").split("\n")[0].replace("this piece", "a piece");
    a.href = U.waUrl(t);
  }, true);

  if (window.PynHours) each("[data-dk-hours]", function (s) { window.PynHours.watch(function (st) { s.textContent = st.text + (window.PynHours.abroad() ? ", India time" : ""); }); });
})();
