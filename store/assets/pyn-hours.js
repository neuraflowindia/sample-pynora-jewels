/* Pynora store · the shop's hours (chunk 26 §16): one helper for the home page's Karnal band, the try-on sheet and the
   Visit us page. Reads shop.hours from the page's data (assets/pyn-pieces.json → <script id="pyn-data">):
     { "open": "11:00", "close": "20:00", "tz": "Asia/Kolkata", "closed": ["2027-01-14", …], "weekly": "Mo" }
     (closed: whole days off; weekly: the day of the week it never opens, "Su" … "Sa", or nothing)
   Everything is worked out in Karnal's time (the shop's zone), whatever the visitor's own clock zone.
   window.PynHours:
     now()      → { y, m, d, h, min, t (hours as a decimal), key "YYYY-MM-DD" } in the shop's zone
     isOpen()   → true while the shop is open now
     status()   → { open, text }: "Open now · until 8 pm", "Opens at 11 am", "Opens tomorrow at 11 am" (or "Opens on
                  Friday at 11 am" after a closed day)
     days(n)    → the next n (default 7) days a try-on can be booked: { key, label ("Today", "Tomorrow", "Fri 26"),
                  full ("Friday, 26 December") }; today is left out once the shop has closed; closed days are skipped
     abroad()   → true when her own clock is not the shop's, so that a line can add "India time"
     watch(fn)  → calls fn(status) now, every minute and when the tab comes back; returns a function that stops it
     tell(root) → keeps every [data-live] line in root true: its words ([data-live-text]), its dot (.is-open) and, for her
                  who is abroad, the words that say whose clock it is ([data-zone])
     label(t)   → "8 pm", "11 am", "11:30 am"
     everyday   → "every day", or "every day but Monday" where the shop has a weekly day off */
(function () {
  "use strict";
  var shop = {};
  try { shop = JSON.parse(document.getElementById("pyn-data").textContent).shop || {}; } catch (e) { /* defaults below */ }
  var H = shop.hours || {};
  function hm(s, fallback) { var m = /^(\d{1,2}):(\d{2})$/.exec(s || ""); return m ? +m[1] + +m[2] / 60 : fallback; }
  var TZ = H.tz || "Asia/Kolkata", OPEN = hm(H.open, 11), CLOSE = hm(H.close, 20);
  var CLOSED = (Array.isArray(H.closed) ? H.closed : []).map(function (s) { // 4-3-2027 and 04/03/2027 are the 4th of March
    var m = /^(\d{1,4})[-\/.](\d{1,2})[-\/.](\d{1,4})$/.exec(s), y = m && m[1].length === 4 ? 1 : 3;
    return m ? m[y] + "-" + pad(+m[2]) + "-" + pad(+m[4 - y]) : s;
  });
  var WEEKLY = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].indexOf(H.weekly);

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function now() {
    var p = {};
    try {
      new Intl.DateTimeFormat("en-GB", { timeZone: TZ, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" })
        .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    } catch (e) {
      var d = new Date(Date.now() + 5.5 * 3600000); // India has no daylight saving: UTC + 5:30
      p = { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), hour: d.getUTCHours(), minute: d.getUTCMinutes() };
    }
    var y = +p.year, m = +p.month, d2 = +p.day, h = +p.hour % 24, min = +p.minute;
    return { y: y, m: m, d: d2, h: h, min: min, t: h + min / 60, key: y + "-" + pad(m) + "-" + pad(d2) };
  }
  function label(t) {
    var h = Math.floor(t), min = Math.round((t - h) * 60), h12 = h % 12 || 12;
    return h12 + (min ? ":" + pad(min) : "") + (h < 12 ? " am" : " pm");
  }
  function dateAt(n, i) { return new Date(Date.UTC(n.y, n.m - 1, n.d + i)); }
  function keyOf(date) { return date.toISOString().slice(0, 10); }
  function isClosedDay(key) { return CLOSED.indexOf(key) !== -1 || new Date(key + "T00:00:00Z").getUTCDay() === WEEKLY; }
  function isOpen() { var n = now(); return !isClosedDay(n.key) && n.t >= OPEN && n.t < CLOSE; }
  function abroad() { var n = now(), her = new Date(); return n.h !== her.getHours() || n.min !== her.getMinutes(); }
  function fmt(date, opts) { return new Intl.DateTimeFormat("en-GB", Object.assign({ timeZone: "UTC" }, opts)).format(date); }

  function status() {
    var n = now(), at = " at " + label(OPEN);
    if (!isClosedDay(n.key) && n.t >= OPEN && n.t < CLOSE) return { open: true, text: "Open now · until " + label(CLOSE) };
    var i = (!isClosedDay(n.key) && n.t < OPEN) ? 0 : 1;
    while (i < 60 && isClosedDay(keyOf(dateAt(n, i)))) i++;
    if (i === 0) return { open: false, text: "Opens" + at };
    if (i === 1) return { open: false, text: "Opens tomorrow" + at };
    return { open: false, text: "Opens on " + fmt(dateAt(n, i), { weekday: "long" }) + at };
  }

  function days(count) {
    var n = now(), out = [], i = n.t >= CLOSE ? 1 : 0, want = count || 7;
    for (var guard = 0; out.length < want && guard < 60; guard++, i++) {
      var date = dateAt(n, i), key = keyOf(date);
      if (isClosedDay(key)) continue;
      out.push({
        key: key,
        label: i === 0 ? "Today" : i === 1 ? "Tomorrow" : fmt(date, { weekday: "short" }) + " " + date.getUTCDate(),
        full: fmt(date, { weekday: "long" }) + ", " + date.getUTCDate() + " " + fmt(date, { month: "long" })
      });
    }
    return out;
  }

  function watch(fn) {
    function run() { if (!document.hidden) fn(status()); }
    run();
    var id = setInterval(run, 60000);
    document.addEventListener("visibilitychange", run);
    return function () { clearInterval(id); document.removeEventListener("visibilitychange", run); };
  }

  function tell(root) {
    Array.prototype.forEach.call(root.querySelectorAll("[data-live]"), function (l) {
      var zone = l.querySelector("[data-zone]");
      watch(function (st) { l.querySelector("[data-live-text]").textContent = st.text; l.classList.toggle("is-open", st.open); if (zone) zone.hidden = !abroad(); });
    });
  }

  var everyday = "every day" + (WEEKLY < 0 ? "" : " but " + fmt(new Date(Date.UTC(2023, 0, 1 + WEEKLY)), { weekday: "long" })); // 1 January 2023 was a Sunday

  window.PynHours = { now: now, isOpen: isOpen, status: status, days: days, abroad: abroad, watch: watch, tell: tell, label: label, everyday: everyday, open: OPEN, close: CLOSE, tz: TZ };
})();
