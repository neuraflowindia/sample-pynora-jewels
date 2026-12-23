/* Section · help-track.html (chunk 28): the day she ordered, counted on. Each step carries its earliest and latest day
   (data-d="3,6"); without a day the plain words stay. The last step's days on the road are those of her PIN code (a wrong or half-typed one says so; the one
   she has given the store anywhere, PynArrives; days abroad when she lives abroad). A day still to come is told so. Dates only, never "where it is":
   Divi answers that, and the days of an Army post address. */
(function () {
  "use strict";
  var root = document.querySelector("[data-dkt]"), date = document.querySelector("[data-dkt-date]"), pin = document.querySelector("[data-dkt-pin]"), A = window.PynArrives; if (!root || !date) return;
  var W = JSON.parse(root.getAttribute("data-words")), thread = root.querySelector("[data-thread]");
  var fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }), short = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short" });
  function out(f, ms) { return f.format(new Date(ms)).replace(",", "").replace("Sept", "Sep"); }
  function span(a, b) { return a === b ? out(fmt, a) : new Date(a).getUTCMonth() === new Date(b).getUTCMonth() ? new Date(a).getUTCDate() + " to " + out(short, b) : out(short, a) + " to " + out(short, b); }
  function abroad() { return !!(A && A.place && A.place().abroad); }
  // days on the road: PynArrives counts them from today, with 1 to 2 days before it leaves
  function road() {
    if (abroad()) return { d: [7, 14], w: W.land };
    if (/^9\d{5}$/.test(pin.value)) return { d: null, w: W.army, ask: true };
    var a = A && A.by("", pin.value); if (!a) return { d: [3, 9], w: W.road };
    var now = Date.parse(window.PynHours.now().key), d = [a.from, a.to].map(function (x, i) { return Math.round((Date.parse(x) - now) / 864e5) - i - 1; });
    return { d: d, w: W.pin.replace("{a}", d[0]).replace("{b}", d[1]) };
  }
  var says = document.querySelector("[data-dkt-m]"), left = false;
  function told() {
    var day = date.validity.rangeOverflow; date.setAttribute("aria-invalid", String(day));
    var v = abroad() ? "" : pin.value, t = /^0/.test(v) ? "data-bad" : left && v && v.length < 6 ? "data-short" : ""; pin.setAttribute("aria-invalid", String(!!t)); says.classList.toggle("is-day", day);
    var s = day ? "data-ahead" : t, w = s ? says.getAttribute(s) : ""; if (says.textContent !== w) says.textContent = w;
  }
  function draw() {
    var ok = /^20\d\d-\d{2}-\d{2}$/.test(date.value) && date.validity.valid, start = ok ? Date.parse(date.value + "T00:00:00Z") : 0, r = road();
    pin.closest("label").hidden = abroad(); told();
    var before = [0, 0];
    Array.prototype.forEach.call(thread.children, function (li) {
      var w = li.querySelector(".dkt-w"), d = li.getAttribute("data-d"), isRoad = li.hasAttribute("data-road"), plain = isRoad ? r.w : w.getAttribute("data-w");
      d = d ? d.split(",").map(Number) : null;
      if (isRoad) d = r.d ? [before[0] + r.d[0], before[1] + r.d[1]] : null; else if (d) before = d;
      w.classList.toggle("is-date", !!(ok && d));
      w.textContent = ok && d ? span(start + d[0] * 864e5, start + d[1] * 864e5) : plain;
      if (isRoad && r.ask) { var a = document.createElement("a"); a.className = "dk-in"; a.target = "_blank"; a.rel = "noopener"; a.href = window.PynUtil.waUrl(W.armyAsk[1] + pin.value); a.textContent = W.armyAsk[0]; w.appendChild(document.createTextNode(" ")); w.appendChild(a); }
    });
  }
  if (window.PynHours) date.max = window.PynHours.now().key;
  if (A && A.place) pin.value = A.place().pin;
  pin.addEventListener("input", function () { var v = pin.value.replace(/\D/g, ""); if (v !== pin.value) pin.value = v; if (!v || v.length === 6) left = false; draw(); });
  pin.addEventListener("blur", function () { left = !!pin.value && pin.value.length < 6; told(); });
  date.addEventListener("input", draw); date.addEventListener("change", draw); draw();
})();
