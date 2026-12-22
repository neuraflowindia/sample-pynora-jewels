/* Pynora store · the size sheet (chunk 28): "Your ring size" or "Your bangle size", one tap.
   window.PynSize:
     ask(id, opener, now) → Promise(size | null): opens the sheet for that piece; her tap gives the size and closes it,
       closing it any other way gives null. now: the size that line of the bag has; it is marked instead of hers, and a
       change there changes only that line (it may be for her sister), unless she has no size of her own yet. PynStore.add() and addAll() call it by themselves when a piece needs a size.
     mm(kind, size) → the inner diameter in millimetres (ring sizes 8 to 18, bangle sizes 2.2 to 2.10)
     sizes(kind) → every size of that kind, smallest first
   - The sizes are drawn as circles in true proportion to each other. Her own size is marked. A pick becomes her size
     (PynStore.setSize), unless she already has one that this piece is not made in: then hers is kept.
   - Opened from inside another sheet (saved, bag) it goes back to that sheet, on the button she tapped.
   - A plain opener works too: <button data-open-sheet="size" data-size-kind="ring"> only sets her size.
   - A line in the bag that still has no size is asked for when she checks out ([data-checkout]). */
(function () {
  "use strict";
  var Store = window.PynStore, Sheets = window.PynSheets, U = window.PynUtil, sheet = document.querySelector('[data-sheet="size"]');
  if (!Store || !Sheets || !U || !sheet) return;
  var MM = { ring: { "8": 15.3, "10": 15.9, "12": 16.5, "14": 17.3, "16": 17.9, "18": 18.5 },
    bangle: { "2.2": 54, "2.4": 57.2, "2.6": 60.3, "2.8": 63.5, "2.10": 66.7 } };
  var ORDER = { ring: ["8", "10", "12", "14", "16", "18"], bangle: ["2.2", "2.4", "2.6", "2.8", "2.10"] };
  function $(s) { return sheet.querySelector(s); }
  var title = $("[data-sheet-title]"), piece = $("[data-size-piece]"), list = $("[data-size-list]"), none = $("[data-size-none]"), ask = $("[data-size-ask]");
  var asking = null; /* { id, kind, opener, from, done } */

  function fill(kind, p, now) {
    var her = now || Store.size(kind), sizes = (p && p.sizes) || ORDER[kind], word = kind === "ring" ? "ring" : "bangle";
    title.textContent = "Your " + word + " size";
    piece.hidden = !p;
    piece.innerHTML = p ? U.thumb(p, 60) + '<span class="pyn-size__name">' + U.esc(p.name) + "</span>" : "";
    list.setAttribute("data-kind", kind);
    list.innerHTML = ORDER[kind].filter(function (s) { return sizes.indexOf(s) !== -1; }).map(function (s) {
      return '<button class="pyn-size__o" type="button" data-size="' + s + '" aria-pressed="' + (s === her) + '" aria-label="Size ' + s + (s === her ? now ? ", chosen" : ", your size" : "") +
        '" style="--mm:' + MM[kind][s] + '"><span>' + s + "</span></button>";
    }).join("");
    none.hidden = !(her && sizes.indexOf(her) === -1);
    none.textContent = none.hidden ? "" : "This piece is not made in " + her + ".";
    sheet.querySelectorAll("[data-size-guide]").forEach(function (a) { a.hidden = a.getAttribute("data-size-guide") !== kind; });
    ask.href = U.waUrl(p ? "Hi Divi, which " + word + " size should I take for the " + p.name + "?\n" + U.pieceLink(p) : "Hi Divi, how do I find my " + word + " size?");
  }

  function settle(size) {
    var a = asking; if (!a) return;
    asking = null;
    if (a.from) { /* back to the sheet she came from */
      Sheets.open(a.from);
      if (a.opener && document.contains(a.opener)) a.opener.focus({ preventScroll: true });
      a.done(size);
    } else if (Sheets.current() === "size") Sheets.close({ then: function () { a.done(size); } });
    else a.done(size);
  }
  function open(id, opener, now) {
    var p = Store.get(id);
    if (!p || !p.sizes) return Promise.resolve(null);
    if (asking) { var old = asking; asking = null; old.done(null); }
    return new Promise(function (done) {
      var from = Sheets.current();
      asking = { id: id, kind: p.sizeOf, opener: opener || document.activeElement, from: from && from !== "size" ? from : null, now: now || null, done: done };
      fill(p.sizeOf, p, now);
      Sheets.open("size", asking.opener);
    });
  }

  list.addEventListener("click", function (e) {
    var b = e.target.closest("[data-size]"); if (!b) return;
    var size = b.getAttribute("data-size"), kind = list.getAttribute("data-kind"), her = Store.size(kind);
    Array.prototype.forEach.call(list.children, function (c) { c.setAttribute("aria-pressed", String(c === b)); });
    var made = asking ? Store.get(asking.id).sizes : null;
    if (!her || !made || (!asking.now && made.indexOf(her) !== -1)) Store.setSize(kind, size);
    if (asking) settle(size); else Sheets.close();
  });
  list.addEventListener("keydown", function (e) {
    var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!step) return;
    var all = Array.prototype.slice.call(list.children), i = all.indexOf(document.activeElement); if (i === -1) return;
    e.preventDefault(); all[(i + step + all.length) % all.length].focus();
  });
  /* the cross and Escape, when it came from another sheet: back to that sheet */
  sheet.addEventListener("click", function (e) {
    if (asking && asking.from && e.target.closest("[data-close-sheet]")) { e.preventDefault(); e.stopPropagation(); settle(null); }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && asking && asking.from && Sheets.current() === "size") { e.preventDefault(); e.stopPropagation(); settle(null); }
  }, true);
  document.addEventListener("pyn:sheet", function (e) {
    if (e.detail.name !== "size") return;
    if (e.detail.open && !asking) { var o = e.detail.opener; fill((o && o.getAttribute && o.getAttribute("data-size-kind")) === "bangle" ? "bangle" : "ring", null); }
    if (!e.detail.open && asking) { var a = asking; asking = null; a.done(null); }
  });

  /* Checking out: a line without its size asks for it first */
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-checkout]"); if (!b) return;
    var l = Store.bag().filter(function (x) { return Store.get(x.id).sizes && !x.size; })[0]; if (!l) return;
    e.preventDefault(); e.stopPropagation();
    open(l.id, b).then(function (size) { if (size) Store.change(l.key, { size: size }); });
  }, true);

  window.PynSize = { ask: open, mm: function (kind, size) { return (MM[kind] || {})[size] || null; }, sizes: function (kind) { return (ORDER[kind] || []).slice(); } };
})();
