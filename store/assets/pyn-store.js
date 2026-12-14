/* Pynora store · the saved list, the bag and the gift note, kept on the device (chunk 23 §8; I2, I3).
   window.PynStore:
     pieces · get(id) · price(n) → "₹1,24,500" (Indian grouping)
     isSaved(id) · toggleSave(id) → true when now saved · saved() → [id, …] (newest first)
     bag() → [{ id, qty }, …] · count() → pieces in the bag · subtotal() → rupees
     add(id) → Promise (resolves with the bag; the page shows a failure note when it rejects)
     setQty(id, n) · remove(id) · note() → text · setNote(text) (an empty note removes it)
     on("saved" | "bag" | "note", fn) → a function that stops listening
   Every button.pn-heart[data-save] and button.pyn-bagbtn[data-add] on the page is wired here by delegation, so copies
   added later (the strip's copies, later sections) work too; hearts with the same id are kept in step.
   In Shopify (chunk 27) bag() and add() move to the cart API; the saved list and the note stay as they are. */
(function () {
  "use strict";
  var KEYS = { saved: "pyn.saved.v1", bag: "pyn.bag.v1", note: "pyn.note.v1" };
  var MAX_QTY = 9, NOTE_MAX = 150;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  var data = { whatsapp: "", shop: {}, pieces: [] };
  try { data = JSON.parse(document.getElementById("pyn-data").textContent); } catch (e) { /* the page still works without pieces */ }
  var byId = {};
  (data.pieces || []).forEach(function (p) { byId[p.id] = p; });

  function read(key, fallback) {
    try { var v = window.localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; }
  }
  function write(key, value) { try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode: kept for this visit */ } }

  var state = { saved: [], bag: [], note: "" };
  function load() {
    var s = read(KEYS.saved, []), b = read(KEYS.bag, []), n = read(KEYS.note, "");
    state.saved = Array.isArray(s) ? s.filter(function (id) { return byId[id]; }) : [];
    state.bag = Array.isArray(b) ? b.filter(function (l) { return l && byId[l.id]; }).map(function (l) {
      return { id: l.id, qty: Math.max(1, Math.min(MAX_QTY, parseInt(l.qty, 10) || 1)) };
    }) : [];
    state.note = typeof n === "string" ? n.slice(0, NOTE_MAX) : "";
  }
  load();

  var listeners = { saved: [], bag: [], note: [] };
  function emit(name) {
    (listeners[name] || []).slice().forEach(function (fn) { try { fn(api); } catch (e) { setTimeout(function () { throw e; }); } });
    document.dispatchEvent(new CustomEvent("pyn:store", { detail: { name: name } }));
  }

  var fmt = (window.Intl && Intl.NumberFormat) ? new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }) : null;
  function price(n) { n = Math.round(Number(n) || 0); return "₹" + (fmt ? fmt.format(n) : String(n)); }

  function line(id) { for (var i = 0; i < state.bag.length; i++) if (state.bag[i].id === id) return state.bag[i]; return null; }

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
    bag: function () { return state.bag.map(function (l) { return { id: l.id, qty: l.qty }; }); },
    count: function () { return state.bag.reduce(function (s, l) { return s + l.qty; }, 0); },
    subtotal: function () { return state.bag.reduce(function (s, l) { return s + (byId[l.id] ? byId[l.id].price * l.qty : 0); }, 0); },
    add: function (id) {
      if (!byId[id]) return Promise.reject(new Error("unknown piece"));
      var l = line(id);
      if (l) l.qty = Math.min(MAX_QTY, l.qty + 1); else state.bag.push({ id: id, qty: 1 });
      write(KEYS.bag, state.bag); emit("bag");
      return Promise.resolve(api.bag());
    },
    setQty: function (id, n) {
      var l = line(id); if (!l) return;
      n = Math.max(1, Math.min(MAX_QTY, parseInt(n, 10) || 1));
      if (n === l.qty) return;
      l.qty = n; write(KEYS.bag, state.bag); emit("bag");
    },
    remove: function (id) {
      var before = state.bag.length;
      state.bag = state.bag.filter(function (l) { return l.id !== id; });
      if (state.bag.length !== before) { write(KEYS.bag, state.bag); emit("bag"); }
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

  /* Another tab changed the list or the bag: follow it */
  window.addEventListener("storage", function (e) {
    if (e.key === KEYS.saved || e.key === KEYS.bag || e.key === KEYS.note || e.key === null) {
      load(); emit("saved"); emit("bag"); emit("note");
    }
  });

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
      try { p = Promise.resolve(api.add(bagBtn.getAttribute("data-add"))); } catch (err) { p = Promise.reject(err); }
      p.then(function () { added(bagBtn); }, function () { failed(bagBtn); })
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
