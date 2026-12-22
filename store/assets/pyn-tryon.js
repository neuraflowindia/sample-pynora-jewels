/* Pynora store · the try-on sheet (chunk 23 §8 v2; v2 fix S5): three taps, no typing.
   Opened by any data-open-sheet="tryon" (section 8's "Book a try-on", the saved sheet; later each product page, whose
   button adds its own piece with data-tryon-piece="id"; the Visit us page's day chips open it with that day chosen,
   data-tryon-day="YYYY-MM-DD"). Days: the next seven days in Karnal's time from PynHours (pyn-hours.js: "Today" left
   out once the shop has closed, closed days skipped); Pieces: the saved pieces (plus the opener's piece), each with a remove × that only
   takes it out of this message. "Send on WhatsApp" opens WhatsApp to Divi with the day and one line per piece.
   Time of day (fix round): morning, afternoon or evening, for whoever wants to say; a second tap takes it back, and a part
   of today that is over is not offered. Without it the message reads as it always did.
   An opener may bring several pieces, data-tryon-piece="id,id" (with a comma: exactly these, the saved ones stay out), and a
   last line for the message, data-tryon-note="…" (the bridal page: her date and the link to her plan).
   Nothing is stored. */
(function () {
  "use strict";
  var Store = window.PynStore, sheet = document.querySelector('[data-sheet="tryon"]');
  if (!Store || !sheet) return;
  var U = window.PynUtil || {};
  var daysBox = sheet.querySelector("[data-tryon-days]"), msg = sheet.querySelector("[data-tryon-msg]");
  var piecesBox = sheet.querySelector("[data-tryon-pieces-box]"), list = sheet.querySelector("[data-tryon-pieces]"), send = sheet.querySelector("[data-tryon-send]");
  var WA = "https://wa.me/" + (Store.whatsapp || "919991263699");
  var timesBox = sheet.querySelector("[data-tryon-times]"), chosen = null, time = null, note = "", pieces = [];
  var TIMES = [["morning", "Morning", 13], ["afternoon", "Afternoon", 17], ["evening", "Evening", 20]]; /* until, on Karnal's clock */

  function esc(s) { return U.esc ? U.esc(s) : String(s); }
  /* the next seven days a try-on can be booked, in Karnal's time (pyn-hours.js) */
  function days() { return window.PynHours ? window.PynHours.days(7) : []; }

  var dayList = [];
  function renderDays() {
    dayList = days();
    if (chosen && !dayList.some(function (d) { return d.key === chosen; })) chosen = null;
    daysBox.innerHTML = dayList.map(function (d) {
      return '<button class="pyn-chip" type="button" data-day="' + d.key + '" aria-pressed="' + (d.key === chosen) + '">' + esc(d.label) + "</button>";
    }).join("");
  }
  function renderTimes() {
    if (!timesBox) return;
    var now = window.PynHours && window.PynHours.now ? window.PynHours.now() : null;
    var open = TIMES.filter(function (t) { return !(now && chosen === now.key && now.t >= t[2] - .5); });
    if (time && !open.some(function (t) { return t[0] === time; })) time = null;
    timesBox.innerHTML = open.map(function (t) { return '<button class="pyn-chip" type="button" data-time="' + t[0] + '" aria-pressed="' + (t[0] === time) + '">' + t[1] + "</button>"; }).join("");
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
    var lines = ["Hi Divi, I'd like a try-on at the Karnal shop on " + (day ? day.full : "") + (time ? ", in the " + time : "") + "."];
    pieces.forEach(function (id) { var p = Store.get(id); if (p) lines.push(p.name + " · " + (U.pieceLink ? U.pieceLink(p) : p.url)); });
    if (note) lines.push(note);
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
    invalid(false); renderTimes(); update();
  });
  if (timesBox) timesBox.addEventListener("click", function (e) {
    var chip = e.target.closest("[data-time]"); if (!chip) return;
    var t = chip.getAttribute("data-time"); time = time === t ? null : t;
    Array.prototype.forEach.call(timesBox.children, function (c) { c.setAttribute("aria-pressed", String(c.getAttribute("data-time") === time)); });
    update();
  });
  /* arrow keys move along the chips */
  [daysBox, timesBox].forEach(function (box) { if (box) box.addEventListener("keydown", function (e) {
    var keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (!(e.key in keys)) return;
    var chips = Array.prototype.slice.call(box.children), i = chips.indexOf(document.activeElement);
    if (i === -1) return;
    e.preventDefault(); chips[(i + keys[e.key] + chips.length) % chips.length].focus();
  }); });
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
    pieces = Store.saved().filter(function (id) { return Store.get(id) && !Store.get(id).soldOut; }); /* what is not there cannot be tried on */
    var extra = e.detail.opener && e.detail.opener.getAttribute && e.detail.opener.getAttribute("data-tryon-piece");
    if (extra && extra.indexOf(",") !== -1) pieces = extra.split(",").filter(function (id, i, a) { return Store.get(id) && a.indexOf(id) === i; });
    else if (extra && Store.get(extra) && pieces.indexOf(extra) === -1) pieces.unshift(extra);
    note = (e.detail.opener && e.detail.opener.getAttribute && e.detail.opener.getAttribute("data-tryon-note")) || "";
    /* a day chip outside the sheet (the Visit us page) opens it with that day chosen */
    var day = e.detail.opener && e.detail.opener.getAttribute && e.detail.opener.getAttribute("data-tryon-day");
    if (day) chosen = day;
    invalid(false); renderDays(); renderTimes(); renderPieces(); update();
  });
  renderDays(); renderTimes(); update();
})();
