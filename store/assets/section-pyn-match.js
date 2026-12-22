/* Pynora store · "Match my outfit" (chunk 28, D; the advice rewritten in the fix round): one screen that changes.
   1. The rules (window.PynMatch, no page needed: tools/pages.d/match.mjs and tools/check-match.mjs run the same code):
        PynMatch.look(table, pieces, { colour, day, neck, style, late, have }, n) → the n-th look (0, 1, 2) or null:
          { slots: [{ slot, id, others: [ids she can swap to] }], lead, tone, sit, why: [colour, neckline], note, total }
          late: made to order is left out · have: { id: day } what her other days' pouches hold (it leads only if nothing else fits)
        PynMatch.plan(table, pieces) → which piece leads each of the 720 answers, shared out so that no colour, day or neckline
          keeps getting the same one, and so that for one outfit, day and neckline every Light idea costs less than every Grand
          one, its main piece and its total alike; made at build time into table.plan. A sold piece falls back to the next best.
        PynMatch.valid(table, pieces, answers, ids) → true when a set of ids (from a shared address) keeps the rules.
      The table is src/words/match.json: what may lead each day, what is never worn that day, its limits, what the eye sees
      first in a piece (the colour's reason is said of that and nothing else), where a necklace sits on each neckline.
   2. The page: her answers live in the address (?colour=&day=&neck=&style=&idea=&look=), each step is one step back. */
(function () {
  "use strict";
  var win = typeof window === "undefined" ? {} : window;

  /* ---------- 1 · The rules ---------- */
  var NEUTRAL = ["gold", "polki", "pearl", "crystal"], CLEAR = { polki: "clear", crystal: "clear" };
  function by(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function at(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return i; return -1; }
  function has(a, x) { return (a || []).indexOf(x) !== -1; }
  function kindOf(p) { return (p.spec || {}).kind; }
  function smallEar(t, p) { return p.spec.weight <= t.rules.smallEar.weight && p.spec.drop <= t.rules.smallEar.drop; }
  function heavy(t, p) { return (kindOf(p) === "neck" && p.spec.weight >= t.rules.heavyNeck) || (kindOf(p) === "ear" && (p.spec.weight >= t.rules.heavyEar || !smallEar(t, p))); }
  function metal(t, p) { return has(t.rules.bothTones, p.id) ? "both" : has(t.rules.silver, p.id) ? "silver" : "gold"; }
  /* earrings beside a necklace repeat one of its stones (polki-style glass and crystal are both clear stones) */
  function shares(t, a, b) { var mine = t.shows[a.id].map(function (x) { return CLEAR[x] || x; }); return t.shows[b.id].some(function (x) { return has(mine, CLEAR[x] || x); }); }
  function agree(t, a, b) { a = metal(t, a); b = metal(t, b); return a === b || a === "both" || b === "both"; }
  function eyeOf(t, col, p) { /* what the eye sees first in this piece, and where that stands among the outfit's stones */
    var best = null;
    (t.eye[p.id] || []).forEach(function (x) { var r = col.stones.indexOf(x); if (r !== -1 && (!best || r < best.rank)) best = { tone: x, rank: r }; });
    return best;
  }
  function sitOf(t, neck, p) { /* where this necklace sits on this neckline, or null when it does not belong there */
    if (has(t.rules.notNeck[p.id], neck.id)) return null;
    var sit = p.spec.min >= 50 ? "long" : p.spec.sit, i = neck.sits.indexOf(sit), own = (t.rules.also[p.id] || {})[neck.id];
    return i !== -1 || own ? { sit: sit, rank: i === -1 ? 1 : i } : null;
  }
  function neckWhy(t, neck, p) {
    if (kindOf(p) !== "neck") return neck.why[smallEar(t, p) ? "studs" : "ears"];
    var s = sitOf(t, neck, p); return (t.rules.also[p.id] || {})[neck.id] || (s && neck.why[s.sit]) || "";
  }
  function allowed(day, p) {
    var n = day.never || {};
    return !has(n.kinds, kindOf(p)) && !has(n.ids, p.id) && !(kindOf(p) === "neck" && n.neckOver && p.spec.weight > n.neckOver);
  }
  function pool(t, pieces, a) {
    var day = by(t.days, a.day);
    return pieces.filter(function (p) { return !p.soldOut && p.spec && t.shows[p.id] && !has(t.rules.leaveOut, p.id) && !(a.late && p.madeToOrder) && allowed(day, p) && (!t.rules.only[p.id] || has(t.rules.only[p.id], a.day)); });
  }
  /* what may lead this answer, best first */
  function leads(t, pieces, a) {
    var col = by(t.colours, a.colour), neck = by(t.necks, a.neck), day = by(t.days, a.day), w = day.leads[a.style], out = [];
    pool(t, pieces, a).forEach(function (p) {
      if (!w[p.id]) return;
      var k = kindOf(p), eye = eyeOf(t, col, p), sit = k === "neck" ? sitOf(t, neck, p) : { sit: "ears", rank: 0 };
      if (!eye || !sit || t.shows[p.id].slice(0, 2).some(function (x) { return has(col.not, x); })) return; /* its two loudest colours must not quarrel with the cloth */
      var s = 3 * w[p.id] + 5 - .6 * eye.rank - (p.madeToOrder ? 2 : 0) + (k === "neck" ? [1.2, .9, -.6][sit.rank] : neck.id === "high" ? 1 : a.style === "grand" && !has(["haldi"], a.day) ? -1.6 : 0);
      out.push({ p: p, sit: sit.sit, s: s });
    });
    return out.sort(function (x, y) { return y.s - x.s || (x.p.id < y.p.id ? -1 : 1); });
  }
  /* the planned leads first (table.plan), then the rest by points; what she already has for another day comes last */
  function key(t, a) { return ((at(t.colours, a.colour) * t.days.length + at(t.days, a.day)) * t.necks.length + at(t.necks, a.neck)) * t.styles.length + at(t.styles, a.style); }
  function order(t, pieces, a) {
    var all = leads(t, pieces, a), out = [];
    if (t.plan) t.plan.rows.forEach(function (row) { var id = t.plan.ids[row.charCodeAt(key(t, a)) - 48]; all.forEach(function (x) { if (x.p.id === id && out.indexOf(x) === -1) { x.planned = true; out.push(x); } }); });
    all.forEach(function (x) { if (out.indexOf(x) === -1) out.push(x); });
    if (!a.have) return out;
    return out.filter(function (x) { return !a.have[x.p.id]; }).concat(out.filter(function (x) { return a.have[x.p.id]; }));
  }
  /* the pieces beside the lead: they go with the outfit and with the lead, and no colour is said more than twice */
  function partners(t, pieces, a, lead, kinds, chosen, left, turn) {
    var col = by(t.colours, a.colour), day = by(t.days, a.day), mine = t.shows[lead.id], multi = has(mine, "multi"), plainLead = !mine.some(function (x) { return !has(NEUTRAL, x); }), list = [];
    pool(t, pieces, a).forEach(function (p) {
      if (p.id === lead.id || !has(kinds, kindOf(p)) || p.price > left) return;
      if (kindOf(p) === "ear" && (!(heavy(t, lead) ? smallEar(t, p) : p.spec.weight < t.rules.heavyEar) || !shares(t, p, lead) || p.price > lead.price)) return; /* the necklace stays the main piece */
      if (kindOf(p) === "finger" && chosen.some(function (q) { return q.id === "kundan-haathphool"; })) return; /* it has a ring of its own */
      var tone = t.shows[p.id][0], plain = has(NEUTRAL, tone), s = 0;
      var others = chosen.slice(1).map(function (q) { return t.shows[q.id][0]; }).filter(function (x) { return !has(NEUTRAL, x); });
      if (plain) s += 4 + (has(mine, tone) ? 1.5 : 0);
      else s += has(mine, tone) ? 5.5 : multi ? 3 : plainLead && col.why[tone] ? 3.5 : -8; /* a coloured lead keeps to its own colours; pearls, polki, crystal and gold tone alone may take one */
      if (!plain && has(others, tone)) s -= 5; /* a stone is repeated once: not at the ears, the wrist and the hand */
      if (!plain && !has(others, tone) && others.length) s -= 7; /* and never a third colour */
      if (has(col.not, tone)) s -= 8;
      if (col.why[tone]) s += 1;
      if (has(p.functions, a.day)) s += kindOf(p) === "head" ? 0 : 2; else if (kindOf(p) === "bag" && !day.bag) s -= 3; /* a potli by day, a clutch in the evening; on the days her sister holds it either potli will do */
      if (!agree(t, p, lead)) s -= 7;
      if (p.madeToOrder) s -= lead.madeToOrder ? 0 : 6;
      if (kindOf(p) === (a.style === "light" ? "finger" : "bag")) s += 1.5;
      s += a.style === "light" || a.day === "haldi" ? -p.price / 3000 : p.price / 9000;
      if (s > 0 && a.have && a.have[p.id]) s += 3; /* she has it for another day: worn twice, paid once */
      if (s > 0) list.push({ p: p, s: s });
    });
    list.sort(function (x, y) { return y.s - x.s || (x.p.id < y.p.id ? -1 : 1); });
    if (!list.length) return [];
    /* near equals take turns, so that five outfits do not end in the same bangles */
    var near = list.filter(function (x) { return x.s > list[0].s - 2.2; }).length, first = list.splice(turn % near, 1);
    return first.concat(list).map(function (x) { return x.p.id; });
  }
  var KINDS = { ears: ["ear"], wrist: ["wrist"], hand: ["finger", "bag"], head: ["head"] };
  function build(t, pieces, a, L, all, n) {
    var day = by(t.days, a.day), lead = L.p, slots = [], chosen = [lead], left = day.max[a.style] - lead.price, count = day.count[a.style];
    var same = all.filter(function (x) { return (x.sit === "ears") === (L.sit === "ears"); }).map(function (x) { return x.p.id; });
    if (same.indexOf(lead.id) === -1) same.unshift(lead.id);
    var turn = at(t.colours, a.colour) + 2 * at(t.necks, a.neck) + 3 * at(t.days, a.day) + n;
    slots.push({ slot: L.sit === "ears" ? "ears" : "neck", lead: true, id: lead.id, others: same.slice(0, 6) });
    if (has(t.rules.withEarrings, lead.id)) count--;
    var parts = day.parts[a.style].filter(function (name) { return !(name === "ears" && (L.sit === "ears" || has(t.rules.withEarrings, lead.id))); });
    function fits(name, worn, money) {
      if (name === "head" && metal(t, lead) === "silver") return [];
      return partners(t, pieces, a, lead, KINDS[name], worn, money, turn).filter(function (id) { return name !== "head" || !day.head || has(day.head, id); });
    }
    parts.forEach(function (name, i) {
      if (chosen.length >= count) return;
      var ids = fits(name, chosen, left);
      if (!ids.length) return;
      if (chosen.length + 1 < count) { /* a dear pair of earrings must not eat the bangles: keep what leaves room for one more, where it can */
        var room = ids.filter(function (id) { var p = by(pieces, id); return parts.slice(i + 1).some(function (next) { return fits(next, chosen.concat(p), left - p.price).length > 0; }); });
        if (room.length) ids = room;
      }
      slots.push({ slot: name, id: ids[0], others: ids.slice(0, name === "hand" ? 5 : 4) }); chosen.push(by(pieces, ids[0])); left -= by(pieces, ids[0]).price;
    });
    var ORDER = ["neck", "ears", "head", "wrist", "hand"];
    slots.sort(function (x, y) { return (y.lead ? 1 : 0) - (x.lead ? 1 : 0) || ORDER.indexOf(x.slot) - ORDER.indexOf(y.slot); });
    return finish(t, pieces, a, slots);
  }
  function finish(t, pieces, a, slots) {
    var col = by(t.colours, a.colour), neck = by(t.necks, a.neck), day = by(t.days, a.day), first = slots.filter(function (s) { return s.lead; })[0] || slots[0];
    var p = by(pieces, first.id), m = eyeOf(t, col, p), s = kindOf(p) === "neck" ? sitOf(t, neck, p) : null;
    return { slots: slots, lead: p.id, tone: m ? m.tone : null, sit: kindOf(p) === "neck" ? (s ? s.sit : p.spec.sit) : "ears", why: [m ? col.why[m.tone] : "", neckWhy(t, neck, p)], note: day.note || "",
      total: slots.reduce(function (n, x) { return n + (x.off ? 0 : by(pieces, x.id).price); }, 0) };
  }
  /* the plan keeps Light below Grand; when her other days or a near date change either look, the ideas still below Grand come first */
  function light(t, pieces, a, all) {
    if (a.style !== "light" || !t.plan || !(a.have || a.late)) return all;
    var g = {}, k, top, G; for (k in a) g[k] = a[k]; g.style = "grand"; top = order(t, pieces, g); if (!top.length) return all;
    G = build(t, pieces, g, top[0], top, 0);
    function under(x, i) { return x.p.price < top[0].p.price && build(t, pieces, a, x, all, i).total < G.total; }
    return all.filter(function (x) { return under(x, 0); }).concat(all.filter(function (x) { return !under(x, 0); }));
  }
  function known(t, a) { return at(t.colours, a.colour) !== -1 && at(t.days, a.day) !== -1 && at(t.necks, a.neck) !== -1 && at(t.styles, a.style) !== -1; }
  function look(t, pieces, a, n) {
    n = n || 0; if (!known(t, a)) return null;
    var all = light(t, pieces, a, order(t, pieces, a));
    if (n && t.plan && n >= all.filter(function (x) { return x.planned; }).length) return null; /* two good ideas are better than a third that breaks the order of Light and Grand */
    return all[n] ? build(t, pieces, a, all[n], all, n) : null;
  }
  /* the same look round another lead piece (she swapped the necklace) */
  function withLead(t, pieces, a, id, n) {
    var all = light(t, pieces, a, order(t, pieces, a)), L = all.filter(function (x) { return x.p.id === id; })[0];
    return L ? build(t, pieces, a, L, all, n) : null;
  }
  function heavies(t, pieces, ids) { return ids.filter(function (id) { var p = by(pieces, id); return p && heavy(t, p); }); }
  function valid(t, pieces, a, ids) {
    var day = by(t.days, a.day);
    return ids.length > 0 && ids.every(function (id) { var p = by(pieces, id); return p && !p.soldOut && p.spec && t.shows[id] && allowed(day, p); }) && heavies(t, pieces, ids).length <= 1;
  }
  /* Who leads what: every answer starts with its best piece, then answers change hands as long as the whole gets better.
     A repeat costs more the closer it is: the same colour, the same day, and most of all the same blouse on another of her days.
     Light and Grand of one question are chosen as a pair: a piece may lead Light only when it, and the whole look round it,
     costs less than every look already given to Grand, and the other way about. */
  function plan(t, pieces) {
    var A = [], ids = [], rows = [], pins = t.pins || {};
    t.colours.forEach(function (c) { t.days.forEach(function (d) { t.necks.forEach(function (k) { t.styles.forEach(function (s) { A.push({ colour: c.id, day: d.id, neck: k.id, style: s.id }); }); }); }); });
    var all = A.map(function (a) { return leads(t, pieces, a); }), taken = A.map(function () { return []; });
    all.forEach(function (l) { l.forEach(function (x) { if (ids.indexOf(x.p.id) === -1) ids.push(x.p.id); }); }); ids.sort();
    var COST = [[.045, function (a) { return ""; }], [.3, function (a) { return "c" + a.colour; }], [.14, function (a) { return "d" + a.day; }], [.5, function (a) { return "cd" + a.colour + a.day; }],
      [2.6, function (a) { return "me" + a.colour + a.neck + a.style; }], [1.1, function (a) { return "cn" + a.neck + a.style + a.day; }], [1.2, function (a) { return "mine" + a.neck + a.style; }], [1.6, function (a) { return "ls" + a.colour + a.day + a.neck; }]];
    /* Grand takes its turn first: it has the dear pieces to itself, and Light always finds something below them */
    var pair = A.map(function (a, i) { return a.style === "light" ? i + 1 : i - 1; }), turns = A.map(function (a, i) { return i; }).filter(function (i) { return A[i].style !== "light"; }).concat(A.map(function (a, i) { return i; }).filter(function (i) { return A[i].style === "light"; })), made = {};
    /* the whole look round one lead piece, as her n-th idea: what it costs, and whether it leaves her ears bare */
    function whole(i, id, n) { var q = i + " " + id + " " + n; if (!made[q]) { var x = all[i].filter(function (y) { return y.p.id === id; })[0], b = build(t, pieces, A[i], x, all[i], n); made[q] = { lead: x.p.price, total: b.total, bare: x.sit !== "ears" && !has(t.rules.withEarrings, id) && !b.slots.some(function (s) { return s.slot === "ears"; }) }; } return made[q]; }
    function inOrder(i, id, who) {
      var x = whole(i, id, taken[i].length), light = A[i].style === "light", j = pair[i];
      return taken[j].map(function (o, k) { return whole(j, o, k); }).concat(who[j] ? [whole(j, who[j], taken[j].length)] : []).every(function (y) { return light ? x.lead < y.lead && x.total < y.total : x.lead > y.lead && x.total > y.total; });
    }
    /* how far this piece is from leaving three ideas to the other one of the pair */
    function short(i, id) {
      var q = "short " + i + " " + id, light = A[i].style === "light", x = whole(i, id, 0);
      if (made[q] === undefined) made[q] = Math.pow(Math.max(0, 3 - all[pair[i]].filter(function (o) { var y = whole(pair[i], o.p.id, 0); return light ? y.lead > x.lead && y.total > x.total : y.lead < x.lead && y.total < x.total; }).length), 2);
      return made[q];
    }
    var KEYS = A.map(function (a) { return COST.map(function (c) { return c[1](a); }); });
    for (var r = 0; r < 3; r++) {
      var n = {}, who = A.map(function () { return null; }), moved = 1, round = 0;
      var cost = function (i, id) { var sum = 0; for (var k = 0; k < COST.length; k++) { var q = n[k + KEYS[i][k] + id] || 0; sum += COST[k][0] * q * (k === 3 || k === 4 ? q : 1); } return sum; /* a third time costs far more than a second */ };
      var put = function (i, id, d) { for (var k = 0; k < COST.length; k++) { var q = k + KEYS[i][k] + id; n[q] = (n[q] || 0) + d; } };
      while (moved && round++ < 40) {
        moved = 0;
        turns.forEach(function (i) {
          var a = A[i], pin = r === 0 && pins[[a.colour, a.day, a.neck, a.style].join(" ")], was = who[i], best = null;
          if (was) put(i, was, -1);
          all[i].forEach(function (x) {
            if (taken[i].indexOf(x.p.id) !== -1 || (pin && x.p.id !== pin) || !inOrder(i, x.p.id, who)) return;
            var v = x.s - cost(i, x.p.id) - (whole(i, x.p.id, taken[i].length).bare ? 1.5 : 0) - 1.6 * short(i, x.p.id); /* a necklace that leaves her ears bare gives way to one that does not */
            if (r === 1 && taken[i][0] && (kindOf(x.p) === "ear") !== (kindOf(by(pieces, taken[i][0])) === "ear")) v += 2.5; /* the second idea is another kind of look where it can be */
            if (!best || v > best.v + 1e-9) best = { id: x.p.id, v: v };
          });
          who[i] = best ? best.id : null; if (best) put(i, best.id, 1); if (who[i] !== was) moved++;
        });
      }
      rows.push(who.map(function (id, i) { if (id) taken[i].push(id); return id ? String.fromCharCode(48 + ids.indexOf(id)) : " "; }).join(""));
    }
    return { ids: ids, rows: rows };
  }
  var api = { look: look, valid: valid, finish: finish, withLead: withLead, heavies: heavies, kindOf: kindOf, by: by, plan: plan, leads: leads, allowed: allowed, eyeOf: eyeOf, sitOf: sitOf };
  win.PynMatch = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document === "undefined") return;
  /* ---------- 2 · The page ---------- */
  var sec = document.querySelector("[data-mt]"), dataEl = document.getElementById("mt-data"), Store = win.PynStore, U = win.PynUtil;
  if (!sec || !dataEl || !Store || !U) return;
  var T = JSON.parse(dataEl.textContent), R = T.result, pieces = Store.pieces, root = document.documentElement;
  var still = win.matchMedia("(prefers-reduced-motion: reduce)").matches, STEPS = ["colour", "day", "neck", "style"];
  var LIST = { colour: T.colours, day: T.days, neck: T.necks, style: T.styles }, esc = U.esc;
  function $(s, c) { return (c || sec).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || sec).querySelectorAll(s)); }
  var el = { first: $("[data-mt-first]"), line: $("[data-mt-line]"), back: $("[data-mt-back]"), said: $("[data-mt-said]"), cloth: $("[data-mt-cloth]"), next: $("[data-mt-next]"), worn: $("[data-mt-worn]"), lay: $("[data-mt-lay]"), peek: $("[data-mt-peek]"), say: $("[data-mt-say]"), rows: $("[data-mt-rows]"), acts: $("[data-mt-acts]") };
  var S = {}, L = null, shownStep = null, shownLook = "";

  /* ---------- Her five days (bridal.html keeps the same plan on the device) ---------- */
  var DAYS_KEY = "pyn.fivedays.v1";
  function fiveDays() { try { return JSON.parse(win.localStorage.getItem(DAYS_KEY)) || {}; } catch (e) { return {}; } }
  function have() { /* what her other days already hold: { id: day } */
    var p = fiveDays(), out = {};
    T.days.forEach(function (d) { if (d.id !== S.day && (!p.on || p.on.indexOf(d.id) !== -1)) ((p.picks || {})[d.id] || []).forEach(function (id) { if (!out[id]) out[id] = d.id; }); });
    return out;
  }
  function late() { /* made to order is left out when it could not reach her in time */
    var d = fiveDays().date, k = {};
    try { k = JSON.parse(win.localStorage.getItem("pyn.arrives.v1")) || {}; } catch (e) { /* nothing kept */ }
    d = d || k.date;
    if (!d || !win.PynArrives) return false;
    var a = win.PynArrives.by({ madeToOrder: true }, /^[1-8]\d{5}$/.test(k.pin || "") ? k.pin : "600001", d);
    return !!(a && a.inTime === false);
  }

  /* ---------- The address holds her answers ---------- */
  function read(search) {
    var q = new URLSearchParams(search === undefined ? location.search : search), s = {};
    STEPS.forEach(function (k) { var v = q.get(k); if (by(LIST[k], v)) s[k] = v; });
    s.idea = Math.max(0, Math.min(2, (parseInt(q.get("idea"), 10) || 1) - 1));
    s.look = q.get("look") || "";
    return s;
  }
  function address(s) {
    var q = [];
    STEPS.forEach(function (k) { if (s[k]) q.push(k + "=" + s[k]); });
    if (stepOf(s) === "look") { if (s.idea) q.push("idea=" + (s.idea + 1)); if (s.look) q.push("look=" + s.look); }
    return location.pathname + (q.length ? "?" + q.join("&") : "");
  }
  function stepOf(s) { for (var i = 0; i < STEPS.length; i++) if (!s[STEPS[i]]) return STEPS[i]; return "look"; }
  function go(s, push, opts) {
    S = s;
    var n = (history.state && history.state.mt) || 0;
    if (push) history.pushState({ mt: n + 1 }, "", address(s)); else history.replaceState({ mt: n }, "", address(s));
    render(opts || {});
  }
  win.addEventListener("popstate", function () { var s = read(); if (address(s) === address(S)) return; /* a sheet that closed */ S = s; render({ moved: true }); });
  el.back.addEventListener("click", function () {
    if (history.state && history.state.mt > 0) { history.back(); return; }
    /* she came by a shared address: one answer less */
    var s = copy(S), last = STEPS.filter(function (k) { return s[k]; }).pop();
    if (last) { delete s[last]; s.idea = 0; s.look = ""; go(s, false, { moved: true }); }
  });
  function copy(s) { var o = {}; Object.keys(s).forEach(function (k) { o[k] = s[k]; }); return o; }

  /* ---------- Her cloth ---------- */
  function paint(node, c) { node.style.setProperty("--c", c.cloth); node.setAttribute("data-tone", c.tone); }
  function wear(from) {
    var c = by(T.colours, S.colour);
    if (!c) { sec.removeAttribute("data-cloth"); sec.setAttribute("data-tone", "light"); sec.style.removeProperty("--c"); return; }
    var was = sec.getAttribute("data-cloth"); if (was === c.id) return;
    sec.setAttribute("data-cloth", c.id); sec.setAttribute("data-tone", c.tone); sec.style.setProperty("--c", c.cloth);
    if (still || !el.next.animate) { paint(el.cloth, c); return; }
    paint(el.next, c); el.next.style.visibility = "visible";
    var a = sec.getBoundingClientRect(), r = from ? from.getBoundingClientRect() : { left: a.left + a.width / 2, right: a.left + a.width / 2, top: a.top, bottom: a.top };
    var start = "inset(" + [r.top - a.top, a.right - r.right, a.bottom - r.bottom, r.left - a.left].map(function (v) { return Math.max(0, Math.round(v)) + "px"; }).join(" ") + " round 4px)";
    var run = el.next.animate([{ clipPath: start }, { clipPath: "inset(0px 0px 0px 0px round 0px)" }], { duration: 760, easing: "cubic-bezier(.65,0,.25,1)" });
    run.onfinish = run.oncancel = function () { paint(el.cloth, c); el.next.style.visibility = ""; };
  }

  /* ---------- Steps ---------- */
  function label(k) { return by(LIST[k], S[k]).name; }
  function said() {
    var list = S.colour ? el.said : el.first;
    el.said.innerHTML = el.first.innerHTML = ""; el.line.hidden = !S.colour && STEPS.some(function (k) { return S[k]; });
    list.innerHTML = STEPS.filter(function (k) { return S[k]; }).map(function (k) {
      return '<li><button class="mt-chip" type="button" data-change="' + k + '" aria-label="Change: ' + esc(label(k)) + '">' + (k === "colour" ? '<i style="--c:' + by(T.colours, S.colour).cloth + '"></i>' : "") + esc(!S.colour && k === "day" ? fill(R.forday) : label(k)) + "</button></li>";
    }).join("");
  }
  /* light or grand: her own two looks, laid small, with their pieces and price, before she chooses */
  function twoLooks() {
    $$('[data-pick="style"]').forEach(function (b) {
      var id = b.getAttribute("data-value"), a = answers(), day = by(T.days, S.day), st = by(T.styles, id), l; a.style = id; l = look(T, pieces, a, 0); if (!l) return;
      $("[data-mt-stline]", b).textContent = (day[id] && day[id].line) || st.line;
      $("[data-mt-stsum]", b).textContent = count(l.slots.length) + ", " + Store.price(l.total);
      $("[data-mt-stlay]", b).innerHTML = l.slots.map(function (x, i) { var p = by(pieces, x.id); return '<img class="mt-st__img' + (i ? "" : " is-lead") + '" src="' + img(p, i ? 300 : 600) + '" alt="" decoding="async">'; }).join("");
      $("[data-mt-stlay]", b).setAttribute("data-lead", l.sit !== "ears" ? "neck" : by(pieces, l.lead).spec.drop <= 3 ? "studs" : "ears"); /* studs are small, and look it */
    });
  }
  function count(n) { return n === 1 ? R.one : R.pieces.replace("{n}", n); }
  function render(o) {
    var step = stepOf(S), was = shownStep;
    wear(o.from);
    said();
    el.back.hidden = step === "colour" && !(history.state && history.state.mt > 0);
    sec.setAttribute("data-step", step);
    $$("[data-for]").forEach(function (b) { b.hidden = b.getAttribute("data-for") !== step; });
    if (step === "style") twoLooks();
    if (step === "look") showLook(was !== "look" || o.moved, o.changed); else { L = null; shownLook = ""; }
    if (was !== step) {
      shownStep = step;
      if (was !== null) {
        var box = $('[data-for="' + step + '"]'), h = $("h2", box), top = sec.getBoundingClientRect().top;
        if (!still) { box.classList.remove("is-new"); void box.offsetWidth; box.classList.add("is-new"); }
        if (h) h.focus({ preventScroll: true });
        if (top < 0) win.scrollTo({ top: Math.max(0, win.scrollY + top - 70), behavior: "auto" });
      }
    }
  }
  sec.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var k = b.getAttribute("data-pick"), s;
    if (k) {
      s = copy(S); s[k] = b.getAttribute("data-value"); s.idea = 0; s.look = "";
      go(s, true, { from: k === "colour" ? b.querySelector(".mt-silk__cloth") : null }); return;
    }
    if ((k = b.getAttribute("data-change"))) { s = copy(S); delete s[k]; s.idea = 0; s.look = ""; go(s, true); return; }
    if ((k = b.getAttribute("data-swap"))) { swap(k, b.classList.contains("mt-it")); return; }
    if ((k = b.getAttribute("data-off"))) { leaveOut(k); return; }
    if ((k = b.getAttribute("data-do"))) act(k, b);
  });

  /* ---------- The look ---------- */
  var SLOT = { neck: "neck", ear: "ears", head: "head", wrist: "wrist", finger: "hand", bag: "hand" };
  function answers() { return { colour: S.colour, day: S.day, neck: S.neck, style: S.style, late: late(), have: have() }; }
  function current() {
    var a = answers(), base = look(T, pieces, a, S.idea);
    if (!base) { S.idea = 0; base = look(T, pieces, a, 0); }
    if (!S.look) return base;
    var want = S.look.split(".").map(function (x) { var off = x.charAt(0) === "~", id = off ? x.slice(1) : x, p = by(pieces, id); return p && p.spec && !p.soldOut ? { id: id, off: off, slot: SLOT[p.spec.kind] } : null; });
    if (!want[0]) return base; /* the piece it was built round is sold */
    want = want.filter(Boolean);
    if (!valid(T, pieces, a, want.map(function (x) { return x.id; }))) return base;
    var mine = withLead(T, pieces, a, want[0].id, S.idea); if (!mine) return base;
    return finish(T, pieces, a, want.map(function (y, i) {
      var x = mine.slots.filter(function (z) { return z.slot === y.slot; })[0] || { slot: y.slot, others: [] };
      if (x.others.indexOf(y.id) === -1) x.others = [y.id].concat(x.others);
      return { slot: y.slot, lead: i === 0, id: y.id, off: y.off, others: x.others };
    }));
  }
  function spell(slots) { return slots.map(function (x) { return (x.off ? "~" : "") + x.id; }).join("."); }
  function keepLook() {
    var fresh = look(T, pieces, answers(), S.idea), same = fresh && fresh.slots.length === L.slots.length && fresh.slots.every(function (x, i) { return x.id === L.slots[i].id && !L.slots[i].off; });
    var s = copy(S); s.look = same ? "" : spell(L.slots);
    go(s, false, { changed: true });
  }
  function swap(name, fromCloth) {
    var x = L.slots.filter(function (y) { return y.slot === name; })[0]; if (!x || x.others.length < 2) return;
    x.off = false;
    x.id = x.others[(x.others.indexOf(x.id) + 1) % x.others.length];
    if (x.lead) {
      var fresh = withLead(T, pieces, answers(), x.id, S.idea);
      if (fresh) { fresh.slots.forEach(function (f) { L.slots.forEach(function (o) { if (o.slot === f.slot && !f.lead && f.others.indexOf(o.id) !== -1) { f.id = o.id; f.off = o.off; } }); }); L = fresh; }
    }
    keepLook();
    var b = $((fromCloth ? ".mt-it" : ".mt-row__b") + '[data-swap="' + name + '"]'); if (b) b.focus({ preventScroll: true });
  }
  function leaveOut(name) {
    L.slots.forEach(function (y) { if (y.slot === name) y.off = !y.off; });
    keepLook();
    var b = $('[data-off="' + name + '"]'); if (b) b.focus({ preventScroll: true });
  }
  function img(p, w) { return "assets/pyn-" + p.img + "-cut-" + w + ".webp"; }
  function low(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  function fill(s, day) { var c = by(T.colours, S.colour), n = by(T.necks, S.neck), d = by(T.days, day || S.day); return s.replace("{colour}", c ? low(c.name) : "").replace("{neck}", n ? n.say : "").replace("{day}", d ? low(d.name) : ""); }
  function showLook(all, changed) {
    if (!changed || !L) L = current();
    else { var a = answers(); L = finish(T, pieces, a, L.slots); }
    var on = L.slots.filter(function (x) { return !x.off; }), told = !L.slots[0].off, sig = spell(L.slots), day = by(T.days, S.day), mine = have();
    var lead = (on.filter(function (x) { return by(pieces, x.id).img2; }).map(function (x) { return by(pieces, x.id); }))[0]; /* shown worn: the piece it is built round, or the next one left */
    sec.setAttribute("data-empty", String(!on.length));
    /* on the cloth */
    var before = {}; $$(".mt-it", el.lay).forEach(function (b) { before[b.getAttribute("data-swap")] = b.getAttribute("data-id"); });
    el.lay.setAttribute("data-lead", L.sit === "ears" ? "ears" : "neck");
    el.lay.setAttribute("data-head", String(L.slots.some(function (x) { return x.slot === "head"; })));
    el.lay.setAttribute("data-ears", String(L.slots.some(function (x) { return x.slot === "ears" && !x.lead; })));
    el.lay.innerHTML = L.slots.map(function (x, i) {
      var p = by(pieces, x.id), fresh = all || before[x.slot] !== x.id;
      return '<button class="mt-it mt-it--' + x.slot + (x.lead ? " is-lead" : "") + (fresh && !still ? " is-laid" : "") + '" type="button" data-swap="' + x.slot + '" data-id="' + p.id + '"' + (x.off ? " hidden" : "") + ' style="--i:' + (all ? i : 0) + '" aria-label="' + esc(R.swap + " " + p.name) + '"' + (x.others.length < 2 ? " disabled" : "") + '>' +
        '<img src="' + img(p, 600) + '" alt="" decoding="async">' + (x.others.length > 1 ? '<span class="mt-it__s" aria-hidden="true"><svg class="pyn-ico"><use href="#mt-swap"/></svg></span>' : "") + "</button>";
    }).join("");
    /* worn */
    el.worn.hidden = !lead;
    if (lead && el.worn.getAttribute("data-id") !== lead.id) {
      el.worn.setAttribute("data-id", lead.id);
      el.worn.innerHTML = '<a class="mt-worn__a" href="' + esc(lead.url) + '"><img class="mt-worn__img" src="assets/pyn-' + (lead.img2 || lead.img) + '-800.webp" alt="' + esc(lead.name) + ', worn" decoding="async"></a>';
    }
    /* why, the pieces, the total */
    var c = by(T.colours, S.colour);
    if (all || sig !== shownLook) el.say.innerHTML = '<h2 class="mt-say__h" id="mt-h-look" tabindex="-1">' + esc(fill(R.forday)) + "</h2>" +
      (told ? '<p><i class="mt-dot" style="--c:' + c.cloth + '"></i>' + esc(L.why[0]) + '</p><p><i class="mt-dot mt-dot--neck"></i>' + esc(L.why[1]) + "</p>" : "") +
      (L.note ? '<p class="mt-say__day"><i class="mt-dot mt-dot--day"></i>' + esc(L.note) + "</p>" : "");
    el.rows.innerHTML = L.slots.map(function (x) {
      var p = by(pieces, x.id), k = p.spec, notes = [];
      if (p.madeToOrder) { var half = Math.floor(p.price / 2); notes.push(R.made, R.half.replace("{now}", Store.price(p.price - half)).replace("{later}", Store.price(half))); }
      if (x.lead && T.rules.withEarrings.indexOf(p.id) !== -1) notes.push(R.setears);
      if (k.kind === "ear" && k.weight >= T.rules.chainFrom) notes.push((k.chain ? R.chain : R.chainAsk).replace("{g}", k.weight));
      if (k.kind === "bag" && day.bag) notes.push(day.bag);
      if (mine[p.id]) notes.push(fill(R.have, mine[p.id]));
      return '<li class="mt-row' + (x.off ? " is-off" : "") + '" data-slot="' + x.slot + '"><span class="mt-row__t"><img src="' + img(p, 300) + '" alt="" decoding="async"></span><span class="mt-row__w"><a href="' + esc(p.url) + '">' + esc(p.name) + '</a><span class="mt-row__p">' + Store.price(p.price) + notes.map(function (n) { return "<em>" + esc(n) + "</em>"; }).join("") + "</span></span>" +
        (x.off || x.others.length < 2 ? "" : '<button class="mt-row__b" type="button" data-swap="' + x.slot + '" aria-label="' + esc(R.swap + " " + p.name) + '"><svg class="pyn-ico" aria-hidden="true"><use href="#mt-swap"/></svg></button>') +
        '<button class="mt-row__b" type="button" data-off="' + x.slot + '" aria-label="' + esc((x.off ? R.putback : R.remove) + " " + p.name) + '">' + '<svg class="pyn-ico" aria-hidden="true"><use href="#i-' + (x.off ? "plus" : "x") + '"/></svg></button></li>';
    }).join("");
    shownLook = sig;
    el.peek.hidden = !on.length;
    el.peek.innerHTML = '<a href="#mt-h-look" data-mt-down>' + esc(count(on.length)) + ', <b class="pyn-price">' + Store.price(L.total) + '</b></a><button type="button" data-do="idea" data-peek>' + swapIco() + "<span>" + esc(ideaWord()) + "</span></button>";
    acts(on);
  }
  function lines(on) { return on.map(function (x) { var p = by(pieces, x.id); return p.name + ", " + Store.price(p.price) + (p.madeToOrder ? " (made to order)" : ""); }).join("\n"); }
  function message(which, on) { return fill(T.say[which]) + "\n\n" + lines(on) + "\nTotal " + Store.price(L.total) + "\n\n" + location.origin + address({ colour: S.colour, day: S.day, neck: S.neck, style: S.style, idea: S.idea, look: spell(on) }); } /* the pieces are named in the address, so Mummy sees this very look */
  function swapIco() { return '<svg class="pyn-ico" aria-hidden="true"><use href="#mt-swap"/></svg>'; }
  function inPouch(on) { var k = (fiveDays().picks || {})[S.day] || []; return on.length > 0 && on.every(function (x) { return k.indexOf(x.id) !== -1; }); }
  /* one button all along: it puts the look in the bag, and once every piece is there it opens the bag */
  function bagged() {
    var b = $(".mt-add"), ids = L ? L.slots.filter(function (x) { return !x.off; }).map(function (x) { return x.id; }) : [], y = ids.length > 0 && !missing(ids).length; if (!b || !ids.length || y === b.hasAttribute("data-bagged")) return;
    b.toggleAttribute("data-bagged", y); if (y) { b.removeAttribute("data-do"); b.setAttribute("data-open-sheet", "bag"); } else { b.setAttribute("data-do", "add"); b.removeAttribute("data-open-sheet"); }
    $("use", b).setAttribute("href", y ? "#i-check" : "#i-bag"); $("span", b).textContent = y ? R.bagged : R.add;
  }
  function ideaWord() { return look(T, pieces, answers(), S.idea + 1) && S.idea < 2 ? R.idea : S.idea ? R.first : R.again; }
  function missing(ids) { var bag = Store.bag().map(function (l) { return l.id; }); return ids.filter(function (id) { return bag.indexOf(id) === -1; }); }
  function acts(on) {
    var saved = on.length && on.every(function (x) { return Store.isSaved(x.id); }), kept = inPouch(on);
    var wa = '<svg class="pyn-ico pyn-ico--fill" aria-hidden="true"><use href="#i-wa"/></svg>';
    if (!on.length) {
      el.acts.innerHTML = '<p class="mt-none">' + esc(R.none) + '</p><button class="pyn-btn pyn-btn--crimson mt-add" type="button" data-do="fresh"><span>' + esc(R.fresh) + '</span></button><div class="mt-more mt-more--one"><button class="mt-a" type="button" data-do="idea">' + swapIco() + esc(ideaWord()) + "</button></div>";
      return;
    }
    el.acts.innerHTML = '<p class="mt-total"><span>' + esc(R.total) + '</span><b class="pyn-price">' + Store.price(L.total) + "</b></p>" +
      '<button class="pyn-btn pyn-btn--crimson mt-add" type="button" data-do="add"><svg class="pyn-ico" aria-hidden="true"><use href="#i-bag"/></svg><span>' + esc(R.add) + "</span></button>" +
      '<div class="mt-more">' +
        '<button class="mt-a" type="button" data-do="idea">' + swapIco() + esc(ideaWord()) + "</button>" +
        '<button class="mt-a" type="button" data-do="save" aria-pressed="' + !!saved + '"><svg class="pyn-ico" aria-hidden="true"><use href="#i-heart"/></svg>' + esc(saved ? R.saved : R.save) + "</button>" +
        '<a class="mt-a" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(message("mummy", on)) + '">' + wa + esc(R.mummy) + "</a></div>" +
      '<a class="mt-divi" target="_blank" rel="noopener" href="' + esc(U.waUrl(message("divi", on))) + '">' + wa + esc(R.divi) + "</a>" +
      '<p class="mt-keep">' + (kept ? esc(fill(R.kept)) + ' <a href="bridal.html#plan">' + esc(R.plan) + "</a>" : '<button type="button" data-do="keep">' + esc(fill(R.keep)) + "</button>") + "</p>";
    bagged();
  }
  function act(k, b) {
    var on = L ? L.slots.filter(function (x) { return !x.off; }) : [], ids = on.map(function (x) { return x.id; }), s;
    if (k === "idea") {
      if (!look(T, pieces, answers(), S.idea + 1) || S.idea >= 2) { if (!S.idea) { go({}, true); return; } }
      s = copy(S); s.look = ""; s.idea = look(T, pieces, answers(), S.idea + 1) && S.idea < 2 ? S.idea + 1 : 0;
      var small = b.hasAttribute("data-peek"); go(s, true, { moved: true });
      if (!small && win.innerWidth < 900) win.scrollTo({ top: Math.max(0, win.scrollY + sec.getBoundingClientRect().top - 70), behavior: still ? "auto" : "smooth" }); /* on a phone the new pieces lie two screens up */
      var n = $((small ? ".mt-peek" : ".mt-acts") + ' [data-do="idea"]'); if (n) n.focus({ preventScroll: true }); return;
    }
    if (k === "fresh") { s = copy(S); s.look = ""; L.slots.forEach(function (x) { x.off = false; }); go(s, false, { moved: true }); var h = $("#mt-h-look"); if (h) h.focus({ preventScroll: true }); return; }
    if (k === "save") {
      var all = ids.every(function (id) { return Store.isSaved(id); });
      ids.forEach(function (id) { if (Store.isSaved(id) === all) Store.toggleSave(id); });
      acts(on); $('[data-do="save"]').focus({ preventScroll: true }); return;
    }
    if (k === "keep") {
      var p = fiveDays(); p.picks = p.picks || {}; p.on = p.on || T.days.map(function (d) { return d.id; }); if (p.on.indexOf(S.day) === -1) p.on.push(S.day);
      p.picks[S.day] = (p.picks[S.day] || []).concat(ids.filter(function (id) { return (p.picks[S.day] || []).indexOf(id) === -1; }));
      try { win.localStorage.setItem(DAYS_KEY, JSON.stringify(p)); } catch (e) { /* private mode */ }
      acts(on); var a = $(".mt-keep a"); if (a) a.focus({ preventScroll: true }); return;
    }
    if (k === "add") {
      if (b._busy) return; b._busy = true;
      /* only what is not in the bag yet, so that nothing is bought twice */
      Store.addAll(missing(ids), b).then(function () { b._busy = false; }, function () { b._busy = false; });
    }
  }
  Store.on("bag", function () { setTimeout(bagged, 0); }); /* after the tap that filled it, which must not open the bag as well */
  el.peek.addEventListener("click", function (e) { if (!e.target.closest("[data-mt-down]")) return; e.preventDefault(); var h = $("#mt-h-look"); h.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" }); h.focus({ preventScroll: true }); });
  Store.on("saved", function () { if (L) { var b = $('[data-do="save"]'); if (b) { var on = L.slots.filter(function (x) { return !x.off; }), all = on.length && on.every(function (x) { return Store.isSaved(x.id); }); b.setAttribute("aria-pressed", String(!!all)); b.lastChild.textContent = all ? R.saved : R.save; } } });

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-mt-open]"); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault(); go(read(a.getAttribute("href").split("?")[1]), true, { moved: true });
    win.scrollTo({ top: 0, behavior: "auto" }); var h = $("#mt-h-look"); if (h) h.focus({ preventScroll: true });
  });

  if (win.PynAmbient && win.PynAmbient.register) win.PynAmbient.register(sec, { start: function () {}, stop: function () {} });
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  go(read(), false);
  root.classList.add("mt-ready");
})();
