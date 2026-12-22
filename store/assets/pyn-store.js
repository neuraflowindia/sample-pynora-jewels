/* Pynora store · the saved list, the bag and the gift note, kept on the device (chunk 23 §8; I2, I3).
   window.PynStore:
     pieces · get(id) · price(n) → "₹1,24,500" (Indian grouping)
     isSaved(id) · toggleSave(id) → true when now saved · saved() → [id, …] (newest first)
     bag() → [{ key, id, qty, size, amount, note, price }, …] (copies): one line per piece AND choice. key is the id, plus
       "|size", "|amount" and a short hash of the line's own note where it has them; price is for one (a gift card's is
       the amount she chose). count() → pieces in the bag · subtotal() → rupees
     add(id, { size, amount, note, opener }) → Promise (resolves with the bag; all options may be left out). A piece that
       comes in sizes never goes in without one: the size given, else her known size when it is made, else the size
       sheet (PynSize, pyn-size.js) asks. When she closes the sheet it rejects with an error whose cancelled is true.
     addAll(ids, opener) → the same for several pieces: asks what it must first, then adds them all (or none)
     setQty(key, n) · remove(key) (a plain id also works while only one line has it)
     change(key, { size, amount, note }) → the line's new key (same place; joins an equal line)
     put(line, place) → a removed line back where it was (undo)
     size("ring" | "bangle") → her size or null · setSize(kind, value) (remembered on the device; empty forgets it)
     note() → the order's gift note · setNote(text) (an empty note removes it)
     due() → { total, now, later }: what she pays now and what before it leaves. A made-to-order piece is half now, half
       before it leaves; everything else is paid now. due(line) → the same for one line of the bag
     cards() → true when the bag holds nothing but gift cards
     checkout → "whatsapp" or "shopify" (PYN_CHECKOUT below) · orderText() → the whole order written out for Divi
     atCounter() → true when the post is too slow for her day but she is near enough to Karnal to fetch it
     orderUrl() → Divi's chat with that order in it · empty() → the bag and its gift note, gone (the order is with Divi)
     on("saved" | "bag" | "note" | "size" | "added", fn) → a function that stops listening. "added" comes after every
       add() or addAll() that went in, from any page: fn(store, { ids, opener, lines }), lines: the bag's lines that
       grew, with the size each went in with. pyn-added.js answers it in words
   Checkout: every <button data-checkout>. byDivi() → true when Divi takes this bag's order: always while PYN_CHECKOUT is
   "whatsapp" (the store runs without Shopify); with "shopify" for a bag that holds a made-to-order piece or goes abroad.
   Then the button says "Order on WhatsApp", and a tap opens her chat with the order and says "pyn:ordered" on document:
   pyn-order.js shows what happens next. Otherwise the button keeps its own word, "Checkout", and the theme's pyn-cart.js
   answers the tap. The theme converter sets PYN_CHECKOUT.
   Every button.pn-heart[data-save] and button.pyn-bagbtn[data-add] (with data-add-size="2.6" where the button already
   says the size) on the page is wired here by delegation, so copies added later (the strip's copies, later sections)
   work too; hearts with the same id are kept in step.
   In Shopify (chunk 27) bag() and add() move to the cart API; the saved list and the note stay as they are. */
(function () {
  "use strict";
  var KEYS = { saved: "pyn.saved.v1", bag: "pyn.bag.v1", note: "pyn.note.v1", sizes: "pyn.sizes.v1" };
  var MAX_QTY = 9, NOTE_MAX = 150;
  var PYN_CHECKOUT = "whatsapp"; /* "whatsapp" or "shopify" */
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  var data = { whatsapp: "", shop: {}, pieces: [] };
  try { data = JSON.parse(document.getElementById("pyn-data").textContent); } catch (e) { /* the page still works without pieces */ }
  var byId = {};
  (data.pieces || []).forEach(function (p) { byId[p.id] = p; });

  function read(key, fallback) {
    try { var v = window.localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; }
  }
  function write(key, value) { try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode: kept for this visit */ } }

  /* ---------- A bag line: one piece in one choice ---------- */
  function tidy(text) { return String(text == null ? "" : text).trim().slice(0, NOTE_MAX); }
  function hash(text) { for (var h = 5381, i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0; return h.toString(36); }
  function isCard(p) { return !!(p && (p.amounts || /gift-card$/.test(p.id))); } /* only a gift card's price is hers to choose */
  function makes(p, size) { return !!(p && p.sizes && size != null && p.sizes.indexOf(String(size)) !== -1); }
  function clampQty(n) { return Math.max(1, Math.min(MAX_QTY, parseInt(n, 10) || 1)); }
  function makeLine(id, o) {
    var p = byId[id], amount = isCard(p) ? Math.round(Number(o.amount)) || 0 : 0;
    var l = { id: id, qty: clampQty(o.qty), size: makes(p, o.size) ? String(o.size) : null, amount: amount > 0 ? amount : null, note: tidy(o.note) };
    l.key = id + (l.size ? "|" + l.size : "") + (l.amount ? "|" + l.amount : "") + (l.note ? "|" + hash(l.note) : "");
    return l;
  }
  function unit(l) { return l.amount || (byId[l.id] ? byId[l.id].price : 0); }
  function copy(l) { return { key: l.key, id: l.id, qty: l.qty, size: l.size, amount: l.amount, note: l.note, price: unit(l) }; }
  /* puts a line in: an equal line already there takes its quantity, else it goes in at its place (the end by default) */
  function place(list, l, at) {
    for (var i = 0; i < list.length; i++) if (list[i].key === l.key) { list[i].qty = Math.min(MAX_QTY, list[i].qty + l.qty); return list[i]; }
    list.splice(at == null ? list.length : Math.max(0, Math.min(list.length, at)), 0, l);
    return l;
  }

  var state = { saved: [], bag: [], note: "", sizes: {} };
  function load() {
    var s = read(KEYS.saved, []), b = read(KEYS.bag, []), n = read(KEYS.note, "");
    state.saved = Array.isArray(s) ? s.filter(function (id) { return byId[id]; }) : [];
    state.bag = [];
    if (Array.isArray(b)) b.forEach(function (l) { if (l && byId[l.id]) place(state.bag, makeLine(l.id, l)); }); /* old bags hold only { id, qty } */
    var z = read(KEYS.sizes, {}) || {};
    state.sizes = {};
    ["ring", "bangle"].forEach(function (k) { if (typeof z[k] === "string" && z[k]) state.sizes[k] = z[k]; });
    state.note = typeof n === "string" ? n.slice(0, NOTE_MAX) : "";
  }
  load();
  function keep() {
    write(KEYS.bag, state.bag.map(function (l) {
      var o = { id: l.id, qty: l.qty };
      if (l.size) o.size = l.size; if (l.amount) o.amount = l.amount; if (l.note) o.note = l.note;
      return o;
    }));
    emit("bag");
  }

  var listeners = { saved: [], bag: [], note: [], size: [], added: [] };
  function emit(name, detail) {
    (listeners[name] || []).slice().forEach(function (fn) { try { fn(api, detail); } catch (e) { setTimeout(function () { throw e; }); } });
    document.dispatchEvent(new CustomEvent("pyn:store", { detail: { name: name } }));
  }

  var fmt = (window.Intl && Intl.NumberFormat) ? new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }) : null;
  function price(n) { n = Math.round(Number(n) || 0); return "₹" + (fmt ? fmt.format(n) : String(n)); }

  /* by key; a plain id while only one line has it */
  function line(key) {
    var hits = state.bag.filter(function (l) { return l.key === key; });
    if (!hits.length) hits = state.bag.filter(function (l) { return l.id === key; });
    return hits.length === 1 ? hits[0] : null;
  }
  function cancelled() { var e = new Error("no size chosen"); e.cancelled = true; return e; }
  /* the size a piece goes in with: the one given, her own, or the one she picks in the size sheet */
  function sizeFor(id, given, opener) {
    var p = byId[id];
    if (!p || !p.sizes) return Promise.resolve(null);
    if (makes(p, given)) return Promise.resolve(String(given));
    if (makes(p, api.size(p.sizeOf))) return Promise.resolve(api.size(p.sizeOf));
    if (!window.PynSize) return Promise.reject(new Error("no size sheet"));
    return window.PynSize.ask(id, opener).then(function (size) { if (!size) throw cancelled(); return size; });
  }

  var api = {
    whatsapp: data.whatsapp || "",
    shop: data.shop || {},
    pieces: data.pieces || [],
    noteMax: NOTE_MAX,
    get: function (id) { return byId[id] || null; },
    price: price,
    isSaved: function (id) { return state.saved.indexOf(id) !== -1; },
    toggleSave: function (id) {
      if (!byId[id]) return false;
      var i = state.saved.indexOf(id), now = i === -1;
      if (now) state.saved.unshift(id); else state.saved.splice(i, 1);
      write(KEYS.saved, state.saved); emit("saved"); return now;
    },
    saved: function () { return state.saved.slice(); },
    bag: function () { return state.bag.map(copy); },
    count: function () { return state.bag.reduce(function (s, l) { return s + l.qty; }, 0); },
    subtotal: function () { return state.bag.reduce(function (s, l) { return s + unit(l) * l.qty; }, 0); },
    checkout: PYN_CHECKOUT,
    due: function (one) {
      var d = { total: 0, now: 0, later: 0 };
      (one ? [one] : state.bag).forEach(function (l) {
        var sum = unit(l) * l.qty, p = byId[l.id], half = p && p.madeToOrder ? Math.floor(sum / 2) : 0;
        d.total += sum; d.later += half; d.now += sum - half;
      });
      return d;
    },
    cards: function () { return state.bag.length > 0 && state.bag.every(function (l) { return isCard(byId[l.id]); }); },
    orderText: orderText,
    orderUrl: function () { return "https://wa.me/" + (api.whatsapp || "919991263699") + "?text=" + encodeURIComponent(orderText()); },
    empty: function () { if (state.bag.length) { state.bag = []; keep(); } api.setNote(""); },
    add: function (id, opts) {
      if (!byId[id]) return Promise.reject(new Error("unknown piece"));
      var o = opts || {};
      function go(size) { place(state.bag, makeLine(id, { size: size, amount: o.amount, note: o.note, qty: 1 })); keep(); return api.bag(); }
      var p = byId[id];
      if (!p.sizes) return Promise.resolve(go(null)); /* in the bag at once, as before */
      if (makes(p, o.size)) return Promise.resolve(go(o.size));
      if (makes(p, api.size(p.sizeOf))) return Promise.resolve(go(api.size(p.sizeOf)));
      return sizeFor(id, null, o.opener).then(go);
    },
    addAll: function (ids, opener) {
      var sizes = {};
      return ids.filter(function (id) { return byId[id]; }).reduce(function (q, id) {
        return q.then(function () { return sizeFor(id, null, opener); }).then(function (size) { sizes[id] = size; });
      }, Promise.resolve()).then(function () {
        ids.forEach(function (id) { if (byId[id]) place(state.bag, makeLine(id, { size: sizes[id], qty: 1 })); });
        keep(); return api.bag();
      });
    },
    setQty: function (key, n) {
      var l = line(key); if (!l) return;
      n = clampQty(n);
      if (n === l.qty) return;
      l.qty = n; keep();
    },
    remove: function (key) {
      var l = line(key); if (!l) return;
      state.bag.splice(state.bag.indexOf(l), 1); keep();
    },
    change: function (key, opts) {
      var l = line(key); if (!l) return null;
      var o = opts || {}, at = state.bag.indexOf(l);
      var next = makeLine(l.id, { qty: l.qty, size: "size" in o ? o.size : l.size, amount: "amount" in o ? o.amount : l.amount, note: "note" in o ? o.note : l.note });
      if (next.key === l.key) return l.key;
      state.bag.splice(at, 1); place(state.bag, next, at); keep();
      return next.key;
    },
    put: function (l, at) { if (l && byId[l.id]) { place(state.bag, makeLine(l.id, l), at); keep(); } },
    size: function (kind) { return state.sizes[kind] || null; },
    setSize: function (kind, value) {
      if (kind !== "ring" && kind !== "bangle") return;
      value = value ? String(value) : "";
      if ((state.sizes[kind] || "") === value) return;
      if (value) state.sizes[kind] = value; else delete state.sizes[kind];
      write(KEYS.sizes, state.sizes); emit("size");
    },
    note: function () { return state.note; },
    setNote: function (text) {
      text = String(text == null ? "" : text).replace(/\s+$/, "").replace(/^\s+/, "").slice(0, NOTE_MAX);
      if (text === state.note) return;
      state.note = text;
      if (text) write(KEYS.note, text); else { try { window.localStorage.removeItem(KEYS.note); } catch (e) { /* nothing kept */ } }
      emit("note");
    },
    on: function (name, fn) {
      if (!listeners[name]) return function () {};
      listeners[name].push(fn);
      return function () { listeners[name] = listeners[name].filter(function (f) { return f !== fn; }); };
    }
  };
  window.PynStore = api;

  /* ---------- Checkout ---------- */
  /* The order as she would write it to Divi: every piece with its size and price, what she pays when, her note, where to
     and by when (and what to do when the post is too slow for her day), then the two things still open: her address (or the
     gift card's email) and how to pay */
  /* too soon by post, but near enough to Karnal for her to fetch it: then nobody needs her address */
  api.atCounter = function () {
    var A = window.PynArrives, at = A && A.place ? A.place() : {}, a = at.date && !at.abroad && !api.cards() ? A.by("bag", at.pin, at.date) : null;
    return !!(a && a.status === "no" && a.near && !a.made);
  };
  /* a gift card's note may hold where it goes: "For Simran, simran@mail.com: Happy birthday" (section-pyn-piece-part.js) →
     { mail, words }; askEmail() → how many cards in the bag still need an address */
  function sent(l) {
    var m = isCard(byId[l.id]) ? /^For (?:([^@]{1,40}?), )?([^\s@:,]+@[^\s@:,]+)(?:: ([\s\S]+))?$/.exec(l.note) : null;
    return m ? { mail: m[2], words: m[1] ? "For " + m[1] + (m[3] ? ": " + m[3] : "") : m[3] || "" } : { mail: "", words: l.note };
  }
  api.askEmail = function () { return state.bag.filter(function (l) { return isCard(byId[l.id]) && !sent(l).mail; }).length; };
  function orderText() {
    var d = api.due(), out = ["Hi Divi, I would like to order:", ""], A = window.PynArrives, at = A && A.place ? A.place() : {};
    var cards = api.askEmail(), only = api.cards(), fetch = api.atCounter(), ask = [];
    state.bag.forEach(function (l, i) {
      var p = byId[l.id];
      out.push((i + 1) + ". " + p.name + (l.size ? ", size " + l.size : "") + (l.qty > 1 ? ", quantity " + l.qty : "") + " · " + price(unit(l) * l.qty) + (p.madeToOrder ? " (made to order)" : ""));
      var go = sent(l);
      if (go.mail) out.push("   Email it to " + go.mail);
      if (go.words) out.push("   Words on it: “" + go.words + "”");
    });
    out.push("", "Total " + price(d.total));
    if (d.later) out.push(price(d.now) + " now, " + price(d.later) + " before it leaves");
    if (state.note) out.push("", "Gift note: “" + state.note + "”");
    if (!only) {
      var a = A && at.date ? A.by("bag", at.country || at.pin, at.date) : null, army = /^9/.test(at.pin || "");
      out.push("");
      if (at.abroad) out.push(at.name ? "Please send it to " + at.name + "." : "I live outside India.");
      else if (at.pin) out.push("PIN code " + at.pin + (army ? ", army post. How many days will it take?" : ""));
      if (at.date) out.push("I need it by " + A.day(at.date) + (a && a.status === "no" ? ". That is too soon by post. " + (fetch ? "Can you keep it for me at the counter in Karnal?" : "What is possible?")
        : a && a.status === "close" ? ". It will be close. Can you hurry it?" : "."));
      if (!fetch) ask.push("Shall I send you my address here" + (cards ? ", and the email address for the gift card?" : "?"));
      else if (cards) ask.push("Shall I send you the email address for the gift card here?");
    } else if (cards) ask.push("Shall I send you the email address for the " + (cards > 1 || state.bag[0].qty > 1 ? "gift cards" : "gift card") + " here?");
    ask.push(at.abroad && !only ? "What will the delivery cost, and how do I pay?" : "How do I pay?");
    out.push("", ask.join(" "));
    return out.join("\n").replace(/\n{3,}/g, "\n\n");
  }
  /* Who takes this bag's order. While PYN_CHECKOUT is "whatsapp": Divi, always. With "shopify": Shopify's checkout, but Divi
     still takes a bag it cannot serve: made to order (half now, half before it leaves; the checkout only knows the full
     price) and a land abroad (she names the delivery cost first) */
  api.byDivi = function () {
    var A = window.PynArrives, at = A && A.place ? A.place() : {};
    return PYN_CHECKOUT === "whatsapp" || api.due().later > 0 || !!at.abroad && !api.cards();
  };
  var buttons = Array.prototype.slice.call(document.querySelectorAll("[data-checkout]")), kept = buttons.map(function (b) { return b.innerHTML; });
  function label() {
    var divi = api.byDivi();
    buttons.forEach(function (b, i) {
      if (b.classList.contains("is-wa") === divi) return;
      b.classList.toggle("is-wa", divi);
      b.innerHTML = divi ? '<svg class="pyn-ico pyn-ico--fill" aria-hidden="true"><use href="#i-wa"/></svg><span>Order on WhatsApp</span>' : kept[i];
    });
  }
  label(); api.on("bag", label);
  document.addEventListener("pyn:arrives", label); document.addEventListener("DOMContentLoaded", label);
  /* bubble phase: pyn-size.js, in the capture phase, first asks for a size that is missing */
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-checkout]");
    if (!b || e.defaultPrevented || !state.bag.length || !api.byDivi()) return;
    e.preventDefault();
    var url = api.orderUrl(), w = window.open(url, "_blank");
    if (w) w.opener = null; else location.href = url; /* a browser that opens no second window */
    document.dispatchEvent(new CustomEvent("pyn:ordered", { detail: { opener: b } }));
  });
  /* "added" once the piece is truly in: wrapped last, after the theme's pyn-cart.js has put Shopify's answer in between */
  document.addEventListener("DOMContentLoaded", function () {
    ["add", "addAll"].forEach(function (k) {
      var own = api[k];
      api[k] = function (what, o) {
        var was = {}, p, opener = k === "add" ? o && o.opener : o;
        api.bag().forEach(function (l) { was[l.key] = l.qty; });
        p = own.apply(api, arguments);
        p.then(function () { emit("added", { ids: [].concat(what), opener: opener || null, lines: api.bag().filter(function (l) { return l.qty > (was[l.key] || 0); }) }); }, function () { /* the caller says so */ });
        return p;
      };
    });
  });

  /* Another tab changed the list or the bag: follow it. The browser's Back may also show a page as she left it, with the
     bag as it was then: read it again */
  function again() { load(); emit("saved"); emit("bag"); emit("note"); emit("size"); }
  window.addEventListener("storage", function (e) {
    if (e.key === KEYS.saved || e.key === KEYS.bag || e.key === KEYS.note || e.key === KEYS.sizes || e.key === null) again();
  });
  window.addEventListener("pageshow", function (e) { if (e.persisted) again(); });

  /* ---------- Hearts (I2): every heart with the same id in step ---------- */
  function syncHearts(scope) {
    var hearts = (scope || document).querySelectorAll("button.pn-heart[data-save]");
    for (var i = 0; i < hearts.length; i++) {
      var on = api.isSaved(hearts[i].getAttribute("data-save")) ? "true" : "false";
      if (hearts[i].getAttribute("aria-pressed") !== on) hearts[i].setAttribute("aria-pressed", on);
    }
  }
  api.on("saved", function () { syncHearts(); });

  function bloom(btn) {
    if (reduce.matches) return;
    btn.classList.remove("is-blooming");
    void btn.offsetWidth; /* restart the bloom */
    btn.classList.add("is-blooming");
    clearTimeout(btn._pynBloom);
    btn._pynBloom = setTimeout(function () { btn.classList.remove("is-blooming"); }, 760);
  }

  /* ---------- Add to bag (I3): tick for 1.8 s; on failure a shake and one line for 3 s ---------- */
  function setIcon(btn, href) {
    var use = btn.querySelector("svg.pyn-ico use");
    if (!use) return;
    if (!btn._pynIcon) btn._pynIcon = use.getAttribute("href") || "#i-bag";
    use.setAttribute("href", href || btn._pynIcon);
  }
  function added(btn) {
    clearTimeout(btn._pynTick);
    btn.classList.remove("is-added"); void btn.offsetWidth;
    setIcon(btn, "#i-check"); btn.classList.add("is-added");
    btn._pynTick = setTimeout(function () { setIcon(btn, null); btn.classList.remove("is-added"); }, 1800);
  }
  function failed(btn) {
    btn.classList.remove("is-shake"); void btn.offsetWidth;
    if (!reduce.matches) btn.classList.add("is-shake");
    setTimeout(function () { btn.classList.remove("is-shake"); }, 260);
    var card = btn.closest(".pyn-card"), host = card || btn.parentElement, note;
    if (!host) return;
    note = host.querySelector(":scope > .pyn-card__fail, :scope > .pyn-fail");
    if (!note) {
      note = document.createElement("span");
      note.className = card ? "pyn-card__fail" : "pyn-fail";
      note.setAttribute("role", "status");
      if (!card && getComputedStyle(host).position === "static") host.style.position = "relative";
      host.appendChild(note);
    }
    note.textContent = "Couldn't add. Try again.";
    clearTimeout(note._pynHide);
    note._pynHide = setTimeout(function () { if (note.parentNode) note.parentNode.removeChild(note); }, 3000);
  }

  /* Bubble phase, so a section that cancels a click (the strip after a drag) can stop it first */
  document.addEventListener("click", function (e) {
    if (e.defaultPrevented) return;
    var heart = e.target.closest && e.target.closest("button.pn-heart[data-save]");
    if (heart) {
      e.preventDefault();
      var now = api.toggleSave(heart.getAttribute("data-save"));
      if (now) bloom(heart);
      return;
    }
    var bagBtn = e.target.closest && e.target.closest("button.pyn-bagbtn[data-add]");
    if (bagBtn) {
      e.preventDefault();
      if (bagBtn._pynBusy) return;
      bagBtn._pynBusy = true;
      var p;
      try { p = Promise.resolve(api.add(bagBtn.getAttribute("data-add"), { size: bagBtn.getAttribute("data-add-size"), opener: bagBtn })); } catch (err) { p = Promise.reject(err); }
      p.then(function () { added(bagBtn); }, function (err) { if (!(err && err.cancelled)) failed(bagBtn); })
        .then(function () { bagBtn._pynBusy = false; });
    }
  });

  /* Copies added later (for example the strip's copies) start in step */
  syncHearts();
  if ("MutationObserver" in window) {
    var pending = false;
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) if (list[i].addedNodes.length) { pending = true; break; }
      if (pending) { pending = false; syncHearts(); }
    }).observe(document.body, { childList: true, subtree: true });
  }
})();
