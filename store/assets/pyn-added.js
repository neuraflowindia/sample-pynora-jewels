/* Pynora store · "In your bag · See your bag" (chunk 28, fix round). Whatever page a piece went into the bag from, a small
   card comes down from under the header, below the bag, with its picture, its name, the size it went in with, how long a
   made-to-order piece takes, and the way to the bag. It listens to
   PynStore's "added" event, so no page has to do anything. It stays 5 s, or as long as she points at it or has the keyboard
   in it, takes no focus, and is read out (aria-live). It keeps still when the page itself answers: the bag sheet opens, the
   bag page packs it on the tray, or the same part of the page shows its own way to the bag (data-open-sheet="bag").
   Once she has sent her order to Divi ("pyn:sent", pyn-order.js) the same card says that it is with her. */
(function () {
  "use strict";
  var doc = document, Store = window.PynStore, U = window.PynUtil, Sheets = window.PynSheets;
  if (!Store || !U || !Sheets || doc.querySelector("[data-bp]")) return;
  var box = doc.createElement("div"), timer = 0, held = false;
  box.className = "pyn-added"; box.setAttribute("aria-live", "polite"); box.setAttribute("data-page-part", "");
  doc.body.appendChild(box);

  function hide() { clearTimeout(timer); box.classList.remove("is-on"); }
  function wait() { clearTimeout(timer); timer = setTimeout(function () { if (held) wait(); else hide(); }, 5000); }
  function answered(opener) {
    if (Sheets.current()) return true;
    var part = opener && opener.closest && opener.closest("section");
    return !!part && Array.prototype.some.call(part.querySelectorAll('[data-open-sheet="bag"]'), function (b) { return b.getClientRects().length && getComputedStyle(b).visibility !== "hidden"; });
  }
  /* "Size 14" · "Made for you in 3 to 4 weeks" · of several: "One is made for you in 3 to 4 weeks" */
  function more(ids, lines) {
    var made = ids.filter(function (id) { var p = Store.get(id); return p && p.madeToOrder; }).length, n = ids.length, same = Store.bag().filter(function (l) { return l.id === ids[0]; });
    var l = lines[0] || (same.length === 1 && same[0]), size = n === 1 && l && l.size;
    var weeks = !made ? "" : (made === n ? "Made" : made === 1 ? "One is made" : made + " are made") + " for you in 3 to 4 weeks";
    return [size ? "Size " + size : "", weeks].filter(Boolean).map(function (t) { return '<span class="pyn-added__more">' + U.esc(t) + "</span>"; }).join("");
  }
  function show(ids, lines) {
    var p = Store.get(ids[0]), bar = doc.querySelector(".pyn-hdr__bar"); if (!p) return;
    box.style.top = Math.max(0, bar ? bar.getBoundingClientRect().bottom : 0) + 12 + "px";
    box.innerHTML = U.thumb(p, 48) + '<p class="pyn-added__t"><b>In your bag</b><span class="pyn-added__n">' + (ids.length > 1 ? ids.length + " pieces" : U.esc(p.name)) + "</span>" + more(ids, lines || []) + "</p>" +
      '<button class="pyn-added__go" type="button" data-open-sheet="bag">See your bag</button>';
    box.classList.remove("is-on"); void box.offsetWidth; box.classList.add("is-on");
    wait();
  }
  /* the order is with Divi (pyn-order.js): the same card says so */
  doc.addEventListener("pyn:sent", function () {
    var bar = doc.querySelector(".pyn-hdr__bar");
    box.style.top = Math.max(0, bar ? bar.getBoundingClientRect().bottom : 0) + 12 + "px";
    box.innerHTML = '<span class="pyn-added__wa" aria-hidden="true"><svg class="pyn-ico pyn-ico--fill"><use href="#i-wa"/></svg></span><p class="pyn-added__t is-wide"><b>Your order is with Divi</b>She answers you on WhatsApp.</p>';
    box.classList.remove("is-on"); void box.offsetWidth; box.classList.add("is-on"); wait();
  });
  /* a page that opens the bag by itself does so in the same moment; let it */
  Store.on("added", function (s, what) { setTimeout(function () { if (!answered(what.opener)) show(what.ids, what.lines); }, 60); });
  doc.addEventListener("pyn:sheet", function (e) { if (e.detail.open) hide(); });
  box.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") held = true; });
  box.addEventListener("pointerleave", function () { held = false; });
  box.addEventListener("focusin", function () { held = true; });
  box.addEventListener("focusout", function () { held = false; });
})();
