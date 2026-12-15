/* Section 5 · For every function (chunk 23b §5.5): the five days of a wedding.
   - Story mode (same media query as the CSS: laptops at least 820 px tall, no reduced motion): the scroll chooses the day
     (each day holds half a view of scroll); a fast flick steps through every day in turn (each shown at least 240 ms, the
     display chases the scroll, never queues); a stop on the day line scrolls the page to that day; keys, touch and the
     back button work as on any page (no history entries are added). The last 0.6 view of scroll is the hand-over T3:
     the Reception picture's gilt mount grows until it frames the whole view, and Decode, waiting behind it, opens
     through it (Decode is pulled up under the stage by its own CSS and clipped here, tied to the scroll, reversible).
   - Tabs pattern elsewhere: the day line is a tab list (arrow keys, Home, End); a sideways swipe on the look changes day.
   - The day's motifs drift in the side space on one particle canvas, behind the ambient arbiter. */
(function () {
  "use strict";
  var DAYS = ["haldi", "mehndi", "sangeet", "wedding", "reception"];
  var STEP = 0.5, T3 = 0.6, DWELL = 240;          // views of scroll per day, views for T3, ms each day shows in a flick
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var mq = window.matchMedia("(min-width: 900px) and (min-height: 820px) and (prefers-reduced-motion: no-preference)");
  function $$(sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

  /* ---------- The day motifs, drawn once into small soft sprites ---------- */
  function sprite(size, draw, blur) {
    var c = document.createElement("canvas"), s = Math.round(size * 1.5);
    c.width = c.height = s; var x = c.getContext("2d");
    if (blur && "filter" in x) x.filter = "blur(" + blur + "px)";
    x.translate(s / 2, s / 2); x.scale(s / 64, s / 64); draw(x);
    return c;
  }
  var ART = {
    haldi: function (x, v) {            // a marigold petal, frilled at its tip
      var g = x.createLinearGradient(0, -26, 0, 24);
      g.addColorStop(0, v ? "#F9C548" : "#F5A631"); g.addColorStop(1, v ? "#E38A1E" : "#D9661A");
      x.fillStyle = g; x.beginPath(); x.moveTo(0, 24);
      x.bezierCurveTo(-15, 12, -15, -14, -10, -22); x.quadraticCurveTo(-6, -27, -3, -22); x.quadraticCurveTo(0, -28, 3, -22);
      x.quadraticCurveTo(6, -27, 10, -22); x.bezierCurveTo(15, -14, 15, 12, 0, 24); x.fill();
      x.strokeStyle = "rgba(150,70,10,.45)"; x.lineWidth = 1.2; x.beginPath(); x.moveTo(0, 20); x.quadraticCurveTo(-2, 0, 0, -18); x.stroke();
    },
    mehndi: function (x, v) {           // henna paisley, fine line art
      x.strokeStyle = v ? "#6C5A26" : "#5E6A2C"; x.lineWidth = 1.7; x.lineCap = "round";
      x.beginPath(); x.moveTo(-4, 26); x.bezierCurveTo(-24, 20, -22, -8, -4, -16); x.bezierCurveTo(8, -21, 14, -27, 10, -30);
      x.bezierCurveTo(24, -22, 22, 6, 12, 16); x.bezierCurveTo(6, 22, 2, 26, -4, 26); x.stroke();
      x.beginPath(); x.moveTo(-2, 16); x.bezierCurveTo(-14, 12, -12, -4, -2, -8); x.bezierCurveTo(10, -10, 12, 8, -2, 16); x.stroke();
      x.fillStyle = x.strokeStyle; [[-17, 26], [-25, 12], [-26, -4], [-18, -18]].forEach(function (d) { x.beginPath(); x.arc(d[0], d[1], 1.8, 0, 6.3); x.fill(); });
      x.beginPath(); x.arc(2, 4, 2.4, 0, 6.3); x.fill();
    },
    sangeet: function (x, v) {          // a rose petal
      var g = x.createRadialGradient(-4, -6, 2, 0, 0, 26);
      g.addColorStop(0, v ? "#F8C7CD" : "#F4B2BA"); g.addColorStop(.7, v ? "#E58C9B" : "#DC7286"); g.addColorStop(1, "#C95A70");
      x.fillStyle = g; x.beginPath(); x.moveTo(0, 22);
      x.bezierCurveTo(-26, 6, -22, -22, -6, -20); x.quadraticCurveTo(0, -14, 6, -20); x.bezierCurveTo(22, -22, 26, 6, 0, 22); x.fill();
      x.strokeStyle = "rgba(255,240,242,.55)"; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-12, -12); x.quadraticCurveTo(-2, -4, 4, 12); x.stroke();
    },
    wedding: function (x) {             // a small gold lattice flower
      x.strokeStyle = "#EBD9AC"; x.lineWidth = 1.8;
      for (var k = 0; k < 4; k++) { x.save(); x.rotate(k * Math.PI / 2); x.beginPath(); x.ellipse(0, -13, 6.5, 12, 0, 0, 6.3); x.stroke(); x.restore(); }
      for (k = 0; k < 4; k++) { x.save(); x.rotate(Math.PI / 4 + k * Math.PI / 2); x.beginPath(); x.ellipse(0, -15, 3, 6, 0, 0, 6.3); x.stroke(); x.restore(); }
      x.fillStyle = "#F4E6C2"; x.beginPath(); x.arc(0, 0, 3.4, 0, 6.3); x.fill();
    },
    reception: function (x, v) {        // a champagne fleck with a soft glow
      var g = x.createRadialGradient(0, 0, 0, 0, 0, 22);
      g.addColorStop(0, "rgba(255,250,232,1)"); g.addColorStop(.28, "rgba(236,210,150,.95)"); g.addColorStop(.6, "rgba(214,182,120,.28)"); g.addColorStop(1, "rgba(214,182,120,0)");
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, 22, 0, 6.3); x.fill();
      if (v) { x.strokeStyle = "rgba(255,248,226,.9)"; x.lineWidth = 1.4; x.beginPath(); x.moveTo(0, -20); x.lineTo(0, 20); x.moveTo(-20, 0); x.lineTo(20, 0); x.stroke(); }
    }
  };
  var SIZE = { haldi: 30, mehndi: 40, sangeet: 30, wedding: 30, reception: 20 };
  var SPR = null;
  function sprites() {
    if (SPR) return SPR;
    SPR = {};
    DAYS.forEach(function (d) {
      SPR[d] = [0, 1].map(function (v) {
        return { far: sprite(SIZE[d], function (x) { ART[d](x, v); }, .5), near: sprite(SIZE[d] * 1.7, function (x) { ART[d](x, v); }, 2.2) };
      });
    });
    return SPR;
  }

  function setup(sec) {
    var stage = sec.querySelector(".pyn-fe__stage"), days = $$(".pyn-fe__day", sec), tabs = $$('[role="tab"]', sec);
    var tablist = sec.querySelector('[role="tablist"]'), bead = sec.querySelector(".pyn-fe__bead"), grounds = $$(".pyn-fe__g", sec);
    var canvas = sec.querySelector(".pyn-fe__petals"), ring = sec.querySelector(".pyn-fe__ring"), nav = sec.querySelector(".pyn-fe__nav");
    var decode = document.getElementById("decode");
    if (!stage || !days.length || !tabs.length) return;
    var shown = 0, target = 0, lastChange = 0, stepTimer = 0, lock = null, story = mq.matches, lastT = -1;

    /* ---------- Showing a day ---------- */
    function placeBead() {
      if (!bead) return;
      var t = tabs[shown], stop = t.querySelector(".pyn-fe__stop");
      var x = t.offsetLeft + t.offsetWidth / 2;
      if (stop) { var tr = tablist.getBoundingClientRect(), sr = stop.getBoundingClientRect(); x = sr.left + sr.width / 2 - tr.left; }
      tablist.style.setProperty("--bead-x", x + "px");
      tablist.classList.add("is-measured");
    }
    function revealTab(smooth) {
      if (!nav || nav.scrollWidth - nav.clientWidth <= 1) return;
      var nr = nav.getBoundingClientRect(), tr = tabs[shown].getBoundingClientRect();
      nav.scrollTo({ left: Math.max(0, nav.scrollLeft + tr.left - nr.left - (nr.width - tr.width) / 2), behavior: smooth && !reduce ? "smooth" : "auto" });
    }
    function show(i) {
      i = Math.max(0, Math.min(DAYS.length - 1, i));
      if (i === shown) return;
      shown = i; lastChange = performance.now();
      days.forEach(function (d, k) {
        d.classList.toggle("is-on", k === i); d.classList.toggle("is-past", k < i); d.classList.toggle("is-next", k > i);
        if (k === i) d.removeAttribute("inert"); else d.setAttribute("inert", "");
      });
      tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === i ? "true" : "false"); t.tabIndex = k === i ? 0 : -1; });
      grounds.forEach(function (g, k) { g.classList.toggle("is-on", k === i); });
      if (DAYS[i] === "wedding") stage.setAttribute("data-tone", "dark"); else stage.removeAttribute("data-tone");
      stage.setAttribute("data-day", DAYS[i]); sec.setAttribute("data-ground", DAYS[i]);
      placeBead(); revealTab(true);
      if (field && !running) { field.parts().forEach(function (p) { makeP(p, fw(), fh(), true); }); field.paintOnce(); }
    }
    /* The display chases the scroll one day at a time, so a flick still shows each day */
    function chase() {
      clearTimeout(stepTimer);
      if (lock) {
        if (performance.now() > lock.until || target === lock.day) lock = null; else return;
      }
      if (target === shown) return;
      var gap = target - shown, wait = DWELL - (performance.now() - lastChange);
      if (Math.abs(gap) === 1 || wait <= 0) { show(shown + (gap > 0 ? 1 : -1)); if (target !== shown) stepTimer = setTimeout(chase, DWELL); }
      else stepTimer = setTimeout(chase, wait);
    }

    /* ---------- The scroll story and the hand-over T3 ---------- */
    var ticking = false;
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
    function frame() {
      ticking = false;
      if (!story) return;
      var vh = window.innerHeight, r = sec.getBoundingClientRect(), q = -r.top / vh;
      target = q < 0 ? 0 : Math.min(DAYS.length - 1, Math.floor(q / STEP));
      chase();
      t3(clamp((q - DAYS.length * STEP) / T3));
    }
    var SPRIG = "M0 0C4 .6 7.6 1.8 10.6 4.4M0 0C.6 4 1.8 7.6 4.4 10.6M1.4 1.4C4.8 1.9 6.9 3.9 7.4 7.4 3.9 6.9 1.9 4.8 1.4 1.4Z";
    function rr(l, t, r, b, rad) {
      rad = Math.max(0, Math.min(rad, (r - l) / 2, (b - t) / 2));
      return "M" + l + " " + (t + rad) + "A" + rad + " " + rad + " 0 0 1 " + (l + rad) + " " + t + "L" + (r - rad) + " " + t +
        "A" + rad + " " + rad + " 0 0 1 " + r + " " + (t + rad) + "L" + r + " " + (b - rad) + "A" + rad + " " + rad + " 0 0 1 " + (r - rad) + " " + b +
        "L" + (l + rad) + " " + b + "A" + rad + " " + rad + " 0 0 1 " + l + " " + (b - rad) + "Z";
    }
    function resetDecode() {
      if (!decode) return;
      decode.style.clipPath = ""; decode.style.transform = ""; decode.style.opacity = "";
    }
    function t3(t) {
      if (t === lastT) return;
      lastT = t;
      stage.classList.toggle("is-t3", t > 0);
      stage.style.setProperty("--t3o", String(1 - clamp(t / .24)));
      if (decode) decode.dispatchEvent(new CustomEvent("pyn:t3", { detail: { t: t } }));
      if (!decode) return;
      if (t <= 0) { decode.style.opacity = "0"; decode.style.clipPath = "inset(0 0 100% 0)"; decode.style.transform = "translateY(" + (-T3 * window.innerHeight) + "px)"; ring.style.opacity = "0"; return; }
      if (t >= 1) {
        resetDecode(); ring.style.opacity = "0";
        /* Decode's place changed after this frame's scroll was measured: let the ambient arbiter look again */
        requestAnimationFrame(function () { window.dispatchEvent(new Event("scroll")); });
        return;
      }
      var vw = document.documentElement.clientWidth, vh = window.innerHeight;
      decode.style.opacity = String(clamp((t - .04) / .22));
      decode.style.transform = "translateY(" + (-(1 - t) * T3 * vh) + "px)";
      var img = days[shown].querySelector(".pn-img"), a = img.getBoundingClientRect(), g = ease(clamp((t - .26) / .74));
      var l = a.left + (-28 - a.left) * g, tp = a.top + (-28 - a.top) * g, rt = a.right + (vw + 28 - a.right) * g, b = a.bottom + (vh + 28 - a.bottom) * g;
      var rad = 8 * (1 - g);
      var d = decode.getBoundingClientRect();
      decode.style.clipPath = "inset(" + (tp - d.top) + "px " + (d.right - rt) + "px " + (d.bottom - b) + "px " + (l - d.left) + "px round " + rad + "px)";
      /* The gilt mount around the opening: hairline at the edge, 5 px pearl, the outer gold line, the corner sprigs */
      var s = stage.getBoundingClientRect(); l -= s.left; rt -= s.left; tp -= s.top; b -= s.top;
      ring.querySelector(".r-in").setAttribute("d", rr(l - .5, tp - .5, rt + .5, b + .5, rad + .5));
      ring.querySelector(".r-mount").setAttribute("d", rr(l - 3, tp - 3, rt + 3, b + 3, rad + 3));
      ring.querySelector(".r-out").setAttribute("d", rr(l - 5.5, tp - 5.5, rt + 5.5, b + 5.5, rad + 5.5));
      var sp = "", o = 12, k = 15 / 11;
      [[l - 5.5 + o, tp - 5.5 + o, 1, 1], [rt + 5.5 - o, tp - 5.5 + o, -1, 1], [rt + 5.5 - o, b + 5.5 - o, -1, -1], [l - 5.5 + o, b + 5.5 - o, 1, -1]].forEach(function (c) {
        sp += "<path transform=\"translate(" + c[0] + " " + c[1] + ") scale(" + c[2] * k + " " + c[3] * k + ")\" d=\"" + SPRIG + "\"/>";
      });
      ring.querySelector(".r-sprigs").innerHTML = sp;
      ring.style.opacity = String(t < .26 ? 0 : 1 - clamp((g - .82) / .18));
    }

    function setMode() {
      story = mq.matches;
      if (!story) { stage.classList.remove("is-t3"); stage.style.removeProperty("--t3o"); resetDecode(); if (ring) ring.style.opacity = "0"; lastT = -1; }
      else { lastT = -1; frame(); }
    }

    /* ---------- The day line ---------- */
    tabs.forEach(function (t, k) {
      t.addEventListener("click", function () { pick(k); });
      t.addEventListener("keydown", function (e) {
        var to = null;
        if (e.key === "ArrowRight") to = shown + 1; else if (e.key === "ArrowLeft") to = shown - 1;
        else if (e.key === "Home") to = 0; else if (e.key === "End") to = DAYS.length - 1;
        if (to === null) return;
        e.preventDefault(); to = Math.max(0, Math.min(DAYS.length - 1, to)); pick(to); tabs[to].focus({ preventScroll: true });
      });
    });
    function pick(k) {
      if (story) {
        lock = { day: k, until: performance.now() + 1400 };
        clearTimeout(stepTimer); show(k);
        var top = sec.getBoundingClientRect().top + window.scrollY, vh = window.innerHeight;
        window.scrollTo({ top: Math.round(top + vh * (STEP * k + STEP / 2)), behavior: reduce ? "auto" : "smooth" });
      } else show(k);
    }

    /* ---------- Swipe on the look (tabs pattern) ---------- */
    days.forEach(function (d) {
      var look = d.querySelector(".pyn-fe__look"), x0 = null, y0 = 0, dx = 0, lockAx = null, pid = null;
      if (!look) return;
      look.addEventListener("pointerdown", function (e) { if (e.pointerType === "mouse" || story) return; x0 = e.clientX; y0 = e.clientY; dx = 0; lockAx = null; pid = e.pointerId; });
      look.addEventListener("pointermove", function (e) {
        if (x0 === null || e.pointerId !== pid) return;
        var mx = e.clientX - x0, my = e.clientY - y0;
        if (lockAx === null && (Math.abs(mx) > 8 || Math.abs(my) > 8)) lockAx = Math.abs(mx) > Math.abs(my) ? "x" : "y";
        if (lockAx === "x") dx = mx;
      });
      function end(e) {
        if (x0 === null || (e && e.pointerId !== pid)) return;
        var go = lockAx === "x" && Math.abs(dx) > 48 ? (dx < 0 ? 1 : -1) : 0;
        x0 = null; lockAx = null;
        if (go) show(shown + go);
      }
      look.addEventListener("pointerup", end); look.addEventListener("pointercancel", end);
    });

    /* ---------- The petals: the day's motifs drifting down and sideways in the side space ---------- */
    var field = null, running = false;
    function fw() { return canvas ? canvas.getBoundingClientRect().width : 0; }
    function fh() { return canvas ? canvas.getBoundingClientRect().height : 0; }
    /* The side space, measured from the layout: left of the words, between the words and the look, right of the look */
    var laneCache = null;
    function sideLanes(w) {
      if (laneCache && laneCache.w === w) return laneCache.l;
      var cr = canvas.getBoundingClientRect(), head = sec.querySelector(".pyn-fe__head").getBoundingClientRect();
      var look = days[shown].querySelector(".pyn-fe__look").getBoundingClientRect(), say = days[shown].querySelector(".pyn-fe__say").getBoundingClientRect();
      var wordsR = Math.max(head.right, say.right, nav ? nav.getBoundingClientRect().right : 0) - cr.left, wordsL = head.left - cr.left;
      var l = [[0, wordsL - 16], [wordsR + 24, look.left - cr.left - 24], [look.right - cr.left + 24, w]].filter(function (r) { return r[1] - r[0] >= 40; })
        .map(function (r) { return [r[0] / w, r[1] / w]; });
      if (!l.length) l = [[0, .1], [.9, 1]];
      laneCache = { w: w, l: l };
      return l;
    }
    function makeP(p, w, h, first) {
      var spr = sprites(), kind = DAYS[shown], phone = window.innerWidth < 900;
      /* side space: the left margin, the gap between the words and the look, the right margin (phones: both edges) */
      var lanes = phone ? [[0, .16], [.84, 1]] : sideLanes(w);
      var ln = lanes[p.i % lanes.length];
      p.kind = kind; p.v = Math.random() < .5 ? 0 : 1; p.near = Math.random() < .22;
      p.img = spr[kind][p.v][p.near ? "near" : "far"];
      p.s = (p.near ? SIZE[kind] * 1.7 : SIZE[kind]) * (.75 + Math.random() * .4);
      p.x = (ln[0] + Math.random() * (ln[1] - ln[0])) * w;
      p.y = first ? Math.random() * h : -40 - Math.random() * 60;
      p.vy = (kind === "reception" ? 10 : 18) + Math.random() * 16; if (p.near) p.vy *= 1.5;
      p.vx = (Math.random() < .5 ? -1 : 1) * (4 + Math.random() * 8);
      p.r = Math.random() * 6.3; p.vr = (Math.random() - .5) * (kind === "reception" ? .3 : 1.1);
      p.ph = Math.random() * 6.3; p.peak = p.near ? .42 : (kind === "wedding" ? .62 : .78); p.a = first ? p.peak : 0;
    }
    if (canvas && window.PynAmbient && window.PynAmbient.field) {
      field = window.PynAmbient.field(canvas, {
        count: 12, phoneCount: 7,
        make: function (p, w, h, first) { makeP(p, w, h, first); },
        tick: function (p, dt, w, h) {
          if (p.kind !== DAYS[shown]) { p.a -= dt * 1.6; if (p.a <= 0) { makeP(p, w, h, false); p.y = Math.random() * h * .5; p.a = 0; } return true; }
          p.a = Math.min(p.peak, p.a + dt * .7);
          p.ph += dt * .8; p.y += p.vy * dt; p.x += (p.vx + Math.sin(p.ph) * 7) * dt; p.r += p.vr * dt;
          return p.y < h + 50;
        },
        paint: function (ctx, p) {
          ctx.globalAlpha = Math.max(0, p.a); ctx.translate(p.x, p.y); ctx.rotate(p.r);
          ctx.drawImage(p.img, -p.s / 2, -p.s / 2, p.s, p.s);
        }
      });
      field.paintOnce();
      if (window.PynAmbient.register) window.PynAmbient.register(sec, {
        start: function () { running = true; field.start(); },
        stop: function () { running = false; field.stop(); }
      });
    }

    /* Keyboard: focus moving into Decode while it still waits behind the stage brings the page to where it is open */
    if (decode) decode.addEventListener("focusin", function () {
      if (!story || lastT >= 1) return;
      var top = sec.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: Math.ceil(top + (DAYS.length * STEP + T3) * window.innerHeight) + 1, behavior: "auto" });
    });

    /* ---------- Arrival and wiring ---------- */
    function arrived() { sec.classList.add("is-arrived"); }
    if (window.PynMotion && window.PynMotion.onArrive) window.PynMotion.onArrive(sec, arrived); else arrived();
    function measure() { placeBead(); revealTab(false); laneCache = null; if (field) field.resize(); }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", function () { measure(); setMode(); onScroll(); });
    if (mq.addEventListener) mq.addEventListener("change", setMode);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    placeBead(); setMode();
  }

  function init() { $$(".pyn-fe").forEach(setup); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
