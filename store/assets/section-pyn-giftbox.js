/* Section · the box and her note (Gifts, chunk 28 B8): she writes on the card itself; "Put this note in my order" keeps it
   with the bag (PynStore.setNote, one note an order) and the card slides down into the open box. Nothing is kept unasked.
   An empty card shows a pencil and a waiting cursor; three ready lines, for the person chosen above, fill it with one tap;
   the button always answers: with nothing written yet it puts her cursor on the card. */
(function () {
  "use strict";
  var sec = document.querySelector("[data-giftbox]"), Store = window.PynStore; if (!sec || !Store) return;
  var field = sec.querySelector("[data-note-field]"), keep = sec.querySelector("[data-note-keep]"), kept = sec.querySelector("[data-note-kept]"), count = sec.querySelector("[data-note-count]");
  var card = sec.querySelector(".pyn-giftbox__card"), ready = sec.querySelector("[data-note-ready]"), LINES = JSON.parse(sec.getAttribute("data-lines")), lines = Array.prototype.slice.call(sec.querySelectorAll("[data-note-line]"));
  field.maxLength = Store.noteMax;
  function sync() { var on = !!Store.note(); if (document.activeElement !== field) field.value = Store.note(); sec.classList.toggle("is-kept", on); kept.hidden = !on; keep.hidden = on; ready.hidden = on; field.readOnly = on; size(); }
  function size() { var n = field.value.length; count.textContent = n ? n + " / " + Store.noteMax : ""; field.classList.toggle("is-long", n > 75); middle();
    lines.forEach(function (b) { b.setAttribute("aria-pressed", b.textContent === field.value ? "true" : "false"); }); }
  /* her words stand in the middle of the card, however many lines they take */
  function middle() { field.style.paddingTop = "0px"; var h = field.clientHeight; field.style.height = "0px"; var t = field.scrollHeight; field.style.height = ""; field.style.paddingTop = Math.max(0, Math.floor((h - t) / 2)) + "px"; }
  field.addEventListener("input", size);
  function write() { field.focus({ preventScroll: true }); var r = card.getBoundingClientRect(); if (r.top < 70 || r.bottom > window.innerHeight) card.scrollIntoView({ block: "center" }); }
  ready.addEventListener("click", function (e) {
    var b = e.target.closest("[data-note-line]"); if (!b) return;
    field.value = b.textContent; size(); card.classList.remove("is-written"); void card.offsetWidth; card.classList.add("is-written");
  });
  document.addEventListener("pyn:gift-who", function (e) { (LINES[e.detail.who] || []).forEach(function (t, i) { lines[i].textContent = t; }); size(); });
  window.addEventListener("resize", middle); if (document.fonts && document.fonts.ready) document.fonts.ready.then(middle);
  keep.addEventListener("click", function () { if (!field.value.trim()) { write(); return; } field.blur(); Store.setNote(field.value); sync(); sec.querySelector("[data-note-change]").focus({ preventScroll: true }); });
  sec.querySelector("[data-note-change]").addEventListener("click", function () { var t = field.value; Store.setNote(""); field.value = t; size(); write(); });
  Store.on("note", sync); sync();
  if (window.PynAmbient && window.PynAmbient.register) window.PynAmbient.register(sec, {}); /* the waiting cursor blinks only in view */
})();
