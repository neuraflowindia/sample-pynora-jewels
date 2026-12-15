/* Section 7 · Kind words (chunk 23b §5.7): five notes fanned out of her open crimson box.
   - Each note carries data-slot: 0 is the front, -1/1 beside it, -2/2 at the ends (CSS places and turns them). The HTML
     ships the finished fan, so the section is complete without script and under reduced motion.
   - Entrance, timeline K (once, as the stage's top passes 80 % of the view):
       1. 0–420 ms: the box settles onto the silk (26 px down, its shadow tightening);
       2. from 380 ms: the notes rise out of it one after another (340 px of travel, 90 ms apart) and fan into place
          (900 ms each; about 1.6 s in all). Reduced motion or a fast flick: the finished fan at once.
   - Every 6 s the front note slides back and the next comes forward: only while this section owns the view (through
     PynAmbient.register, which also runs the silk's sheen), never under reduced motion, and not while a pointer rests
     on the stage, a finger is down on it, or focus is inside it. The arrows, a swipe, a tap on a side note and keyboard
     focus on a note move the fan too (and restart the 6 s). */
(function () {
  "use strict";
  function $$(sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); }

  function setup(sec) {
    var stage = sec.querySelector("[data-kw-stage]"), notes = $$(".pyn-note", sec);
    if (!stage || !notes.length) return;
    var n = notes.length, active = 0, M = window.PynMotion;
    notes.forEach(function (el, i) { el.style.setProperty("--i", String(i)); if (el.getAttribute("data-slot") === "0") active = i; });

    function slotOf(i) { var d = ((i - active) % n + n) % n; if (d > n / 2) d -= n; return d; }
    function show(next) {
      var before = notes.map(function (el, i) { return slotOf(i); });
      active = ((next % n) + n) % n;
      notes.forEach(function (el, i) {
        var s = slotOf(i);
        el.classList.toggle("is-wrapping", Math.abs(s - before[i]) > 2);
        el.setAttribute("data-slot", String(s));
      });
      setTimeout(function () { notes.forEach(function (el) { el.classList.remove("is-wrapping"); }); }, 800);
    }

    /* Auto-advance, 6 s, through the arbiter; held while the visitor is with the notes */
    var timer = 0, living = false, held = { hover: false, touch: false, focus: false };
    function isHeld() { return held.hover || held.touch || held.focus; }
    function arm() { clearTimeout(timer); if (living) timer = setTimeout(tick, 6000); }
    function tick() { if (!isHeld()) show(active + 1); arm(); }
    if (window.PynAmbient && window.PynAmbient.register) {
      window.PynAmbient.register(sec, {
        start: function () { living = true; arm(); },
        stop: function () { living = false; clearTimeout(timer); }
      });
    }
    stage.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") held.hover = true; });
    stage.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") held.hover = false; });
    stage.addEventListener("focusin", function (e) {
      held.focus = true;
      var note = e.target.closest(".pyn-note");
      if (note && note.getAttribute("data-slot") !== "0") { show(notes.indexOf(note)); arm(); }
    });
    stage.addEventListener("focusout", function (e) { if (!stage.contains(e.relatedTarget)) held.focus = false; });

    /* Arrows */
    var prev = sec.querySelector("[data-kw-prev]"), next = sec.querySelector("[data-kw-next]");
    if (prev) prev.addEventListener("click", function () { show(active - 1); arm(); });
    if (next) next.addEventListener("click", function () { show(active + 1); arm(); });

    /* Swipe (finger or mouse drag), and a tap on a side note brings it forward */
    var down = null, swiped = false;
    stage.addEventListener("pointerdown", function (e) {
      down = { x: e.clientX, y: e.clientY, id: e.pointerId };
      swiped = false;
      if (e.pointerType !== "mouse") held.touch = true;
    });
    function up(e) {
      if (!down || e.pointerId !== down.id) return;
      var dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) { swiped = true; show(active + (dx < 0 ? 1 : -1)); arm(); }
      if (e.pointerType !== "mouse") held.touch = false;
      down = null;
    }
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", function (e) { if (e.pointerType !== "mouse") held.touch = false; down = null; });
    stage.addEventListener("click", function (e) {
      if (swiped) { e.preventDefault(); e.stopPropagation(); swiped = false; return; }
      var note = e.target.closest(".pyn-note");
      if (note && note.getAttribute("data-slot") !== "0") { e.preventDefault(); show(notes.indexOf(note)); arm(); }
    }, true);
    stage.addEventListener("dragstart", function (e) { e.preventDefault(); });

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
