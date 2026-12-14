/* Pynora store · the try-on sheet (chunk 23 §8 v2; v2 fix S5): three taps, no typing.
   Opened by any data-open-sheet="tryon" (section 8's "Book a try-on", the saved sheet; later each product page, whose
   button adds its own piece with data-tryon-piece="id"). Days: the next seven days in Karnal's time ("Today" left out
   once the shop has closed at 8 pm); Pieces: the saved pieces (plus the opener's piece), each with a remove × that only
   takes it out of this message. "Send on WhatsApp" opens WhatsApp to Divi with the day and one line per piece.
   Nothing is stored. */
(function () {
  "use strict";
  var Store = window.PynStore, sheet = document.querySelector('[data-sheet="tryon"]');
  if (!Store || !sheet) return;
  var U = window.PynUtil || {};
  var daysBox = sheet.querySelector("[data-tryon-days]"), msg = sheet.querySelector("[data-tryon-msg]");
  var piecesBox = sheet.querySelector("[data-tryon-pieces-box]"), list = sheet.querySelector("[data-tryon-pieces]"), send = sheet.querySelector("[data-tryon-send]");
  var TZ = "Asia/Kolkata", CLOSE_HOUR = 20;
  var WA = "https://wa.me/" + (Store.whatsapp || "919991263699");
  var chosen = null, pieces = [];

  function esc(s) { return U.esc ? U.esc(s) : String(s); }
  /* today's date and hour in Karnal, whatever the visitor's own clock zone */
  function karnalNow() {
    var parts = {};
    try {
      new Intl.DateTimeFormat("en-GB", { timeZone: TZ, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", hourCycle: "h23" })
        .formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
    } catch (e) { var d = new Date(); parts = { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate(), hour: d.getHours() }; }
    return { y: +parts.year, m: +parts.month, d: +parts.day, h: +parts.hour % 24 };
  }
  function fmt(date, opts) { return new Intl.DateTimeFormat("en-GB", Object.assign({ timeZone: "UTC" }, opts)).format(date); }
  function days() {
    var now = karnalNow(), start = now.h >= CLOSE_HOUR ? 1 : 0, out = [];
    for (var i = start; i < start + 7; i++) {
      var date = new Date(Date.UTC(now.y, now.m - 1, now.d + i));
      var key = date.toISOString().slice(0, 10);
      var label = i === 0 ? "Today" : i === 1 ? "Tomorrow" : fmt(date, { weekday: "short" }) + " " + date.getUTCDate();
      var full = fmt(date, { weekday: "long" }) + ", " + date.getUTCDate() + " " + fmt(date, { month: "long" });
      out.push({ key: key, label: label, full: full });
    }
    return out;
  }

  var dayList = [];
  function renderDays() {
    dayList = days();
    if (chosen && !dayList.some(function (d) { return d.key === chosen; })) chosen = null;
    daysBox.innerHTML = dayList.map(function (d) {
      return '<button class="pyn-chip" type="button" data-day="' + d.key + '" aria-pressed="' + (d.key === chosen) + '">' + esc(d.label) + "</button>";
    }).join("");
  }
  function renderPieces() {
    piecesBox.hidden = pieces.length === 0;
    list.innerHTML = pieces.map(function (id) {
      var p = Store.get(id);
      return '<li class="pyn-prow" data-id="' + esc(id) + '">' + (U.thumb ? U.thumb(p, 52) : "") +
        '<span class="pyn-prow__info"><span class="pyn-prow__name">' + esc(p.name) + '</span></span>' +
        '<button class="pyn-iconbtn" type="button" data-tryon-remove="' + esc(id) + '" aria-label="Remove ' + esc(p.name) + '"><svg class="pyn-ico" aria-hidden="true"><use href="#i-x"/></svg></button></li>';
    }).join("");
  }
  function message() {
    var day = dayList.filter(function (d) { return d.key === chosen; })[0];
    var lines = ["Hi Divi, I'd like a try-on at the Karnal shop on " + (day ? day.full : "") + "."];
    pieces.forEach(function (id) { var p = Store.get(id); if (p) lines.push(p.name + " · " + (U.pieceLink ? U.pieceLink(p) : p.url)); });
    return lines.join("\n");
  }
  function update() {
    send.href = chosen ? WA + "?text=" + encodeURIComponent(message()) : WA;
  }
  function invalid(on) {
    daysBox.classList.toggle("is-invalid", on);
    if (on) { daysBox.setAttribute("aria-invalid", "true"); msg.textContent = "Pick a day"; }
    else { daysBox.removeAttribute("aria-invalid"); msg.textContent = ""; }
  }

  daysBox.addEventListener("click", function (e) {
    var chip = e.target.closest("[data-day]"); if (!chip) return;
    chosen = chip.getAttribute("data-day");
    Array.prototype.forEach.call(daysBox.children, function (c) { c.setAttribute("aria-pressed", String(c === chip)); });
    invalid(false); update();
  });
  /* arrow keys move along the chips */
  daysBox.addEventListener("keydown", function (e) {
    var keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (!(e.key in keys)) return;
    var chips = Array.prototype.slice.call(daysBox.children), i = chips.indexOf(document.activeElement);
    if (i === -1) return;
    e.preventDefault(); chips[(i + keys[e.key] + chips.length) % chips.length].focus();
  });
  list.addEventListener("click", function (e) {
    var b = e.target.closest("[data-tryon-remove]"); if (!b) return;
    var i = pieces.indexOf(b.getAttribute("data-tryon-remove"));
    if (i !== -1) pieces.splice(i, 1);
    renderPieces(); update();
    var left = list.querySelectorAll("[data-tryon-remove]");
    var next = left[Math.min(i, left.length - 1)] || send;
    next.focus({ preventScroll: true });
  });
  send.addEventListener("click", function (e) {
    if (!chosen) {
      e.preventDefault(); invalid(true);
      var first = daysBox.querySelector("[data-day]"); if (first) first.focus({ preventScroll: true });
    }
  });

  document.addEventListener("pyn:sheet", function (e) {
    if (!e.detail.open || e.detail.name !== "tryon") return;
    pieces = Store.saved().filter(function (id) { return Store.get(id); });
    var extra = e.detail.opener && e.detail.opener.getAttribute && e.detail.opener.getAttribute("data-tryon-piece");
    if (extra && Store.get(extra) && pieces.indexOf(extra) === -1) pieces.unshift(extra);
    invalid(false); renderDays(); renderPieces(); update();
  });
  renderDays(); update();
})();
