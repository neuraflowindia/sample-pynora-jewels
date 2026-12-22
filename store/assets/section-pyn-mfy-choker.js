/* Pynora store · Made for you, the tool (chunk 28 E).
   - A tap on a stone: its colour enters the choker at the choker's stone nearest to the one she touched and travels both
     ways, stone by stone (a mask of seven growing circles over the new photograph), with a glint as each stone turns.
     The page opens on the real pink choker and the ruby travels across it once.
   - "My lehenga is": the cloth takes that colour, two of the six stones come forward with a reason, the first is shown.
   - The slip, the messages and the address (?stone=emerald&lehenga=red) always hold the present choice.
   - PynArrives gives the days (made to order; pink is the piece itself, in stock); her PIN and day are the ones the rest
     of the store keeps ("pyn.arrives.v1").
   Tells the page's other sections with the document event "pyn:mfy" (detail: the stone). */
(function () {
  "use strict";
  var sec = document.querySelector("[data-mfy]");
  if (!sec) return;
  var W = JSON.parse(sec.querySelector("[data-mfy-words]").textContent), U = window.PynUtil, A = window.PynArrives, M = window.PynMotion || { reduce: true };
  function $(s) { return sec.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(sec.querySelectorAll(s)); }
  function fill(t, o) { return t.replace(/\{(\w+)\}/g, function (m, k) { return k in o ? o[k] : m; }); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function by(list, id) { return list.filter(function (x) { return x.id === id; })[0]; }
  function again(el) { el.classList.remove("is-new"); void el.offsetWidth; el.classList.add("is-new"); }
  var pic = $("[data-pic]"), base = $("[data-img]"), glints = $("[data-glints]"), slip = $("[data-slip]"), stones = $("[data-stones]");
  var stone = W.stones[0], cloth = null, raf = 0, top = null;
  /* the choker's seven stones, in % of the photograph */
  var SEVEN = [[10.4, 37.5], [20.7, 42.8], [34.3, 45.8], [50.4, 46.7], [66.9, 45.8], [80, 42.7], [89.7, 37.5]];
  glints.innerHTML = SEVEN.map(function (s) { return '<i style="left:' + s[0] + "%;top:" + s[1] + '%"></i>'; }).join("");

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
      if (M.reduce) { settle(s); return; }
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
          if (k > 0 && !lit[i]) { lit[i] = 1; marks[i].classList.remove("is-lit"); void marks[i].offsetWidth; marks[i].classList.add("is-lit"); }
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
    var b = btn.getBoundingClientRect(), p = pic.getBoundingClientRect(), x = (b.left + b.width / 2 - p.left) / p.width * 100, best = 0;
    SEVEN.forEach(function (s, i) { if (Math.abs(s[0] - x) < Math.abs(SEVEN[best][0] - x)) best = i; });
    return best;
  }

  /* ---------- the slip ---------- */
  var KEY = "pyn.arrives.v1", dayIn = $("[data-day]"), ans = $("[data-ans]");
  function kept() { try { return JSON.parse(window.localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function keep(date) { try { var k = kept(); window.localStorage.setItem(KEY, JSON.stringify({ pin: String(k.pin || ""), date: date })); } catch (e) { /* private mode */ } }
  function today() { return window.PynHours ? window.PynHours.now().key : new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10); }
  function plus(iso, n) { var p = iso.split("-"); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]) + n * 864e5).toISOString().slice(0, 10); }
  function short(iso, week) { var p = iso.split("-"), o = { timeZone: "UTC", day: "numeric", month: "short" }; if (week) o.weekday = "short"; return new Intl.DateTimeFormat("en-GB", o).format(new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]))).replace(",", "").replace("Sept", "Sep"); }
  function span(a, b) { var x = short(a), y = short(b); return { from: x.split(" ")[1] === y.split(" ")[1] ? x.split(" ")[0] : x, to: y }; } /* "12 to 19 Jan" */
  function made() { return stone.id !== "pink"; }
  function date() { return /^20\d\d-\d\d-\d\d$/.test(dayIn.value) ? dayIn.value : ""; }
  function say() {
    if (!A) return;
    var S = W.slip, k = kept(), pin = /^[1-8]\d{5}$/.test(k.pin || "") ? k.pin : "400001", d = date(), text, tone = "";
    var a = A.by({ id: W.piece, name: "", madeToOrder: made() }, pin, d);
    var two = span(a.from, a.to), o = { from: two.from, to: two.to, spare: a.spare === 1 ? "1 day" : a.spare + " days" };
    if (d && d < today()) { text = S.dayPast; tone = "no"; }
    else if (!a.status) text = fill(made() ? S.dayRest : S.pinkRest, o);
    else if (a.status === "yes") { text = fill(S.dayYes, o); tone = "yes"; }
    else if (a.status === "close") { text = fill(S.dayClose, o); tone = "close"; }
    else { text = made() ? S.dayNo : S.pinkNo; tone = "no"; }
    if (ans.textContent !== text) ans.textContent = text;
    ans.setAttribute("data-tone", tone);
  }
  function link() { return new URL(W.url + "?stone=" + stone.id + (cloth ? "&lehenga=" + cloth.id : ""), location.href).href; }
  function messages() {
    var t = [fill(W.wa.hello, stone)], d = date();
    if (cloth) t.push(fill(W.wa.cloth, { cloth: cloth.name }));
    if (d && d >= today()) t.push(fill(W.wa.day, { day: short(d, true) }));
    t.push(W.wa.end, link());
    $("[data-send]").href = U.waUrl(t.join("\n"));
    $("[data-mummy]").href = "https://wa.me/?text=" + encodeURIComponent(fill(W.wa.mummy, { name: stone.name.toLowerCase(), drops: stone.drops }) + "\n" + link());
  }
  function address() { try { history.replaceState(history.state, "", "?stone=" + stone.id + (cloth ? "&lehenga=" + cloth.id : "") + location.hash); } catch (e) { /* opened as a file */ } }

  function show(s, from, quiet) {
    var same = s === stone; stone = s;
    $$("[data-pick]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-pick") === s.id)); });
    sec.setAttribute("data-stone", s.id);
    sec.style.setProperty("--mfy-c", s.light); sec.style.setProperty("--mfy-s", s.spark);
    slip.setAttribute("data-kind", made() ? "made" : "now");
    if (!same || quiet) {
      $("[data-name]").textContent = s.name; $("[data-drops]").textContent = cap(fill(W.slip.glass, s));
      if (!quiet) again($(".pyn-mfy__name"));
    }
    say(); messages();
    if (!same) sweep(s, from == null ? 3 : from);
    document.dispatchEvent(new CustomEvent("pyn:mfy", { detail: s }));
  }
  function match(c, from) {
    cloth = c;
    $$("[data-cloth]").forEach(function (b) { b.setAttribute("aria-pressed", String(!!c && b.getAttribute("data-cloth") === c.id)); });
    stones.classList.toggle("has-two", !!c);
    $$("[data-pick]").forEach(function (b) { b.classList.toggle("is-two", !!c && c.two.indexOf(b.getAttribute("data-pick")) >= 0); });
    var why = $("[data-why]");
    if (!c) { sec.style.removeProperty("--mfy-cloth"); sec.removeAttribute("data-ink"); why.textContent = ""; return; }
    sec.style.setProperty("--mfy-cloth", c.c); sec.setAttribute("data-ink", c.ink);
    var one = by(W.stones, c.two[0]), two = by(W.stones, c.two[1]);
    why.innerHTML = fill(U.esc(W.forCloth), { a: (/^[aeiou]/.test(c.name) ? "an " : "a ") + U.esc(c.name), one: "<b>" + U.esc(one.name.toLowerCase()) + "</b>", why1: U.esc(c.why[0]), two: "<b>" + U.esc(two.name.toLowerCase()) + "</b>", why2: U.esc(c.why[1]) });
    again(why);
  }

  sec.addEventListener("click", function (e) {
    var b = e.target.closest("[data-pick]"), c = e.target.closest("[data-cloth]");
    if (b) { clearTimeout(intro); show(by(W.stones, b.getAttribute("data-pick")), nearest(b)); address(); }
    if (c) {
      clearTimeout(intro);
      var k = by(W.cloths, c.getAttribute("data-cloth"));
      if (cloth === k) { match(null); messages(); address(); return; } /* tapped again: the cloth goes back to silk */
      match(k);
      show(by(W.stones, k.two[0]), nearest($('[data-pick="' + k.two[0] + '"]'))); address();
    }
  });
  dayIn.min = today();
  dayIn.addEventListener("input", function () { if (date() || !dayIn.value) keep(date()); say(); messages(); });

  /* ---------- the start: the address, else the real pink choker turning ruby once ---------- */
  var intro = 0, q = new URLSearchParams(location.search), qs = by(W.stones, q.get("stone")), qc = by(W.cloths, q.get("lehenga")), first = W.stones[0], pink = by(W.stones, "pink");
  var k0 = kept(); if (k0.date && k0.date >= today()) { dayIn.value = k0.date; $("[data-more-day]").open = true; } /* her day is known already: the answer shows */
  $("[data-ready]").textContent = fill(W.slip.readyBy, span(plus(today(), 21), plus(today(), 28))).replace(/(\S) (?!about)/g, "$1\u00a0").replace(/^,\u00a0/, ", ");   // the dates stay on one line
  if (qc) match(qc);
  if (qs || qc) { stone = qs || by(W.stones, qc.two[0]); settle(stone); show(stone, 3, true); }
  else {
    show(first, 3, true);
    if (!M.reduce) {
      base.srcset = pink.set; base.src = pink.src; load(first);
      intro = setTimeout(function () { if (stone === first) sweep(first, nearest($('[data-pick="ruby"]'))); }, 1100);
    }
  }
  W.stones.forEach(function (s) { setTimeout(function () { load(s); }, 1800); }); /* the other colours, once the page is there */
  if (window.PynAmbient && window.PynAmbient.register) window.PynAmbient.register(sec, {});
})();
