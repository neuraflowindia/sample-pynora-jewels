/* Pynora store · the product page, the part each kind of piece needs (chunk 28 J), in the buy box:
   - Sizes (rings, bangles): her known size (PynStore.size) is chosen already; a pick shows its inner width, becomes her
     size everywhere (setSize) and goes into the bag with the piece. No size chosen: Add to bag opens the size sheet.
     "Find my size" opens the size sheet over the page; its way on to the full size finder (the rings' or the bangles' page)
     carries ?for=<this piece>, so that page can bring her back, and the size she found is chosen when she is back.
   - The gift card: the amount she picks is the price on the page and in the bars; "To" and "Your words" travel with it.
     The card she has put in her bag stays the one on this page (after a reload too): another amount or other words turn the
     button into "Save the change", and "Add another card" clears the page for a second one.
   - "Will it reach me in time?": one line that opens the form, in place on phones, above the line on laptops (there it
     closes with Escape or a click outside too); once she has answered, the line says the day.
   - "Send to Mummy": the phone's own share sheet where there is one, else WhatsApp, where she picks who.
   window.PynPiece.choice() → { size } or { amount, note }: what Add to bag puts in (section-pyn-piece-opening.js);
   changes() → true while the page differs from her card in the bag · save() puts the change into that card. */
(function () {
  "use strict";
  var sec = document.querySelector('[data-section="pyn-piece-opening"]'), Store = window.PynStore;
  if (!sec) return;
  var id = sec.getAttribute("data-piece"), doc = document, picked = { size: "", amount: 0 };
  function $(s) { return sec.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(sec.querySelectorAll(s)); }
  function changed() { sec.dispatchEvent(new CustomEvent("pyn-choice")); }

  /* ---------- Her size ---------- */
  var part = $('[data-pp-kind="size"]');
  if (part && Store) {
    var kind = part.getAttribute("data-size-kind"), chips = $$("[data-pp-size]"), line = $("[data-pp-size-line]"), rest = line.getAttribute("data-rest");
    var has = function (v) { return chips.some(function (c) { return c.getAttribute("data-pp-size") === v; }); };
    var mark = function (v) {
      picked.size = v;
      chips.forEach(function (c) {
        var on = c.getAttribute("data-pp-size") === v; c.setAttribute("aria-pressed", String(on));
        if (on) line.textContent = c.getAttribute("data-mm") + " mm across, inside. " + rest;
      });
      if (!v) line.textContent = rest;
      changed();
    };
    var finder = function (href) { return href.split(/[?#]/)[0] + "?for=" + encodeURIComponent(id) + "#size"; };
    chips.forEach(function (c) { c.addEventListener("click", function () { var v = c.getAttribute("data-pp-size"); mark(v); Store.setSize(kind, v); }); });
    var hers = function () {
      var v = Store.size(kind) || "";
      if (has(v)) { if (v !== picked.size) mark(v); }
      else if (v && !picked.size) line.textContent = "Your size is " + v + "; this one is not made in it. " + rest;
    };
    Store.on("size", hers); hers();
    // back from the size finder with the browser's Back: the page is as she left it, so read her size again
    window.addEventListener("pageshow", function (e) { if (e.persisted) window.dispatchEvent(new StorageEvent("storage", { key: "pyn.sizes.v1" })); });
    var find = $(".pyn-ppf__find"), guide = doc.querySelector('[data-size-guide="' + kind + '"]');
    if (guide) guide.setAttribute("href", finder(guide.getAttribute("href")));
    if (find) {
      find.setAttribute("href", finder(find.getAttribute("href")));
      if (window.PynSize) find.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault(); window.PynSize.ask(id, find).then(function (v) { if (v && v !== picked.size) mark(v); });
      });
    }
  }

  /* ---------- The gift card ---------- */
  var card = $('[data-pp-kind="card"]');
  if (card && Store) {
    var amounts = $$("[data-pp-amount]"), to = $("[data-pp-to]"), words = $("[data-pp-note]");
    var pay = function (n) {
      picked.amount = n;
      amounts.forEach(function (b) { b.setAttribute("aria-pressed", String(+b.getAttribute("data-pp-amount") === n)); });
      Array.prototype.forEach.call(doc.querySelectorAll(".pyn-pp__price .pyn-price, .pyn-pp-bar__price .pyn-price"), function (p) { p.textContent = Store.price(n); });
      changed();
    };
    amounts.forEach(function (b) { b.addEventListener("click", function () { pay(+b.getAttribute("data-pp-amount")); }); if (b.getAttribute("aria-pressed") === "true") picked.amount = +b.getAttribute("data-pp-amount"); });
    [to, words].forEach(function (f) { f.addEventListener("input", changed); });
    /* her card in the bag, and this page showing it */
    var mine = "", place = -1, many = 0, another = $("[data-pp-another]");
    var cards = function () { return Store.bag().filter(function (l) { return l.id === id; }); };
    var show = function (l) {
      var m = /^For ([^:]{1,40}?): ([\s\S]+)$/.exec(l.note) || /^For ((?:\S+ ?){1,3})$/.exec(l.note);
      mine = l.key; to.value = m ? m[1].trim() : ""; words.value = m ? m[2] || "" : l.note;
      pay(l.amount || picked.amount);
    };
    var sync = function () {
      var all = cards();
      if (mine && !all.some(function (l) { return l.key === mine; })) { /* changed in the bag: shown as it is there; or taken out */
        mine = ""; if (all.length === many && all[place]) show(all[place]);
      }
      if (!mine) { var same = all.filter(function (l) { return l.amount === picked.amount && l.note === cardNote(); })[0]; if (same) mine = same.key; }
      another.hidden = !mine; many = all.length; place = all.map(function (l) { return l.key; }).indexOf(mine);
    };
    another.addEventListener("click", function () { mine = ""; to.value = words.value = ""; another.hidden = true; changed(); to.focus(); });
    var last = cards().pop(); if (last) { show(last); sync(); }
    Store.on("bag", function () { sync(); changed(); });
    var differs = function () { return !!mine && !cards().some(function (l) { return l.key === mine && l.amount === picked.amount && l.note === cardNote(); }); };
    var save = function () { var old = mine; mine = ""; mine = Store.change(old, { amount: picked.amount, note: cardNote() }) || ""; sync(); changed(); };
  }
  function cardNote() {
    var who = to.value.trim(), say = words.value.trim().replace(/\s+/g, " ");
    return (who ? "For " + who + (say ? ": " : "") : "") + say;
  }
  window.PynPiece = { choice: function () { return card ? { amount: picked.amount, note: cardNote() } : picked.size ? { size: picked.size } : {}; }, changes: function () { return !!(card && Store && differs()); }, save: function () { save(); } };
  changed();

  /* ---------- Will it reach me in time? ---------- */
  var when = $("[data-pp-when]"), box = $("[data-pp-arrives]"), foot = $("[data-pp-foot]"), label = $("[data-pp-when-label]"), ship = $("[data-pp-ship]"), A = window.PynArrives;
  var laptop = window.matchMedia("(min-width: 900px)"), asks = label ? label.textContent : "", home = ship ? ship.textContent : "";
  function open(on, back) {
    if (!when) return;
    when.setAttribute("aria-expanded", String(on)); foot.classList.toggle("is-open", on);
    says();
    if (on) { var f = box.querySelector("label:not([hidden]) :is(input, select)"); if (f && (laptop.matches || !f.value)) f.focus({ preventScroll: laptop.matches }); }
    else if (back) when.focus({ preventScroll: true });
  }
  /* once she has said where, the line says the day (open on a phone, the form right under it does); abroad, what the post costs
     (while the form stands open above it on a laptop, the form says that, so this line says when it leaves) */
  function says() {
    var l = A && A.line ? A.line(id) : "", far = A && A.place && A.place().abroad;
    label.textContent = l && (laptop.matches || when.getAttribute("aria-expanded") !== "true") ? l : asks;
    if (ship) ship.textContent = !far ? home : when.getAttribute("aria-expanded") !== "true" ? "Divi tells you the delivery cost before you pay."
      : /once it is made/.test(home) ? "It leaves Karnal once it is made." : home.split(",")[0].replace(/\.$/, "") + ".";
  }
  if (when && box && A) {
    foot.classList.add("has-form"); when.hidden = false;
    when.addEventListener("click", function () { open(when.getAttribute("aria-expanded") !== "true", true); });
    doc.addEventListener("pyn:arrives", says);
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && laptop.matches && when.getAttribute("aria-expanded") === "true") open(false, true); });
    doc.addEventListener("pointerdown", function (e) { if (laptop.matches && when.getAttribute("aria-expanded") === "true" && !foot.contains(e.target)) open(false); });
    if (laptop.addEventListener) laptop.addEventListener("change", function () { open(false); });
    says();
  }

  /* ---------- Send to Mummy ---------- */
  var share = $("[data-pp-share]");
  if (share && navigator.share) share.addEventListener("click", function (e) {
    e.preventDefault();
    navigator.share({ title: doc.title, text: share.getAttribute("data-share-text"), url: location.href.split(/[?#]/)[0] }).catch(function () { /* she closed it */ });
  });
})();
