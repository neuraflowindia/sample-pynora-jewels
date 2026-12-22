/* Pynora store · what happens next (chunk 28, fix round), when an order goes to Divi on WhatsApp (byDivi() in
   pyn-store.js). "Order on WhatsApp" opens her chat with the whole order in it; when she comes back here a
   small sheet waits ([data-sheet="order"], src/sheets.html): press send, then what Divi does, then what happens to her pieces,
   each in the words of this very bag (a gift card, made to order, outside India, the shop closed). Nobody here can see
   whether she pressed send, so nothing says "ordered" until she says so herself: "I have sent it, empty my bag" clears the bag
   and its note and answers in one line. The cross, Escape and Back keep the bag as it is.
   Then "pyn:sent" goes out on document: the bag page's empty tray says thank you (section-pyn-bagpage.js), any other page
   shows it in the little card under the header (pyn-added.js).
   A bag that Shopify's own checkout takes never opens it. */
(function () {
  "use strict";
  var doc = document, Store = window.PynStore, Sheets = window.PynSheets, sheet = doc.querySelector('[data-sheet="order"]');
  if (!Store || !Sheets || !sheet) return;
  function put(name, words) { var el = sheet.querySelector("[data-order-" + name + "]"); el.textContent = words; el.hidden = !words; }

  function fill() {
    var bag = Store.bag(), n = Store.count(), d = Store.due(), far = !!(window.PynArrives && window.PynArrives.place().abroad), cards = Store.cards(), fetch = Store.atCounter();
    var made = bag.some(function (l) { return Store.get(l.id).madeToOrder; }), open = window.PynHours ? window.PynHours.status() : null;
    put("sum", (cards ? n === 1 ? "One gift card, " : n + " gift cards, " : n === 1 ? "One piece, " : n + " pieces, ") + (d.later ? Store.price(d.now) + " now and " + Store.price(d.later) + " before it leaves." : Store.price(d.total) + "."));
    put("says", cards ? Store.askEmail() ? "Divi asks for the email address" : "Divi tells you how to pay" : far ? "Divi tells you the delivery cost" : fetch ? "Divi checks your day" : "Divi asks for your address");
    if (cards) { put("then", "The card goes out by email"); put("when", "The same day."); }
    else if (made) { put("then", "Then the making starts"); put("when", "It takes 3 to 4 weeks."); }
    else { put("then", "Then it is packed"); put("when", "A photo comes to you first. " + (fetch ? "You fetch it from the counter in Karnal." : "It leaves Karnal within 48 hours.")); }
    put("late", open && !open.open ? "The shop is closed now. " + open.text + (far ? ", Karnal time." : ".") : "");
    sheet.querySelector("[data-order-again]").href = Store.orderUrl();
  }
  doc.addEventListener("pyn:ordered", function (e) { fill(); Sheets.open("order", e.detail && e.detail.opener); });
  sheet.addEventListener("click", function (e) {
    if (!e.target.closest("[data-order-sent]")) return;
    Sheets.close({ then: function () { Store.empty(); doc.dispatchEvent(new CustomEvent("pyn:sent")); } });
  });
})();
