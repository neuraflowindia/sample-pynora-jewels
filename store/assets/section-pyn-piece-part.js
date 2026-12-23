/* Pynora store · the product page, the part each kind of piece needs (chunk 28 J), in the buy box:
   - Sizes (rings, bangles): her known size (PynStore.size) is chosen already; a pick shows its inner width, becomes her
     size everywhere (setSize) and goes into the bag with the piece. No size chosen: Add to bag opens the size sheet.
     "Find my size" goes straight to the size finder (the rings' or the bangles' page) with ?for=<this piece>, so that page
     can bring her back, and the size she found is chosen when she is back; the size sheet's own link does the same.
   - Choices of its own (colour, size, finish; up to three rows): PynSize.chooser (pyn-size.js) keeps them; the price here
     and in the bars, the price before it, and the picture follow what she picks. Add to bag asks for what is still open.
   - A link that names one of the piece's variants (?variant=…, as Google and Shopify write it) opens the page at that one.
   - The gift card: the amount she picks is the price on the page and in the bars; "To", the address it is emailed to and
     "Your words" travel with it, and the first picture shows them as she types. No card goes into the bag without an address
     that can be one.
     The card she has put in her bag stays the one on this page (after a reload too): another amount or other words turn the
     button into "Save the change", and "Add another card" clears the page for a second one.
   - "Will it reach me in time?": one line that opens the form, in place on phones, above the line on laptops (there it
     closes with Escape or a click outside too); once she has answered, the line says the day.
   - "Send to Mummy": the phone's own share sheet where there is one, else WhatsApp, where she picks who.
   window.PynPiece.choice() → { size } or { amount, note }: what Add to bag puts in (section-pyn-piece-opening.js);
   ready() → true, or false when the gift card's address is still missing (its field is marked) ·
   changes() → true while the page differs from her card in the bag · save() puts the change into that card. */
(function () {
  "use strict";
  var sec = document.querySelector('[data-section="pyn-piece-opening"]'), Store = window.PynStore;
  if (!sec) return;
  var id = sec.getAttribute("data-piece"), doc = document, picked = { size: "", amount: 0 };
  function $(s) { return sec.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(sec.querySelectorAll(s)); }
  function changed() { sec.dispatchEvent(new CustomEvent("pyn-choice")); }
  var self = Store && Store.get(id), asked = new URLSearchParams(location.search).get("variant") || "";
  asked = asked && self && self.variants && Object.keys(self.variants).filter(function (k) { return String(self.variants[k]) === asked; })[0] || "";
  /* the price up here, in the bars, and among the seller's details (there without the price before it) */
  function costs(html) {
    var now = html.replace(/\s*<s\b[\s\S]*?<\/s>/, "");
    Array.prototype.forEach.call(doc.querySelectorAll(".pyn-pp__price .pyn-price, .pyn-pp-bar__price .pyn-price, [data-pp-cost]"), function (p) { var says = p.hasAttribute("data-pp-cost") ? now : html; if (p.innerHTML !== says) p.innerHTML = says; });
  }

  /* ---------- Choices of its own ---------- */
  var choices = $('[data-pp-kind="choice"]'), pick = null, shown = "";
  if (choices && self && self.options && window.PynSize) {
    var pickSay = $("[data-pick-say]");
    var follow = function (now, tapped) {
      var c = now.combo, of = self.options.map(function (o, i) { return o.of && now.picks[i] ? window.PynSize.mm(o.of, now.picks[i]) : 0; }).filter(Boolean)[0];
      picked.size = c ? c.name : ""; costs(now.price);
      pickSay.textContent = [now.note, of ? of + " mm across, inside." : "", pickSay.getAttribute("data-rest")].filter(Boolean).join(" "); pickSay.hidden = !pickSay.textContent;
      if (tapped && c) self.options.forEach(function (o, i) { if (o.of && window.PynSize.mm(o.of, c.values[i])) Store.setSize(o.of, c.values[i]); });
      /* the colour's own picture, as soon as every variant still possible shares it */
      var at = self.combos.filter(function (x) { return x.on && now.picks.every(function (v, i) { return !v || x.values[i] === v; }); }).map(function (x) { return x.pic ? x.at + "" : ""; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
      if (at.length === 1 && at[0] && (tapped || asked) && at[0] !== shown) { shown = at[0]; setTimeout(function () { sec.dispatchEvent(new CustomEvent("pyn-show", { detail: +shown })); }, 0); }
      var bar = doc.querySelector(".pyn-pp-bar__pic"); if (bar && c && c.pic) bar.src = "assets/pyn-" + window.PynUtil.face(self, { size: c.name }) + "-120.webp";
      changed();
    };
    pick = window.PynSize.chooser(self, choices, { name: asked, on: follow });
    Store.on("size", function () { pick.again(); }); /* found in the size finder, in another tab */
    doc.addEventListener("pyn:picked", function (e) { if (e.detail.id === id) pick.set(e.detail.size); });
  }

  /* ---------- Her size ---------- */
  var part = $('[data-pp-kind="size"]');
  if (part && Store) {
    var kind = part.getAttribute("data-size-kind"), chips = $$("[data-pp-size]:not([data-gone])"), line = $("[data-pp-size-line]"), rest = line.getAttribute("data-rest");
    var has = function (v) { return chips.some(function (c) { return c.getAttribute("data-pp-size") === v; }); };
    var mark = function (v) {
      picked.size = v;
      chips.forEach(function (c) {
        var on = c.getAttribute("data-pp-size") === v; c.setAttribute("aria-pressed", String(on));
        if (on) line.textContent = (c.getAttribute("data-mm") ? c.getAttribute("data-mm") + " mm across, inside. " : "") + rest;
      });
      if (!v) line.textContent = rest;
      if (self && self.combos) { var c = Store.combo(self, v); costs(c ? Store.price(c.price) + Store.was(self, 1, v) : Store.cost(self)); }
      changed();
    };
    chips.forEach(function (c) { c.addEventListener("click", function () { var v = c.getAttribute("data-pp-size"); mark(v); if (c.getAttribute("data-mm")) Store.setSize(kind, v); }); });
    var hers = function () {
      var v = Store.size(kind) || "";
      if (has(v)) { if (v !== picked.size) mark(v); }
      else if (v && !picked.size) line.textContent = "Your size is " + v + "; this one is not made in it. " + rest;
    };
    Store.on("size", hers); if (asked && has(asked)) mark(asked); else hers();
    doc.addEventListener("pyn:picked", function (e) { if (e.detail.id === id && has(e.detail.size)) mark(e.detail.size); });
    // back from the size finder with the browser's Back: the page is as she left it, so read her size again
    window.addEventListener("pageshow", function (e) { if (e.persisted) window.dispatchEvent(new StorageEvent("storage", { key: "pyn.sizes.v1" })); });
  }
  /* "Find my size", here and in the size sheet, brings her back to this piece */
  var find = $(".pyn-ppf__find"), guide = find && doc.querySelector('[data-size-guide="' + find.getAttribute("data-of") + '"]');
  [find, guide].forEach(function (a) { if (a) a.setAttribute("href", a.getAttribute("href").split(/[?#]/)[0] + "?for=" + encodeURIComponent(id) + "#size"); });

  /* ---------- The gift card ---------- */
  var card = $('[data-pp-kind="card"]');
  if (card && Store) {
    var amounts = $$("[data-pp-amount]"), to = $("[data-pp-to]"), mail = $("[data-pp-email]"), words = $("[data-pp-note]"), MAX = Store.noteMax || 150;
    var adds = Array.prototype.slice.call(doc.querySelectorAll("[data-pp-add]")), mailSays = $("[data-pp-email-says]"), wordsSay = $("[data-pp-words-says]"), left = false;
    var pay = function (n) {
      picked.amount = n;
      amounts.forEach(function (b) { b.setAttribute("aria-pressed", String(+b.getAttribute("data-pp-amount") === n)); });
      costs(Store.price(n));
      edited();
    };
    /* where it goes: checked as she types; told only once she has left the field or pressed the button; the slips of the
       finger people make most ("gmial.com") are offered put right */
    var good = function () { return Store.isMail(mail.value); };
    var SLIPS = [[/^g(?:mial|mal|amil|nail|mai|maill|mali)\.com$|^gmail\.(?:co|cm|con|cim|om|in)$/i, "gmail.com"], [/^ya(?:ho|hooo|hho)\.com$|^yahoo\.(?:con|cm|om)$/i, "yahoo.com"], [/^hot(?:mial|mal|mai)\.com$|^hotmail\.(?:con|co|cm)$/i, "hotmail.com"], [/^out(?:lok|llook|look)\.(?:con|co|cm)$|^outlok\.com$/i, "outlook.com"], [/^rediffmail\.(?:con|co|cm)$|^redifmail\.com$/i, "rediffmail.com"]];
    var tell = function (el, box, text, fix) {
      if (text) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid");
      if (box._fix === fix && box.textContent === (fix ? "Did you mean " + fix + "?" : text)) return;
      box._fix = fix; box.textContent = fix ? "" : text;
      if (fix) { var b = doc.createElement("button"); b.type = "button"; b.className = "pyn-ppf__fix"; b.textContent = "Did you mean " + fix + "?"; b.addEventListener("click", function () { mail.value = fix; edited(); mail.focus(); }); box.appendChild(b); }
    };
    var over = function () { return cardNote().length - MAX; };
    var check = function () {
      var typed = !!mail.value.trim(), ok = good(), long = over(), at = mail.value.trim().split("@"), slip = ok && left ? SLIPS.filter(function (x) { return x[0].test(at[1]); })[0] : null;
      if (!typed) left = false;
      tell(mail, mailSays, typed && !ok && left ? "Check the email address" : "", slip ? at[0] + "@" + slip[1] : "");
      tell(words, wordsSay, long > 0 ? long + (long === 1 ? " letter" : " letters") + " too many" : "", "");
      /* the field stops at its last letter: from fifteen before it, the count stands under it */
      var near = long <= 0 && words.value.length >= words.maxLength - 15; wordsSay.classList.toggle("is-count", near); if (near) wordsSay.textContent = words.value.length + " / " + words.maxLength;
      adds.forEach(function (b) { if ((typed && !ok) || long > 0) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled"); });
    };
    /* Add to bag asks first: true, or the field that still needs her is marked and has the cursor */
    var ready = function () {
      if (good() && over() <= 0) return true;
      if (good()) { words.focus(); return false; }
      left = !!mail.value.trim(); check(); if (!left) tell(mail, mailSays, "Where should it go?", "");
      mail.focus(); return false;
    };
    var edited = function () { check(); draw(); changed(); };
    amounts.forEach(function (b) { b.addEventListener("click", function () { pay(+b.getAttribute("data-pp-amount")); }); if (b.getAttribute("aria-pressed") === "true") picked.amount = +b.getAttribute("data-pp-amount"); });
    var first = picked.amount;
    [to, mail, words].forEach(function (f) { f.addEventListener("input", edited); });
    mail.addEventListener("blur", function () { if (mail.value.trim()) { left = true; check(); } });

    /* The picture with her own name, words and amount: the first picture is drawn again, and what the glass and the full
       screen show follows it. Before she types, the picture is as it was made */
    var own = $("[data-pp-own]"), photo = own && own.parentNode.querySelector("img"), base = null, wait = 0, made = "", big = doc.querySelector('[data-vi="0"] img');
    var G = own ? JSON.parse(own.getAttribute("data-pp-own")) : null, was = photo ? { zoom: photo.getAttribute("data-zoom"), big: big && big.getAttribute("src") } : null;
    var SCRIPT = 'Parisienne, "Tiro Devanagari Hindi", cursive', TITLE = '"Tiro Devanagari Hindi", serif';
    var shows = function (zoom, large) { photo.setAttribute("data-zoom", zoom); if (big) big.src = large; if (made && made !== zoom) URL.revokeObjectURL(made); made = zoom === was.zoom ? "" : zoom; };
    var wrapped = function (c, text, wide) {
      return text.split(" ").reduce(function (rows, w) { var last = rows[rows.length - 1]; if (last && c.measureText(last + " " + w).width <= wide) rows[rows.length - 1] = last + " " + w; else rows.push(w); return rows; }, []);
    };
    var plain = function () { return !to.value.trim() && !words.value.trim() && picked.amount === first; };
    var paint = function () {
      if (!base.naturalWidth || plain()) return;
      var k = own.width / 1024, c = own.getContext("2d"), who = to.value.trim(), say = words.value.trim().replace(/\s+/g, " "), hers = who || say;
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(base, 0, 0, own.width, own.height); c.setTransform(k, 0, 0, k, 0, 0); c.textAlign = "center";
      var tint = function (x, y, else_) { try { var d = c.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data; return "rgb(" + d[0] + "," + d[1] + "," + d[2] + ")"; } catch (e) { return else_; } }; /* the very shade beside the words, so no edge shows */
      if (hers) {
        c.fillStyle = tint(G.x + 8, G.foot - 2, "#9E1B32"); c.fillRect(G.x, G.top, G.w, G.foot - G.top);
        var down = say ? 0 : 44, px = 45, fit = function (t, font, wide) { do c.font = font.replace("$", px); while (c.measureText(t).width > wide && (px -= 1) > 20); };
        c.fillStyle = "#FFFDF8";
        if (who) { fit(who + ",", "400 $px " + TITLE, G.w - 50); c.fillText(who + ",", G.cx, G.name + down); c.font = "400 38px " + TITLE; c.fillText("a gift for you", G.cx, G.gift + down); }
        else { c.font = "400 45px " + TITLE; c.fillText("A gift for you", G.cx, G.name + 28); }
        if (say) {
          var size = 39, rows; do { c.font = "400 " + size + "px " + SCRIPT; rows = wrapped(c, say, G.w - 56); } while (rows.length * size * 1.13 > 94 && (size -= 2) > 20);
          var step = size * 1.13, y = G.say + 22 - (rows.length - 1) * step / 2; c.fillStyle = "#E6D3A6";
          rows.forEach(function (r, i) { c.fillText(r, G.cx, y + i * step, G.w - 40); });
        }
      }
      if (picked.amount !== first) { c.fillStyle = tint(G.cx - 156, G.sum, "#FAF6EE"); c.fillRect(G.cx - 150, G.sum - 30, 300, 42); c.fillStyle = "#584A4B"; c.font = "400 26px " + TITLE; c.fillText("Holds " + Store.price(picked.amount), G.cx, G.sum); }
      own.hidden = false; clearTimeout(wait);
      wait = setTimeout(function () { try { own.toBlob(function (f) { if (f && !own.hidden) { var u = URL.createObjectURL(f); shows(u, u); } }, "image/jpeg", .92); } catch (e) { /* the picture as it was made stays there */ } }, 400);
    };
    var draw = function () {
      if (!own || !own.getContext) return;
      if (plain()) { own.hidden = true; clearTimeout(wait); if (made) shows(was.zoom, was.big); return; }
      if (base) { if (base.complete) paint(); return; }
      base = new Image(); base.onload = paint; base.src = was.zoom;
      if (doc.fonts && doc.fonts.load) Promise.all(["400 39px Parisienne", "400 45px " + TITLE].map(function (f) { return doc.fonts.load(f, "Aa₹"); })).then(function () { if (base.complete && !own.hidden) paint(); }, function () {});
    };

    /* her card in the bag, and this page showing it */
    var mine = "", place = -1, many = 0, another = $("[data-pp-another]");
    var cards = function () { return Store.bag().filter(function (l) { return l.id === id; }); };
    var show = function (l) {
      var g = Store.gift(l.note); mine = l.key || ""; to.value = g.who; mail.value = g.mail; words.value = g.say;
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
    another.addEventListener("click", function () { mine = ""; to.value = mail.value = words.value = ""; left = false; another.hidden = true; edited(); to.focus(); });
    /* what she comes with (PynStore.openCard): the card she wants to change, or the amount and the words of a new one */
    var sent = null; try { sent = JSON.parse(window.sessionStorage.getItem("pyn.card.v1")); window.sessionStorage.removeItem("pyn.card.v1"); } catch (e) { /* private mode */ }
    var last = cards().filter(function (l) { return sent && l.key === sent.key; })[0] || (sent && !sent.key ? null : cards().pop());
    if (last) { show(last); sync(); } else if (sent) { show({ amount: amounts.some(function (b) { return +b.getAttribute("data-pp-amount") === +sent.amount; }) && +sent.amount, note: sent.note || "" }); sync(); }
    Store.on("bag", function () { sync(); changed(); });
    var differs = function () { return !!mine && !cards().some(function (l) { return l.key === mine && l.amount === picked.amount && l.note === cardNote(); }); };
    var save = function () { var old = mine; mine = ""; mine = Store.change(old, { amount: picked.amount, note: cardNote() }) || ""; sync(); changed(); };
  }
  /* one line that travels with the card into the bag and the order: "For Simran, simran@mail.com: Happy birthday" */
  function cardNote() { return Store.giftLine({ who: to.value.trim(), mail: mail.value.trim(), say: words.value.trim().replace(/\s+/g, " ") }); }
  window.PynPiece = { choice: function () { return card ? { amount: picked.amount, note: cardNote() } : picked.size ? { size: picked.size } : {}; }, ready: function () { return !(card && Store) || ready(); }, picks: function (of) { return pick && of === id ? pick.now().picks : null; }, changes: function () { return !!(card && Store && differs()); }, save: function () { save(); } };
  changed();

  /* ---------- Will it reach me in time? ---------- */
  var when = $("[data-pp-when]"), box = $("[data-pp-arrives]"), foot = $("[data-pp-foot]"), label = $("[data-pp-when-label]"), ship = $("[data-pp-ship]"), A = window.PynArrives;
  var laptop = window.matchMedia("(min-width: 900px)"), asks = label ? label.textContent : "", home = ship ? ship.textContent : "";
  function open(on, back) {
    if (!when) return;
    when.setAttribute("aria-expanded", String(on)); foot.classList.toggle("is-open", on);
    foot.dispatchEvent(new CustomEvent("pyn:form", { bubbles: true })); /* the opening's hand-over waits while the form is open */
    says();
    if (on) {
      var f = box.querySelector("label:not([hidden]) :is(input, select)"); if (f && (laptop.matches || !f.value)) f.focus({ preventScroll: laptop.matches });
      var below = laptop.matches ? box.getBoundingClientRect().top + box.firstElementChild.scrollHeight + 24 - window.innerHeight : 0; /* where the window ends before the form does */
      if (below > 0) window.scrollBy({ top: below, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    } else if (back) when.focus({ preventScroll: true });
  }
  /* once she has said where, the closed line says the day; abroad, the line under it what the post costs */
  function says() {
    var l = A && A.line ? A.line(id) : "", far = A && A.place && A.place().abroad;
    label.textContent = l && when.getAttribute("aria-expanded") !== "true" ? l : asks;
    if (ship) ship.textContent = far ? "Delivery is " + window.PynStore.price(window.PynStore.farPrice) + " an order. Your country may add duty." : home;
  }
  if (when && box && A) {
    foot.classList.add("has-form"); when.hidden = false;
    when.addEventListener("click", function () { open(when.getAttribute("aria-expanded") !== "true", true); });
    doc.addEventListener("pyn:arrives", says);
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && laptop.matches && when.getAttribute("aria-expanded") === "true") open(false, true); });
    says();
  }

  /* ---------- Send to Mummy ---------- */
  var share = $("[data-pp-share]");
  if (share && navigator.share) share.addEventListener("click", function (e) {
    e.preventDefault();
    navigator.share({ title: doc.title, text: share.getAttribute("data-share-text"), url: location.href.split(/[?#]/)[0] }).catch(function () { /* she closed it */ });
  });
})();
