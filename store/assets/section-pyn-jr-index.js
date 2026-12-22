/* Pynora store · journal.html (chunk 28 G). Laptops: the question under the pointer or the keyboard calls its scroll: the
   one that hangs rolls up, the new one unrolls, and the flower on the dori moves to it. Until she touches the list the
   questions take turns every 4.6 s, only while on screen and on a visible tab, never under reduced motion. Phones: a tap
   opens the question in place; "Read the whole answer" goes to its page. */
(function () {
  "use strict";
  var sec = document.querySelector("[data-jrx]"); if (!sec) return;
  var box = sec.querySelector(".pyn-jrx__in"), list = sec.querySelector("[data-jrx-list]"), rail = sec.querySelector(".pyn-jrx__rail");
  var rows = [].slice.call(sec.querySelectorAll("[data-jrx-row]")), bead = sec.querySelector("[data-jrx-bead]");
  var wide = window.matchMedia("(min-width: 900px)"), reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var want = 0, shown = 0, busy = false, touched = false, inView = false, turn = 0;

  function place() {
    if (!wide.matches) { box.style.cssText = ""; return; }
    var l = list.offsetTop, last = rows[rows.length - 1], vh = window.innerHeight;
    // the scroll is as long as what it carries: the whole picture, two pieces and the way in
    var h = 0; rows.forEach(function (r) { h = Math.max(h, r.querySelector(".pyn-jrx__silk").offsetHeight); });
    box.style.setProperty("--sh", h + "px"); box.style.setProperty("--st", "50px");
    rail.style.setProperty("--r0", l + "px"); rail.style.setProperty("--rh", last.offsetTop + last.offsetHeight - l + "px");
    beadTo(want); follow();
  }
  function beadTo(i) { var hh = rows[i].querySelector(".pyn-jrx__h"), b = box.getBoundingClientRect(), r = hh.getBoundingClientRect(); bead.style.setProperty("--by", Math.round(r.top - b.top + parseFloat(getComputedStyle(hh).lineHeight) / 2 - 17) + "px"); }
  /* on a window too short for the whole list the scroll keeps her company down the page */
  function follow() {
    if (!wide.matches) return;
    var h = parseFloat(box.style.getPropertyValue("--sh")), room = box.offsetHeight - h - 90, over = 64 + 58 - box.getBoundingClientRect().top;
    box.style.setProperty("--st", 50 + Math.max(0, Math.min(room, over - 50)) + "px");
  }
  function mark(i) { rows.forEach(function (r, k) { r.classList.toggle("is-on", k === i); }); beadTo(i); }
  function reveal(i) { rows.forEach(function (r, k) { r.classList.toggle("is-shown", k === i); }); shown = i; }
  function go(i) {
    if (i === want && (busy || shown === i)) return;
    want = i; mark(i);
    if (reduce.matches) { reveal(i); return; }
    if (busy) return;
    busy = true; box.classList.add("is-rolling"); box.style.setProperty("--u", "0.02");
    setTimeout(function () { reveal(want); box.classList.remove("is-rolling"); box.style.setProperty("--u", "1");
      var at = want; setTimeout(function () { busy = false; if (want !== at) { var w = want; want = -1; go(w); } }, 420); }, 310);
  }
  var calm = 0;
  rows.forEach(function (r, i) {
    var q = r.querySelector("[data-jrx-q]");
    r.addEventListener("pointerenter", function (e) { if (wide.matches && e.pointerType === "mouse") { touched = true; clearTimeout(calm); calm = setTimeout(function () { go(i); }, 70); } });
    q.addEventListener("focus", function () { if (wide.matches && q.matches(":focus-visible")) { touched = true; go(i); } });
    q.addEventListener("click", function (e) {
      if (wide.matches) return;
      e.preventDefault(); toggle(r, !r.classList.contains("is-open"));
    });
    q.addEventListener("keydown", function (e) { if (!wide.matches && e.key === " ") { e.preventDefault(); q.click(); } });
  });
  function toggle(r, on) { r.classList.toggle("is-open", on); r.querySelector("[data-jrx-q]").setAttribute("aria-expanded", String(on)); }
  function roles() {
    rows.forEach(function (r) { var q = r.querySelector("[data-jrx-q]"), s = r.querySelector("[data-jrx-scroll]");
      if (wide.matches) { q.removeAttribute("role"); q.removeAttribute("aria-expanded"); q.removeAttribute("aria-controls"); }
      else { q.setAttribute("role", "button"); q.setAttribute("aria-controls", s.id); q.setAttribute("aria-expanded", String(r.classList.contains("is-open"))); } });
  }
  function next() { clearInterval(turn); if (reduce.matches) return; turn = setInterval(function () { if (!touched && inView && wide.matches && !document.hidden && !document.documentElement.classList.contains("is-locked")) go((want + 1) % rows.length); }, 4600); }
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { es.forEach(function (x) { inView = x.isIntersecting; }); }, { threshold: .3 }).observe(sec);
  reveal(0); toggle(rows[0], true); roles(); place(); next();
  if (!reduce.matches && wide.matches) { box.classList.add("is-rolling"); box.style.setProperty("--u", "0.02"); requestAnimationFrame(function () { requestAnimationFrame(function () { box.classList.remove("is-rolling"); box.style.setProperty("--u", "1"); }); }); }
  window.addEventListener("resize", place); window.addEventListener("scroll", follow, { passive: true });
  wide.addEventListener("change", function () { roles(); place(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
})();
