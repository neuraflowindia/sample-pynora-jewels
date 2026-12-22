/* Visit us page · V3 Find us and V4 Talk to Divi (chunk 26 §16, with the page review's fixes of 22 Dec).
   - V3: the map is shown whole on laptops; under 900 px its view is the phone's own framing (data-frame-phone), set
     here and on every change between the two widths. As the map arrives it gets .is-in once: the gold route draws and
     the three numbered markers pop in as it passes them (timings in the stylesheet); .is-done after 2 s. Under reduced
     motion, after a fast flick, or when the map has already been scrolled past: .is-done at once (all shown).
   - V4: the first answer is set level with the Hindi eyebrow (--lead: how far the eyebrow sits below the heading
     block's top), measured on load, on resize and once the fonts are in; its slow light runs through the arbiter (only
     while V4 owns the view; never on a hidden tab). */
(function () {
  "use strict";
  var M = window.PynMotion, A = window.PynAmbient;
  var reduce = !M || M.reduce || !("IntersectionObserver" in window);
  var phone = window.matchMedia("(max-width: 899px)");

  function findUs(map) {
    var svg = map.querySelector("svg"); if (!svg) return;
    var full = "0 0 760 520", crop = map.getAttribute("data-frame-phone") || full;
    function frame() { svg.setAttribute("viewBox", phone.matches ? crop : full); }
    frame();
    if (phone.addEventListener) phone.addEventListener("change", frame);
    function done() { map.classList.remove("is-in"); map.classList.add("is-done"); }
    if (reduce) { done(); return; }
    M.onArrive(map, function (o) {
      if (o.instant) { done(); return; }
      map.classList.add("is-in");
      setTimeout(done, 2000);
    });
  }

  function talk(v4) {
    var head = v4.querySelector(".pyn-vp4__head"), hi = head && head.querySelector(".pyn-eyebrow--hi"), ans = v4.querySelector(".pyn-vp4__answers");
    if (!head || !hi || !ans) return;
    function lead() {
      if (phone.matches) { ans.style.removeProperty("--lead"); return; }
      ans.style.setProperty("--lead", Math.max(0, hi.getBoundingClientRect().top - head.getBoundingClientRect().top).toFixed(1) + "px");
    }
    lead();
    var t = 0;
    window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(lead, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(lead);
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-vp-map]"), findUs);
    var v4 = document.querySelector(".pyn-vp4");
    if (v4) { talk(v4); if (A && A.register) A.register(v4, {}); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
