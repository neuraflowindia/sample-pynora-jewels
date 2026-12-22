/* Section · links.html (chunk 28): the set sways and glints only while it is on screen (the shared arbiter), and the shop's
   line says whether Divi is there now. On a phone the strip of pieces drifts by itself, round and round; it waits while a
   finger or the keyboard is on it, off screen and on a hidden tab, and stands still when the device asks for less movement. */
(function () {
  "use strict";
  if (window.PynAmbient) window.PynAmbient.register(document.getElementById("links"), {});
  var s = document.querySelector("[data-lk-hours]"), place = s && s.textContent.split(",")[0];
  if (s && window.PynHours) window.PynHours.watch(function (st) { s.textContent = place + " · " + st.text.split(" · ")[0]; });

  var strip = document.querySelector(".lk-strip"), M = window.PynMotion || { reduce: true };
  if (!strip || M.reduce || window.innerWidth >= 900 || !("IntersectionObserver" in window)) return;
  var own = Array.prototype.slice.call(strip.children), at = 0, last = 0, raf = 0, seen = false, held = false, wake = 0;
  own.forEach(function (li) { var c = li.cloneNode(true); c.setAttribute("aria-hidden", "true"); c.querySelector("a").tabIndex = -1; strip.appendChild(c); });
  function round() { return strip.children[own.length].offsetLeft - own[0].offsetLeft; }
  function step(now) {
    var dt = Math.min(50, now - (last || now)); last = now;
    if (Math.abs(strip.scrollLeft - at) > 2) at = strip.scrollLeft; /* she moved it */
    at += dt * .026; if (at >= round()) at -= round();
    strip.scrollLeft = at; raf = requestAnimationFrame(step);
  }
  function go() {
    var on = seen && !held && !document.hidden;
    strip.classList.toggle("is-drifting", seen);
    if (on && !raf) { last = 0; at = strip.scrollLeft; raf = requestAnimationFrame(step); }
    if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
  }
  function hold() { clearTimeout(wake); held = true; go(); }
  function free() { clearTimeout(wake); wake = setTimeout(function () { held = false; go(); }, 1600); } /* after her own flick has run out */
  strip.addEventListener("touchstart", hold, { passive: true }); strip.addEventListener("touchend", free, { passive: true }); strip.addEventListener("touchcancel", free, { passive: true });
  strip.addEventListener("focusin", hold); strip.addEventListener("focusout", free);
  document.addEventListener("visibilitychange", go);
  new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; go(); }, { threshold: .15 }).observe(strip);
})();
