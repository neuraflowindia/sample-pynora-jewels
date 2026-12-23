/* Pynora store · the size for one piece (chunk 28, fix round). She comes from a ring's or a bangle's own page to find her
   size: collection-rings.html?for=<piece id>#size, collection-bangles.html?for=<piece id>#size. The size finder then names
   that piece, and its crimson button takes her size back to the piece's page, where it is already chosen (PynStore.setSize).
   window.PynSizeFor (only when the address names a piece of this page's kind):
     piece · can(size) → is it made in it, or does it open or adjust to it · label(size) → the button's words
     say(size) → one short line about this piece in that size, or "" · use(size) → remember it and go back · ask(size) → WhatsApp */
(function () {
  "use strict";
  var sec = document.querySelector("[data-sf-kind]"), Store = window.PynStore, U = window.PynUtil, id = new URLSearchParams(window.location.search).get("for");
  if (!sec || !Store || !id) return;
  var p = Store.get(id), kind = sec.getAttribute("data-sf-kind"), ring = kind === "ring";
  if (!p || p.kind !== kind + "s" || p.soldOut) return;
  var made = Store.sizesOf(p); if (!made && !(p.spec && p.spec.fit)) return;
  var NUM = { "2.2": 2.2, "2.4": 2.4, "2.6": 2.6, "2.8": 2.8, "2.10": 2.95 }, span = ring ? ["", "10", "18"] : ((p.spec && p.spec.fit) || "").match(/fits (2\.\d+) to (2\.\d+)/);
  function num(n) { return ring ? +n : NUM[n]; }
  function can(n) { return !!n && (made ? made.indexOf(String(n)) !== -1 : !span || num(n) >= num(span[1]) && num(n) <= num(span[2])); }
  window.PynSizeFor = {
    piece: p, can: can,
    label: function (n) { return made ? (ring ? "Use size " : "Use ") + n + " for the " + p.name : "Back to the " + p.name; },
    say: function (n) {
      if (can(n)) return made ? "" : !span ? "It adjusts to your wrist." : ring ? "It opens to your " + n + "." : "It fits a " + n + ".";
      return made ? "It is made in " + made[0] + (made.length > 1 ? " to " + made[made.length - 1] : "") + "." : (ring ? "It opens from " : "It fits ") + span[1] + " to " + span[2] + ".";
    },
    use: function (n) { Store.setSize(kind, String(n)); window.location.href = U.pieceLink(p); },
    ask: function (n) { return U.waUrl("Hi Divi, can I have the " + p.name + " in " + (ring ? "size " : "") + n + "?\n" + U.pieceLink(p)); }
  };
  sec.classList.add("is-for");
  var chip = sec.querySelector("[data-sf-chip]");
  if (chip) { chip.innerHTML = U.thumb(p, 52) + "<span>For the <b>" + U.esc(p.name) + "</b></span>"; chip.hidden = false; }
})();
