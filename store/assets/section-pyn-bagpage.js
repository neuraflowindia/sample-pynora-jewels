/* Pynora store · the bag page (chunk 28). Draws the tray's wells from PynStore, one per line: picture, size (changed in
   place), quantity, off the tray (with "Put it back" in its place). A gift card's amount changes in place too, and "Change"
   opens its own page with this card's name, address and words in their fields (PynStore.openCard). The
   last well stays free, with the shape of what her tray has not got yet pressed into it: "Room for earrings". The gift
   note is the bag sheet's own envelope (pyn-giftnote.js), moved into the slip, so there is one note and one behaviour. Whatever holds only
   sometimes carries data-if with the words that must all be true: pieces or cards (the bag holds nothing but gift cards),
   jewel or big (bags and jewellery boxes only: they travel in the wrapped box), home or far (she lives outside India,
   PynArrives.place: delivery costs PynStore.far() and is in the total). A line that has sold (PynStore.sold) says so in its well and is in no sum. The header's bag button comes back up to the tray instead of opening the small bag
   over it. */
(function () {
  "use strict";
  var Store = window.PynStore, U = window.PynUtil, sec = document.querySelector("[data-bp]");
  if (!Store || !U || !sec) return;
  var box = sec.querySelector("[data-bp-in]"), list = sec.querySelector("[data-bp-list]");
  var ifs = Array.prototype.slice.call(sec.querySelectorAll("[data-if]"));
  var gone = null, drawn = null, known = [], still = false, esc = U.esc, more = JSON.parse(sec.getAttribute("data-more"));
  function ico(n) { return '<svg class="pyn-ico" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }

  function choose(name, attr, value, all, say, asks) { /* a choice changed in place: her size, a gift card's amount */
    return '<label class="pyn-bp__size' + (value ? "" : " is-missing") + '"><span class="pyn-vh">' + name + "</span><select " + attr + ">" + (value ? "" : '<option value="">' + asks + "</option>") +
      all.map(function (v) { return '<option value="' + esc(v) + '"' + (String(v) === String(value) ? " selected" : "") + ">" + esc(say(v)) + "</option>"; }).join("") + "</select>" + ico("down") + "</label>";
  }
  function sizes(p, name, value) { return choose((p.options ? "Your choice of " : "Size of ") + name, "data-size-of", value, p.sizes, function (v) { return Store.says(p, v); }, Store.asks(p)); }
  /* a piece that has sold while it lay on the tray: it says so, costs nothing, and comes off with one tap; where only its
     size has sold, another can be picked in the same place */
  function soldWell(l, p, name) {
    var other = !p.soldOut && p.sizes && p.sizes.length;
    return '<li class="pyn-bp__well is-sold" data-key="' + esc(l.key) + '" data-sold>' + picture(p, l) +
      '<div class="pyn-bp__info"><a class="pyn-bp__name" href="' + esc(p.url) + '">' + name + '</a><span class="pyn-bp__sold"><b>' + esc(!other ? more.sold : p.options ? more.soldChoice.replace("{choice}", Store.says(p, l.size)) : more.soldSize.replace("{size}", l.size)) + '</b> <a href="' + esc(Store.askSold(l)) + '" target="_blank" rel="noopener">' + esc(more.askSold) + "</a></span>" +
      (other ? '<span class="pyn-bp__tools">' + sizes(p, name, "") + "</span>" : "") + "</div>" + off(name) + "</li>";
  }
  function picture(p, l) { return '<a class="pyn-bp__pic" href="' + esc(p.url) + '" tabindex="-1" aria-hidden="true"><img class="pyn-bp__img" src="assets/pyn-' + esc(U.face(p, l)) + '-400.webp" width="400" height="500" alt="" decoding="async"></a>'; }
  function off(name) { return '<button class="pyn-iconbtn pyn-bp__off" type="button" data-off aria-label="Remove ' + name + '">' + ico("x") + "</button>"; }
  function well(l, i) {
    var p = Store.get(l.id), name = esc(p.name), card = isCard(l), sub = "", pick = "";
    if (Store.sold(l)) return soldWell(l, p, name);
    if (card) {
      var g = Store.gift(l.note), to = [g.who, g.mail].filter(Boolean).join(", ");
      sub = (to ? '<span class="pyn-bp__sub">' + esc(more.card.to + " " + to) + "</span>" : "") + (g.say ? '<span class="pyn-bp__sub">“' + esc(g.say) + "”</span>" : "") + '<button class="pyn-bp__edit" type="button" data-card-change aria-label="' + esc(more.card.change + (to ? ", " + to : "")) + '">' + esc(more.card.change) + "</button>";
    }
    if (p.sizes) pick = sizes(p, name, l.size);
    if (card) pick = choose("Amount on the " + name, "data-amount-of", l.price, p.amounts || more.amounts, Store.price);
    return '<li class="pyn-bp__well' + (still || known.indexOf(l.key) !== -1 ? "" : " is-new") + '" data-key="' + esc(l.key) + '" style="--i:' + Math.min(i, 6) + '">' + picture(p, l) +
      '<div class="pyn-bp__info"><a class="pyn-bp__name" href="' + esc(p.url) + '">' + name + "</a>" + (card ? "" : sub) +
      '<span class="pyn-price" data-price></span>' + (card ? sub : "") + '<span class="pyn-bp__tools">' + pick +
      '<span class="pyn-qty"><button type="button" data-step="-1" aria-label="One less ' + name + '">' + ico("minus") + '</button><output data-n aria-live="polite"></output><button type="button" data-step="1" aria-label="One more ' + name + '">' + ico("plus") + "</button></span></span></div>" + off(name) + "</li>";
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
    var from = box.getAttribute("data-state") === "empty" && lines.length ? document.activeElement : null; /* the button she pressed goes away with the empty tray */
    var look = lines.map(function (l) { return l.key; }).join(" ") + (gone ? " -" + gone.at : "");
    box.setAttribute("data-state", lines.length ? "full" : "empty");
    if (look !== drawn) {
      var html = lines.map(well);
      if (gone) html.splice(Math.min(gone.at, html.length), 0, '<li class="pyn-bp__gone"><span id="bp-gone">' + esc(sec.getAttribute("data-gone").replace("{name}", Store.get(gone.line.id).name)) + '</span><button type="button" aria-describedby="bp-gone" data-back>' + esc(sec.getAttribute("data-back")) + "</button></li>");
      /* the free well stands beside the last piece where the tray has two to a row and that place is empty (CSS) */
      list.setAttribute("data-odd", String((gone ? lines.length - gone.at : lines.length) % 2 === 1));
      list.innerHTML = html.join("") + (lines.length ? room(lines) : ""); drawn = look; known = lines.map(function (l) { return l.key; });
    }
    lines.forEach(function (l) {
      var row = list.querySelector('[data-key="' + l.key + '"]'); if (!row || row.hasAttribute("data-sold")) return;
      row.querySelector("[data-price]").innerHTML = Store.price(l.price * l.qty) + Store.was(Store.get(l.id), l.qty, l.size) + (l.qty > 1 ? '<span class="pyn-bp__each">' + Store.price(l.price) + " each</span>" : "");
      row.querySelector("[data-price]").hidden = isCard(l) && l.qty === 1; /* its amount stands in the choice below */
      row.querySelector("[data-n]").textContent = l.qty;
      row.querySelector('[data-step="-1"]').setAttribute("aria-disabled", String(l.qty <= 1));
      row.querySelector('[data-step="1"]').setAttribute("aria-disabled", String(l.qty >= 9));
    });
    if (from && box.contains(from) && !from.getClientRects().length) focus(".pyn-bp__name");
    says(lines);
  }
  function put(sel, words) { Array.prototype.forEach.call(sec.querySelectorAll(sel), function (el) { el.textContent = words; }); }
  function says(lines) {
    if (!lines.length) return; /* the last words stay while the tray empties */
    var ready = lines.filter(function (l) { return !Store.sold(l); }); if (ready.length) lines = ready; /* what has sold decides nothing */
    var far = Store.far(), cards = Store.cards();
    var big = lines.every(function (l) { return /^(bags|gifts|decor|thing)$/.test(Store.get(l.id).kind); });
    var is = { cards: cards, pieces: !cards, big: big && !cards, jewel: !big, far: far > 0, home: !far };
    ifs.forEach(function (el) { el.hidden = !el.getAttribute("data-if").split(" ").every(function (k) { return is[k]; }); });
    put("[data-bp-far]", Store.price(far)); put("[data-bp-total]", Store.price(Store.total()));
    sec.querySelector("[data-bp-offers]").innerHTML = Store.offerRows("pyn-bp__row");
  }
  function at(key) { return Store.bag().map(function (l) { return l.key; }).indexOf(key); }
  function focus(sel) { var el = list.querySelector(sel); if (el) el.focus({ preventScroll: true }); }

  list.addEventListener("click", function (e) {
    var row = e.target.closest("[data-key]"), key = row && row.getAttribute("data-key"), i = row ? at(key) : -1, b;
    if ((b = e.target.closest("[data-step]"))) {
      if (b.getAttribute("aria-disabled") !== "true") Store.setQty(key, Store.bag()[i].qty + Number(b.getAttribute("data-step")));
    } else if (e.target.closest("[data-card-change]")) { Store.openCard({ key: key });
    } else if (e.target.closest("[data-off]")) {
      gone = { line: Store.bag()[i], at: i }; Store.remove(key); focus("[data-back]");
    } else if (e.target.closest("[data-back]") && gone) {
      var back = gone; gone = null; Store.put(back.line, back.at); focus('[data-key="' + back.line.key + '"] .pyn-bp__name');
    }
  });
  list.addEventListener("change", function (e) {
    var a = e.target.closest("[data-amount-of]");
    if (a) { still = true; var to = Store.change(a.closest("[data-key]").getAttribute("data-key"), { amount: a.value }); still = false; focus('[data-key="' + to + '"] select'); return; }
    var s = e.target.closest("[data-size-of]"); if (!s || !s.value) return;
    var key = s.closest("[data-key]").getAttribute("data-key"), p = Store.get(Store.bag()[at(key)].id);
    if (!Store.size(p.sizeOf)) Store.setSize(p.sizeOf, s.value);
    still = true; /* the same piece: it does not land again */
    var next = Store.change(key, { size: s.value }); still = false;
    focus('[data-key="' + next + '"] select');
  });

  /* one gift note for the store: the bag sheet's envelope sits in the slip here */
  var gift = document.querySelector("[data-giftnote]"), slot = sec.querySelector("[data-bp-gift]");
  if (gift && slot) slot.appendChild(gift);
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest('[data-open-sheet="bag"]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, true);

  var seen = false;
  function live() { sec.classList.toggle("is-live", seen && !document.hidden); }
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; live(); }).observe(sec.querySelector(".pyn-bp__tray"));
  document.addEventListener("visibilitychange", live);
  Store.on("bag", render); Store.on("offers", render);
  document.addEventListener("pyn:arrives", function () { says(Store.bag()); });
  render();
})();
