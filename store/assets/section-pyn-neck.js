/* Section · Necklaces, "Where it sits" (chunk 28, B3; mended after review A). Two states. At rest she wears a real necklace:
   its picture lies on her neck and the pearl hangs under it. On the move (a length's label, her blouse's neckline, or the
   pearl under a finger) the necklace gives way to a strand of beads, worked out between the four threads so it grows with
   the pearl; where it settles the necklace of that length lies down in its place. Tapping a piece in the list changes only
   the necklace. Everything is in the photograph's own pixels (1024 wide). On phones she steps back (--z) until the whole
   necklace is in the picture. */
(function () {
  "use strict";
  var sec = document.querySelector("[data-nk]");
  if (!sec) return;
  var M = window.PynMotion, A = window.PynAmbient, reduce = !M || M.reduce, CX = 533, HAIR = 12;
  var S = JSON.parse(sec.getAttribute("data-strands")), last = S.length - 1;
  function $(s) { return sec.querySelector(s); }
  function $$(s) { return [].slice.call(sec.querySelectorAll(s)); }
  var pearl = $("[data-nk-pearl]"), cam = $("[data-nk-cam]"), stage = $("[data-nk-stage]"), layer = $("[data-nk-worn]"), strand = $$("[data-nk-strand] path");
  var stops = $$("[data-nk-stop]"), sets = $$("[data-nk-set]"), necks = $$("[data-nk-neck]"), why = $("[data-nk-why]");
  var tag = { box: $("[data-nk-tag]"), name: $("[data-nk-name]"), price: $("[data-nk-price]"), see: $("[data-nk-see]"), bag: $("[data-nk-bag]") };
  var worn = sets.map(function (u) { return u.querySelector("[data-nk-wear]"); });      // what she last wore at each length
  if (!worn.every(Boolean)) { sec.remove(); return; }                                      // a length without a single necklace: no tool with a gap in it
  var gleam = document.createElement("i"); gleam.className = "pyn-nk__gleam"; gleam.setAttribute("aria-hidden", "true"); layer.appendChild(gleam);
  var t = 0, at = 0, z = 1, y = 0, slip = 0, moving = false, drag = null, raf = 0, run = null, wear = 0;

  /* ---------- where things are ---------- */
  function px() { return cam.offsetWidth / 1024; }                                         // screen px in one photograph px
  function low(b) { return +b.getAttribute("data-low"); }
  function rest(b) { return low(b) + (window.innerWidth < 900 ? 25 : 34) / px() / z; }      // the pearl hangs just under the piece
  function fit(deep) {
    var v = 1;
    if (window.innerWidth < 900) v = Math.min(1, (stage.offsetHeight - cam.offsetTop - HAIR * px() - 62) / ((deep - HAIR) * px()));
    if (Math.abs(v - z) > .001) { z = v; sec.style.setProperty("--z", v.toFixed(4)); }
  }
  function put(v) { y = v; pearl.style.setProperty("--y", v.toFixed(1)); }
  function draw(v) {
    t = Math.max(0, Math.min(last, v));
    var i = Math.min(last - 1, Math.floor(t)), f = t - i, a = S[i], b = S[i + 1], s = {};
    for (var k in a) s[k] = a[k] + (b[k] - a[k]) * f;
    var d = "M" + s.lx + " " + s.ly + "C" + (s.lx + s.a) + " " + (s.ly + s.b) + " " + (CX - s.c) + " " + s.by + " " + CX + " " + s.by + "C" + (CX + s.c) + " " + s.by + " " + (s.rx - s.a) + " " + (s.ry + s.b) + " " + s.rx + " " + s.ry;
    strand.forEach(function (p) { p.setAttribute("d", d); });
    return s.by;
  }
  // one loop for the pearl and the strand; `slip` carries the pearl from where it was to where it belongs
  function tick(now) {
    raf = 0;
    var busy = false, base;
    if (moving) {
      if (drag) {
        draw(pulled()); pick(Math.round(t)); busy = true;
      } else if (run) {
        if (!run.t0) run.t0 = now;
        var p = Math.min(1, (now - run.t0) / run.ms), e = 1 - Math.pow(1 - p, 3) * Math.cos(p * 5.2);   // it swings once and hangs still
        draw(run.from + (run.to - run.from) * e); busy = true;
        if (p >= 1) { run = null; settle(); }
      }
      base = moving ? draw(t) : rest(worn[at]);
    } else base = rest(worn[at]);
    slip = Math.abs(slip) < .4 ? 0 : slip * .8;
    put(base + slip);
    if (busy || slip) raf = requestAnimationFrame(tick);
  }
  function wake() { if (!raf) raf = requestAnimationFrame(tick); }
  function lift() {                                                                          // the necklace gives way to the beads
    if (moving) return;
    var was = y; moving = true; sec.classList.add("is-moving"); slip = was - draw(at);
  }
  function settle() {                                                                        // and lies down where the beads stopped
    var was = y; moving = false; fit(low(worn[at])); put_on(worn[at]); sec.classList.remove("is-moving");
    slip = reduce ? 0 : was - rest(worn[at]); wake();
  }

  /* ---------- a necklace on her neck ---------- */
  function soon(b) { if (b && !b.pre) { b.pre = new Image(); b.pre.src = b.getAttribute("data-src"); } return b && b.pre; }
  function put_on(b) {
    var src = b.getAttribute("data-src"), old = [].slice.call(layer.querySelectorAll("img")), no = ++wear;
    if (old.length === 1 && old[0].getAttribute("src") === src) { show(old[0], b); return; }
    var im = document.createElement("img"); im.alt = ""; im.decoding = "async"; im.src = src; im.style.cssText = b.getAttribute("data-lay");
    function lay() {
      if (no !== wear) return;
      layer.insertBefore(im, gleam); void im.offsetWidth; show(im, b);
      old.forEach(function (o) { o.classList.remove("is-on"); });
      setTimeout(function () { old.forEach(function (o) { o.remove(); }); }, reduce ? 0 : 420);
    }
    if (im.decode) im.decode().then(lay, lay); else im.onload = lay;
  }
  function show(im, b) {
    im.classList.add("is-on");
    gleam.style.cssText = b.getAttribute("data-lay") + ";height:" + (im.naturalHeight / im.naturalWidth * parseFloat(im.style.width) / 1.5).toFixed(3) + "%;-webkit-mask-image:url(" + b.getAttribute("data-src") + ");mask-image:url(" + b.getAttribute("data-src") + ")";
  }
  function name(b) {                                                                         // its name and price beside her neck
    var href = b.getAttribute("data-href"), add = b.parentNode.querySelector("[data-add]");
    if (tag.name.textContent === b.getAttribute("data-name")) return;
    tag.name.textContent = b.getAttribute("data-name"); tag.price.innerHTML = b.querySelector(".pyn-price").innerHTML; /* a lowered price comes with the one before it */
    tag.name.href = tag.see.href = href;
    tag.bag.hidden = !add;
    if (add) { tag.bag.setAttribute("data-add", add.getAttribute("data-add")); tag.bag.setAttribute("aria-label", add.getAttribute("aria-label")); }
    if (!reduce) { var w = tag.name.parentNode; w.classList.remove("is-new"); void w.offsetWidth; w.classList.add("is-new"); }
  }
  function choose(b, i) {
    worn[i] = b;
    [].forEach.call(sets[i].querySelectorAll("[data-nk-wear]"), function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
    name(b);
  }
  sets.forEach(function (u, i) {
    [].forEach.call(u.querySelectorAll("li"), function (li, k) { li.style.setProperty("--k", k); });
    [].forEach.call(u.querySelectorAll("[data-nk-wear]"), function (b) {
      b.addEventListener("pointerenter", function () { soon(b); });
      b.addEventListener("click", function () {
        choose(b, i);
        if (moving) return;
        var was = y; fit(low(b)); put_on(b); slip = reduce ? 0 : was - rest(b); wake();
        var li = b.parentNode, ul = li.parentNode;
        if (ul.scrollWidth > ul.clientWidth) ul.scrollTo({ left: li.offsetLeft - (ul.clientWidth - li.offsetWidth) / 2, behavior: reduce ? "auto" : "smooth" });
      });
    });
  });

  /* ---------- a length ---------- */
  function pick(i) {
    if (i === at) return;
    at = i; soon(worn[i]);
    stops.forEach(function (b, k) { b.setAttribute("aria-pressed", k === i ? "true" : "false"); });
    sets.forEach(function (u, k) {
      if (k === i) u.removeAttribute("data-later"); else u.setAttribute("data-later", "");
      u.classList.toggle("is-new", k === i && !reduce);
    });
    pearl.setAttribute("aria-valuenow", i); pearl.setAttribute("aria-valuetext", stops[i].getAttribute("data-text") + ", " + worn[i].getAttribute("data-name"));
    choose(worn[i], i);
  }
  function go(i) {
    if (i === at && !moving) return;
    if (reduce) { pick(i); draw(i); moving = false; settle(); return; }
    lift(); pick(i); fit(Math.max(low(worn[i]), S[i].by));
    run = { from: t, to: i, t0: 0, ms: 420 + Math.abs(i - t) * 150 }; wake();
  }
  stops.forEach(function (b, i) { b.addEventListener("click", function () { go(i); }); b.addEventListener("pointerenter", function () { soon(worn[i]); }); });

  /* ---------- the pearl ---------- */
  // the pearl rises to the beads as she takes hold of it (her finger never covers it) and then goes as far as her hand goes,
  // from wherever it was; a finger, on the smaller picture, has a little more room for each length. Past either end the hand
  // starts afresh, so turning back answers at once
  function pulled() {
    var k = px() * z * (window.innerWidth < 900 ? 1.6 : 1), v = drag.at + (drag.now - drag.from) / k, i = 0, end = Math.max(S[0].by, Math.min(S[last].by, v));
    if (v !== end) { drag.from += (v - end) * k; v = end; }
    while (i < last - 1 && v > S[i + 1].by) i++;
    return i + (v - S[i].by) / (S[i + 1].by - S[i].by);
  }
  pearl.addEventListener("pointerdown", function (e) {
    if (e.button) return;
    e.preventDefault(); pearl.classList.add("is-held"); pearl.focus({ preventScroll: true });
    run = null; lift(); fit(S[last].by + 30);
    drag = { now: e.clientY, from: e.clientY, at: draw(t) };
    try { pearl.setPointerCapture(e.pointerId); } catch (x) {}
    wake();
  });
  pearl.addEventListener("pointermove", function (e) { if (drag) drag.now = e.clientY; });
  function drop() { if (!drag) return; drag = null; var i = Math.round(t); run = { from: t, to: i, t0: 0, ms: reduce ? 1 : 260 }; wake(); }
  pearl.addEventListener("pointerup", drop); pearl.addEventListener("pointercancel", drop); pearl.addEventListener("lostpointercapture", drop);
  pearl.addEventListener("blur", function () { pearl.classList.remove("is-held"); });
  pearl.addEventListener("keydown", function (e) {
    pearl.classList.remove("is-held");
    var k = { ArrowDown: at + 1, ArrowRight: at + 1, ArrowUp: at - 1, ArrowLeft: at - 1, Home: 0, End: last }[e.key];
    if (k === undefined) return;
    e.preventDefault(); go(Math.max(0, Math.min(last, k)));
  });

  /* ---------- her blouse's neckline ---------- */
  necks.forEach(function (b) {
    b.addEventListener("click", function () {
      var off = b.getAttribute("aria-pressed") === "true", key = off ? "" : b.getAttribute("data-nk-neck"), suits = off ? [] : b.getAttribute("data-suits").split(" "), names = [], best = -1;
      necks.forEach(function (n) { n.setAttribute("aria-pressed", n === b && !off ? "true" : "false"); });
      $$("[data-nk-line]").forEach(function (l) { l.classList.toggle("is-on", l.getAttribute("data-nk-line") === key); });
      stops.forEach(function (s, i) {
        var fits = suits.indexOf(s.getAttribute("data-key"));
        s.querySelector("[data-nk-ok]").hidden = fits < 0;
        if (fits >= 0) names[fits] = s.querySelector("b").textContent;
        if (fits === 0) best = i;
      });
      sec.classList.toggle("has-neck", !off);
      why.textContent = "";
      if (off) return;
      var lead = document.createElement("b"); lead.textContent = names.map(function (n, i) { return i ? n.toLowerCase() : n; }).join(" or ") + ".";
      why.appendChild(lead); why.appendChild(document.createTextNode(" " + b.getAttribute("data-why")));
      go(best);
      var r = stage.getBoundingClientRect();                                                 // only when she has left the screen
      if (window.innerWidth < 900 && r.bottom < 200) window.scrollBy({ top: r.top - 64, behavior: reduce ? "auto" : "smooth" });
    });
  });

  /* ---------- arriving ---------- */
  if (worn[0].getAttribute("aria-pressed") !== "true") { layer.querySelector("img").src = worn[0].getAttribute("data-src"); layer.querySelector("img").style.cssText = worn[0].getAttribute("data-lay"); choose(worn[0], 0); } /* the first one is not in the shop today */
  sec.classList.add("is-live"); fit(low(worn[0])); put(rest(worn[0])); draw(0); show(layer.querySelector("img"), worn[0]);
  var wide = window.innerWidth;
  window.addEventListener("resize", function () { if (window.innerWidth === wide) return; wide = window.innerWidth; z = 0; fit(low(worn[at])); if (!moving) put(rest(worn[at])); });
  function rows() { [].forEach.call(sets[at].querySelectorAll("[data-nk-wear]"), soon); worn.forEach(soon); }
  if (window.requestIdleCallback) requestIdleCallback(rows, { timeout: 4000 }); else setTimeout(rows, 2500);
  if (!reduce) M.onArrive(sec, function (o) { if (!o.instant) sec.classList.add("is-in"); });
  if (A && A.register && !reduce) A.register(sec, { start: function () {}, stop: function () {} });      // .is-living comes from the arbiter
})();
