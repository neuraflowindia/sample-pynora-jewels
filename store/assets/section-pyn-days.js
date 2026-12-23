/* Five days (chunk 28, D), the shared part: her plan, the pouches and the sash.
   window.PynDays: { get() → { date, on: [days], picks: { day: [ids] } }, toggleDay(d), put(day, id, on), setDate(iso), fill(),
   ids() → every piece once, total(), days, words, on(fn), orderBy(iso), count(text, one) → "My four days",
     share() → the link to this plan, message(top, link) → the plan as a WhatsApp text, ask(top) → a WhatsApp address to Divi
     with her date and her pieces, need() → the most days a piece takes to reach her (null: only Divi can say) }.
   Kept on the device under "pyn.fivedays.v1" (match.html writes the same). The page can also be opened with ?plan=haldi:id,id;…
   (the link that goes to Mummy): it fills an empty plan and never replaces one. */
(function () {
  "use strict";
  var win = window, dataEl = document.getElementById("dz-data"), Store = win.PynStore, U = win.PynUtil;
  if (!dataEl || !Store || !U) return;
  var W = JSON.parse(dataEl.textContent), KEY = "pyn.fivedays.v1", DAYS = W.days.map(function (d) { return d.id; }), subs = [];
  var still = win.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function dayOf(id) { return W.days[DAYS.indexOf(id)]; }
  function word(t, d) { return t.replace("{day}", dayOf(d).low); }
  function good(id) { var p = Store.get(id); return !!p && !p.soldOut; }
  function today() { return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()); }
  function plus(iso, n) { var d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

  /* ---------- Her plan ---------- */
  var S = { date: "", on: DAYS.slice(), picks: {} };
  function load(raw) {
    raw = raw || {}; S.date = /^\d{4}-\d\d-\d\d$/.test(raw.date || "") && raw.date >= today() ? raw.date : "";
    S.on = Array.isArray(raw.on) ? DAYS.filter(function (d) { return raw.on.indexOf(d) !== -1; }) : DAYS.slice(); if (!S.on.length) S.on = DAYS.slice();
    S.picks = {}; DAYS.forEach(function (d) { var a = (raw.picks || {})[d]; S.picks[d] = (Array.isArray(a) ? a : []).filter(function (id, i) { return good(id) && a.indexOf(id) === i; }); });
  }
  function read() { try { return JSON.parse(win.localStorage.getItem(KEY)); } catch (e) { return null; } }
  function save() { try { win.localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode: the page still works */ } subs.forEach(function (f) { f(S); }); }
  load(read());
  var shared = new URLSearchParams(location.search).get("plan");
  if (shared) {
    if (!DAYS.some(function (d) { return S.picks[d].length; })) {
      var got = {}; shared.split(";").forEach(function (x) { var a = x.split(":"); if (DAYS.indexOf(a[0]) !== -1) got[a[0]] = (a[1] || "").split(",").filter(Boolean); });
      load({ date: new URLSearchParams(location.search).get("date") || S.date, on: Object.keys(got), picks: got }); save();
    }
    history.replaceState(null, "", location.pathname + location.hash);
  }
  function ids() { var o = []; S.on.forEach(function (d) { S.picks[d].forEach(function (id) { if (o.indexOf(id) === -1) o.push(id); }); }); return o; }
  function total() { return ids().reduce(function (n, id) { return n + Store.get(id).price; }, 0); }
  function firstDay(id) { return S.on.filter(function (d) { return S.picks[d].indexOf(id) !== -1; })[0]; }
  function put(d, id, on) {
    var a = S.picks[d], i = a.indexOf(id);
    if (on && i === -1) a.push(id); else if (!on && i !== -1) a.splice(i, 1); else return;
    if (on && S.on.indexOf(d) === -1) S.on = DAYS.filter(function (x) { return x === d || S.on.indexOf(x) !== -1; });
    save();
  }
  function toggleDay(d) {
    var has = S.on.indexOf(d) !== -1; if (has && S.on.length === 1) return false;
    S.on = DAYS.filter(function (x) { return x === d ? !has : S.on.indexOf(x) !== -1; }); save(); return true;
  }
  /* how long a piece takes to her: by the PIN code or the country she has given the store (pyn-arrives.js), else as most of
     India: it leaves within 2 days and is at most 6 on the road. An army post PIN, or a country
     that is not on the list: null, Divi says. */
  function need() {
    var A = win.PynArrives, at = A && A.place ? A.place() : null, spot = at ? (at.abroad ? at.country || "?" : at.pin) : "", a;
    if (!A || !spot) return 8;
    a = A.by([], spot, ""); return a ? Math.round((new Date(a.to) - new Date(today())) / 864e5) : null;
  }
  /* counted back from a week before her wedding */
  function orderBy(date) { var n = need(); return n === null ? null : plus(date, -7 - n); }
  function count(t, one) { return S.on.length === 1 && one ? word(one, S.on[0]) : t.replace("{n}", W.plan.count[S.on.length - 1]).replace(/one days/, "one day"); }
  function share() { return location.origin + location.pathname + "?plan=" + S.on.map(function (d) { return d + ":" + S.picks[d].join(","); }).join(";") + (S.date ? "&date=" + S.date : "") + "#plan"; }
  function message(top, link) {
    var seen = {}, out = [count(top)], P = W.plan;
    if (S.date) out.push(P.on.replace("{date}", fmt(S.date) + " " + S.date.slice(0, 4)));
    S.on.forEach(function (d) { var a = S.picks[d]; if (!a.length) return; out.push("", dayOf(d).name); a.forEach(function (id) { var p = Store.get(id); out.push(p.name + ", " + (seen[id] ? P.once.toLowerCase() : Store.said(p))); seen[id] = 1; }); });
    if (ids().length) { out.push("", P.total + " " + Store.together(ids()).replace("From", "from")); if (link) out.push("", share()); }
    return out.join("\n");
  }
  function ask(top) { return U.waUrl(message(top, true)); }
  win.PynDays = { need: need, count: count, share: share, message: message, ask: ask, get: function () { return S; }, days: W.days, words: W, ids: ids, total: total, first: firstDay, put: put, toggleDay: toggleDay, orderBy: orderBy, today: today, plus: plus,
    setDate: function (iso) { S.date = /^\d{4}-\d\d-\d\d$/.test(iso) && iso >= today() ? iso : ""; save(); },
    fill: function () { S.on.forEach(function (d) { dayOf(d).picks.forEach(function (id) { if (S.picks[d].indexOf(id) === -1 && good(id)) S.picks[d].push(id); }); }); save(); }, on: function (f) { subs.push(f); } };

  /* ---------- The page follows it ---------- */
  var dj = $("[data-dj]"), tray = $("[data-tray]"), say = $("[data-tray-say]"), first = $("[data-first]"), when = $("[data-when]"), h1 = $("[data-h1]");
  $$("[data-date]").forEach(function (i) { i.min = today(); i.addEventListener("change", function () {
    var no = i.value && i.value.slice(0, 4) > "1900" && i.value < today(); /* a day that has gone: say so, keep nothing (a year half typed is not a day yet) */
    $$("[data-date]").forEach(function (x) { x.removeAttribute("aria-invalid"); }); $$("[data-date-no]").forEach(function (x) { x.hidden = true; });
    if (no) { i.setAttribute("aria-invalid", "true"); i.parentNode.querySelector("[data-date-no]").hidden = false; }
    win.PynDays.setDate(i.value); }); });
  function fmt(iso) { return win.PynArrives ? win.PynArrives.day(iso) : iso; }
  function askDays() { return U.esc(W.plan.askDays).replace("{ask}", '<a href="' + U.esc(ask(W.open.soonSay)) + '" target="_blank" rel="noopener" data-soon>' + U.esc(W.plan.lateAsk) + "</a>"); }
  function show() {
    $$("[data-day]", dj).forEach(function (s) { s.hidden = S.on.indexOf(s.getAttribute("data-day")) === -1; });
    $$("[data-day-on]").forEach(function (b) { b.setAttribute("aria-pressed", String(S.on.indexOf(b.getAttribute("data-day-on")) !== -1)); });
    $$("[data-date]").forEach(function (i) { if (i.value !== S.date && document.activeElement !== i && !i.hasAttribute("aria-invalid")) i.value = S.date; });
    first.href = "#" + S.on[0]; $("span", first).textContent = word(W.open.go, S.on[0]);
    if (h1) h1.textContent = count(W.open.h1, W.open.h1one);
    if (!S.date) when.textContent = ""; else {
      var a = orderBy(S.date);
      if (a === null) when.innerHTML = askDays(); else if (a < today()) when.innerHTML = U.esc(W.open.bySoon) + ' <a href="' + U.esc(ask(W.open.soonSay)) + '" target="_blank" rel="noopener" data-soon>' + U.esc(W.open.soonAsk) + "</a>";
      else when.textContent = W.open.by.replace("{by}", fmt(a));
    }
    $$("[data-put]", dj).forEach(function (b) {
      var id = b.getAttribute("data-put"), d = b.getAttribute("data-for"), on = S.picks[d].indexOf(id) !== -1, again = b.hasAttribute("data-again"), t = $("span", b);
      b.setAttribute("aria-pressed", String(on));
      if (again) { var home = b.closest("[data-in]").getAttribute("data-in"); b.hidden = S.picks[home].indexOf(id) === -1 || S.on.indexOf(d) === -1; t.textContent = word(on ? W.piece.both : W.piece.again, d); $("use", b).setAttribute("href", on ? "#i-check" : "#i-plus"); }
      else { t.textContent = word(on ? W.piece["in"] : W.piece.put, d); b.setAttribute("aria-label", Store.get(id).name + ": " + t.textContent); }
    });
    $$("[data-had]", dj).forEach(function (p) { /* the same piece is already in an earlier pouch */
      var c = p.closest("[data-in]"), id = c.getAttribute("data-piece"), d = c.getAttribute("data-in"), f = firstDay(id), show = !!f && f !== d && !c.querySelector('[data-again][aria-pressed="true"]');
      p.hidden = !show; if (show) p.textContent = word(W.piece.had, f);
    });
    $$("[data-pouch]", tray).forEach(function (a) {
      var d = a.getAttribute("data-pouch"), n = S.picks[d].length, b = $("[data-n]", a);
      a.parentNode.hidden = S.on.indexOf(d) === -1; a.classList.toggle("is-full", n > 0); b.hidden = !n; b.textContent = n;
      a.setAttribute("aria-label", dayOf(d).name + ", " + (n ? (n === 1 ? W.plan.piece : W.plan.pieces.replace("{n}", n)) : W.tray.none));
    });
    var sum = total(); $("[data-tray-sum]").textContent = sum ? Store.together(ids()) : "";
    sashSoon(); if (bar) aside();
  }
  subs.push(show); document.addEventListener("pyn:arrives", function () { subs.forEach(function (f) { f(S); }); });
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-day-on], [data-put]"); if (!b) return;
    if (b.hasAttribute("data-day-on")) { if (!toggleDay(b.getAttribute("data-day-on"))) { b.classList.remove("is-no"); void b.offsetWidth; b.classList.add("is-no"); } return; }
    var id = b.getAttribute("data-put"), d = b.getAttribute("data-for"), on = b.getAttribute("aria-pressed") !== "true";
    if (on) fly(b.closest("[data-piece]"), d, b);
    put(d, id, on);
    if (on) say.textContent = Store.get(id).name + ": " + word(W.piece["in"], d) + ". " + Store.together(ids());
  });
  function fly(card, d, btn) { /* into the tray when it is there, else into the little pouch on the button */
    var pic = card && $(".dz-p__pic img", card), own = $(".dz-pouch", btn), there = !tray.hidden && !tray.classList.contains("is-aside");
    var to = there ? $('[data-pouch="' + d + '"]', tray) : own && own.offsetWidth ? own : btn; if (!pic || !to) return;
    function bump() { to.classList.remove("is-bump"); void to.offsetWidth; to.classList.add("is-bump"); }
    var a = pic.getBoundingClientRect(), z = to.getBoundingClientRect();
    if (still || !pic.animate || !z.width) return;
    var f = pic.cloneNode(); f.className = "dz-fly"; f.removeAttribute("loading"); f.style.cssText = "left:" + a.left + "px;top:" + a.top + "px;width:" + a.width + "px;height:" + a.height + "px"; document.body.appendChild(f);
    var x = z.left + z.width / 2 - a.left - a.width / 2, y = z.top + 14 - a.top - a.height / 2, s = Math.min(.3, 40 / Math.max(a.width, a.height));
    f.animate([{ transform: "none", opacity: 1 }, { transform: "translate(" + x * .4 + "px," + (y * .4 - 70) + "px) scale(.66) rotate(-8deg)", opacity: 1, offset: .45 }, { transform: "translate(" + x + "px," + y + "px) scale(" + s + ") rotate(6deg)", opacity: .2 }], { duration: 760, easing: "cubic-bezier(.5,0,.4,1)" }).onfinish = function () { f.remove(); bump(); };
  }

  /* ---------- The sash: one length of silk through every day she is having ---------- */
  var svg = $("[data-sash]"), bell = $("[data-bell]"), table = [], timer = 0;
  var SILK = { haldi: "#D9921F", mehndi: "#66743A", sangeet: "#C21F62", wedding: "#D2A95E", reception: "#A81E38" };
  /* where it runs in each scene, in % of the scene: in at the top edge, behind her picture, out along the next edge */
  var WAY = { wide: { haldi: [[-4, 13], [7, 16], [25, 56], [37, 97]], mehndi: [[62, 5], [80, 48], [62, 90], [42, 98]], sangeet: [[37, 5], [48, 45], [62, 93]], wedding: [[88, 1], [86, 50], [70, 95], [44, 100]], reception: [[8, 2.5], [14, 45], [34, 104]] },
    slim: { haldi: [[-6, 6], [20, 9], [60, 28], [102, 46], [105, 91], [70, 99.6]], mehndi: [[20, 2.5], [58, 24], [102, 44], [105, 91], [60, 99.6]], sangeet: [[8, 2.5], [44, 22], [-2, 40], [-5, 91], [40, 99.6]], wedding: [[92, 1.5], [60, 24], [102, 40], [106, 93], [50, 99.7]], reception: [[8, 2], [50, 22], [102, 40], [104, 101]] } };
  function sash() {
    timer = 0; if (!dj || !svg) return;
    var box = dj.getBoundingClientRect(), way = WAY[box.width < 900 ? "slim" : "wide"], pts = [], stops = [], w = parseFloat(getComputedStyle(dj).getPropertyValue("--sash")) || 60, H = box.height;
    if (!H) return;
    var on = $$("[data-day]", dj).filter(function (s) { return !s.hidden; });
    on.forEach(function (s) {
      var r = s.getBoundingClientRect(), d = s.getAttribute("data-day"), top = r.top - box.top;
      way[d].forEach(function (p) { pts.push([p[0] / 100 * r.width, top + p[1] / 100 * r.height]); });
      stops.push([(top + 40) / H, SILK[d]], [(top + r.height - 40) / H, SILK[d]]);
    });
    var path = "M" + pts[0].map(Math.round);
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i - 1] || pts[i], b = pts[i], c = pts[i + 1], e = pts[i + 2] || c, k = .19;
      path += "C" + [b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k, c[0] - (e[0] - b[0]) * k, c[1] - (e[1] - b[1]) * k, c[0], c[1]].map(Math.round);
    }
    function line(width, stroke, more) { return '<path d="' + path + '" fill="none" stroke-linejoin="round" stroke="' + stroke + '" stroke-width="' + width + '" ' + (more || "") + "/>"; }
    svg.setAttribute("viewBox", "0 0 " + Math.round(box.width) + " " + Math.round(H));
    svg.innerHTML = '<defs><linearGradient id="dz-silk" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="' + Math.round(H) + '">' + stops.map(function (s) { return '<stop offset="' + s[0].toFixed(4) + '" stop-color="' + s[1] + '"/>'; }).join("") + "</linearGradient></defs>" +
      line(w + 14, "#3A0A12", 'opacity=".07" transform="translate(0 9)"') + line(w + 6, "#3A0A12", 'opacity=".1" transform="translate(0 7)"') + line(w, "#3A0A12", 'opacity=".14" transform="translate(0 5)"') +
      line(w, "#8C6A35") + line(w - 2, "#E8CF97") + line(w - 6, "#A67F40") + line(w - 8, "#E2C78E") + line(w - 14, "#7E5E2E") + line(w - 15.5, "url(#dz-silk)") +
      line(w * .5, "#2A0A10", 'opacity=".1" transform="translate(' + w * .1 + " " + w * .1 + ')"') + line(w * .2, "#fff", 'opacity=".2" transform="translate(' + -w * .13 + " " + -w * .13 + ')"') + line(w * .07, "#fff", 'opacity=".26" transform="translate(' + -w * .15 + " " + -w * .15 + ')"') +
      line(w * .09, "#F6E6BC", 'opacity=".9" stroke-linecap="round" stroke-dasharray="0 ' + Math.round(w * .62) + '"');
    var p = $("path", svg), L = p.getTotalLength(), n = 260, max = -1; table = [];
    for (var j = 0; j <= n; j++) { var q = p.getPointAtLength(L * j / n); if (q.y >= max) { max = q.y; table.push([q.x, q.y]); } }
    ride();
  }
  function sashSoon() { if (!timer) timer = win.requestAnimationFrame(sash); }
  function ride() { /* the little bell runs down the silk as she reads */
    if (still || !table.length) return;
    var r = dj.getBoundingClientRect(), y = win.innerHeight * .56 - r.top, on = y > 0 && y < r.height, lo = 0, hi = table.length - 1;
    bell.classList.toggle("is-on", on); if (!on) return;
    while (hi - lo > 1) { var m = (lo + hi) >> 1; if (table[m][1] < y) lo = m; else hi = m; }
    var a = table[lo], b = table[hi], t = b[1] === a[1] ? 0 : Math.max(0, Math.min(1, (y - a[1]) / (b[1] - a[1])));
    bell.style.transform = "translate(" + (a[0] + (b[0] - a[0]) * t).toFixed(1) + "px," + (a[1] + (b[1] - a[1]) * t).toFixed(1) + "px) rotate(" + Math.max(-26, Math.min(26, (b[0] - a[0]) * 1.4)).toFixed(1) + "deg)";
  }
  if (win.ResizeObserver) new ResizeObserver(sashSoon).observe(dj); else win.addEventListener("resize", sashSoon);

  /* the tray is there while she is among her days, and steps aside for every name, price and button that comes under it */
  var tick = 0, back = 0, groups = $$(".dz-p__w, .dz-head", dj), bar = $(".dz-tray__in", tray);
  function covers() {
    var w = bar.offsetWidth, h = bar.offsetHeight, l = (win.innerWidth - w) / 2 - 8, t = win.innerHeight - h - (win.innerWidth < 900 ? 0 : 14) - 8;
    return groups.some(function (g) {
      if (!g.offsetParent) return false;
      return $$("h2, h3, p:not([hidden]), a, button:not([hidden])", g).some(function (x) { var q = x.getBoundingClientRect(); return q.width > 0 && q.bottom > t && q.top < win.innerHeight && q.right > l && q.left < l + w + 16; });
    });
  }
  function aside() {
    var away = tray.classList.contains("is-aside"), hit = !tray.hidden && !tray.contains(document.activeElement) && covers();
    if (hit) { win.clearTimeout(back); back = 0; if (!away) tray.classList.add("is-aside"); }
    else if (away && !back) back = win.setTimeout(function () { back = 0; if (!covers()) tray.classList.remove("is-aside"); }, 140);
  }
  function onScroll() {
    tick = 0; var r = dj.getBoundingClientRect(), h = win.innerHeight, open = r.top < h * .55 && r.bottom > h * .72;
    if (tray.hidden === open) tray.hidden = !open;
    aside();
    if (open) { var now = null; $$("[data-day]", dj).forEach(function (s) { var q = s.getBoundingClientRect(); if (!s.hidden && q.top < h * .5 && q.bottom > h * .5) now = s.getAttribute("data-day"); }); $$("[data-pouch]", tray).forEach(function (a) { a.classList.toggle("is-now", a.getAttribute("data-pouch") === now); }); }
    ride();
  }
  win.addEventListener("scroll", function () { if (!tick) tick = win.requestAnimationFrame(onScroll); }, { passive: true });

  /* ---------- The mehndi vine: grown along the picture's curved edge, drawn once as she arrives ---------- */
  var vine = $("[data-vine]");
  function grow() {
    if (!vine) return;
    var pic = vine.parentNode, slim = win.innerWidth < 900, ox = slim ? 44 : 90, oy = slim ? 16 : 40, w = vine.previousElementSibling.offsetWidth, h = pic.offsetHeight, rx = w / 2, ry = h / 2, k = slim ? .5 : .92, out = [], t0 = 1.44, step = (slim ? 34 : 60);
    if (!w || !h) return;
    vine.setAttribute("width", w / 2 + ox); vine.setAttribute("height", h + 2 * oy);
    function at(t, off) { var c = Math.cos(t), s = Math.sin(t), nx = c / rx, ny = s / ry, m = Math.hypot(nx, ny); return [ox + rx - rx * c - nx / m * off, oy + ry + ry * s + ny / m * off, Math.atan2(ny / m, -nx / m)]; }
    function P(x, y, a, d, fill, delay) { out.push('<g transform="translate(' + x.toFixed(1) + " " + y.toFixed(1) + ") rotate(" + (a * 180 / Math.PI).toFixed(1) + ") scale(" + k + ')">' + d.map(function (q, i) { return '<path pathLength="1" d="' + q + '" style="--d:' + (delay + i * .07).toFixed(2) + 's"' + (fill && !i ? ' class="is-fill"' : "") + "/>"; }).join("") + "</g>"); }
    var KIND = [
      [["M0 0C14 -20 44 -22 58 -4C68 10 56 26 42 20C32 15 36 3 45 6M0 0C10 14 26 26 44 20"], ["M14 -4C24 -13 38 -13 47 -5M16 3C24 11 32 14 38 13"]],
      [["M0 0C18 -4 34 -14 40 -32C22 -30 6 -20 0 0ZM0 0C18 4 34 14 40 32C22 30 6 20 0 0Z"], ["M0 0C16 0 30 0 46 0M52 0m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0"]],
      [["M0 0C20 2 44 -6 46 -24C47 -38 28 -40 26 -28C25 -20 36 -18 37 -25"], ["M14 0C26 8 40 10 52 4", "M20 6m-3 6a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"]]
    ];
    var a, stem = [], stem2 = [], N = 90; for (var i = 0; i <= N; i++) { a = t0 - 2 * t0 * i / N; var q = at(a, 9 * (slim ? .7 : 1)), r2 = at(a, 17 * (slim ? .7 : 1) + Math.sin(i * .9) * 4); stem.push(q[0].toFixed(1) + " " + q[1].toFixed(1)); stem2.push(r2[0].toFixed(1) + " " + r2[1].toFixed(1)); }
    out.push('<path pathLength="1" d="M' + stem.join("L") + '" style="--t:2.6s"/><path pathLength="1" d="M' + stem2.join("L") + '" style="--t:2.6s;--d:.15s"/>');
    var len = 0, prev = at(t0, 20), n = 0;
    for (i = 1; i <= 400; i++) { a = t0 - 2 * t0 * i / 400; var c = at(a, 20 * (slim ? .7 : 1)); len += Math.hypot(c[0] - prev[0], c[1] - prev[1]); prev = c; if (len >= step) { len = 0; var g = KIND[n % 3]; P(c[0], c[1], c[2] + (n % 2 ? .3 : -.3), g[0].concat(g[1]), n % 3 < 2, .2 + 2.3 * i / 400); n++; } }
    vine.innerHTML = out.join("");
  }
  grow(); var was = ""; if (vine && win.ResizeObserver) new ResizeObserver(function () { var n = vine.parentNode.offsetWidth + "x" + vine.parentNode.offsetHeight; if (n !== was) { was = n; grow(); } }).observe(vine.parentNode);
  if (vine && win.PynMotion && !still) { vine.classList.add("is-wait"); win.PynMotion.onArrive(vine.parentNode, function () { vine.classList.add("is-draw"); }); }

  $$("[data-day]", dj).forEach(function (s) { if (win.PynAmbient && win.PynAmbient.register) win.PynAmbient.register(s, { start: function () {}, stop: function () {} }); });
  show(); onScroll();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(sashSoon);
})();
