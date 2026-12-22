/* Pynora store · the bag page (chunk 28). Draws the tray's wells from PynStore, one per line: picture, size (changed in
   place), quantity, off the tray (with "Put it back" in its place). A gift card's amount and words change in place too. The
   last well stays free, with the shape of what her tray has not got yet pressed into it: "Room for earrings". Once she says
   that she has sent the order to Divi (pyn-order.js, "pyn:sent"), the empty tray says thank you. The gift note is the bag
   sheet's own envelope (pyn-giftnote.js), moved into the slip, so there is one note and one behaviour. Whatever holds only
   sometimes carries data-if with the words that must all be true: pieces or cards (the bag holds nothing but gift cards),
   jewel or big (bags and jewellery boxes only: they travel in the wrapped box), stock or allmade (every piece is made to
   order), made or plain (something is made to order: half now), home or far (she lives outside India, PynArrives.place),
   cod or nocod, whatsapp (the order goes to Divi's chat). The header's bag button comes back up to the tray instead of
   opening the small bag over it. */
(function () {
  "use strict";
  var Store = window.PynStore, U = window.PynUtil, sec = document.querySelector("[data-bp]");
  if (!Store || !U || !sec) return;
  var box = sec.querySelector("[data-bp-in]"), list = sec.querySelector("[data-bp-list]");
  var ifs = Array.prototype.slice.call(sec.querySelectorAll("[data-if]"));
  var gone = null, drawn = null, known = [], editing = null, still = false, drawing = false, esc = U.esc, more = JSON.parse(sec.getAttribute("data-more"));
  function ico(n) { return '<svg class="pyn-ico" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }

  function choose(name, attr, value, all, say) { /* a choice changed in place: her size, a gift card's amount */
    return '<label class="pyn-bp__size' + (value ? "" : " is-missing") + '"><span class="pyn-vh">' + name + "</span><select " + attr + ">" + (value ? "" : '<option value="">Pick your size</option>') +
      all.map(function (v) { return '<option value="' + v + '"' + (String(v) === String(value) ? " selected" : "") + ">" + say(v) + "</option>"; }).join("") + "</select>" + ico("down") + "</label>";
  }
  function well(l, i) {
    var p = Store.get(l.id), name = esc(p.name), card = isCard(l), sub = "", pick = "";
    if (card && editing === l.key) sub = '<label class="pyn-bp__write"><span class="pyn-vh">' + esc(more.words.label) + '</span><textarea class="pyn-input" rows="3" maxlength="' + Store.noteMax + '" data-words>' + esc(l.note) + '</textarea></label><button class="pyn-bp__edit" type="button" data-words-done>' + esc(more.words.done) + "</button>";
    else if (card) sub = (l.note ? '<span class="pyn-bp__sub">“' + esc(l.note) + "”</span>" : "") + '<button class="pyn-bp__edit" type="button" data-words-edit>' + esc(l.note ? more.words.change : more.words.add) + "</button>";
    if (p.madeToOrder) sub = '<span class="pyn-bp__sub">Made for you in 3 to 4 weeks. <span class="pyn-bp__nx">No exchange.</span></span>';
    if (p.sizes) pick = choose("Size of " + name, "data-size-of", l.size, p.sizes, function (v) { return "Size " + v; });
    if (card) pick = choose("Amount on the " + name, "data-amount-of", l.price, more.amounts, Store.price);
    return '<li class="pyn-bp__well' + (still || known.indexOf(l.key) !== -1 ? "" : " is-new") + '" data-key="' + esc(l.key) + '" style="--i:' + Math.min(i, 6) + '">' +
      '<a class="pyn-bp__pic" href="' + esc(p.url) + '" tabindex="-1" aria-hidden="true"><img class="pyn-bp__img" src="assets/pyn-' + esc(p.img) + '-400.webp" width="400" height="500" alt="" decoding="async"></a>' +
      '<div class="pyn-bp__info"><a class="pyn-bp__name" href="' + esc(p.url) + '">' + name + "</a>" + (card ? "" : sub) +
      '<span class="pyn-price" data-price></span>' + (card ? sub : "") + (p.madeToOrder ? '<span class="pyn-bp__sub pyn-bp__due" data-due></span>' : "") + '<span class="pyn-bp__tools">' + pick +
      '<span class="pyn-qty"><button type="button" data-step="-1" aria-label="One less ' + name + '">' + ico("minus") + '</button><output data-n aria-live="polite"></output><button type="button" data-step="1" aria-label="One more ' + name + '">' + ico("plus") + "</button></span></span></div>" +
      '<button class="pyn-iconbtn pyn-bp__off" type="button" data-off aria-label="Remove ' + name + '">' + ico("x") + "</button></li>";
  }
  function isCard(l) { return /gift-card$/.test(l.id); }
  /* what the tray has not got yet, in the order a bride builds a look; a set brings its earrings along. Nothing but gifts
     and bags: just room for one more */
  function room(lines) {
    var has = {}, kind = { necklaces: "neck", earrings: "ears", bangles: "wrist", rings: "finger" }, free = "any";
    lines.forEach(function (l) { var p = Store.get(l.id), k = kind[p.kind] || (p.kind === "head" ? "head" : ""); if (k) has[k] = 1; if (/-set$/.test(p.id)) has.ears = 1; });
    if (Object.keys(has).length) free = ["neck", "ears", "wrist", "finger"].filter(function (k) { return !has[k]; })[0] || "any";
    return '<li class="pyn-bp__room" data-free="' + free + '"><a class="pyn-bp__more" href="' + more.room[free][1] + '"><span class="pyn-hole pyn-hole--' + free + '" aria-hidden="true"><i></i></span><span class="pyn-bp__moret">' + ico("plus") + esc(more.room[free][0]) + "</span></a></li>";
  }
  function render() {
    var lines = Store.bag();
    if (editing && !lines.some(function (l) { return l.key === editing; })) editing = null;
    var look = lines.map(function (l) { return l.key; }).join(" ") + (gone ? " -" + gone.at : "") + (editing ? " ." + editing : "");
    box.setAttribute("data-state", lines.length ? "full" : "empty");
    if (lines.length) sec.removeAttribute("data-sent");
    if (look !== drawn) {
      var html = lines.map(well);
      if (gone) html.splice(Math.min(gone.at, html.length), 0, '<li class="pyn-bp__gone"><span role="status">' + esc(sec.getAttribute("data-gone").replace("{name}", Store.get(gone.line.id).name)) + '</span><button type="button" data-back>' + esc(sec.getAttribute("data-back")) + "</button></li>");
      /* the free well stands beside the last piece where the tray has two to a row and that place is empty (CSS) */
      list.setAttribute("data-odd", String((gone ? lines.length - gone.at : lines.length) % 2 === 1));
      drawing = true; list.innerHTML = html.join("") + (lines.length ? room(lines) : ""); drawing = false; drawn = look; known = lines.map(function (l) { return l.key; });
    }
    lines.forEach(function (l) {
      var row = list.querySelector('[data-key="' + l.key + '"]'); if (!row) return;
      row.querySelector("[data-price]").innerHTML = Store.price(l.price * l.qty) + (l.qty > 1 ? '<span class="pyn-bp__each">' + Store.price(l.price) + " each</span>" : "");
      row.querySelector("[data-price]").hidden = isCard(l) && l.qty === 1; /* its amount stands in the choice below */
      var half = row.querySelector("[data-due]"), d = Store.due(l);
      if (half) half.innerHTML = "<span>" + Store.price(d.now) + " now,</span> <span>" + Store.price(d.later) + " before it leaves</span>";
      row.querySelector("[data-n]").textContent = l.qty;
      row.querySelector('[data-step="-1"]').setAttribute("aria-disabled", String(l.qty <= 1));
      row.querySelector('[data-step="1"]').setAttribute("aria-disabled", String(l.qty >= 9));
    });
    says(lines);
  }
  function put(sel, words) { Array.prototype.forEach.call(sec.querySelectorAll(sel), function (el) { el.textContent = words; }); }
  function says(lines) {
    if (!lines.length) return; /* the last words stay while the tray empties */
    var due = Store.due(), far = !!(window.PynArrives && window.PynArrives.place().abroad), cards = Store.cards(), card = lines.some(isCard);
    var big = lines.every(function (l) { return /^(bags|gifts)$/.test(Store.get(l.id).kind); });
    var is = { cards: cards, pieces: !cards, big: big && !cards, jewel: !big, far: far && !cards, home: !far || cards, made: due.later > 0, plain: !due.later, allmade: lines.every(function (l) { return isCard(l) || Store.get(l.id).madeToOrder; }), whatsapp: Store.checkout === "whatsapp" };
    is.allmade = is.allmade && !cards; is.stock = !cards && !is.allmade; is.cod = is.home && is.plain && !card; is.nocod = !is.cod;
    ifs.forEach(function (el) { el.hidden = !el.getAttribute("data-if").split(" ").every(function (k) { return is[k]; }); });
    put("[data-bp-total]", Store.price(due.now)); put("[data-bp-all]", Store.price(due.total)); put("[data-bp-later]", Store.price(due.later));
  }
  function at(key) { return Store.bag().map(function (l) { return l.key; }).indexOf(key); }
  function focus(sel) { var el = list.querySelector(sel); if (el) el.focus({ preventScroll: true }); }

  list.addEventListener("click", function (e) {
    var row = e.target.closest("[data-key]"), key = row && row.getAttribute("data-key"), i = row ? at(key) : -1, b;
    if ((b = e.target.closest("[data-step]"))) {
      if (b.getAttribute("aria-disabled") !== "true") Store.setQty(key, Store.bag()[i].qty + Number(b.getAttribute("data-step")));
    } else if (e.target.closest("[data-words-edit]")) {
      editing = key; render();
      var t = list.querySelector("[data-words]"); t.focus({ preventScroll: true }); t.setSelectionRange(t.value.length, t.value.length);
      t.scrollIntoView({ block: "nearest" });
    } else if (e.target.closest("[data-words-done]")) { wrote(true);
    } else if (e.target.closest("[data-off]")) {
      gone = { line: Store.bag()[i], at: i }; Store.remove(key); focus("[data-back]");
    } else if (e.target.closest("[data-back]") && gone) {
      var back = gone; gone = null; Store.put(back.line, back.at); focus('[data-key="' + back.line.key + '"] .pyn-bp__name');
    }
  });
  /* her words go on the card as soon as she leaves the field, whatever she taps next */
  function wrote(back) {
    var t = list.querySelector("[data-words]"), key = editing; if (!t || !key) return;
    editing = null; still = true;
    var next = Store.change(key, { note: t.value }) || key; render(); still = false;
    if (back) setTimeout(function () { focus('[data-key="' + next + '"] [data-words-edit]'); }, 0);
  }
  list.addEventListener("focusout", function (e) { if (e.target.closest("[data-words]") && editing && !drawing) wrote(!!(e.relatedTarget && e.relatedTarget.closest("[data-words-done]"))); });
  list.addEventListener("keydown", function (e) { if (e.key === "Escape" && e.target.closest("[data-words]")) { e.preventDefault(); wrote(true); } });
  window.addEventListener("pagehide", function () { wrote(); });
  list.addEventListener("change", function (e) {
    var a = e.target.closest("[data-amount-of]");
    if (a) { still = true; var to = Store.change(a.closest("[data-key]").getAttribute("data-key"), { amount: a.value }); still = false; focus('[data-key="' + to + '"] select'); return; }
    var s = e.target.closest("[data-size-of]"); if (!s || !s.value) return;
    var key = s.closest("[data-key]").getAttribute("data-key"), p = Store.get(key.split("|")[0]);
    if (!Store.size(p.sizeOf)) Store.setSize(p.sizeOf, s.value);
    still = true; /* the same piece: it does not land again */
    var next = Store.change(key, { size: s.value }); still = false;
    focus('[data-key="' + next + '"] select');
  });

  /* one gift note for the store: the bag sheet's envelope sits in the slip here */
  var gift = document.querySelector("[data-giftnote]"), slot = sec.querySelector("[data-bp-gift]");
  if (gift && slot) slot.appendChild(gift);
  /* the order is with Divi: the emptied tray says so, once */
  document.addEventListener("pyn:sent", function () {
    gone = null; sec.setAttribute("data-sent", ""); render(); window.scrollTo({ top: 0 });
    var thanks = sec.querySelector("[data-bp-thanks]"); if (thanks) thanks.focus({ preventScroll: true });
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest('[data-open-sheet="bag"]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, true);

  var seen = false;
  function live() { sec.classList.toggle("is-live", seen && !document.hidden); }
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; live(); }).observe(sec.querySelector(".pyn-bp__tray"));
  document.addEventListener("visibilitychange", live);
  Store.on("bag", render);
  document.addEventListener("pyn:arrives", function () { says(Store.bag()); });
  render();
})();
