/* Pynora store · the header's "Collections" list (chunk 23c §5.11, §17 row 24).
   A disclosure: the button carries aria-expanded; the list is a plain list of links (no menu roles, so screen readers
   and the keyboard treat it as ordinary links).
   - Click, tap, Enter or Space toggles it; the down arrow on the button opens it and moves to the first collection;
     the arrows move between its links; Home and End jump to the ends.
   - With a mouse it also opens on hover (after 80 ms) and closes 240 ms after the pointer leaves both the word and the list.
   - Escape closes it and returns to the button; a click or tap outside, Tab leaving it, choosing a collection, a sheet
     opening or the window becoming a phone layout close it. */
(function () {
  "use strict";
  var more = document.querySelector("[data-hdr-more]");
  if (!more) return;
  var btn = more.querySelector("[data-hdr-more-btn]"), drop = more.querySelector("[data-hdr-drop]");
  if (!btn || !drop) return;
  var links = Array.prototype.slice.call(drop.querySelectorAll("a"));
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  var tOpen = 0, tClose = 0, hoverAt = 0;

  function isOpen() { return more.classList.contains("is-open"); }
  function set(open, focusBtn) {
    clearTimeout(tOpen); clearTimeout(tClose);
    if (open === isOpen()) return;
    more.classList.toggle("is-open", open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    if (!open && focusBtn) btn.focus();
  }

  btn.addEventListener("click", function () {
    if (isOpen() && Date.now() - hoverAt < 600) return;      /* a click right after the hover opened it keeps it open */
    set(!isOpen());
  });
  btn.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); set(true); links[0].focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); set(true); links[links.length - 1].focus(); }
  });
  drop.addEventListener("keydown", function (e) {
    var i = links.indexOf(document.activeElement);
    if (i < 0) return;
    var n = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: links.length - 1 }[e.key];
    if (n === undefined) return;
    e.preventDefault();
    links[(n + links.length) % links.length].focus();
  });
  more.addEventListener("keydown", function (e) {
    if ((e.key === "Escape" || e.key === "Esc") && isOpen()) { e.preventDefault(); e.stopPropagation(); set(false, true); }
  });
  more.addEventListener("focusout", function (e) { if (!more.contains(e.relatedTarget)) set(false); });
  links.forEach(function (a) { a.addEventListener("click", function () { set(false); }); });

  /* with a mouse: open on hover, close a moment after leaving */
  more.addEventListener("pointerenter", function (e) {
    if (e.pointerType !== "mouse" || !fine.matches) return;
    clearTimeout(tClose); if (!isOpen()) tOpen = setTimeout(function () { set(true); hoverAt = Date.now(); }, 80);
  });
  more.addEventListener("pointerleave", function (e) {
    if (e.pointerType !== "mouse" || !fine.matches) return;
    clearTimeout(tOpen); if (isOpen()) tClose = setTimeout(function () { set(false); }, 240);
  });

  document.addEventListener("pointerdown", function (e) { if (isOpen() && !more.contains(e.target)) set(false); });
  document.addEventListener("pyn:sheet", function (e) { if (e.detail && e.detail.open) set(false); });
  window.addEventListener("resize", function () { if (window.innerWidth < 900) set(false); });
})();

/* Pynora store · the header's ribbon and chain (session 29, 15 Dec 2026).
   - The sweep of light along the gold chain runs only while the tab is visible and never under reduced motion.
   - On a phone the ribbon shows one fact at a time, the next every 3 s, only while the ribbon is on screen (the page at
     its top), the tab visible, nothing in the ribbon focused, and never under reduced motion (then the first fact stays). */
(function () {
  "use strict";
  var hdr = document.querySelector(".pyn-hdr");
  if (!hdr) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var phone = window.matchMedia("(max-width: 899px)");
  var list = hdr.querySelector("[data-hdr-notes]");
  var notes = list ? Array.prototype.slice.call(list.children) : [];
  var i = 0, timer = 0;

  function shine() { hdr.classList.toggle("is-shining", !reduce.matches && !document.hidden); }

  /* a line that is not showing (phones show one at a time) is not reached with the Tab key either */
  function hide(li, away) { li.setAttribute("aria-hidden", away ? "true" : "false"); Array.prototype.forEach.call(li.querySelectorAll("a, button"), function (b) { b.tabIndex = away ? -1 : 0; }); }
  function show(n) {
    notes.forEach(function (li, k) {
      li.classList.toggle("is-on", k === n);
      li.classList.toggle("is-off", k === i && k !== n);
      hide(li, phone.matches && k !== n);
    });
    i = n;
  }
  function canRun() {
    return notes.length > 1 && phone.matches && !reduce.matches && !document.hidden &&
      !hdr.classList.contains("is-scrolled") && !list.contains(document.activeElement);
  }
  function tick() { if (canRun()) show((i + 1) % notes.length); }
  function update() {
    clearInterval(timer); timer = 0;
    if (!phone.matches) { notes.forEach(function (li) { li.classList.remove("is-off"); hide(li, false); }); }
    else show(i);
    if (canRun()) timer = setInterval(tick, 3000);
    shine();
  }
  /* the menu balanced round the logo: the right-hand words start as far from the logo as the left-hand words end */
  var leftNav = hdr.querySelector(".pyn-hdr__left .pyn-hdr__nav"), rightNav = hdr.querySelector(".pyn-hdr__right .pyn-hdr__nav");
  var logo = hdr.querySelector(".pyn-hdr__logo"), inner = hdr.querySelector(".pyn-hdr__in");   /* the link, not the image: the image scales once scrolled */
  function balance() {
    if (!leftNav || !rightNav || !logo || phone.matches) return;
    inner.style.setProperty("--hdr-rnav", "0px"); /* measured afresh, whatever the last width gave */
    var lb = leftNav.getBoundingClientRect(), gb = logo.getBoundingClientRect();
    var lastL = leftNav.querySelector(".pyn-hdr__links > li:last-child .pyn-hdr__link");
    var lEnd = lastL ? lastL.getBoundingClientRect().right : lb.right;
    var cell = rightNav.parentElement.getBoundingClientRect();
    var want = (gb.left - lEnd) - (cell.left - gb.right);
    var line = rightNav.parentElement.querySelector(".pyn-hdr__divider"); /* never further than the room there is before the three signs */
    if (line) want = Math.min(want, line.getBoundingClientRect().left - rightNav.getBoundingClientRect().right - 8);
    inner.style.setProperty("--hdr-rnav", Math.max(0, Math.round(want)) + "px");
  }
  window.addEventListener("resize", balance);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(balance);
  window.addEventListener("load", balance);
  balance();
  [reduce, phone].forEach(function (m) { if (m.addEventListener) m.addEventListener("change", update); });
  document.addEventListener("visibilitychange", update);
  if (list) { list.addEventListener("focusin", update); list.addEventListener("focusout", function () { setTimeout(update, 0); }); }
  var was = null;
  window.addEventListener("scroll", function () {
    var s = window.scrollY > 8; if (s !== was) { was = s; setTimeout(update, 0); }
  }, { passive: true });
  update();
})();
