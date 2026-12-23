/* Pynora store · the size sheet (chunk 28): "Your ring size" or "Your bangle size", one tap.
   window.PynSize:
     ask(id, opener, now) → Promise(size | null): opens the sheet for that piece; her tap gives the size and closes it,
       closing it any other way gives null. now: the size that line of the bag has; it is marked instead of hers, and a
       change there changes only that line (it may be for her sister), unless she has no size of her own yet. PynStore.add() and addAll() call it by themselves when a piece needs a size.
     chooser(piece, box, { picks, name, on }) → for a piece with choices of its own (piece.options: colour, size, finish):
       wires the chips [data-opt="place"][data-val] inside box, on the piece's page and in this sheet alike. It starts at
       picks, or at the choice of that name, or at the first she can have, with her own size where that fits; a size she
       did not pick is never picked for her. A chip that does not go with the rest is marked and still works: the rest
       gives way (a size is then asked for again); one that has sold altogether is struck through. on(now) after every
       tap; now() → { picks, combo (null until all is chosen), price (HTML), note, missing (the place still open, or -1) }
     mm(kind, size) → the inner diameter in millimetres (ring sizes 8 to 18, bangle sizes 2.2 to 2.10)
     sizes(kind) → every size of that kind, smallest first
   - Several choices end with the button "Add to bag · ₹2,450" ("Save" for a line of the bag); one choice is one tap.
     document hears "pyn:picked" { id, size } after a pick, so the piece's page can follow.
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
  var rows = null, take = null, pick = null; /* the chips and the button of a piece with choices of its own */
  var asking = null; /* { id, kind, opener, from, done } */

  function head(p, size, cost) {
    piece.hidden = !p;
    piece.innerHTML = p ? U.thumb(p, 60, size && { size: size }) + '<span class="pyn-size__name">' + U.esc(p.name) + (cost ? '<span class="pyn-price">' + cost + "</span>" : "") + "</span>" : "";
  }
  function fill(kind, p, now) {
    var her = now || Store.size(kind), sizes = (p && p.sizes) || ORDER[kind], word = kind === "ring" ? "ring" : "bangle";
    title.textContent = "Your " + word + " size"; list.hidden = false; if (rows) rows.hidden = take.hidden = true;
    head(p, "", p && p.combos ? Store.cost(p) : "");
    list.setAttribute("data-kind", kind);
    /* the sizes of the chart as circles, then whatever else the piece comes in ("7\"", "Free size") in its own words */
    list.innerHTML = ORDER[kind].filter(function (s) { return sizes.indexOf(s) !== -1; }).concat(sizes.filter(function (s) { return ORDER[kind].indexOf(s) === -1; })).map(function (s) {
      var mm = MM[kind][s], own = U.esc(s);
      return '<button class="pyn-size__o' + (mm ? "" : " is-word") + '" type="button" data-size="' + own + '" aria-pressed="' + (s === her) + '" aria-label="' + U.esc(Store.says(p, s) || "Size " + s) + (s === her ? now ? ", chosen" : ", your size" : "") +
        '"' + (mm ? ' style="--mm:' + mm + '"' : "") + "><span>" + own + "</span></button>";
    }).join("");
    none.hidden = !(her && sizes.indexOf(her) === -1);
    none.textContent = none.hidden ? "" : p.gone && p.gone.indexOf(her) !== -1 ? "Size " + her + " has sold." : "This piece is not made in " + her + ".";
    sheet.querySelectorAll("[data-size-guide]").forEach(function (a) { a.hidden = a.getAttribute("data-size-guide") !== kind; });
    ask.href = U.waUrl(p ? "Hi Divi, which " + word + " size should I take for the " + p.name + "?\n" + U.pieceLink(p) : "Hi Divi, how do I find my " + word + " size?");
  }

  /* ---------- Choices of its own: colour, size, finish ---------- */
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  function join(a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }
  function chooser(p, box, o) {
    var opts = p.options, there = p.combos.filter(function (c) { return c.on; }), note = "", picks;
    var chips = Array.prototype.slice.call(box.querySelectorAll("[data-opt]"));
    function named(name) { return there.filter(function (c) { return c.name === name; })[0]; }
    function goes(c, but, set) { return (set || picks).every(function (v, i) { return i === but || !v || c.values[i] === v; }); }
    function start() {
      var first = named(o.name); if (first) return first.values.slice();
      first = there.filter(function (c) { return c.id === p.variant; })[0] || there[0];
      var set = opts.map(function (x, i) { return first && (!x.size || uniq(p.combos.map(function (c) { return c.values[i]; })).length === 1) ? first.values[i] : ""; });
      opts.forEach(function (x, i) { var z = x.of && !set[i] && Store.size(x.of), with_ = set.slice(); with_[i] = z; if (z && there.some(function (c) { return goes(c, -1, with_); })) set[i] = z; });
      return set;
    }
    function now() {
      var left = there.filter(function (c) { return goes(c, -1); }), low = left.slice().sort(function (a, b) { return a.price - b.price; })[0], open = picks.map(function (v) { return !v; }).indexOf(true);
      var from = left.some(function (c) { return c.price !== low.price; });
      return { picks: picks.slice(), missing: open, combo: open === -1 ? left[0] || null : null, note: note,
        price: low ? (from ? "From " : "") + Store.price(low.price) + (from ? "" : Store.was(p, 1, low.name)) : "" };
    }
    function draw() {
      chips.forEach(function (b) {
        var i = +b.getAttribute("data-opt"), v = b.getAttribute("data-val"), all = there.filter(function (c) { return c.values[i] === v; }), fits = all.some(function (c) { return goes(c, i); });
        b.setAttribute("aria-pressed", String(picks[i] === v)); b.disabled = !all.length; b.classList.toggle("is-off", all.length > 0 && !fits);
        var rest = picks.filter(function (x, k) { return x && k !== i; });
        b.setAttribute("aria-label", (opts[i].size && !/size/i.test(v) ? "Size " : "") + v + (!all.length ? ", sold" : fits ? "" : ", not with " + join(rest)));
      });
    }
    function choose(i, v) {
      note = ""; picks[i] = v;
      var all = there.filter(function (c) { return c.values[i] === v; }); if (!all.length) return;
      if (!all.some(function (c) { return goes(c, i); })) {
        var alike = function (c) { return c.values.filter(function (x, k) { return x === picks[k]; }).length; }, best = all.slice().sort(function (a, b) { return alike(b) - alike(a); })[0];
        opts.forEach(function (x, k) {
          if (k === i || !picks[k] || best.values[k] === picks[k]) return;
          if (!x.size) { picks[k] = best.values[k]; return; }
          picks[k] = ""; note = v + " comes in " + join(uniq(all.map(function (c) { return c.values[k]; }))) + ".";
        });
      }
    }
    box.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-opt]"); if (!b || b.disabled) return;
      choose(+b.getAttribute("data-opt"), b.getAttribute("data-val")); draw(); o.on(now(), true);
    });
    picks = o.picks ? o.picks.slice() : start(); draw(); o.on(now(), false);
    return { now: now, set: function (name) { var c = named(name); if (c) { picks = c.values.slice(); note = ""; draw(); o.on(now(), false); } }, again: function () { if (picks.every(Boolean)) return; picks = start(); draw(); o.on(now(), false); } };
  }
  /* the rows of chips, one for each choice; the piece's own page has them in its markup already */
  function chipRows(p) {
    var dear = p.options.length === 1 && p.from;
    return p.options.map(function (x, i) {
      return '<div class="pyn-choice"><p class="pyn-choice__t" id="size-row-' + i + '">' + U.esc(x.name) + '</p><div class="pyn-choice__chips" role="group" aria-labelledby="size-row-' + i + '">' +
        uniq(p.combos.map(function (c) { return c.values[i]; })).map(function (v) {
          var c = dear && p.combos.filter(function (y) { return y.values[i] === v; })[0];
          return '<button class="pyn-chip" type="button" data-opt="' + i + '" data-val="' + U.esc(v) + '">' + U.esc(v) + (c ? " <small>" + Store.price(c.price) + "</small>" : "") + "</button>";
        }).join("") + "</div></div>";
    }).join("");
  }
  function fillOwn(p, now) {
    var one = p.options.length === 1, of = p.options.map(function (x) { return x.of || ""; }).join(""), page = window.PynPiece && window.PynPiece.picks && window.PynPiece.picks(p.id);
    if (!rows) {
      rows = document.createElement("div"); rows.className = "pyn-size__rows"; list.parentNode.insertBefore(rows, list);
      take = document.createElement("button"); take.type = "button"; take.className = "pyn-btn pyn-btn--crimson pyn-size__take"; none.parentNode.insertBefore(take, none.nextSibling); none.setAttribute("role", "status");
      take.addEventListener("click", function () {
        var n = pick.now(); if (n.combo) { chosen(n.combo.name); return; }
        none.hidden = false; none.textContent = "Pick " + (Store.get(asking.id).options[n.missing].size ? "a size" : "one") + " first.";
        var b = rows.querySelector('[data-opt="' + n.missing + '"]:not(:disabled)'); if (b) b.focus();
      });
    }
    title.textContent = Store.asks(p) === "Pick your size" ? "Your size" : "Choose yours";
    list.hidden = true; list.innerHTML = ""; rows.hidden = false; take.hidden = one;
    /* fresh rows each time: the old ones leave with their listener */
    var box = document.createElement("div"); box.className = "pyn-size__rows"; box.innerHTML = chipRows(p); rows.replaceWith(box); rows = box;
    pick = chooser(p, rows, { picks: !now && page || null, name: now, on: function (n, tapped) {
      head(p, n.combo && n.combo.name, n.price); none.hidden = !n.note; none.textContent = n.note;
      take.textContent = now ? "Save" : "Add to bag" + (n.combo ? " · " + Store.price(n.combo.price) : "");
      if (tapped && one && n.combo) chosen(n.combo.name);
    } });
    sheet.querySelectorAll("[data-size-guide]").forEach(function (a) { a.hidden = a.getAttribute("data-size-guide") !== of; });
    ask.href = U.waUrl("Hi Divi, could you help me choose? The " + p.name + "\n" + U.pieceLink(p));
  }
  /* what she chose; a ring or bangle size in it becomes hers when she has none yet */
  function chosen(name) {
    var p = Store.get(asking.id), c = Store.combo(p, name), now = asking.now;
    p.options.forEach(function (x, i) { if (x.of && !Store.size(x.of) && MM[x.of][c.values[i]]) Store.setSize(x.of, c.values[i]); });
    if (!now) document.dispatchEvent(new CustomEvent("pyn:picked", { detail: { id: p.id, size: name } }));
    settle(name);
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
      if (p.options) fillOwn(p, now); else fill(p.sizeOf, p, now);
      Sheets.open("size", asking.opener);
    });
  }

  list.addEventListener("click", function (e) {
    var b = e.target.closest("[data-size]"); if (!b) return;
    var size = b.getAttribute("data-size"), kind = list.getAttribute("data-kind"), her = Store.size(kind);
    Array.prototype.forEach.call(list.children, function (c) { c.setAttribute("aria-pressed", String(c === b)); });
    var made = asking ? Store.get(asking.id).sizes : null;
    if (MM[kind][size] && (!her || !made || (!asking.now && made.indexOf(her) !== -1))) Store.setSize(kind, size);
    if (asking && !asking.now) document.dispatchEvent(new CustomEvent("pyn:picked", { detail: { id: asking.id, size: size } }));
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

  window.PynSize = { ask: open, chooser: chooser, mm: function (kind, size) { return (MM[kind] || {})[size] || null; }, sizes: function (kind) { return (ORDER[kind] || []).slice(); } };
})();
