/* Section · "Who is it for?" (Gifts, chunk 28 B8). Two taps (who, how much) and three answers, each with its reason.
   pick() and card() also run in the build (tools/pages.d/gifts.mjs), so the page opens with an answer already on it.
   The words and the choices: data-gift on the section (src/words/gifts.json). Nothing that needs her size is offered: the rings are the ones that open at the back.
   The gift note is offered once something is in the bag; it opens the bag's own envelope (PynGiftNote). */
(function (root) {
  "use strict";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  /* three pieces for this person and this much: first those that use the amount, then the ones below it */
  function pick(W, who, budget, get) {
    var b = W.budgets.filter(function (x) { return x[0] === budget; })[0], all = Object.keys(W.picks[who]).map(get).filter(function (p) { return p && !p.soldOut && !p.sizes; });
    var card = function (p) { return p.id === "pynora-gift-card"; }, price = function (p) { return p.price; };
    var at = all.filter(function (p) { return !card(p) && price(p) > b[2] && price(p) <= b[3]; }), rest = all.filter(function (p) { return !card(p) && price(p) <= b[2]; }).sort(function (x, y) { return price(y) - price(x); });
    var out = at.slice(0, 3); if (out.length < 3) out = out.concat(all.filter(card)); if (out.length < 3) out = out.concat(rest);
    return out.slice(0, 3);
  }
  function card(W, who, budget, p, money, i) {
    var gift = p.id === "pynora-gift-card", amount = gift ? W.cardAmount[budget] : 0;
    return '<li class="pyn-gift3__card" style="--i:' + i + '"><a class="pyn-gift3__pic" href="' + esc(p.url) + '" tabindex="-1" aria-hidden="true"><img src="assets/pyn-' + esc(p.img) + '-400.webp" width="400" height="500" alt="" decoding="async"></a>' +
      '<div class="pyn-gift3__say"><h3 class="pyn-gift3__name"><a href="' + esc(p.url) + '">' + esc(p.name) + '</a></h3><p class="pyn-gift3__why">' + esc(W.picks[who][p.id]) + '</p>' +
      '<p class="pyn-gift3__line"><span class="pyn-price">' + money(amount || p.price) + (!amount && root.PynStore ? root.PynStore.was(p) : "") + '</span><button class="pyn-btn pyn-btn--line-dark pyn-gift3__add" type="button" data-gift-add="' + esc(p.id) + '"' + (amount ? ' data-amount="' + amount + '"' : "") + ' aria-label="' + esc(W.add + " " + p.name) + '"><svg class="pyn-ico" aria-hidden="true"><use href="#i-bag"/></svg>' + esc(W.add) + '</button></p></div></li>';
  }
  root.PynGiftPick = { pick: pick, card: card };
  if (typeof document === "undefined") return;

  var sec = document.querySelector("[data-gift]"), Store = root.PynStore, Sheets = root.PynSheets;
  if (!sec || !Store) return;
  function $(s) { return sec.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(sec.querySelectorAll(s)); }
  var W = JSON.parse(sec.getAttribute("data-gift")), reduce = root.matchMedia("(prefers-reduced-motion: reduce)").matches, phone = root.matchMedia("(max-width: 899px)");
  var who = W.first[0], budget = W.first[1], n = 25, list = $("[data-gift-three]"), title = $("[data-gift-title]"), done = $("[data-gift-done]"), many = $("[data-gift-many]"), guests = $("[data-gift-guests]"), rings = $("[data-gift-rings]"), topRow = title.parentNode;
  function label(set, k) { return set.filter(function (x) { return x[0] === k; })[0][1]; }
  function link(p) { return root.PynUtil ? root.PynUtil.pieceLink(p) : p.url; }

  function asks(three) {
    var names = three.map(function (p) { return p.name; });
    $("[data-gift-send]").href = "https://wa.me/?text=" + encodeURIComponent(W.askText + "\n" + three.map(function (p) { return p.name + ", " + Store.price(p.id === "pynora-gift-card" ? W.cardAmount[budget] : p.price) + "\n" + link(p); }).join("\n"));
    var t = W.guestsText.replace("{n}", n).replace("{who}", W.guestsWho).replace("{budget}", label(W.budgets, budget).toLowerCase()).replace("{names}", names.join(", "));
    $("[data-gift-divi]").href = root.PynUtil.waUrl(t); $("[data-gift-divi-t]").textContent = W.guestsAsk.replace("{n}", n);
  }
  function show(first) {
    var three = pick(W, who, budget, Store.get);
    $$("[data-who]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-who") === who ? "true" : "false"); });
    $$("[data-budget]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-budget") === budget ? "true" : "false"); });
    many.hidden = who !== "many"; rings.hidden = $("[data-gift-send]").hidden = who === "many"; $("[data-gift-how]").textContent = who === "many" ? W.howMany : W.how; $("[data-gift-hows]").textContent = who === "many" ? W.howManyShort : W.howShort;
    document.dispatchEvent(new CustomEvent("pyn:gift-who", { detail: { who: who } })); /* the note's ready lines are for the same person */
    asks(three);
    if (first) return;
    done.hidden = true; topRow.appendChild(done); topRow.appendChild($("[data-gift-send]"));
    title.textContent = W.three[who];
    list.classList.remove("is-new"); list.innerHTML = three.map(function (p, i) { return card(W, who, budget, p, Store.price, i); }).join(""); void list.offsetWidth;
    if (!reduce) list.classList.add("is-new");
  }
  function look() { // phones: the first answer comes into view, the choices stay above it where they fit
    if (!phone.matches) return;
    var r = list.getBoundingClientRect(), top = $("[data-gift-tool]").getBoundingClientRect().top, need = Math.min(r.top + 178 - root.innerHeight, top + 60);
    if (need > 0) root.scrollTo({ top: root.scrollY + need, behavior: reduce ? "auto" : "smooth" });
  }
  /* while she types, the button says her number; the box itself is put right (5 to 500) when she leaves it */
  function guestsAre(v, typing) { var x = parseInt(v, 10); if (typing && !x) return; n = Math.max(typing ? 1 : 5, Math.min(500, x || 5)); if (!typing && guests.value !== String(n)) guests.value = n; asks(pick(W, who, budget, Store.get)); }
  sec.addEventListener("click", function (e) {
    var t = e.target, w = t.closest("[data-who]"), b = t.closest("[data-budget]"), a = t.closest("[data-gift-add]"), s = t.closest("[data-step]");
    if (w) { who = w.getAttribute("data-who"); show(); look(); return; }
    if (b) { budget = b.getAttribute("data-budget"); show(); look(); return; }
    if (s) { guestsAre(n + Number(s.getAttribute("data-step"))); return; }
    if (a) {
      var amount = Number(a.getAttribute("data-amount")) || 0;
      Promise.resolve(Store.add(a.getAttribute("data-gift-add"), amount ? { amount: amount, opener: a } : { opener: a })).then(function () {
        var u = a.querySelector("use"); u.setAttribute("href", "#i-check"); a.classList.add("is-in"); setTimeout(function () { u.setAttribute("href", "#i-bag"); a.classList.remove("is-in"); }, 1800);
        if (phone.matches) a.closest("li").appendChild(done); // beside what she just tapped
        done.hidden = false; done.querySelector("[role=status]").textContent = W.added;
      }, function () {});
      return;
    }
    if (t.closest("[data-gift-note]") && Sheets) { Sheets.open("bag", t.closest("[data-gift-note]")); if (root.PynGiftNote) requestAnimationFrame(function () { root.PynGiftNote.open(); }); }
  });
  guests.addEventListener("focus", function () { setTimeout(function () { guests.select(); }, 0); });
  guests.addEventListener("input", function () { guestsAre(guests.value, true); });
  guests.addEventListener("change", function () { guestsAre(guests.value); });
  show(true);
})(typeof window === "undefined" ? this : window);
