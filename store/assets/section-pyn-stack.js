/* Pynora store · Build your stack (chunk 28, B5). The arm is a photograph cut from its ground; every piece is the front of
   its own packshot laid round the arm (tools/make-stack-images.py), its inside goes behind the arm. All places are in the
   arm picture's own pixels (1024 × 1536, 3.8 px to a millimetre); the camera (.pyn-bs__cam) scales them to the frame.
   - A tap on a tile slides the piece over the hand on to the wrist; a tap on the piece (or its tile) takes it off.
   - The last piece on sits nearest the hand. With a chooda, a pair goes one above and one below it, the rest to the
     shorter side. On both arms a pair is one each and the rest go to the arm with less on it.
   - What does not fit one arm is offered on both. The stack is kept while the tab is open (sessionStorage), and the link
     sent on WhatsApp opens the same stack (?stack=a,b&chooda=1&arms=2).
   - On a laptop the arm stands with the hand up. On a phone it lies across the screen and runs off both of its edges, so it
     is never a cut-off piece of arm; two arms lie one above the other, a hand to each side. Kaliras hang down either way. */
(function () {
  "use strict";
  var sec = document.querySelector("[data-bs]"), Store = window.PynStore, U = window.PynUtil;
  if (!sec || !Store) return;
  function $(s, r) { return (r || sec).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || sec).querySelectorAll(s)); }
  var DATA = JSON.parse($("[data-bs-data]").textContent), KEY = "pyn.stack.v1";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var H = { "polki-ruby-bangle-pair": 84, "kundan-kadas": 57, "moti-bangle-stack": 114, "vantara-lotus-cuff": 144, "vantara-elephant-kada": 87, "crystal-tennis-bracelet": 34 };
  var INSIDE = { "polki-ruby-bangle-pair": 76, "kundan-kadas": 27, "moti-bangle-stack": 106, "vantara-lotus-cuff": 134, "vantara-elephant-kada": 42 }; /* the height of its inside, as seen past the arm */
  var CHOODA = 268, TOP = 868, FULL = 700, GAP = 4, PAD = 7, SAG = 36, CX = 499, NEVER = 1536;
  var ARM = [[780, 244], [840, 223], [900, 211], [960, 213], [1020, 219], [1080, 226], [1140, 233], [1200, 243], [1260, 253], [1320, 264], [1380, 274], [1440, 284], [1536, 300]];
  function armAt(y) { for (var i = 1; i < ARM.length; i++) if (y <= ARM[i][0]) { var a = ARM[i - 1], b = ARM[i], k = Math.max(0, (y - a[0]) / (b[0] - a[0])); return a[1] + (b[1] - a[1]) * k; } return 300; }

  /* a piece that has sold, or that the shop no longer shows, leaves the row; with none left there is nothing to wear */
  function here(id) { var p = Store.get(id); return !!p && !p.soldOut; }
  var tiles = $$("[data-bs-tile]").filter(function (b) { if (here(b.getAttribute("data-bs-tile"))) return true; (b.closest("li") || b).remove(); return false; });
  if (!tiles.length) { sec.remove(); return; }
  var state = { on: [], chooda: false, arms: 1 }, pending = null, nodes = {}, first = true;
  var view = $("[data-bs-view]"), cam = $("[data-bs-cam]"), arms = $$("[data-bs-arm]"), say = $("[data-bs-say]"), both = $("[data-bs-both]"), sum = $("[data-bs-sum]");

  /* ---------- Where everything sits ---------- */
  function units(on, chooda, n) {
    var out = [[], []], used = [0, 0];
    on.forEach(function (id) {
      var d = DATA[id];
      if (d.hang) {
        if (id === "mini-kaliras") { if (n === 2) { out[0].push({ id: id, k: "l", hang: "l" }); out[1].push({ id: id, k: "l", hang: "l" }); } else { out[0].push({ id: id, k: "l", hang: "l" }); out[0].push({ id: id, k: "r", hang: "r" }); } }
        else out[0].push({ id: id, k: "h", hang: "h" });
        return;
      }
      var h = H[id] + GAP;
      if (d.pair) { [0, 1].forEach(function (i) { var a = n === 2 ? i : 0; out[a].push({ id: id, k: n === 2 ? "p" : "p" + i, h: H[id], half: i }); used[a] += h; }); }
      else { var a = n === 2 && used[1] < used[0] ? 1 : 0; out[a].push({ id: id, k: "s", h: H[id] }); used[a] += h; }
    });
    return out.map(function (list, a) {
      if (a >= n) return { bands: [], hang: [], used: 0, mm: 0 };
      var bands = list.filter(function (u) { return !u.hang; }), hang = list.filter(function (u) { return u.hang; }), up = [], down = [], hu = 0, hd = 0;
      if (chooda) {
        bands.forEach(function (u) {
          var top = u.k.length === 2 ? u.half === 0 : hu <= hd;
          if (top) { up.unshift(u); hu += u.h; } else { down.push(u); hd += u.h; }
        });
        bands = up.concat([{ id: "chooda", k: "c", h: CHOODA }], down);
      } else bands = bands.slice().reverse();
      var y = TOP;
      bands.forEach(function (u) { u.y = y; y += u.h + GAP; });
      hang.forEach(function (u) { u.y = TOP; });
      return { bands: bands, hang: hang, used: y - TOP, mm: bands.reduce(function (s, u) { return s + (u.id === "chooda" ? 0 : DATA[u.id].mm); }, 0) };
    });
  }
  function fits(on, chooda, n) { return units(on, chooda, n).every(function (a) { return a.used <= FULL; }); }

  /* ---------- Drawing ---------- */
  function name(id) { var p = Store.get(id); return p ? p.name : ""; }
  function make(a, u) {
    var el, img = document.createElement("img"), n = { a: a, id: u.id };
    if (u.id === "chooda") { el = document.createElement("span"); el.className = "pyn-bs__band is-chooda"; img.src = "assets/pyn-stack-chooda-560.webp"; }
    else {
      el = document.createElement("button"); el.type = "button"; el.setAttribute("data-bs-off", u.id);
      el.className = u.hang === "h" ? "pyn-bs__band is-flower" : u.hang ? "pyn-bs__band is-kalira is-" + u.hang : "pyn-bs__band";
      if (a === 1 || u.k === "p1" || u.k === "r") { el.tabIndex = -1; el.setAttribute("aria-hidden", "true"); } else el.setAttribute("aria-label", "Take off " + name(u.id));
      img.src = "assets/pyn-stack-" + (u.hang === "h" ? "haathphool-760" : u.hang ? "kaliras-" + u.hang + "-300" : u.id + "-480") + ".webp";
    }
    img.alt = ""; img.draggable = false; img.decoding = "async";
    var inn = document.createElement("span"); inn.className = "pyn-bs__move"; inn.appendChild(img);
    if (!u.hang) { var sh = document.createElement("i"); sh.className = "pyn-bs__sheen"; sh.style.setProperty("--m", "url(" + new URL(img.getAttribute("src"), document.baseURI).href + ")"); inn.appendChild(sh); }
    el.appendChild(inn); n.el = el; n.inn = inn;
    $("[data-bs-fronts]", arms[a]).appendChild(el);
    if (!u.hang && u.id !== "chooda" && u.id !== "crystal-tennis-bracelet") {
      n.back = document.createElement("span"); n.back.className = "pyn-bs__back"; n.back.innerHTML = '<img src="assets/pyn-stack-back-480.webp" alt="">';
      $("[data-bs-backs]", arms[a]).appendChild(n.back);
    }
    return n;
  }
  function put(n, u) {
    if (u.hang === "h") { n.el.style.transform = "translate(310px, 300px)"; return; }
    if (u.hang && lying()) { n.el.style.transform = "translate(" + (CX - 84) + "px, " + (u.y + (u.hang === "l" ? 62 : state.arms === 2 ? 62 : 176)) + "px) translateX(-50%) rotate(90deg) scale(" + (state.arms === 2 ? .62 : .72) + ")"; n.el.style.zIndex = 60; return; }
    if (u.hang) { n.el.style.transform = "translate(" + (CX + (u.hang === "l" ? -122 : 122)) + "px, " + (u.y + 22) + "px) translateX(-50%)"; n.el.style.zIndex = 60; return; }
    var w = armAt(u.y + u.h / 2), s = u.id === "chooda" ? (armAt(u.y) + 24) / 232 : (w + 20) / 240, sy = 1 + (s - 1) * .25;
    n.el.style.zIndex = Math.round(u.y / 30);
    n.el.style.transform = "translate(" + CX + "px, " + (u.y - PAD) + "px) translateX(-50%) scale(" + s.toFixed(3) + ", " + sy.toFixed(3) + ")";
    if (n.back) n.back.style.transform = "translate(" + CX + "px, " + (u.y + SAG - 5 + (u.h - INSIDE[u.id]) / 2) + "px) translateX(-50%) scale(" + (s * .985).toFixed(3) + ", " + (INSIDE[u.id] / 38).toFixed(2) + ")";
  }
  function arrive(n, u, i) {
    if (reduce.matches || !n.el.animate) return;
    if (u.hang) {
      n.inn.animate(u.hang === "h" ? [{ opacity: 0, transform: "translateY(-60px) scale(1.06)" }, { opacity: 1, transform: "none" }] : [{ opacity: 0, transform: "rotate(" + (u.hang === "l" ? 9 : -9) + "deg) translateY(-40px)" }, { opacity: 1, transform: "rotate(" + (u.hang === "l" ? -4 : 4) + "deg)", offset: .45 }, { transform: "rotate(" + (u.hang === "l" ? 2 : -2) + "deg)", offset: .75 }, { transform: "none" }],
        { duration: u.hang === "h" ? 620 : 1300, delay: i * 90, easing: "cubic-bezier(.22,.61,.36,1)", fill: "backwards" });
      return;
    }
    var up = -(u.y - 90), k = [
      { transform: "translateY(" + up + "px) scale(1.12, .9) rotate(-5deg)", opacity: 0, offset: 0, easing: "cubic-bezier(.3,.1,.5,1)" },
      { transform: "translateY(" + up * .82 + "px) scale(1.3, 1.02) rotate(-3deg)", opacity: 1, offset: .16, easing: "cubic-bezier(.45,.05,.55,.95)" },
      { transform: "translateY(" + Math.min(-40, -(u.y - 560)) + "px) scale(1.62, 1.1) rotate(2deg)", opacity: 1, offset: .56, easing: "cubic-bezier(.4,0,.7,.6)" },
      { transform: "translateY(9px) scale(.985, 1) rotate(.6deg)", offset: .84, easing: "ease-out" }, { transform: "translateY(-3px)", offset: .93 }, { transform: "none", offset: 1 }];
    var o = { duration: 860, delay: i * 110, fill: "backwards" };
    n.inn.animate(k, o); if (n.back) n.back.firstChild.animate(k, o);
    setTimeout(function () { chime(n); }, 760 + i * 110);
  }
  function chime(n) { if (reduce.matches || !n.el.isConnected) return; n.el.classList.remove("is-chime"); void n.el.offsetWidth; n.el.classList.add("is-chime"); }
  function leave(n) {
    var el = n.el, done = function () { el.remove(); if (n.back) n.back.remove(); };
    if (reduce.matches || !el.animate) { done(); return; }
    el.style.pointerEvents = "none";
    var k = [{ transform: "none", opacity: 1 }, { transform: "translateY(-150px) scale(1.12) rotate(-3deg)", opacity: 1, offset: .5 }, { transform: "translateY(-330px) scale(1.4) rotate(-5deg)", opacity: 0 }], o = { duration: 420, easing: "cubic-bezier(.5,0,.75,.4)", fill: "forwards" };
    var an = n.inn.animate(k, o); if (n.back) n.back.firstChild.animate(k, o);
    an.onfinish = done;
  }

  function lying() { return window.innerWidth < 900; }
  /* the phone: hand to the left, forearm off the right edge; the second arm is its mirror, one row down */
  function lie(W, Hh) {
    var two = state.arms === 2, kal = state.on.indexOf("mini-kaliras") !== -1, s = W * (two ? .27 : .33) / 393, row = two ? Hh * (kal ? .165 : .235) : 0, cy = Hh * (kal ? (two ? .37 : .32) : .5), end = NEVER - 6;
    cam.style.transform = "none";
    arms[0].style.transform = "translate(" + (W - end * s).toFixed(1) + "px, " + (cy - row + CX * s).toFixed(1) + "px) rotate(-90deg) scale(" + s.toFixed(4) + ", " + s.toFixed(4) + ")";
    arms[1].style.transform = "translate(" + (end * s - (two ? 0 : W * 1.3)).toFixed(1) + "px, " + (cy + row + CX * s).toFixed(1) + "px) rotate(90deg) scale(" + (-s).toFixed(4) + ", " + s.toFixed(4) + ")";
  }
  function camera(layout) {
    var W = view.clientWidth, Hh = view.clientHeight; if (!W || !Hh) return;
    sec.setAttribute("data-arms", state.arms);
    if (lying()) { lie(W, Hh); return; }
    var two = state.arms === 2, kal = state.on.indexOf("mini-kaliras") !== -1;
    var low = Math.max(layout[0].used, layout[1].used) + TOP; if (kal) low = Math.max(low, 1420);
    var TIP = 15, AIR = 64, bottom = Math.min(NEVER, Math.max(low + 112, 1290)); /* the fingertips stay clear of the drop that hangs from the header */
    var off = two ? 232 : 0, need = two ? 2 * off + (kal ? 460 : 404) : kal ? 470 : 420;
    var s = Math.min((Hh - AIR) / (bottom - TIP), W / need, .95), top;
    s = Math.max(s, (Hh - AIR) / (NEVER - TIP)); top = TIP - AIR / s; /* and the arm always reaches the foot of the niche */
    cam.style.transform = "translate(" + (W / 2).toFixed(1) + "px, " + (-top * s).toFixed(1) + "px) scale(" + s.toFixed(4) + ")";
    var mid = two ? 516 : 512;
    arms[0].style.transform = "translateX(" + (-mid - off) + "px)";
    arms[1].style.transform = "translateX(" + (off + (two ? 0 : 700) - 508) + "px) scaleX(-1)";
  }

  var shown = { mm: 0, g: 0, p: 0 }, raf = 0, from_ = ""; /* "From " while a piece on the arm still has a choice to make that changes its price */
  function count(to, wideText) {
    var from = { mm: shown.mm, g: shown.g, p: shown.p }, t0 = performance.now(), ms = reduce.matches || first ? 0 : 620;
    var W = $("[data-bs-wide]"), G = $("[data-bs-weight]"), P = $("[data-bs-price]");
    cancelAnimationFrame(raf);
    (function step(now) {
      var k = ms ? Math.min(1, (now - t0) / ms) : 1, q = 1 - Math.pow(1 - k, 3);
      shown = { mm: from.mm + (to.mm - from.mm) * q, g: from.g + (to.g - from.g) * q, p: from.p + (to.p - from.p) * q };
      W.textContent = k === 1 || state.arms === 2 ? wideText : Math.round(shown.mm) + " mm"; G.textContent = Math.round(shown.g) + " g"; P.textContent = from_ + Store.price(shown.p);
      if (k < 1) raf = requestAnimationFrame(step);
    })(t0);
  }

  function render(tell) {
    var layout = units(state.on, state.chooda, state.arms), seen = {}, fresh = 0;
    layout.forEach(function (arm, a) {
      arm.bands.concat(arm.hang).forEach(function (u) {
        var key = a + "|" + u.id + "|" + u.k, n = nodes[key];
        seen[key] = 1;
        if (!n) { n = nodes[key] = make(a, u); n.el.style.transition = "none"; if (n.back) n.back.style.transition = "none"; put(n, u); void n.el.offsetWidth; n.el.style.transition = ""; if (n.back) n.back.style.transition = ""; arrive(n, u, fresh++); }
        else put(n, u);
      });
    });
    Object.keys(nodes).forEach(function (k) { if (!seen[k]) { leave(nodes[k]); delete nodes[k]; } });
    camera(layout);
    $$("[data-bs-tile]").forEach(function (b) { b.setAttribute("aria-pressed", state.on.indexOf(b.getAttribute("data-bs-tile")) !== -1 ? "true" : "false"); });
    $$('input[name="bs-chooda"]').forEach(function (r) { r.checked = (r.value === "0") === state.chooda; });
    $$('input[name="bs-arms"]').forEach(function (r) { r.checked = (r.value === "1") === (state.arms === 2); });
    var ps = state.on.map(Store.get).filter(Boolean), to = { mm: layout[0].mm + (state.arms === 2 ? layout[1].mm : 0), g: 0, p: 0 };
    ps.forEach(function (p) { to.g += DATA[p.id].g; to.p += p.price; }); from_ = ps.some(function (p) { return p.from; }) ? "From " : "";
    var two = state.arms === 2, wide = two && ps.length ? (layout[0].mm === layout[1].mm ? "2 × " + layout[0].mm : layout[0].mm + " + " + layout[1].mm) + " mm" : to.mm + " mm";
    $("[data-bs-widel]").textContent = sum.getAttribute(two ? "data-wide-both" : "data-wide");
    count(to, wide);
    $("[data-bs-name]").textContent = ps.length === 1 ? ps[0].name : ps.length + " pieces on";
    sum.classList.toggle("is-none", !ps.length); sec.classList.toggle("is-none", !ps.length);
    $("[data-bs-add]").disabled = !ps.length; $("[data-bs-send]").setAttribute("aria-disabled", ps.length ? "false" : "true");
    $("[data-bs-addt]").textContent = addText; clearTimeout(addT); $("[data-bs-bag]").hidden = true;
    if (!pending) { both.hidden = true; say.textContent = ps.length ? tell || "" : sum.getAttribute("data-empty"); say.classList.toggle("pyn-vh", !!ps.length); }
    var q = "?stack=" + state.on.join(",") + (state.chooda ? "&chooda=1" : "") + (two ? "&arms=2" : ""), here = window.location.href.split(/[?#]/)[0];
    $("[data-bs-send]").href = "https://wa.me/?text=" + encodeURIComponent("My stack from Pynora" + (state.chooda ? ", worn with my chooda" : "") + ":\n" + ps.map(function (p) { return p.name + " · " + Store.said(p); }).join("\n") +
      "\nTogether " + from_.toLowerCase() + Store.price(to.p) + " · " + wide + " wide · " + to.g + " g\nSee it on an arm: " + here + q);
    try { window.sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* not kept */ }
    first = false;
  }

  /* ---------- Her taps ---------- */
  var addText = $("[data-bs-addt]").textContent, addT = 0;
  function toggle(id) {
    pending = null;
    var i = state.on.indexOf(id);
    if (i !== -1) { state.on.splice(i, 1); render(name(id) + " taken off"); return; }
    var next = state.on.concat(id);
    if (!fits(next, state.chooda, state.arms)) {
      pending = { on: next, chooda: state.chooda };
      say.classList.remove("pyn-vh"); say.textContent = sum.getAttribute("data-full"); both.hidden = false; return;
    }
    state.on = next; render(name(id) + " on");
  }
  sec.addEventListener("click", function (e) {
    var t = e.target.closest("[data-bs-tile]"), o = e.target.closest("[data-bs-off]");
    if (t) toggle(t.getAttribute("data-bs-tile"));
    else if (o) { var id = o.getAttribute("data-bs-off"), kb = e.detail === 0; toggle(id); if (kb) $('[data-bs-tile="' + id + '"]').focus({ preventScroll: true }); }
  });
  both.addEventListener("click", function () { if (!pending) return; var p = pending; pending = null; state.on = p.on; state.chooda = p.chooda; state.arms = 2; render("On both arms"); });
  sec.addEventListener("change", function (e) {
    pending = null;
    if (e.target.name === "bs-chooda") {
      var c = e.target.value === "0";
      if (c && !fits(state.on, true, state.arms)) state.arms = 2;
      state.chooda = c; render(c ? "The chooda is on" : "Without a chooda");
    } else if (e.target.name === "bs-arms") {
      var n = e.target.value === "1" ? 2 : 1;
      if (n === 1 && !fits(state.on, state.chooda, 1)) { say.classList.remove("pyn-vh"); say.textContent = sum.getAttribute("data-full"); $$('input[name="bs-arms"]').forEach(function (r) { r.checked = r.value === "1"; }); return; }
      state.arms = n; render(n === 2 ? "On both arms" : "On one arm");
    }
  });
  $("[data-bs-add]").addEventListener("click", function () {
    var b = this; if (!state.on.length || b._busy) return; b._busy = true;
    Store.addAll(state.on.slice(), b).then(function () {
      $("[data-bs-addt]").textContent = sum.getAttribute("data-added"); $("[data-bs-bag]").hidden = false; clearTimeout(addT);
      Object.keys(nodes).forEach(function (k, i) { setTimeout(function () { if (nodes[k] && nodes[k].id !== "chooda") chime(nodes[k]); }, i * 90); });
      addT = setTimeout(function () { $("[data-bs-addt]").textContent = addText; }, 2600);
    }, function () {}).then(function () { b._busy = false; });
  });
  $("[data-bs-send]").addEventListener("click", function (e) { if (!state.on.length) e.preventDefault(); });

  /* ---------- Start: a stack she was sent, the one she was building, else one pair of kadas ---------- */
  function known(l) { return (l || []).filter(function (id, i, a) { return DATA[id] && here(id) && a.indexOf(id) === i; }); }
  var q = new URLSearchParams(window.location.search), kept = null;
  try { kept = JSON.parse(window.sessionStorage.getItem(KEY) || "null"); } catch (e) { /* none */ }
  function lost(l) { return l.length && !known(l).length; } /* every piece of it has sold since: the row's first piece starts a new one */
  if (q.has("stack") && !lost(q.get("stack").split(",").filter(Boolean))) state = { on: known(q.get("stack").split(",")), chooda: q.get("chooda") === "1", arms: q.get("arms") === "2" ? 2 : 1 };
  else if (kept && !q.has("stack") && !lost(kept.on || [])) state = { on: known(kept.on), chooda: !!kept.chooda, arms: kept.arms === 2 ? 2 : 1 };
  else state.on = known([sec.getAttribute("data-start")].concat(tiles.map(function (b) { return b.getAttribute("data-bs-tile"); }))).slice(0, 1);
  if (!fits(state.on, state.chooda, state.arms)) state.arms = 2;
  render();
  sec.classList.add("is-on");
  var was = lying(), lay = function () { if (was !== lying()) { was = lying(); render(); } else camera(units(state.on, state.chooda, state.arms)); };
  if ("ResizeObserver" in window) new ResizeObserver(lay).observe(view); else window.addEventListener("resize", lay);
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { es.forEach(function (x) { sec.classList.toggle("is-live", x.isIntersecting && !document.hidden); }); }).observe(view);
  document.addEventListener("visibilitychange", function () { if (document.hidden) sec.classList.remove("is-live"); else if (view.getBoundingClientRect().bottom > 0) sec.classList.add("is-live"); });
})();
