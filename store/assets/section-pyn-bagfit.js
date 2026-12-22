/* Section · "What goes in?" (Bags, chunk 28 B7). Tap a bag: it opens and her things go in one after another, over its
   mouth and down inside, at one true scale; what is too big comes back to its place on the silk ("Stays out"). Tap her
   things instead (she carries this): only those go in, the bags that cannot hold them step back, and where the bag on the
   table is one of them the first that can takes its place. On a phone the bar at the foot of the screen (.pyn-tb) says the same: name, price, answer, button. Facts: PynStore (spec.holds); places: data-bagfit (cm). */
(function () {
  "use strict";
  var sec = document.querySelector("[data-bagfit]"), Store = window.PynStore, M = window.PynMotion || {};
  if (!sec || !Store) return;
  function $(s) { return sec.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(sec.querySelectorAll(s)); }
  var D = JSON.parse(sec.getAttribute("data-bagfit")), reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches, phone = window.matchMedia("(max-width: 899px)");
  var hold = $("[data-bagfit-hold]"), front = $("[data-bagfit-front]"), pic = front.querySelector("img"), table = $("[data-bagfit-table]");
  var bags = $$("[data-bag]"), spots = $$("[data-thing]"), items = {}, picked = [], now = "", run = 0, moving = [];
  $$("[data-item]").forEach(function (i) { items[i.getAttribute("data-item")] = i; });
  var ORDER = ["phone", "envelope", "hanky", "cards", "keys", "lipstick"];

  function holds(id, k) { return Store.get(id).spec.holds.indexOf(k) > -1; }
  function fits(id) { return picked.every(function (k) { return holds(id, k); }); }
  function join(ks) { var n = ks.map(function (k) { return D.small[k]; }); return n.length < 2 ? n[0] : n.slice(0, -1).join(", ") + " and " + n[n.length - 1]; }
  function write(sel, t) { $$(sel).forEach(function (x) { x.textContent = t; }); }
  function cssNum(el, n) { return parseFloat(getComputedStyle(el).getPropertyValue(n)); }

  /* from its place on the silk to its place in the bag, in cm */
  function place(k, id) {
    var it = items[k], b = D.bags[id], p = (D.pack[id] || {})[k], tall = phone.matches, s = getComputedStyle(sec), bx = parseFloat(s.getPropertyValue("--bag-x")), by = parseFloat(s.getPropertyValue("--bag-y"));
    var hx = cssNum(it, tall ? "--tx" : "--ax"), hy = cssNum(it, tall ? "--ty" : "--ay"), hr = cssNum(it, tall ? "--tr" : "--ar");
    var floor = by - b.foot + b.base, mouth = by - b.foot + b.top;
    return { hr: hr, dx: p ? bx + p[0] - hx : 0, dy: p ? floor - p[1] - hy : 0, dr: p ? p[2] : hr, mx: bx - hx, my: mouth - 6 - hy };
  }
  function cm() { return table.getBoundingClientRect().width / cssNum(sec, "--stage-w"); }
  function settle(k, id, inside) {
    var it = items[k], o = place(k, id);
    it.style.setProperty("--dx", o.dx.toFixed(2)); it.style.setProperty("--dy", o.dy.toFixed(2)); it.style.setProperty("--dr", o.dr);
    it.classList.toggle("is-in", inside); return o;
  }
  function move(k, id, inside, delay) {
    var it = items[k], was = it.classList.contains("is-in"), o = settle(k, id, inside), c = cm(), rest = "0px 0px", turn = function (d) { return d + "deg"; };
    if (reduce || !it.animate) return;
    var end = (o.dx * c) + "px " + (o.dy * c) + "px", mouth = (o.mx * c) + "px " + (o.my * c) + "px", frames, ms;
    if (inside) { if (was) return; ms = 760; frames = [{ translate: rest, rotate: turn(o.hr), easing: "cubic-bezier(.3,.1,.3,1)" }, { translate: mouth, rotate: turn((o.hr + o.dr) / 2), offset: .56, easing: "cubic-bezier(.5,0,.75,.6)" }, { translate: end, rotate: turn(o.dr) }]; }
    else { ms = 1050; frames = [{ translate: rest, rotate: turn(o.hr), easing: "cubic-bezier(.3,.1,.3,1)" }, { translate: mouth, rotate: turn(o.hr / 2), offset: .4 }, { translate: (o.mx * c) + "px " + ((o.my + 1.6) * c) + "px", rotate: turn(0), offset: .5 }, { translate: mouth, rotate: turn(o.hr / 2), offset: .6, easing: "cubic-bezier(.5,0,.3,1)" }, { translate: rest, rotate: turn(o.hr) }]; }
    var a = it.animate(frames, { duration: ms, delay: delay, fill: "backwards" }); moving.push(a);
  }
  function out(k, yes) { var s = spots.filter(function (x) { return x.getAttribute("data-thing") === k; })[0]; s.querySelector("[data-out]").hidden = !yes; s.classList.toggle("is-out", yes); }

  function words(id) {
    var p = Store.get(id), s = p.spec, carry = picked.length ? picked : ORDER, no = ["phone", "lipstick", "keys", "cards", "hanky", "envelope"].filter(function (k) { return carry.indexOf(k) > -1 && !holds(id, k); });
    var n = bags.filter(function (b) { return fits(b.getAttribute("data-bag")); }).length, many = no.length > 1 || no[0] === "keys" || no[0] === "cards", text = no.length ? D.say[many ? "buts" : "but"].replace("{out}", join(no)) : picked.length ? D.say.picked + " " + (D.say.count[n] || D.say.count.n.replace("{n}", n)) : D.say.all;
    var brief = no.length > 1 ? D.say.list.replace("{out}", no.join(", ")) : no.length ? text.replace(/\.$/, "") : picked.length ? D.say.picked : D.say.all;
    write("[data-bagfit-name]", p.name); $$("[data-bagfit-see]").forEach(function (a) { a.href = p.url; });
    write("[data-bagfit-answer]", text); write("[data-bagfit-short]", brief.charAt(0).toUpperCase() + brief.slice(1)); write("[data-bagfit-size]", s.w + " × " + s.h + " × " + s.d + " cm");
    write("[data-bagfit-price]", Store.price(p.price)); $$("[data-bagfit-add]").forEach(function (b) { b.setAttribute("data-add", id); });
    var tried = document.querySelector("[data-bagend-try]"); if (tried) tried.setAttribute("data-tryon-piece", id); /* the bag on the table goes along to the try-on */
    $("[data-bagfit-mummy]").href = "https://wa.me/?text=" + encodeURIComponent(D.mummy.replace("{name}", p.name) + "\n" + Store.price(p.price) + "\n" + window.PynUtil.pieceLink(p));
  }
  function chosen() {
    bags.forEach(function (b) {
      var id = b.getAttribute("data-bag"), small = !fits(id);
      b.setAttribute("aria-pressed", id === now ? "true" : "false"); b.classList.toggle("is-small", small);
      b.setAttribute("aria-label", Store.get(id).name + (small ? ", " + D.too : ""));
    });
    spots.forEach(function (s) { s.setAttribute("aria-pressed", picked.indexOf(s.getAttribute("data-thing")) > -1 ? "true" : "false"); });
  }
  /* the bag on the table, and her things into it */
  function fill(id, again) {
    var mine = ++run, b = D.bags[id], fresh = id !== now, carry = picked.length ? picked : ORDER;
    moving.forEach(function (a) { a.cancel(); }); moving = [];
    now = id; chosen(); words(id);
    if (fresh || again) {
      ORDER.forEach(function (k) { items[k].classList.remove("is-in"); });
      [hold, front].forEach(function (el) { [["--iw", b.iw], ["--ih", b.ih], ["--mid", b.mid], ["--base", b.base], ["--foot", b.foot], ["--top", b.top], ["--bw", b.w], ["--win-k", b.k]].forEach(function (v) { el.style.setProperty(v[0], v[1]); }); });
      hold.querySelector(".pyn-bagfit__lining").style.setProperty("--cut", 'url("' + new URL(b.soft, location.href).href + '")');
      if (fresh) { pic.src = b.img; pic.alt = Store.get(id).name; front.classList.remove("is-new"); void front.offsetWidth; front.classList.add("is-new"); }
      if (!reduce) { front.classList.add("is-shut"); setTimeout(function () { if (mine === run) front.classList.remove("is-shut"); }, fresh ? 380 : 60); }
    }
    var wait = fresh || again ? 700 : 80, n = 0;
    ORDER.forEach(function (k) {
      var yes = carry.indexOf(k) > -1, ok = yes && holds(id, k); out(k, yes && !ok);
      if (!yes) { items[k].getAnimations && items[k].getAnimations().forEach(function (a) { a.cancel(); }); settle(k, id, false); return; }
      if (ok) { move(k, id, true, wait + n * 330); n++; } else if (fresh || again || picked[picked.length - 1] === k) { move(k, id, false, wait + n * 330); n++; }
    });
  }
  function look() { // phones: the bag and her things above the bar
    if (!phone.matches) return;
    var pick = sec.querySelector(".pyn-bagfit__pick").getBoundingClientRect(), r = table.getBoundingClientRect(), need = Math.min(r.bottom + 26 + $("[data-bagfit-tap]").offsetHeight - window.innerHeight, pick.top - 74);
    if (need > 0) window.scrollTo({ top: window.scrollY + need, behavior: reduce ? "auto" : "smooth" });
  }
  sec.addEventListener("click", function (e) {
    var b = e.target.closest("[data-bag]"), s = e.target.closest("[data-thing]"), tap = e.target.closest("[data-bagfit-tap] [data-bagfit-add]");
    if (tap) { var put = Store.add(tap.getAttribute("data-add"), { opener: tap }); if (put && put.catch) put.catch(function () { /* nothing was added */ }); return; } /* the bar's own button; the table's is a .pyn-bagbtn (pyn-store.js) */
    if (b) { fill(b.getAttribute("data-bag"), true); look(); return; }
    if (!s) return;
    var k = s.getAttribute("data-thing"), i = picked.indexOf(k), first = !picked.length;
    if (i > -1) picked.splice(i, 1); else picked.push(k);
    var id = now; if (!fits(id)) { id = bags.map(function (x) { return x.getAttribute("data-bag"); }).filter(fits)[0] || now; }
    fill(id, first || !picked.length);
  });
  window.addEventListener("resize", function () { ORDER.forEach(function (k) { settle(k, now, items[k].classList.contains("is-in")); }); });

  now = (bags.filter(function (b) { return b.getAttribute("aria-pressed") === "true"; })[0] || bags[0]).getAttribute("data-bag");
  sec.classList.add("is-ready");
  if (reduce || !M.onArrive) fill(now, true); else M.onArrive(table, function () { fill(now, true); });
})();
