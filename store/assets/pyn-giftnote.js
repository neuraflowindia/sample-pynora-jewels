/* Pynora store · the gift note in the bag (chunk 23 §8, timeline G; v2 fixes S4, S6).
   One note per order, kept with the bag through PynStore.note() / setNote() at every key she types, so a link, Checkout
   or closing the page never loses it. "Add a gift note" opens the envelope:
   the row grows, the flap opens, the card rises (all in CSS, pyn-sheets.css); the field is focused inside the tap so a
   phone opens its keyboard. "Tuck it in" slides the card back, closes the flap and presses the wax seal; the row then
   shows "Gift note", the first words and "Edit". An empty note tucked in removes it.
   On phones, while the field is focused, the bag's footer (Subtotal, Checkout) stays in view as one slimmer row and the
   sheet follows the visible part of the screen (visualViewport), so the field stays above the keyboard.
   The product page (chunk 25) calls PynGiftNote.open() after opening the bag, so it uses this same envelope. */
(function () {
  "use strict";
  var Store = window.PynStore, gift = document.querySelector("[data-giftnote]");
  if (!Store || !gift) return;
  var field = gift.querySelector("[data-gift-field]"), count = gift.querySelector("[data-gift-count]");
  var words = gift.querySelector("[data-gift-words]"), tuck = gift.querySelector("[data-gift-tuck]");
  var add = gift.querySelector(".pyn-gift__add"), edit = gift.querySelector(".pyn-gift__edit");
  var sheet = null, body = null; /* the bag sheet it is in; on the bag page it sits in the page itself (place) */
  function place() { sheet = gift.closest(".pyn-sheet"); body = gift.closest(".pyn-sheet__body"); }
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)"), phone = window.matchMedia("(max-width: 899px)");
  var vv = window.visualViewport, typing = false, glintTimer = 0;

  function show() {
    var n = Store.note();
    gift.classList.toggle("has-note", !!n);
    gift.classList.toggle("is-sealed", !!n);
    words.textContent = n;
  }
  function setCount() {
    var n = field.value.length;
    count.textContent = n + " / " + Store.noteMax;
    if (n > 0) count.hidden = false;
  }
  function expanded(v) { [add, edit].forEach(function (b) { if (b) b.setAttribute("aria-expanded", v ? "true" : "false"); }); }
  function still(fn) {
    gift.classList.add("is-still"); fn(); void gift.offsetWidth;
    requestAnimationFrame(function () { gift.classList.remove("is-still"); });
  }

  function open() {
    if (gift.classList.contains("is-open") || gift.hidden) return;
    field.value = Store.note();
    count.hidden = field.value.length === 0; setCount();
    clearTimeout(glintTimer); gift.classList.remove("is-glinting", "is-tucking");
    var go = function () { gift.classList.add("is-open"); };
    if (reduce.matches) still(go); else go();
    expanded(true);
    field.focus({ preventScroll: true });
    clear(); setTimeout(clear, 330); setTimeout(clear, 760); /* again when the row has grown to its height, on a slow phone too */
  }
  /* the whole envelope and "Tuck it in" stand clear of what is fixed below them: the sheet's foot, the bag page's bar */
  function clear() {
    place();
    if (!gift.classList.contains("is-open")) return;
    var r = gift.getBoundingClientRect(), h = parseFloat(getComputedStyle(gift).getPropertyValue("--gift-h")) || 360, over;
    if (body) { over = r.top + h - body.getBoundingClientRect().bottom + 12; if (over > 0) smoothScroll(body, body.scrollTop + over); return; }
    var bar = phone.matches && document.querySelector("[data-bp-bar]"), foot = bar ? bar.offsetHeight : 0;
    over = r.top + h - (vv ? vv.height + vv.offsetTop : window.innerHeight) + foot + 14;
    if (over > 0) smoothScroll(window, window.scrollY + Math.min(over, Math.max(0, r.top - 72)));
  }
  function smoothScroll(el, to) {
    if (!el.scrollTo) { el.scrollTop = to; return; }
    el.scrollTo({ top: to, behavior: reduce.matches ? "auto" : "smooth" });
  }
  function close(opts) {
    opts = opts || {};
    if (!gift.classList.contains("is-open")) return;
    var text = field.value.trim();
    Store.setNote(text);
    var go = function () {
      gift.classList.toggle("has-note", !!text);
      words.textContent = Store.note();
      gift.classList.toggle("is-sealed", !!text);
      gift.classList.remove("is-open");
      if (!opts.quiet && !reduce.matches) {
        gift.classList.add("is-tucking");
        if (text) gift.classList.add("is-glinting");
        glintTimer = setTimeout(function () { gift.classList.remove("is-glinting", "is-tucking"); }, 1400);
      }
    };
    if (opts.quiet || reduce.matches) still(go); else go();
    expanded(false);
    stopTyping();
    if (opts.focus !== false) { var to = text ? edit : add; if (to) to.focus({ preventScroll: true }); }
  }

  gift.addEventListener("click", function (e) {
    if (e.target.closest("[data-gift-open]")) { e.preventDefault(); open(); return; }
    if (e.target.closest("[data-gift-tuck]")) { e.preventDefault(); close(); }
  });
  field.addEventListener("input", function () { setCount(); Store.setNote(field.value); });
  field.addEventListener("keydown", function (e) {
    if (e.key === "Escape" || (e.key === "Enter" && (e.metaKey || e.ctrlKey))) { e.preventDefault(); e.stopPropagation(); close(); }
  });

  /* ---------- Phones: keep the field above the keyboard ---------- */
  function fit() {
    if (!typing || !sheet) return;
    if (vv) { sheet.style.top = vv.offsetTop + "px"; sheet.style.height = vv.height + "px"; sheet.style.bottom = "auto"; }
    if (!body || !tuck) return;
    var b = body.getBoundingClientRect(), t = tuck.getBoundingClientRect(), f = field.getBoundingClientRect();
    var below = t.bottom - (b.bottom - 12);
    if (below > 0) body.scrollTop += Math.min(below, Math.max(0, f.top - b.top - 12));
  }
  function startTyping() {
    place();
    if (!phone.matches || !sheet || typing) return;
    typing = true; sheet.classList.add("is-typing");
    if (vv) { vv.addEventListener("resize", fit); vv.addEventListener("scroll", fit); }
    fit(); setTimeout(fit, 320);
  }
  function stopTyping() {
    if (!typing) return;
    typing = false;
    if (sheet) { sheet.classList.remove("is-typing"); sheet.style.top = ""; sheet.style.height = ""; sheet.style.bottom = ""; }
    if (vv) { vv.removeEventListener("resize", fit); vv.removeEventListener("scroll", fit); }
  }
  field.addEventListener("focus", startTyping);
  field.addEventListener("blur", function () {
    setTimeout(function () { if (document.activeElement !== field) stopTyping(); }, 160);
  });

  /* The bag closes with the note open: keep the words, close the envelope without a show */
  document.addEventListener("pyn:sheet", function (e) {
    if (!e.detail.open && e.detail.name === "bag") close({ quiet: true, focus: false });
  });
  Store.on("note", function () { if (!gift.classList.contains("is-open")) show(); });
  Store.on("bag", function () { if (!Store.bag().length) close({ quiet: true, focus: false }); });

  show();
  window.PynGiftNote = { open: open, close: close };
})();
