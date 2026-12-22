/* Vantara · the garden. Any [data-vt-go="elephant|deer|peacock|frog|lotus|pansy"] on the page (the painted places, the plain
   buttons, "She wears the elephants" in the entry) picks that animal: the light goes to it, it says hello, its pieces fly
   out of its place in the painting into the tray, and on a phone the painting pans to it and the first piece comes into
   view. The idle signs of life run only while the arbiter gives this section the view (.is-living). */
(function () {
  "use strict";
  var sec = document.getElementById("garden"); if (!sec || !sec.classList.contains("pyn-vtg")) return;
  var M = window.PynMotion || {}, reduce = !!M.reduce;
  var paint = sec.querySelector("[data-paint]"), pan = sec.querySelector("[data-pan]"), list = sec.querySelector("[data-list]"), tray = sec.querySelector("[data-tray]");
  var live = sec.querySelector("[data-live]"), ripple = sec.querySelector(".pyn-vtg__ripple");
  var cards = [].slice.call(list.children), spots = [].slice.call(sec.querySelectorAll(".pyn-vtg__spot")), now = "elephant", helloTimer = 0;
  function $$(s) { return [].slice.call(document.querySelectorAll(s)); }
  function phone() { return window.innerWidth < 900; }
  function spotOf(k) { return spots.filter(function (s) { return s.getAttribute("data-vt-go") === k; })[0]; }

  function hello(k) {
    if (reduce) return;
    var el = sec.querySelector('[data-life="' + (k === "pansy" ? "bee" : k) + '"]');
    clearTimeout(helloTimer); $$(".is-hello").forEach(function (x) { x.classList.remove("is-hello"); });
    ripple.classList.remove("is-on");
    if (!el) return;
    void el.offsetWidth; el.classList.add("is-hello"); if (k === "frog") ripple.classList.add("is-on");
    helloTimer = setTimeout(function () { el.classList.remove("is-hello"); ripple.classList.remove("is-on"); }, 2600);
  }
  /* the painting on a phone: bring the animal to the middle of the frame */
  function panTo(spot, smooth) {
    if (!phone() || !spot) return;
    var x = parseFloat(spot.getAttribute("data-pan-to")) / 100 * paint.offsetWidth - pan.clientWidth / 2;
    pan.scrollTo({ left: Math.max(0, x), behavior: smooth && !reduce ? "smooth" : "auto" });
  }
  function fly(spot, shown) {
    if (reduce || !spot || !shown[0] || !shown[0].animate) return;
    var s = spot.getBoundingClientRect(), sx = s.left + s.width / 2, sy = s.top + s.height / 2;
    if (phone()) sx = Math.min(Math.max(sx, 40), window.innerWidth - 40);
    shown.forEach(function (li, i) {
      var r = li.getBoundingClientRect();
      li.animate([{ transform: "translate(" + (sx - r.left - r.width / 2) + "px," + (sy - r.top - r.height / 2) + "px) scale(.12)", opacity: 0 },
        { opacity: 1, offset: .35 }, { transform: "none", opacity: 1 }], { duration: 640, delay: i * 80, easing: "cubic-bezier(.22,.61,.36,1)", fill: "backwards" });
    });
  }
  function go(k, how) {
    var spot = spotOf(k); if (!spot) return;
    var same = k === now; now = k;
    sec.querySelectorAll("[data-vt-go]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-vt-go") === k ? "true" : "false"); });
    paint.style.setProperty("--sx", (spot.offsetLeft + spot.offsetWidth / 2) / paint.offsetWidth * 100 + "%");
    paint.style.setProperty("--sy", (spot.offsetTop + spot.offsetHeight / 2) / paint.offsetHeight * 100 + "%");
    /* her pieces, in the animal's own order (the flower earrings come first for the pansy) */
    var ids = spot.getAttribute("data-pieces").split(" "), shown = [];
    cards.forEach(function (li) { li.hidden = ids.indexOf(li.getAttribute("data-id")) === -1; });
    ids.forEach(function (id) { var li = cards.filter(function (c) { return c.getAttribute("data-id") === id; })[0]; if (li) { shown.push(li); list.appendChild(li); } });
    list.setAttribute("data-n", shown.length);
    /* where the first piece will lie, read before it flies */
    var r = shown[0] && shown[0].getBoundingClientRect(), top = spot.getBoundingClientRect().top;
    hello(k); panTo(spot, true);
    if (!same || how.far) fly(spot, shown);
    live.textContent = spot.querySelector(".pyn-vtg__tag").lastChild.textContent + ": " + shown.map(function (li) { return li.querySelector(".pyn-vtg__cname").textContent + ", " + li.querySelector(".pyn-price").textContent; }).join("; ");
    /* the first piece must be on screen after a tap: scroll by just what is missing, and never so far that the animal
       itself goes under the header */
    if (phone() && !how.far && r) {
      var under = Math.min(r.bottom + 8 - window.innerHeight, top - 70);
      if (under > 0) window.scrollBy({ top: under, behavior: reduce ? "auto" : "smooth" });
    }
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-vt-go]"); if (!b) return;
    go(b.getAttribute("data-vt-go"), { far: !sec.contains(b) });
  });
  if (phone()) panTo(spotOf(now), false);
  /* on a phone, the first sight of the painting shows that it goes on to the right */
  if (M.onArrive) M.onArrive(sec.querySelector(".pyn-vtg__frame"), function (o) {
    /* the pictures of the pieces not shown yet load now, so a tap never opens an empty frame */
    cards.forEach(function (li) { var im = li.querySelector("img"); if (im) im.loading = "eager"; });
    if (o.instant || reduce) return; hello(now);
    if (phone() && pan.scrollLeft < 8 && now === "elephant") { pan.scrollTo({ left: 74, behavior: "smooth" }); setTimeout(function () { if (now === "elephant" && pan.scrollLeft < 80) pan.scrollTo({ left: 0, behavior: "smooth" }); }, 900); }
  });
  if (window.PynAmbient && window.PynAmbient.register) window.PynAmbient.register(sec, {});
})();
