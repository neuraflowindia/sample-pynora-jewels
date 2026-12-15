/* Pynora store · the header's "Collections" list (chunk 23c §5.11, §17 row 24).
   A disclosure: the button carries aria-expanded; the list is a plain list of links (no menu roles, so screen readers
   and the keyboard treat it as ordinary links).
   - Click, tap, Enter or Space toggles it; the down arrow on the button opens it and moves to the first collection;
     the up and down arrows move between the three; Home and End jump to the ends.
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
    var n = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: links.length - 1 }[e.key];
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
