/* Pynora store · "Will it reach me in time?" (chunk 28).
   window.PynArrives:
     by(piece, pin, date) → { from, to, inTime, spare, place, status, near } or null when the PIN is not an Indian one.
       piece: an id, a piece, a list of them, or "bag" (it only names them to Divi: every piece takes the same days); date:
       "YYYY-MM-DD" or nothing. from and to are the first and last day it can arrive ("YYYY-MM-DD"); inTime: it is there by her day at the
       latest; spare: days between the last arrival day and her day; place: the town her PIN belongs to, only where sure;
       near: Karnal's counter is close enough to come to instead (Haryana, Delhi, Chandigarh, Punjab);
       status: "yes", "close" (it may come only a day before, on or just after her day) or "no".
       pin may also be a country's code from COUNTRIES ("GB", "US" …): the days are then the usual ones abroad.
     day("YYYY-MM-DD") → "Tue 29 Dec" · mount(scope) wires the forms inside content a script added later
     line(piece) → "Should reach Panchkula side by Wed 30 Dec" once she has said where she lives, else ""; when her day is
       kept too and will be missed, what late() says
     late(piece) → "Not by 10 Jan, but by Thu 28 Jan" ("May miss 10 Jan: by Tue 12 Jan" where it could still make it), else ""
     place() → { abroad, country, name, pin, date }: what she has told the card so far. abroad: she lives outside India;
       country: its code, name: "the UK" ("" until she picks one, or for another country); pin: a whole PIN code or ""
   A "pyn:arrives" event on document says that any of it changed (the bag follows it).
   Every <div data-arrives="<piece id>"> (or data-arrives="bag") becomes the small form: her PIN code and the day she
   needs it, kept once for the whole store (localStorage "pyn.arrives.v1") and filled in everywhere. The answer appears by
   itself in one line whose room is kept from the start, so nothing on the page moves.
   "I live outside India" puts a short list of countries in the PIN code's place (remembered too): a piece usually takes 7
   to 14 days once it has left Karnal; for any other country Divi says it on WhatsApp.
   The rules: a piece leaves Karnal within 48 hours, every day of the week, then takes 3 to 6 days in India, by PIN.
   All days are Karnal's. */
(function () {
  "use strict";
  var Store = window.PynStore, U = window.PynUtil;
  if (!Store || !U) return;
  var KEY = "pyn.arrives.v1", LEAVES = [1, 2], ABROAD = [7, 14];
  var COUNTRIES = [["GB", "UK", "the UK"], ["US", "USA", "the USA"], ["CA", "Canada", "Canada"], ["AU", "Australia", "Australia"], ["NZ", "New Zealand", "New Zealand"],
    ["AE", "UAE", "the UAE"], ["SG", "Singapore", "Singapore"], ["DE", "Germany", "Germany"], ["other", "Another country", ""]];
  /* the longest beginning that matches wins (Ambala city and Panipat share their first three digits with a neighbour) */
  var PLACES = { "132": "Karnal", "13210": "Panipat", "133": "Ambala", "1340": "Ambala", "1341": "Panchkula", "136": "Kurukshetra", "110": "Delhi", "160": "Chandigarh",
    "141": "Ludhiana", "122": "Gurugram", "2013": "Noida", "400": "Mumbai", "560": "Bengaluru", "500": "Hyderabad", "700": "Kolkata", "600": "Chennai", "411": "Pune" };
  var NEAR = /^1[12346]/; /* close enough to come to the counter in Karnal instead */
  var FAR = "Delivery is " + Store.price(Store.farPrice) + " an order. Your country may add duty.";
  var ROOMY = /^(12|13|14)/; /* a district round Karnal reads "Ambala side"; a city by its name; Karnal's own reads "you" */

  function countryOf(code) { for (var i = 0; i < COUNTRIES.length; i++) if (COUNTRIES[i][0] === code) return COUNTRIES[i]; return null; }
  function validPin(pin) { return /^[1-8]\d{5}$/.test(pin); }
  function placeOf(pin) { for (var n = 5; n >= 3; n--) if (PLACES[pin.slice(0, n)]) return PLACES[pin.slice(0, n)]; return ""; }
  function road(pin) { /* days on the way once it has left Karnal */
    var two = +pin.slice(0, 2), d = two >= 11 && two <= 16 ? [3, 4] : two < 40 ? [3, 5] : [4, 6];
    /* Jammu and Kashmir, Ladakh, the North East, the islands (Andaman and Nicobar, Lakshadweep) */
    if (two === 18 || two === 19 || two === 78 || two === 79 || /^(737|744|68255)/.test(pin)) d = [d[0] + 3, d[1] + 3];
    return d;
  }
  function today() {
    if (window.PynHours) return window.PynHours.now().key;
    return new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10);
  }
  function utc(iso) { var p = iso.split("-"); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function plus(iso, n) { return new Date(utc(iso) + n * 86400000).toISOString().slice(0, 10); }
  function gap(a, b) { return Math.round((utc(b) - utc(a)) / 86400000); }
  function validDate(iso) { return /^\d{4}-\d\d-\d\d$/.test(iso || "") && !isNaN(utc(iso)); }
  function day(iso) { return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }).format(new Date(utc(iso))).replace(",", "").replace("Sept", "Sep"); }
  function piecesOf(what) {
    if (what === "bag") return Store.bag().filter(function (l) { return !Store.sold(l); }).map(function (l) { return Store.get(l.id); });
    return [].concat(what).map(function (x) { return typeof x === "string" ? Store.get(x) : x; }).filter(Boolean);
  }
  function by(what, pin, date) {
    pin = String(pin || "");
    var land = countryOf(pin); if (land && !land[2]) land = null;
    if (!land && !validPin(pin)) return null;
    var r = land ? ABROAD : road(pin), now = today();
    var out = { from: plus(now, LEAVES[0] + r[0]), to: plus(now, LEAVES[1] + r[1]), inTime: null, spare: null, place: land ? land[2] : placeOf(pin), status: null, abroad: !!land, near: !land && NEAR.test(pin) };
    if (validDate(date)) {
      out.spare = gap(out.to, date); out.inTime = out.spare >= 0;
      out.status = out.spare >= (land ? 4 : 2) ? "yes" : date >= out.from ? "close" : "no";
    }
    return out;
  }

  /* ---------- The form ---------- */
  var kept = { pin: "", date: "", land: "" }, forms = [], n = 0;
  function load() {
    try { var k = JSON.parse(window.localStorage.getItem(KEY)) || {}; kept = { pin: /^[1-9]\d{5}$/.test(k.pin) ? k.pin : "", date: validDate(k.date) && k.date >= today() ? k.date : "", land: k.land === "?" || countryOf(k.land) ? k.land : "" }; } catch (e) { /* nothing kept */ }
  }
  function save() {
    try { window.localStorage.setItem(KEY, JSON.stringify(kept)); } catch (e) { /* private mode: kept for this visit */ }
    document.dispatchEvent(new CustomEvent("pyn:arrives"));
  }
  function place() {
    var c = countryOf(kept.land);
    return { abroad: !!kept.land, country: c ? c[0] : "", name: c ? c[2] : "", pin: !kept.land && /^[1-9]\d{5}$/.test(kept.pin) ? kept.pin : "", date: kept.date };
  }
  load();

  /* where she lives, as by() takes it: her country's code, else her PIN ("?": abroad, not yet chosen) */
  function spot() { return kept.land || kept.pin; }
  function where(a, pin) { return a.abroad ? a.place : a.place && pin !== "132001" ? a.place + (ROOMY.test(pin) ? " side" : "") : "you"; }
  function days(k) { return k === 1 ? "1 day" : k + " days"; }
  function waLink(what, pin, date, words) {
    var list = piecesOf(what), lines = ["Hi Divi, I need " + (list.length === 1 ? "this piece" : "these pieces") + (date ? " by " + day(date) : "") + (countryOf(pin) ? countryOf(pin)[2] ? " in " + countryOf(pin)[2] : " outside India" : (pin.charAt(0) === "9" ? ", army post" : "") + (pin.length === 6 ? ", PIN code " + pin : "")) +
      (pin === "other" || pin.charAt(0) === "9" ? ". How many days will it take?" : ". What is possible?")];
    list.forEach(function (p) { lines.push(p.name + " · " + U.pieceLink(p)); });
    return '<a href="' + U.esc(U.waUrl(lines.join("\n"))) + '" target="_blank" rel="noopener">' + words + "</a>";
  }
  function rest() { return kept.land ? "Leaves Karnal within 48 hours. Which country is it for?" : "Leaves Karnal within 48 hours, free in India."; }
  /* → { html, tone, bad: "pin" | "date" }. left: she has left the PIN box with too few digits in it */
  function answer(what, pin, date, left) {
    if (date && date < today()) return { html: "Pick a day that is still to come.", tone: "bad", bad: "date" };
    if (pin === "other") return { html: "Usually 7 to 14 days once it leaves Karnal. " + waLink(what, pin, date, "Ask Divi for the days") + ".", tone: "rest" };
    if (/^0/.test(pin)) return { html: "An Indian PIN code starts with 1 to 9.", tone: "bad", bad: "pin" };
    if (left && /^\d{1,5}$/.test(pin)) return { html: "Type all six digits of the PIN code.", tone: "bad", bad: "pin" };
    if (/^9/.test(pin)) return { html: "Army post takes a little longer. " + waLink(what, pin, date, "Ask Divi for the days") + ".", tone: "rest" };
    var a = by(what, pin, date);
    if (!a && date && pin !== "?") return { html: "Add your PIN code for the days.", tone: "rest" };
    if (!a) return { html: rest(), tone: "rest" };
    var to = where(a, pin), shop = a.place === "Karnal" ? "ollect it at the shop, ready in 24 hours." : ""; /* she lives round the corner: the checkout offers it */
    if (!a.status) return { html: "It should reach " + to + " between <b>" + day(a.from) + "</b> and <b>" + day(a.to) + "</b>." + (shop && " Or c" + shop), tone: "yes" };
    if (shop && a.status !== "yes" && date > today()) return { html: "<strong>" + (a.status === "no" ? "Not by post." : "The post may miss it.") + "</strong> C" + shop, tone: "close" };
    if (a.status === "yes") return { html: "<strong>Yes.</strong> It should reach " + to + " by <b>" + day(a.to) + "</b>, " + (a.spare > 60 ? "well" : days(a.spare)) + " before your day." + (shop && " Or c" + shop), tone: "yes" };
    if (a.status === "close") return { html: "<strong>Cutting it fine:</strong> it should reach " + to + " between " + day(a.from) + " and " + day(a.to) + ". " + waLink(what, pin, date, "Ask Divi to hurry it") + ".", tone: "close" };
    if (a.abroad) return { html: "<strong>Not by post.</strong> " + waLink(what, pin, date, "Ask Divi what is possible") + ".", tone: "no" };
    if (!NEAR.test(pin)) return { html: "<strong>Not by post.</strong> " + waLink(what, pin, date, "Ask Divi what is possible") + ".", tone: "no" };
    return { html: "<strong>Not by post.</strong> Divi can keep it for you at the counter in Karnal, or " + waLink(what, pin, date, "ask her what is possible") + ".", tone: "no" };
  }

  function Form(box) {
    var what = box.getAttribute("data-arrives"), id = "arrives-" + (++n);
    box.classList.add("pyn-arr"); box.setAttribute("role", "group"); box.setAttribute("aria-labelledby", id + "-t");
    box.innerHTML = '<p class="pyn-arr__t" id="' + id + '-t"><svg class="pyn-arr__ico" viewBox="0 0 40 28" aria-hidden="true"><path d="M12 5h16v18H12z"/><path d="M20 5v18M12 11h16M20 5c-5-5-8-1-5 0h5c5-5 8-1 5 0h-5"/><path d="M2 10h6M4 16h4M1 22h7"/></svg>Will it reach me in time?</p>' +
      '<div class="pyn-arr__f"><label class="pyn-arr__l"><span>PIN code</span><input class="pyn-input" type="text" inputmode="numeric" autocomplete="postal-code" maxlength="7" data-pin aria-describedby="' + id + '-a"></label>' +
      '<label class="pyn-arr__l" data-land-l hidden><span>Country</span><select class="pyn-input" autocomplete="country" data-land aria-describedby="' + id + '-a"><option value="?">Choose</option>' + COUNTRIES.map(function (c) { return '<option value="' + c[0] + '">' + c[1] + "</option>"; }).join("") + "</select></label>" +
      '<label class="pyn-arr__l"><span>I need it by</span><input class="pyn-input" type="date" min="' + today() + '" data-by aria-describedby="' + id + '-a"></label></div>' +
      '<button class="pyn-arr__swap" type="button" data-swap></button>' +
      '<div class="pyn-arr__room"><p class="pyn-arr__a" id="' + id + '-a" aria-live="polite" data-answer></p>' +
      '<p class="pyn-arr__a pyn-arr__size" aria-hidden="true"><strong>Cutting it fine:</strong> it should reach Kurukshetra side between Wed 26 May and Wed 28 May. <strong>Ask Divi to hurry it</strong>.</p></div>' +
      '<p class="pyn-arr__far" data-far hidden>' + FAR + "</p>";
    var pin = box.querySelector("[data-pin]"), date = box.querySelector("[data-by]"), land = box.querySelector("[data-land]"), swap = box.querySelector("[data-swap]"), far = box.querySelector("[data-far]"), out = box.querySelector("[data-answer]"), last = null, left = false;
    function show() {
      if (pin.value !== kept.pin) pin.value = kept.pin;
      if (date.value !== kept.date && document.activeElement !== date) date.value = kept.date;
      date.classList.toggle("is-blank", !kept.date);
      pin.parentNode.hidden = !!kept.land; land.parentNode.hidden = !kept.land;
      if (kept.land && land.value !== kept.land) land.value = kept.land;
      far.hidden = !kept.land || what === "bag"; /* the bag page says it with the sums */
      swap.textContent = kept.land ? "I live in India" : "I live outside India";
      var a = answer(box.getAttribute("data-arrives") || what, spot(), kept.date, left);
      box.setAttribute("data-tone", a.tone);
      pin.setAttribute("aria-invalid", String(a.bad === "pin")); date.setAttribute("aria-invalid", String(a.bad === "date"));
      if (a.html === last) return;
      last = a.html; out.innerHTML = a.html;
      out.classList.remove("is-new"); void out.offsetWidth; out.classList.add("is-new");
    }
    pin.addEventListener("input", function () {
      var v = pin.value.replace(/\D/g, "").slice(0, 6);
      if (v !== pin.value) pin.value = v;
      if (!v || v.length === 6) left = false; /* whole or empty: the reminder goes at once */
      kept.pin = v; save(); showAll();
    });
    /* a half-typed PIN stays as she typed it, and says what is missing once she leaves the box */
    function leave() { if (pin.value && pin.value.length < 6 && !left) { left = true; show(); } }
    pin.addEventListener("blur", leave);
    pin.addEventListener("keydown", function (e) { if (e.key === "Enter") leave(); });
    date.addEventListener("input", function () {
      /* a year half typed on a keyboard ("0002-…") is not a day yet */
      kept.date = validDate(date.value) && date.value.slice(0, 2) === "20" ? date.value : ""; save(); showAll();
    });
    land.addEventListener("change", function () { kept.land = land.value; save(); showAll(); });
    swap.addEventListener("click", function () { kept.land = kept.land ? "" : "?"; save(); showAll(); (kept.land ? land : pin).focus({ preventScroll: true }); });
    show();
    return { box: box, show: show };
  }
  function showAll() { forms = forms.filter(function (f) { return document.contains(f.box); }); forms.forEach(function (f) { f.show(); }); }
  function mount(scope) {
    Array.prototype.forEach.call((scope || document).querySelectorAll("[data-arrives]"), function (box) {
      if (!box.classList.contains("pyn-arr")) forms.push(Form(box));
    });
  }
  Store.on("bag", showAll);
  window.addEventListener("storage", function (e) { if (e.key === KEY || e.key === null) { load(); showAll(); document.dispatchEvent(new CustomEvent("pyn:arrives")); } });
  mount();
  function late(what) {
    var a = by(what, spot(), kept.date), hers; if (!a || !a.status || a.inTime) return "";
    hers = day(kept.date).replace(/^\S+ /, "");
    return a.status === "close" ? "May miss " + hers + ": by " + day(a.to) : "Not by " + hers + ", but by " + day(a.to);
  }
  function line(what) { var a = by(what, spot(), kept.date); return a ? late(what) || "Should reach " + where(a, spot()) + " by " + day(a.to) : ""; }
  window.PynArrives = { by: by, day: day, mount: mount, line: line, late: late, place: place };
})();
