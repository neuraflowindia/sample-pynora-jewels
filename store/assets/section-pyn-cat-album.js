/* S5 · Brides who wore it: the album's pages and its cover (chunk 24b §9 S5).
   - Laptop (900 px and wider): spread k shows pages 2k (left) and 2k+1 (right); phone: page i alone.
   - Turns: the arrows, the arrow keys while the book has focus, and a drag or swipe of 40 px or more. A turn runs
     600 ms (clip-path curl and shadow sweep, section-pyn-cat-album.css); a new turn waits for the one running.
     Under reduced motion the pages change at once. Pages not on show are inert (their links leave the tab order).
   - The cover lifts once as the album arrives (PynMotion.onArrive); at once after a fast flick or under reduced motion.
   - On laptops it swings shut again as the book leaves the top of the screen, and opens when it comes back (fit review 2).
   Without script the pages sit in a row that scrolls inside the book (the CSS), so nothing depends on this file. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var phoneMq = window.matchMedia("(max-width: 899px)");

  function init(sec) {
    var book = sec.querySelector("[data-alb-book]");
    if (!book) return;
    var pages = Array.prototype.slice.call(book.querySelectorAll(".pyn-alb__page"));
    var prev = sec.querySelector("[data-alb-prev]"), next = sec.querySelector("[data-alb-next]");
    var pipsEl = sec.querySelector("[data-alb-pips]"), live = sec.querySelector("[data-alb-live]");
    var n = pages.length, phone = phoneMq.matches, at = 0, busy = false;
    var TURN = 600, TURNS = ["t-under-f", "t-under-b", "t-out-r", "t-in-l", "t-out-l", "t-in-r", "t-in-c", "t-out-c"];

    function count() { return phone ? n : Math.ceil(n / 2); }
    function shown(k) { return phone ? [k] : [2 * k, 2 * k + 1]; }

    function place() {
      var on = shown(at);
      pages.forEach(function (p, i) {
        TURNS.forEach(function (c) { p.classList.remove(c); });
        var idx = on.indexOf(i);
        if (idx < 0) { p.removeAttribute("data-slot"); p.setAttribute("aria-hidden", "true"); p.inert = true; }
        else { p.setAttribute("data-slot", phone ? "c" : (idx ? "r" : "l")); p.removeAttribute("aria-hidden"); p.inert = false; }
      });
      prev.disabled = at <= 0;
      next.disabled = at >= count() - 1;
      var pips = "";
      for (var i = 0; i < count(); i++) pips += '<i class="' + (i === at ? "is-on" : "") + '"></i>';
      pipsEl.innerHTML = pips;
    }
    function announce() {
      var on = shown(at).filter(function (i) { return i < n; }).map(function (i) { return i + 1; });
      live.textContent = on.join("–") + " / " + n;
    }

    function turn(dir) {
      var to = at + dir;
      if (busy || to < 0 || to > count() - 1) return;
      if (reduce) { at = to; place(); announce(); return; }
      busy = true;
      var from = shown(at), dest = shown(to);
      function slot(i, s, cls) { var p = pages[i]; if (!p) return; p.setAttribute("data-slot", s); p.removeAttribute("aria-hidden"); if (cls) p.classList.add(cls); }
      if (phone) {
        if (dir > 0) { slot(dest[0], "c", "t-under-f"); slot(from[0], "c", "t-out-c"); }
        else { slot(from[0], "c", "t-under-b"); slot(dest[0], "c", "t-in-c"); }
      } else if (dir > 0) {
        // the right page lifts and folds to the spine; its back (the next left page) lands on the left
        slot(from[0], "l", "t-under-f"); slot(dest[1], "r", "t-under-f");
        slot(from[1], "r", "t-out-r"); slot(dest[0], "l", "t-in-l");
      } else {
        slot(from[1], "r", "t-under-b"); slot(dest[0], "l", "t-under-b");
        slot(from[0], "l", "t-out-l"); slot(dest[1], "r", "t-in-r");
      }
      at = to;
      prev.disabled = at <= 0; next.disabled = at >= count() - 1;
      setTimeout(function () { place(); announce(); busy = false; }, TURN + 30);
    }

    prev.addEventListener("click", function () { turn(-1); });
    next.addEventListener("click", function () { turn(1); });
    book.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); turn(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); turn(-1); }
    });

    /* drag (mouse) and swipe (touch): a mostly sideways move of 40 px or more turns one page */
    var sx = 0, sy = 0, down = false, moved = false;
    book.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      down = true; moved = false; sx = e.clientX; sy = e.clientY;
    });
    book.addEventListener("pointermove", function (e) {
      if (!down) return;
      if (!moved && Math.abs(e.clientX - sx) > 8 && Math.abs(e.clientX - sx) > Math.abs(e.clientY - sy)) {
        moved = true; book.classList.add("is-dragging");
        try { book.setPointerCapture(e.pointerId); } catch (err) {}
      }
    });
    function end(e) {
      if (!down) return;
      down = false; book.classList.remove("is-dragging");
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (moved && Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) turn(dx < 0 ? 1 : -1);
    }
    book.addEventListener("pointerup", end);
    book.addEventListener("pointercancel", function () { down = false; moved = false; book.classList.remove("is-dragging"); });
    /* a drag that ended on a link must not open it */
    book.addEventListener("click", function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);

    function onMode() {
      var was = phone; phone = phoneMq.matches;
      if (was === phone) return;
      at = phone ? at * 2 : Math.floor(at / 2);
      busy = false; place();
    }
    if (phoneMq.addEventListener) phoneMq.addEventListener("change", onMode); else phoneMq.addListener(onMode);

    place();
    announce();
    live.textContent = "";

    /* the cover lifts once as the album arrives */
    function open(instant) {
      if (instant || reduce) { book.classList.add("is-open"); return; }
      setTimeout(function () {
        book.classList.add("is-opening");
        setTimeout(function () { book.classList.add("is-open"); book.classList.remove("is-opening"); }, 760);
      }, 120);
    }
    if (window.PynMotion && window.PynMotion.onArrive) window.PynMotion.onArrive(book, function (o) { open(o.instant); });
    else open(true);

    /* leaving (fit review 2): once the book has mostly risen past the top of the screen its cover swings shut (the
       opening played backwards); it opens again when the book comes back. Laptops only; never under reduced motion. */
    if (!reduce) {
      var shut = false, tick = false;
      var watch = function () {
        tick = false;
        if (phoneMq.matches || busy || (!shut && !book.classList.contains("is-open"))) return;
        var r = book.getBoundingClientRect(), vh = window.innerHeight;
        var leaving = r.top < 0 && r.bottom < vh * 0.42;
        if (leaving && !shut) {
          shut = true; book.classList.remove("is-open"); book.classList.add("is-closing");
          setTimeout(function () { book.classList.remove("is-closing"); }, 640);
        } else if (shut && r.bottom > vh * 0.5) {
          shut = false; book.classList.remove("is-closing"); open(false);
        }
      };
      window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(watch); } }, { passive: true });
    }
  }

  function start() { Array.prototype.forEach.call(document.querySelectorAll('[data-section="pyn-cat-album"]'), init); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
