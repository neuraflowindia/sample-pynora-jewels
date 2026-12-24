/* Pynora store · Made for you, the tool (chunk 28 E; her note to Divi, chunk 29).
   - A tap on a stone: its colour enters the choker at the choker's stone nearest to the one she touched and travels both
     ways, stone by stone (a mask of seven growing circles over the new photograph), with a glint as each stone turns; the
     stone itself flies to the note and pins it. The page opens on the real pink choker and the ruby travels across it once.
   - "My lehenga is": the cloth takes that colour and a corner of it shows behind the note, two of the six stones come
     forward with a reason, and the first is shown while she has not tapped a stone herself.
   - The note is the message: what WhatsApp opens with is read from the note's own words, so what she sees is what Divi
     gets, with a link to what she looked at. The floating Ask Divi carries the same message. On a phone the note lies below
     the stones, so a line at the foot of the screen carries it (what she asks for, her stone, Call and the same button) until the
     note itself is on the screen; the stone she taps flies there.
   - ?piece=<id> (from a piece's own page, or the row below): that piece stands in the choker's place and in the note, with
     no colour until she taps one. ?stone=emerald&lehenga=red&kind=2 bring her choice back.
   - A stone she tapped herself stays, whatever she says next (her lehenga's colour, another kind, a piece). One the page
     suggested is in the message only while she asks for the choker, whose picture shows it.
   Tells the page's other sections with the document event "pyn:mfy" (detail: the stone, or nothing; data-hers names
   the one she tapped); hears "pyn:mfy-piece" (detail: id). */
(function () {
  "use strict";
  var sec = document.querySelector("[data-mfy]");
  if (!sec) return;
  var W = JSON.parse(sec.querySelector("[data-mfy-words]").textContent), U = window.PynUtil, Store = window.PynStore, M = window.PynMotion || { reduce: true };
  function $(s) { return sec.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(sec.querySelectorAll(s)); }
  function fill(t, o) { return t.replace(/\{(\w+)\}/g, function (m, k) { return k in o ? o[k] : m; }); }
  function by(list, id) { return list.filter(function (x) { return x.id === id; })[0]; }
  function again(el, cls) { el.classList.remove(cls || "is-new"); void el.offsetWidth; el.classList.add(cls || "is-new"); }
  function words(sel) { return $$(sel + " li").map(function (li) { return li.textContent.trim(); }); }
  var pic = $("[data-pic]"), base = $("[data-img]"), glints = $("[data-glints]"), stones = $("[data-stones]"), seal = $("[data-seal]"), msg = $("[data-msg]"), pick = $("[data-kinds]");
  var KINDS = words("[data-kind-list]"), LIKE = KINDS.shift(), WHYS = words("[data-whys]");
  var stone = W.stones[0], cloth = null, piece = null, kind = "0", raf = 0, top = null;   // kind: a place in KINDS, or "piece"
  var hers = false;   // true once she has tapped a stone herself: then nothing but her own tap changes it
  /* the choker's seven stones, in % of the photograph */
  var SEVEN = [[10.4, 37.5], [20.7, 42.8], [34.3, 45.8], [50.4, 46.7], [66.9, 45.8], [80, 42.7], [89.7, 37.5]];
  glints.innerHTML = SEVEN.map(function (s) { return '<i style="left:' + s[0] + "%;top:" + s[1] + '%"></i>'; }).join("");

  /* ---------- the phone's line: made from the note, so that it needs no words of its own ---------- */
  var bar = document.createElement("div"), go = $("[data-send]").cloneNode(true), ring = $('#tell a[href^="tel:"]').cloneNode(true);
  bar.className = "pyn-mfy__bar"; bar.inert = true;
  bar.innerHTML = '<a class="pyn-mfy__said" href="#tell"><span class="pyn-mfy__seal" aria-hidden="true"><i></i></span><b class="pyn-mfy__short"></b></a>';
  ring.className = "pyn-mfy__ring"; ring.setAttribute("aria-label", ring.querySelector("b").textContent); ring.innerHTML = ring.querySelector("svg").outerHTML; bar.appendChild(ring);
  go.className = "pyn-btn pyn-btn--crimson pyn-mfy__go"; bar.appendChild(go); sec.appendChild(bar);
  if ("IntersectionObserver" in window) (function () {
    var seen = [false, true], at = [$(".pyn-mfy__stage"), msg];
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { seen[at.indexOf(e.target)] = e.isIntersecting; });
      var on = seen[0] && !seen[1]; bar.classList.toggle("is-on", on); bar.inert = !on;
    }, { rootMargin: "0px 0px -80px" });
    at.forEach(function (x) { io.observe(x); });
  })();
  var seals = [seal, bar.querySelector(".pyn-mfy__seal")];

  /* ---------- the colour travels ---------- */
  var ready = {};
  function load(s) {
    if (ready[s.id]) return ready[s.id];
    return ready[s.id] = new Promise(function (res) {
      var im = new Image(); im.sizes = base.sizes; im.srcset = s.set; im.src = s.src;
      (im.decode ? im.decode() : Promise.resolve()).then(function () { res(im); }, function () { res(im); });
    });
  }
  function settle(s) {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    base.srcset = s.set; base.src = s.src; base.alt = fill(W.alt, s);
    var old = top; top = null;
    /* the finished layer leaves only once the base shows the same picture */
    if (old) (base.decode ? base.decode() : Promise.resolve()).catch(function () {}).then(function () { old.remove(); });
  }
  function sweep(s, from) {
    load(s).then(function () {
      if (s !== stone) return;
      if (M.reduce || kind === "piece") { settle(s); return; }
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (top) { top.style.webkitMaskImage = top.style.maskImage = "none"; var gone = top; setTimeout(function () { gone.remove(); }, 1200); }
      var im = document.createElement("img"); im.className = "pyn-mfy__img"; im.alt = ""; im.sizes = base.sizes; im.srcset = s.set; im.src = s.src;
      im.style.webkitMaskImage = im.style.maskImage = "linear-gradient(transparent, transparent)";
      pic.insertBefore(im, glints); top = im;
      var w = pic.clientWidth, STEP = 82, GROW = 620, t0 = 0, lit = {}, marks = glints.children;
      var end = Math.max(from, 6 - from) * STEP + GROW;
      function frame(now) {
        if (!t0) t0 = now;
        var t = now - t0, g = [];
        SEVEN.forEach(function (c, i) {
          var k = Math.min(1, Math.max(0, (t - Math.abs(i - from) * STEP) / GROW));
          if (k > 0 && !lit[i]) { lit[i] = 1; again(marks[i], "is-lit"); }
          var r = w * (.1 * Math.min(1, k * 2.2) + .62 * k * k * k), soft = w * .035;
          if (k > 0) g.push("radial-gradient(circle at " + c[0] + "% " + c[1] + "%, #000 " + Math.max(0, r - soft).toFixed(1) + "px, transparent " + r.toFixed(1) + "px)");
        });
        im.style.webkitMaskImage = im.style.maskImage = g.join(",") || "linear-gradient(transparent, transparent)";
        if (t < end) raf = requestAnimationFrame(frame);
        else { raf = 0; im.style.webkitMaskImage = im.style.maskImage = "none"; if (top === im) settle(s); }
      }
      raf = requestAnimationFrame(frame);
    });
  }
  /* the choker's stone nearest to the button she touched */
  function nearest(btn) {
    var b = btn.getBoundingClientRect(), p = pic.getBoundingClientRect(), x = (b.left + b.width / 2 - p.left) / (p.width || 1) * 100, best = 0;
    SEVEN.forEach(function (s, i) { if (Math.abs(s[0] - x) < Math.abs(SEVEN[best][0] - x)) best = i; });
    return best;
  }
  /* the stone she tapped flies to the note and pins it, or to the phone's line (whichever is on the screen) */
  function pin(btn) {
    function set() { seals.forEach(function (x) { x.classList.toggle("is-empty", !stone); if (stone) { x.firstElementChild.style.backgroundColor = stone.own; x.firstElementChild.style.backgroundImage = "url(" + stone.gem + ")"; again(x, "is-set"); } }); }
    seals[1].classList.toggle("is-empty", !stone);   /* in the phone's line a pearl would only take the name's room */
    var gem = btn && btn.querySelector(".pyn-mfy__gem"), a = gem && gem.getBoundingClientRect(), b = seals.map(function (x) { return x.getBoundingClientRect(); }).filter(function (r) { return r.width && r.top <= window.innerHeight - 40 && r.bottom >= 0; })[0];
    if (!stone || !gem || M.reduce || !gem.animate || !b) { set(); return; }
    var fly = gem.cloneNode(true), x = b.left + b.width / 2 - a.left - a.width / 2, y = b.top + b.height / 2 - a.top - a.height / 2;
    fly.classList.add("pyn-mfy__flying");
    fly.style.cssText += ";left:" + a.left + "px;top:" + a.top + "px;width:" + a.width + "px;height:" + a.height + "px;translate:none;--lc:" + stone.light;
    sec.appendChild(fly);
    fly.animate([{ transform: "none" }, { transform: "translate(" + x * .45 + "px," + (y * .45 - 90) + "px) scale(1.2)", offset: .5 }, { transform: "translate(" + x + "px," + y + "px) scale(" + b.width / a.width + ")" }], { duration: 620, easing: "cubic-bezier(.45,.05,.3,1)" }).onfinish = function () { fly.remove(); set(); };
  }

  /* ---------- the note, which is the message ---------- */
  function here() { return [stone && "stone=" + stone.id, cloth && "lehenga=" + cloth.id].filter(Boolean).join("&"); }
  function note(fresh) {
    var say = $("[data-kind]"), what = kind === "piece" ? fill(LIKE, { name: piece.name }) : KINDS[+kind], hue = $("[data-colour]"), was = hue.textContent;
    say.textContent = what; pick.value = kind;
    $("[data-with]").hidden = !stone;
    if (stone) hue.textContent = fill(kind === "0" ? W.drops : W.adj, stone);
    if (fresh && stone && was !== hue.textContent) again(hue);
    $("[data-lehenga]").hidden = !cloth;
    if (cloth) $("[data-cloth-name]").textContent = cloth.name;
    var own = Store && Store.get(W.piece);   // the choker in the photograph is a real one
    $("[data-now]").hidden = !(kind === "0" && stone && stone.id === "pink" && own && !own.soldOut);
    var copy = msg.cloneNode(true);
    Array.prototype.forEach.call(copy.querySelectorAll("select, [hidden]"), function (x) { x.remove(); });
    var link = new URL(kind === "piece" ? U.pieceLink(piece) : W.url + (here() ? "?" + here() : ""), location.href).href;
    var url = U.waUrl(copy.textContent.replace(/\s+/g, " ").trim() + "\n" + link), ask = document.querySelector("[data-askdivi]");
    $$("[data-send]").forEach(function (x) { x.href = url; }); if (ask) ask.href = url;
    /* the phone's line in two words, "Choker, emerald", or the piece's own name (its stone stands beside it) */
    bar.querySelector("b").textContent = kind === "piece" ? piece.name : what.replace(/^an? /, "").replace(/ (like this|I have in mind)$/, "") + (stone ? ", " + stone.name.split(" ")[0].toLowerCase() : "");
  }
  function address() {
    var q = [piece && kind === "piece" && "piece=" + encodeURIComponent(piece.id), +kind > 0 && "kind=" + kind, here()].filter(Boolean).join("&");
    try { history.replaceState(history.state, "", location.pathname + (q ? "?" + q : "") + location.hash); } catch (e) { /* opened as a file */ }
  }

  function show(s, btn, quiet) {
    var same = s === stone; stone = s;
    $$("[data-pick]").forEach(function (b) { b.setAttribute("aria-pressed", String(!!s && b.getAttribute("data-pick") === s.id)); });
    if (s) {
      sec.setAttribute("data-stone", s.id); sec.style.setProperty("--mfy-c", s.light); sec.style.setProperty("--mfy-s", s.spark);
      if (!same) sweep(s, btn ? nearest(btn) : 3);
    } else sec.removeAttribute("data-stone");
    if (!same || quiet) pin(quiet ? null : btn);
    note(!quiet);
    if (hers) sec.setAttribute("data-hers", s.id); else sec.removeAttribute("data-hers");
    document.dispatchEvent(new CustomEvent("pyn:mfy", { detail: s }));
  }
  function match(c) {
    cloth = c;
    $$("[data-cloth]").forEach(function (b) {
      var on = !!c && b.getAttribute("data-cloth") === c.id; b.setAttribute("aria-pressed", String(on));
      if (on && b.parentNode.scrollWidth > b.parentNode.clientWidth + 2) b.parentNode.scrollTo({ left: b.offsetLeft - b.parentNode.clientWidth / 2 + 23, behavior: M.reduce ? "auto" : "smooth" });
    });
    stones.classList.toggle("has-two", !!c);
    $$("[data-pick]").forEach(function (b) { b.classList.toggle("is-two", !!c && c.two.indexOf(b.getAttribute("data-pick")) >= 0); });
    var why = $("[data-why]");
    why.textContent = WHYS[c ? W.cloths.indexOf(c) + 1 : 0];
    if (!c) { sec.style.removeProperty("--mfy-cloth"); sec.removeAttribute("data-ink"); sec.removeAttribute("data-lehenga"); return; }
    sec.style.setProperty("--mfy-cloth", c.c); sec.setAttribute("data-ink", c.ink); sec.setAttribute("data-lehenga", c.id);
    again(why);
  }

  /* what she wants made: the phone's own list lies over the words */
  function list() { pick.innerHTML = (piece ? '<option value="piece">' + U.esc(fill(LIKE, { name: piece.name })) + "</option>" : "") + KINDS.map(function (k, i) { return '<option value="' + i + '">' + U.esc(k) + "</option>"; }).join(""); }
  function want(k) {
    kind = k; sec.classList.toggle("is-piece", k === "piece");
    if (k === "0" && !stone) { show(cloth ? by(W.stones, cloth.two[0]) : W.stones[0], null, true); settle(stone); return; }
    if (k !== "0" && stone && !hers) { show(null, null, true); return; }   /* the ruby was only the picture's: it is not asked for */
    if (k !== "piece" && stone) settle(stone);
    note(true);
  }
  function start(id) {
    var p = Store && Store.get(id);
    if (!p) { sec.classList.remove("is-piece"); return false; }
    piece = p;
    var own = $("[data-own]"); own.innerHTML = '<img src="assets/pyn-' + p.img + '-800.webp" alt="' + U.esc(p.name) + '" width="800" height="1000" decoding="async">'; again(own);
    list(); return true;
  }

  sec.addEventListener("click", function (e) {
    var b = e.target.closest("[data-pick]"), c = e.target.closest("[data-cloth]");
    if (!b && !c) return;
    clearTimeout(intro);
    if (b) { var s = by(W.stones, b.getAttribute("data-pick")); if (s === stone && kind !== "0") s = null; hers = !!s; show(s, b); } /* tapped again: no colour asked for (the choker always has one) */
    if (c) {
      var k = by(W.cloths, c.getAttribute("data-cloth"));
      if (cloth === k) { match(null); note(); } /* tapped again: the cloth goes back to silk */
      else { match(k); if (kind === "0" && !hers) show(by(W.stones, k.two[0]), $('[data-pick="' + k.two[0] + '"]')); else note(true); }   /* her own stone stays; the two still come forward */
    }
    address();
  });
  pick.addEventListener("change", function () { clearTimeout(intro); want(pick.value); address(); });
  document.addEventListener("pyn:mfy-piece", function (e) {
    clearTimeout(intro);
    if (!start(e.detail)) return;
    want("piece"); address();
    sec.scrollIntoView({ behavior: M.reduce ? "auto" : "smooth", block: "start" }); pick.focus({ preventScroll: true });
  });

  /* ---------- the shop: open now or not, and the way there ---------- */
  var dir = $("[data-dir]");
  if (window.PynHours) window.PynHours.tell(sec);
  if (dir && Store && Store.shop.maps) dir.href = Store.shop.maps;

  /* ---------- the start: a piece or a choice in the address, else the real pink choker turning ruby once ---------- */
  var intro = 0, q = new URLSearchParams(location.search), qs = by(W.stones, q.get("stone")), qc = by(W.cloths, q.get("lehenga")), first = W.stones[0], pink = by(W.stones, "pink");
  hers = !!qs; list(); match(qc || null);
  if (q.get("piece") && start(q.get("piece"))) { show(qs || null, null, true); want("piece"); }
  else if (KINDS[+q.get("kind")] && +q.get("kind")) { if (qs) { show(qs, null, true); settle(stone); } want(q.get("kind")); }
  else if (qs || qc) { show(qs || by(W.stones, qc.two[0]), null, true); settle(stone); }
  else {
    show(first, null, true);
    if (!M.reduce) {
      base.srcset = pink.set; base.src = pink.src; load(first);
      intro = setTimeout(function () { if (stone === first) sweep(first, nearest($('[data-pick="ruby"]'))); }, 1100);
    }
  }
  W.stones.forEach(function (s) { setTimeout(function () { load(s); }, 1800); }); /* the other colours, once the page is there */
  if (window.PynAmbient && window.PynAmbient.register) window.PynAmbient.register(sec, {});
})();
