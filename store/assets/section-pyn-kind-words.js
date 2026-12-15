/* Section 8 · Kind words (chunk 23c §5.8, §17 rows 1 and 16).
   - Each note carries data-slot: 0 is the one on show (aria-current="true"), -1/1 beside it, -2/2 at the ends, 3 hidden
     behind (CSS places and turns them). The HTML ships the finished fan, so the section is complete without script and
     under reduced motion.
   - Timing: PynMotion.cycle, a new note every 2 s; after a visitor's choice (the arrows, a swipe, a tap on a side note,
     opening the full note) the chosen note stays 5 s, then the 2 s steps go on. No waiting under a resting pointer (the
     owner saw "not auto-switching" in round 2); keyboard focus waits only when it is visible focus. Only in view and on
     a visible tab; never by itself under reduced motion. The next arrow's thin gold ring shows the wait.
   - The city of the note on show lights in "Loved in"; the four rating bars fill once on arrival.
   - Entrance, once, as the stage's top passes 80 % of the view: the box settles (420 ms), the notes rise out of it one
     after another and fan into place (about 1.6 s in all). Reduced motion or a fast flick: the finished fan at once. */
(function () {
  "use strict";
  function $$(sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); }

  function setup(sec) {
    var stage = sec.querySelector("[data-kw-stage]"), notes = $$(".pyn-note", sec);
    if (!stage || !notes.length) return;
    var n = notes.length, active = 0, M = window.PynMotion;
    var cities = $$("[data-city-name]", sec), ring = sec.querySelector(".pyn-kw__ring circle");
    notes.forEach(function (el, i) { el.style.setProperty("--i", String(i)); if (el.getAttribute("data-slot") === "0") active = i; });

    function slotOf(i) { var d = ((i - active) % n + n) % n; if (d > n / 2) d -= n; return d; }
    function close(el) {
      if (!el.classList.contains("is-open")) return;
      el.classList.remove("is-open");
      var b = el.querySelector(".pyn-note__open"), f = el.querySelector(".pyn-note__full");
      if (b) b.setAttribute("aria-expanded", "false");
      if (f) f.hidden = true;
    }
    function mark() {
      var city = notes[active].getAttribute("data-city");
      cities.forEach(function (c) { c.classList.toggle("is-on", c.getAttribute("data-city-name") === city); });
    }
    function show(next) {
      next = ((next % n) + n) % n;
      if (next === active) return;
      var before = notes.map(function (el, i) { return slotOf(i); });
      active = next;
      notes.forEach(function (el, i) {
        var s = slotOf(i);
        el.classList.toggle("is-wrapping", Math.abs(s - before[i]) > 2);
        el.setAttribute("data-slot", String(s));
        if (s === 0) el.setAttribute("aria-current", "true"); else { el.removeAttribute("aria-current"); close(el); }
      });
      mark();
      setTimeout(function () { notes.forEach(function (el) { el.classList.remove("is-wrapping"); }); }, 800);
    }
    mark();

    /* The timer (shared helper); without it the arrows still work */
    var api = null;
    if (M && M.cycle) {
      api = M.cycle(sec, {
        count: n, step: 2000, hold: 5000, start: active,
        show: function (i) { show(i); },
        progress: ring ? function (p) { ring.style.strokeDashoffset = String(100 - p * 100); } : null
      });
    }
    function go(i) { if (api) api.go(i); else show(i); }

    /* Arrows */
    var prev = sec.querySelector("[data-kw-prev]"), nextB = sec.querySelector("[data-kw-next]");
    if (prev) prev.addEventListener("click", function () { go(active - 1); });
    if (nextB) nextB.addEventListener("click", function () { go(active + 1); });

    /* The full note opens on a click on the quote (and holds 5 s) */
    notes.forEach(function (el, i) {
      var b = el.querySelector(".pyn-note__open"), f = el.querySelector(".pyn-note__full");
      if (!b || !f) return;
      b.addEventListener("click", function (e) {
        if (i !== active) return;            // a side note: the stage's handler brings it forward
        e.preventDefault();
        el.classList.add("is-open"); b.setAttribute("aria-expanded", "true"); f.hidden = false;
        f.setAttribute("tabindex", "-1");
        if (b === document.activeElement) f.focus({ preventScroll: true });
        go(i);
      });
    });

    /* Keyboard focus on a side note's link brings it forward */
    stage.addEventListener("focusin", function (e) {
      var note = e.target.closest(".pyn-note");
      if (note && note.getAttribute("data-slot") !== "0") go(notes.indexOf(note));
    });

    /* Swipe (finger or mouse drag), and a tap on a side note brings it forward */
    var down = null, swiped = false;
    stage.addEventListener("pointerdown", function (e) { down = { x: e.clientX, y: e.clientY, id: e.pointerId }; swiped = false; });
    function up(e) {
      if (!down || e.pointerId !== down.id) return;
      var dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) { swiped = true; go(active + (dx < 0 ? 1 : -1)); }
      down = null;
    }
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", function () { down = null; });
    stage.addEventListener("click", function (e) {
      if (swiped) { e.preventDefault(); e.stopPropagation(); swiped = false; return; }
      var note = e.target.closest(".pyn-note");
      if (note && note.getAttribute("data-slot") !== "0") { e.preventDefault(); e.stopPropagation(); go(notes.indexOf(note)); }
    }, true);
    stage.addEventListener("dragstart", function (e) { e.preventDefault(); });

    /* The silk's sheen runs while this section owns the view (the arbiter adds .is-living) */
    if (window.PynAmbient && window.PynAmbient.register) window.PynAmbient.register(sec, { start: function () {}, stop: function () {} });

    /* The rating bars fill once on arrival */
    var rates = sec.querySelector("[data-kw-ratings]");
    if (rates) {
      if (!M || M.reduce) rates.classList.add("is-filled");
      else M.onArrive(rates, function (o) {
        if (o.instant) { rates.classList.add("is-filled"); return; }
        rates.classList.add("is-filling");
        requestAnimationFrame(function () { requestAnimationFrame(function () { rates.classList.add("is-filled"); }); });
      });
    }

    /* Entrance */
    if (!M || M.reduce) return;
    stage.classList.add("is-waiting");
    M.onArrive(stage, function (o) {
      if (o.instant) { stage.classList.remove("is-waiting"); return; }
      stage.classList.add("is-playing");
      stage.classList.remove("is-waiting");
      setTimeout(function () { stage.classList.remove("is-playing"); }, 380 + (n - 1) * 90 + 900 + 80);
    });
  }

  function init() { $$(".pyn-kw").forEach(setup); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
