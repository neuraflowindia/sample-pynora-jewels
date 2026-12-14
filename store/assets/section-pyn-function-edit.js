/* Section 5 · For every function: a real tab list (arrow keys, Home, End), timeline F when the function changes, and a
   sideways swipe on the portrait (touch-action: pan-y, so up-and-down scrolling always passes through). */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $$(sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); }

  function setup(sec) {
    var tablist = sec.querySelector('[role="tablist"]'), tabs = $$('[role="tab"]', sec), panels = $$('[role="tabpanel"]', sec);
    var bar = sec.querySelector(".pyn-fe__bar"), portrait = sec.querySelector(".pyn-fe__portrait"), wrap = sec.querySelector(".pyn-fe__tabwrap");
    var base = sec.querySelector(".pyn-fe__look:not(.pyn-fe__alt)"), alts = $$(".pyn-fe__alt", sec);
    if (!tablist || !tabs.length) return;
    var current = 0, timers = [];

    function placeBar() {
      if (!bar) return;
      var t = tabs[current];
      tablist.style.setProperty("--bar-x", t.offsetLeft + "px"); tablist.style.setProperty("--bar-w", t.offsetWidth + "px");
      tablist.classList.add("is-measured");
    }
    /* Phones: when the names do not fit on one row, the row slides; its faded edges show only where names are hidden,
       and the chosen name is brought into view */
    function edges() {
      if (!wrap) return;
      var room = wrap.scrollWidth - wrap.clientWidth, over = room > 1;
      wrap.classList.toggle("is-over-l", over && wrap.scrollLeft > 2);
      wrap.classList.toggle("is-over-r", over && wrap.scrollLeft < room - 2);
    }
    function reveal(smooth) {
      if (!wrap || wrap.scrollWidth - wrap.clientWidth <= 1) return;
      var wr = wrap.getBoundingClientRect(), tr = tabs[current].getBoundingClientRect();
      var left = wrap.scrollLeft + (tr.left - wr.left) - (wr.width - tr.width) / 2;
      wrap.scrollTo({ left: Math.max(0, left), behavior: smooth && !reduce ? "smooth" : "auto" });
    }
    function lookFor(i) { var k = tabs[i].getAttribute("data-fn"); return alts.filter(function (a) { return a.getAttribute("data-fn") === k; })[0] || null; }
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

    function select(i, focus) {
      i = (i + tabs.length) % tabs.length;
      if (focus) tabs[i].focus();
      if (i === current) return;
      timers.forEach(clearTimeout); timers = [];
      var prev = current; current = i;
      tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === i ? "true" : "false"); t.tabIndex = k === i ? 0 : -1; });
      placeBar(); reveal(true);
      /* the portraits cross-fade, the new one from 1.02x */
      var oldLook = lookFor(prev), newLook = lookFor(i);
      alts.forEach(function (a) { a.classList.remove("is-top", "is-entering"); if (a !== oldLook && a !== newLook) a.classList.remove("is-on"); a.style.transform = ""; a.style.opacity = ""; });
      if (base) { base.style.transform = ""; base.style.opacity = ""; }
      if (newLook) {
        newLook.classList.add("is-on", "is-top");
        if (!reduce) newLook.classList.add("is-entering");
        later(function () { newLook.classList.remove("is-entering", "is-top"); if (oldLook && oldLook !== newLook) oldLook.classList.remove("is-on"); }, reduce ? 0 : 440);
      } else if (oldLook) {
        if (reduce) oldLook.classList.remove("is-on");
        else {
          oldLook.classList.add("is-top");
          oldLook.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: "cubic-bezier(.22,.61,.36,1)", fill: "forwards" });
          later(function () { oldLook.classList.remove("is-on", "is-top"); oldLook.getAnimations().forEach(function (a) { a.cancel(); }); }, 430);
        }
      }
      /* the old cards fade out, the new cards land */
      var oldP = panels[prev], newP = panels[i];
      panels.forEach(function (p) { if (p !== oldP && p !== newP) { p.hidden = true; p.classList.remove("is-leaving"); } });
      if (reduce) { oldP.hidden = true; newP.hidden = false; return; }
      oldP.classList.add("is-leaving");
      newP.classList.remove("is-leaving");
      newP.hidden = false;
      $$(".pyn-fe__card", newP).forEach(function (c, k) {
        c.classList.remove("is-landing"); void c.offsetWidth;
        c.style.setProperty("--d", (160 + 80 * k) + "ms"); c.classList.add("is-landing");
      });
      later(function () { oldP.hidden = true; oldP.classList.remove("is-leaving"); }, 170);
      later(function () { $$(".pyn-fe__card", newP).forEach(function (c) { c.classList.remove("is-landing"); }); }, 1000);
    }

    tabs.forEach(function (t, k) {
      t.addEventListener("click", function () { select(k, false); });
      t.addEventListener("keydown", function (e) {
        var to = null;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") to = current + 1;
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") to = current - 1;
        else if (e.key === "Home") to = 0;
        else if (e.key === "End") to = tabs.length - 1;
        if (to === null) return;
        e.preventDefault(); select(to, true);
      });
    });

    /* Swipe on the portrait: the picture follows the finger, then the function changes the usual way */
    if (portrait) {
      var x0 = null, y0 = 0, dx = 0, locked = null, pid = null;
      var top = function () { return lookFor(current) || base; };
      portrait.addEventListener("pointerdown", function (e) {
        if (e.pointerType === "mouse") return;
        x0 = e.clientX; y0 = e.clientY; dx = 0; locked = null; pid = e.pointerId;
      });
      portrait.addEventListener("pointermove", function (e) {
        if (x0 === null || e.pointerId !== pid) return;
        var mx = e.clientX - x0, my = e.clientY - y0;
        if (locked === null && (Math.abs(mx) > 8 || Math.abs(my) > 8)) locked = Math.abs(mx) > Math.abs(my) ? "x" : "y";
        if (locked !== "x") return;
        dx = mx;
        var el = top();
        if (el && !reduce) { el.style.transform = "translateX(" + (dx * .35) + "px)"; el.style.opacity = String(1 - Math.min(.35, Math.abs(dx) / 600)); }
      });
      var end = function () {
        if (x0 === null) return;
        var el = top(), go = locked === "x" && Math.abs(dx) > 48 ? (dx < 0 ? 1 : -1) : 0;
        x0 = null; locked = null;
        if (el) {
          el.style.transition = "transform .3s var(--ease-out), opacity .3s var(--ease-out)"; el.style.transform = ""; el.style.opacity = "";
          setTimeout(function () { el.style.transition = ""; }, 320);
        }
        if (go) select(current + go, false);
      };
      portrait.addEventListener("pointerup", end);
      portrait.addEventListener("pointercancel", end);
    }

    function measure() { placeBar(); reveal(false); edges(); }
    if (wrap) wrap.addEventListener("scroll", edges, { passive: true });
    measure();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    window.addEventListener("resize", measure);
  }

  function init() { $$(".pyn-fe").forEach(setup); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
