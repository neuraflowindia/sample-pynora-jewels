/* Five days (chunk 28, D): her plan by day. A piece worn on two days is counted once; the dates are counted back from her
   wedding; everything goes to the bag in one tap, or to Mummy or Divi on WhatsApp. State: window.PynDays. */
(function () {
  "use strict";
  if (!window.PynDays && document.readyState !== "complete" && !start.waited) { start.waited = true; document.addEventListener("DOMContentLoaded", start); } else start();
  function start() {
  var win = window, D = win.PynDays, Store = win.PynStore, U = win.PynUtil, box = document.querySelector("[data-rows]"), acts = document.querySelector("[data-acts]"), ready = document.querySelector("[data-ready]"), video = document.querySelector("[data-video]"), book = document.querySelector("[data-book]"), h2 = document.querySelector("[data-h2]");
  if (!D || !box) return;
  var W = D.words, P = W.plan, esc = U.esc;
  function ico(n, c) { return '<svg class="pyn-ico' + (c || "") + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
  function wa() { return ico("wa", " pyn-ico--fill"); }
  function fmt(iso) { return win.PynArrives ? win.PynArrives.day(iso) : iso; }
  function thumb(p) { return W.cuts[p.id] ? '<img class="is-cut" src="assets/pyn-' + W.cuts[p.id] + '-cut-300.webp" alt="" loading="lazy" decoding="async">' : '<img src="' + U.thumb(p, 400) + '" alt="" loading="lazy" decoding="async">'; }
  function row(d) {
    var S = D.get(), on = S.on.indexOf(d.id) !== -1, a = S.picks[d.id];
    if (!on) return '<li class="dz-row is-off"><img class="dz-pouch" src="assets/pyn-pouch-' + d.id + '.webp" alt=""><div class="dz-row__w"><h3>' + esc(d.name) + '</h3><button class="dz-row__day" type="button" data-day-on="' + d.id + '" aria-pressed="false">' + ico("plus") + esc(P.add.replace("{day}", d.low)) + "</button></div></li>";
    return '<li class="dz-row' + (a.length ? "" : " is-empty") + '" data-row="' + d.id + '"><img class="dz-pouch" src="assets/pyn-pouch-' + d.id + '.webp" alt=""><div class="dz-row__w"><h3>' + esc(d.name) + "</h3>" +
      (a.length ? '<ul role="list">' + a.map(function (id) { var p = Store.get(id), once = D.first(id) !== d.id;
        return '<li class="dz-it"><a class="dz-it__t" href="' + esc(p.url) + '" tabindex="-1" aria-hidden="true">' + thumb(p) + '</a><span><a href="' + esc(p.url) + '">' + esc(p.name) + "</a><em>" + (once ? esc(P.once) : Store.price(p.price) + (p.madeToOrder ? " · " + esc(P.made) : "")) + '</em></span><button class="dz-x" type="button" data-out="' + id + '" data-from="' + d.id + '" aria-label="' + esc(P.remove + " " + p.name + ", " + d.name) + '">' + ico("x") + "</button></li>"; }).join("") + "</ul>"
        : '<p class="dz-row__none"><span>' + esc(P.none) + '</span> <a class="pyn-link" href="#' + d.id + '">' + esc(P.choose) + '<span class="pyn-vh"> ' + esc(d.low) + "</span>" + ico("arrow") + "</a></p>") +
      "</div></li>";
  }
  function line(made, S) {
    var n = D.need(made), by = D.orderBy(S.date, made); if (n === null) return P.askDays; if (by >= D.today()) return P.by.replace("{by}", fmt(by));
    var to = D.plus(D.today(), n), at = win.PynArrives && win.PynArrives.place ? win.PynArrives.place() : null;
    if (to <= S.date) return P.now.replace("{to}", fmt(to));
    if (made && D.plus(D.today(), 28) > S.date) return P.lateMade; /* no time left to make it, so collecting it would not help */
    return at && at.abroad ? P.lateFar : P.late;
  }
  function late(t) { return esc(t).replace("{ask}", '<a href="' + esc(D.ask(W.open.soonSay)) + '" target="_blank" rel="noopener" data-soon>' + esc(P.lateAsk) + "</a>"); }
  function bagIds() { return Store.bag().map(function (l) { return l.id; }); }
  function inBag(ids) { var bag = bagIds(); return ids.length > 0 && ids.every(function (id) { return bag.indexOf(id) !== -1; }); }
  /* one button all along: it puts the plan in the bag, and once everything is there it opens the bag */
  function bagged() {
    var b = acts.querySelector("[data-all], [data-bagged]"), y = inBag(D.ids()); if (!b || y === b.hasAttribute("data-bagged")) return;
    b.toggleAttribute("data-bagged", y); b.toggleAttribute("data-all", !y); if (y) b.setAttribute("data-open-sheet", "bag"); else b.removeAttribute("data-open-sheet");
    b.querySelector("use").setAttribute("href", y ? "#i-check" : "#i-bag"); b.querySelector("span").textContent = y ? P.bagged : P.bag;
  }
  function show() {
    var S = D.get(), ids = D.ids(), f = document.activeElement, keep = f && box.contains(f) ? f.getAttribute("data-from") || f.getAttribute("data-day-on") : null;
    box.innerHTML = D.days.map(row).join("");
    if (keep) { var n = box.querySelector('[data-row="' + keep + '"] button, [data-row="' + keep + '"] .pyn-link, [data-day-on="' + keep + '"]'); if (n) n.focus({ preventScroll: true }); }
    var made = ids.filter(function (id) { return Store.get(id).madeToOrder; }), stock = ids.length - made.length;
    var later = made.reduce(function (n, id) { return n + Math.floor(Store.get(id).price / 2); }, 0);
    ready.innerHTML = S.date && ids.length ? "<h3>" + esc(P.ready) + "</h3>" + (made.length ? "<p><b>" + esc(P.made) + "</b>" + late(line(true, S)) + "</p>" : "") + (stock ? "<p><b>" + esc(P.stock) + "</b>" + late(line(false, S)) + "</p>" : "") : "";
    acts.innerHTML = ids.length ?
      '<p class="dz-total"><span>' + esc(P.total) + "<em>" + esc(ids.length === 1 ? P.piece : P.pieces.replace("{n}", ids.length)) + '</em></span><b class="pyn-price">' + Store.price(D.total()) + "</b></p>" + (later ? '<p class="dz-half">' + esc(P.half.replace("{now}", Store.price(D.total() - later)).replace("{later}", Store.price(later))) + "</p>" : "") +
      '<button class="pyn-btn pyn-btn--crimson" type="button" data-all>' + ico("bag") + "<span>" + esc(P.bag) + "</span></button>" + '<div class="dz-send"><a class="pyn-btn pyn-btn--line-dark" target="_blank" rel="noopener" data-to="mummy" href="https://wa.me/?text=' + encodeURIComponent(D.message(P.toMummy, true)) + '">' + wa() + esc(P.mummy) + '</a><a class="pyn-btn pyn-btn--line-dark" target="_blank" rel="noopener" data-to="divi" href="' + esc(U.waUrl(D.message(P.toDivi, true))) + '">' + wa() + esc(P.divi) + "</a></div>" :
      '<button class="pyn-btn pyn-btn--crimson" type="button" data-fill>' + esc(P.fill) + "</button>";
    bagged();
    if (h2) h2.textContent = D.count(P.h2, P.h2one);
    if (book) { /* the try-on takes the plan with it: its pieces, her date and the link */
      if (ids.length) book.setAttribute("data-tryon-piece", ids.join(",") + ","); else book.removeAttribute("data-tryon-piece");
      book.setAttribute("data-tryon-note", [S.date ? P.on.replace("{date}", fmt(S.date) + " " + S.date.slice(0, 4)) : "", ids.length ? P.link.replace("{url}", D.share()) : ""].filter(Boolean).join("\n"));
    }
    if (video) video.href = U.waUrl(D.message(W.video, true));
  }
  box.addEventListener("click", function (e) { var b = e.target.closest("[data-out]"); if (b) D.put(b.getAttribute("data-from"), b.getAttribute("data-out"), false); });
  acts.addEventListener("click", function (e) {
    if (e.target.closest("[data-fill]")) { D.fill(); var n = acts.querySelector("[data-all]"); if (n) n.focus({ preventScroll: true }); return; }
    var b = e.target.closest("[data-all]"); if (!b || b._busy) return; b._busy = true;
    /* only what is not in the bag yet, so that nothing is bought twice */
    var bag = bagIds();
    Store.addAll(D.ids().filter(function (id) { return bag.indexOf(id) === -1; }), b).then(function () { b._busy = false; }, function () { b._busy = false; });
  });
  Store.on("bag", function () { setTimeout(bagged, 0); }); /* after the tap that filled it, which must not open the bag as well */ D.on(show); show();
  }
})();
